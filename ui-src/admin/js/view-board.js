/* View: Kanban Issue Board */
(() => {
  'use strict';
  const { $, esc, ico, fmtTs, toast, modal } = UI;
  const { api, errMsg, gameMeta, platShort } = App;

  let mounted = false;
  let issues = [];
  let dragId = '';
  const COLS = [
    { key: 'new', label: 'ใหม่' },
    { key: 'received', label: 'รับเรื่อง' },
    { key: 'checking', label: 'กำลังตรวจสอบ' },
    { key: 'waiting', label: 'รอข้อมูลลูกค้า' },
    { key: 'done', label: 'เสร็จสิ้น' },
  ];
  const CAT = { key: 'คีย์', download: 'ดาวน์โหลด', hwid: 'HWID', payment: 'ชำระเงิน', other: 'อื่นๆ' };
  const PRIO = { normal: 'ปกติ', high: 'สูง', urgent: 'ด่วน' };

  function mount() {
    if (mounted) return;
    mounted = true;
    $('view-board').innerHTML = `
      <div class="card">
        <div class="card-head">
          <div><h2>${ico('board')} บอร์ดงานแผงลูก</h2><span id="kbMeta" class="hint">ลากการ์ดข้ามคอลัมน์หรือเลือกสถานะได้ทันที</span></div>
          <button id="btnKbRef" class="btn ghost xs" type="button">${ico('refresh', 'sm')} รีเฟรช</button>
        </div>
        <div class="card-body"><div id="kbCols" class="kb-board"></div></div>
      </div>
    `;
    $('btnKbRef').onclick = () => loadBoard(true);
    const el = $('kbCols');
    el.addEventListener('dragstart', (e) => {
      const c = e.target.closest('.kb-card');
      if (!c || e.target.closest('input,select,button')) { e.preventDefault(); return; }
      dragId = c.dataset.id;
      try { e.dataTransfer.setData('text/plain', dragId); } catch {}
      c.classList.add('dragging');
    });
    el.addEventListener('dragend', () => {
      dragId = '';
      el.querySelectorAll('.kb-card.dragging').forEach((c) => c.classList.remove('dragging'));
      el.querySelectorAll('.kb-col.drag-over').forEach((c) => c.classList.remove('drag-over'));
    });
    el.addEventListener('dragover', (e) => {
      const col = e.target.closest('.kb-col'); if (!col) return;
      e.preventDefault();
      el.querySelectorAll('.kb-col').forEach((c) => c.classList.toggle('drag-over', c === col));
    });
    el.addEventListener('drop', (e) => {
      const col = e.target.closest('.kb-col'); if (!col) return;
      e.preventDefault();
      el.querySelectorAll('.kb-col').forEach((c) => c.classList.remove('drag-over'));
      const id = dragId || e.dataTransfer?.getData('text/plain');
      if (id && col.dataset.st) updateIssue(id, { status: col.dataset.st });
    });
    el.addEventListener('change', (e) => {
      const sel = e.target.closest('.kb-st');
      if (sel) updateIssue(sel.closest('.kb-card').dataset.id, { status: sel.value });
    });
    el.addEventListener('click', async (e) => {
      const save = e.target.closest('[data-kb-save]');
      if (save) {
        const card = save.closest('.kb-card');
        updateIssue(card.dataset.id, { priority: card.querySelector('.kb-pr').value, admin_note: card.querySelector('.kb-nt').value });
        return;
      }
      const del = e.target.closest('[data-kb-del]');
      if (del) {
        if (!await modal.confirm({ title: 'ลบงานออกจากบอร์ด', message: 'ยืนยันลบงานนี้?', okText: 'ลบงาน', variant: 'danger-solid' })) return;
        try {
          await api('/api/admin/issues/delete', { method: 'POST', body: JSON.stringify({ id: Number(del.dataset.kbDel) }) });
          toast('ลบงานแล้ว');
          loadBoard();
        } catch (err) { toast(errMsg(err), 'err'); }
      }
    });
  }

  function render() {
    const openCnt = issues.filter((x) => (x.status || 'new') !== 'done').length;
    if ($('cntBoard')) $('cntBoard').textContent = openCnt || '';
    if ($('kbMeta')) $('kbMeta').textContent = `${issues.length} งานทั้งหมด · ${openCnt} กำลังดำเนินการ`;
    $('kbCols').innerHTML = COLS.map((col) => {
      const items = issues.filter((x) => (COLS.some((c) => c.key === x.status) ? x.status : 'new') === col.key);
      const cards = items.map((x) => {
        const st = COLS.some((c) => c.key === x.status) ? x.status : 'new';
        const pr = PRIO[x.priority] ? x.priority : 'normal';
        return `<div class="kb-card kb-prio-${pr}" draggable="true" data-id="${x.id}">
          <div class="row between"><strong style="font-size:12.5px">${esc(x.title || '-')}</strong><button type="button" class="btn ghost icon-only xs" data-kb-del="${x.id}" title="ลบ">${ico('trash', 'sm')}</button></div>
          <span class="sub">🏪 ${esc(x.shop_name || x.reseller_id || '-')} · ${fmtTs(x.created_at)}</span>
          <div style="font-size:12px;color:var(--text-2);white-space:pre-wrap">${esc(x.detail || '')}</div>
          <div class="row wrap" style="gap:4px">
            <span class="badge">${esc(CAT[x.category] || 'อื่นๆ')}</span>
            ${x.game ? `<span class="badge accent">${esc(gameMeta(x.game).short)}</span>` : ''}
            ${x.platform ? `<span class="badge">${esc(platShort(x.platform))}</span>` : ''}
            ${x.key_code ? `<span class="badge mono">${esc(x.key_code)}</span>` : ''}
          </div>
          <div class="row" style="gap:4px">
            <select class="kb-st" style="flex:1;min-height:26px;padding:2px 6px;font-size:11.5px">${COLS.map((c) => `<option value="${c.key}"${c.key === st ? ' selected' : ''}>${esc(c.label)}</option>`).join('')}</select>
            <select class="kb-pr" style="width:74px;min-height:26px;padding:2px 6px;font-size:11.5px">${Object.entries(PRIO).map(([k, v]) => `<option value="${k}"${k === pr ? ' selected' : ''}>${esc(v)}</option>`).join('')}</select>
          </div>
          <div class="row" style="gap:4px">
            <input class="kb-nt" style="flex:1;min-height:26px;font-size:11.5px" placeholder="หมายเหตุถึงร้าน..." value="${esc(x.admin_note || '')}" />
            <button type="button" class="btn xs" data-kb-save="1">บันทึก</button>
          </div>
        </div>`;
      }).join('') || '<div class="sub" style="padding:10px 2px">-- ว่าง --</div>';
      return `<div class="kb-col" data-st="${col.key}"><div class="kb-col-head"><span>${esc(col.label)}</span><span class="badge">${items.length}</span></div>${cards}</div>`;
    }).join('');
  }

  async function updateIssue(id, payload) {
    try {
      await api('/api/admin/issues/update', { method: 'POST', body: JSON.stringify({ id: Number(id), ...payload }) });
      const hit = issues.find((x) => String(x.id) === String(id));
      if (hit) Object.assign(hit, payload);
      render();
      toast('อัปเดตงานแล้ว');
    } catch (e) { toast(errMsg(e), 'err'); }
  }

  async function loadBoard(notify = false) {
    try {
      const data = await api('/api/admin/issues');
      issues = data.issues || [];
      render();
      if (notify) toast('อัปเดตบอร์ดงานแล้ว');
    } catch (e) { toast('โหลดบอร์ดงานไม่สำเร็จ: ' + errMsg(e), 'err'); }
  }

  App.registerView('board', { load: () => { mount(); return loadBoard(); } });
})();
