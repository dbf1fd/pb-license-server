/* View: HWID Reset Requests */
(() => {
  'use strict';
  const { $, esc, short, ico, fmtTs, toast, modal } = UI;
  const { api, errMsg } = App;

  let mounted = false;
  const ST = { pending: ['รออนุมัติ', 'warn'], approved: ['อนุมัติแล้ว', 'ok'], denied: ['ไม่อนุมัติ', 'crit'] };

  function mount() {
    if (mounted) return;
    mounted = true;
    $('view-hwid').innerHTML = `
      <div class="card">
        <div class="card-head">
          <h2>${ico('cpu')} คำขอรออนุมัติ</h2>
          <button id="btnHwidRef" class="btn ghost xs" type="button">${ico('refresh', 'sm')} รีเฟรช</button>
        </div>
        <div class="table-wrap">
          <table class="data" style="min-width:700px">
            <thead><tr><th>เวลา</th><th>คีย์</th><th>ผู้ขอ</th><th>เครื่องเดิม (HWID)</th><th style="width:180px">การจัดการ</th></tr></thead>
            <tbody id="hwidPendBody"><tr><td colspan="5" class="empty">กำลังโหลด...</td></tr></tbody>
          </table>
        </div>
      </div>
      <div class="card">
        <div class="card-head"><h2>${ico('file')} ประวัติคำขอทั้งหมด</h2></div>
        <div class="table-wrap">
          <table class="data" style="min-width:780px">
            <thead><tr><th>เวลา</th><th>คีย์</th><th>ผู้ขอ</th><th>เครื่องเดิม</th><th>สถานะ</th><th>ตัดสินโดย</th><th>เหตุผล</th></tr></thead>
            <tbody id="hwidHistBody"><tr><td colspan="7" class="empty">-- ยังไม่มีคำขอ --</td></tr></tbody>
          </table>
        </div>
      </div>
    `;
    $('btnHwidRef').onclick = () => loadHwid(true);
    $('hwidPendBody').addEventListener('click', async (e) => {
      const b = e.target.closest('[data-hd]'); if (!b) return;
      const id = Number(b.dataset.hd), action = b.dataset.act;
      let reason = '';
      if (action === 'deny') {
        const r = await modal.prompt({ title: 'ไม่อนุมัติคำขอ HWID', label: 'เหตุผล (ไม่บังคับ)', okText: 'ไม่อนุมัติ', variant: 'danger-solid' });
        if (r === null) return;
        reason = r.trim();
      } else {
        if (!await modal.confirm({ title: 'อนุมัติรีเซ็ต HWID', message: 'ปลดล็อกเครื่องเดิมของคีย์นี้ให้ลูกค้าผูกเครื่องใหม่?', okText: 'อนุมัติ', variant: 'ok' })) return;
      }
      try {
        await api('/api/admin/hwid-requests/decide', { method: 'POST', body: JSON.stringify({ id, action, reason }) });
        toast(action === 'approve' ? 'อนุมัติคำขอแล้ว' : 'ปฏิเสธคำขอแล้ว');
        loadHwid();
      } catch (err) { toast(errMsg(err), 'err'); }
    });
  }

  async function loadHwid(notify = false) {
    try {
      const data = await api('/api/admin/hwid-requests?limit=100');
      const reqs = data.requests || [];
      if ($('cntHwid')) $('cntHwid').textContent = data.pending || '';
      if (!mounted) return;
      const pend = reqs.filter((r) => r.status === 'pending');
      $('hwidPendBody').innerHTML = pend.length ? pend.map((r) => `<tr>
        <td class="sub">${fmtTs(r.created_at)}</td>
        <td class="mono" style="font-weight:700">${esc(r.key_code)}</td>
        <td>${esc(r.discord_username || r.discord_id)}<span class="sub mono">${esc(r.discord_id)}</span></td>
        <td class="mono sub" title="${esc(r.old_hwid || '')}">${short(r.old_hwid, 18)}</td>
        <td><div class="row" style="gap:6px">
          <button type="button" class="btn ok xs" data-hd="${r.id}" data-act="approve">${ico('check', 'sm')} อนุมัติ</button>
          <button type="button" class="btn danger xs" data-hd="${r.id}" data-act="deny">${ico('close', 'sm')} ปฏิเสธ</button>
        </div></td>
      </tr>`).join('') : '<tr><td colspan="5" class="empty">-- ไม่มีคำขอรออนุมัติ --</td></tr>';
      $('hwidHistBody').innerHTML = reqs.length ? reqs.map((r) => {
        const [txt, cls] = ST[r.status] || [r.status, ''];
        return `<tr>
          <td class="sub">${fmtTs(r.created_at)}</td>
          <td class="mono">${esc(r.key_code)}</td>
          <td>${esc(r.discord_username || r.discord_id)}<span class="sub mono">${esc(r.discord_id)}</span></td>
          <td class="mono sub">${short(r.old_hwid, 16)}</td>
          <td><span class="badge ${cls}">${esc(txt)}</span></td>
          <td class="sub">${esc(r.decided_by_name || '-')}${r.decided_at ? '<span class="sub">' + fmtTs(r.decided_at) + '</span>' : ''}</td>
          <td class="sub">${esc(r.reason || '-')}</td>
        </tr>`;
      }).join('') : '<tr><td colspan="7" class="empty">-- ยังไม่มีคำขอ --</td></tr>';
      if (notify) toast('อัปเดตคำขอ HWID แล้ว');
    } catch (e) { if (mounted) toast('โหลดคำขอ HWID ไม่สำเร็จ: ' + errMsg(e), 'err'); }
  }

  App.registerView('hwid', {
    load: () => { mount(); return loadHwid(); },
    loadBadge: () => loadHwid(false)
  });
})();
