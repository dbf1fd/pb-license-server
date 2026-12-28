/* Admin View: Hack vs Hack (HvH) 2-Layer Registration Management */
(() => {
  'use strict';
  const { $, esc, toast, copyText, fmtTs } = UI;
  const { state, api, errMsg } = App;

  let cfg = null;
  let regs = [];
  let filterStatus = 'all';
  let searchQ = '';

  const ST_MAP = {
    pending: ['รอตรวจ', 'warn'],
    approved: ['อนุมัติแล้ว', 'ok'],
    rejected: ['ปฏิเสธ', 'crit'],
  };

  function hvhUrl() { return location.origin + '/hvh'; }

  function render() {
    const root = $('view-hvh');
    if (!root) return;
    const c = cfg || { open: true, title: '', subtitle: '', rules: '', max_slots: 64, require_active_key: false, webhook_url: '' };
    const filtered = regs.filter((r) => {
      if (filterStatus !== 'all' && r.status !== filterStatus) return false;
      if (!searchQ) return true;
      const hay = `${r.ticket_code} ${r.discord_id} ${r.discord_username} ${r.discord_global_name} ${r.ign} ${r.team_name} ${r.key_code}`.toLowerCase();
      return hay.includes(searchQ);
    });
    const cntPending = regs.filter((r) => r.status === 'pending').length;
    const cntApproved = regs.filter((r) => r.status === 'approved').length;

    root.innerHTML = `
      <div class="stack" style="gap:16px">
        <div class="card">
          <div class="row between wrap" style="gap:10px">
            <div>
              <h3 style="margin:0">ลิงก์ฟอร์มลงสมัคร Hack vs Hack (ยืนยัน 2 ชั้น: Discord OAuth + คีย์ลูกค้า)</h3>
              <p class="sub" style="margin:4px 0 0"><a href="${esc(hvhUrl())}" target="_blank" class="mono">${esc(hvhUrl())}</a></p>
            </div>
            <div class="row" style="gap:8px">
              <button type="button" class="btn sm" id="hvhCopyLink">คัดลอกลิงก์ฟอร์ม</button>
              <a class="btn primary sm" href="${esc(hvhUrl())}" target="_blank">เปิดหน้าฟอร์ม</a>
              <button type="button" class="btn sm" id="hvhExportCsv">ส่งออก CSV (${regs.length})</button>
            </div>
          </div>
        </div>

        <div class="card">
          <div class="row between" style="margin-bottom:12px">
            <h3 style="margin:0">ตั้งค่ารายการแข่งขัน</h3>
            <span class="badge ${c.open ? 'ok' : 'crit'}">${c.open ? 'เปิดรับสมัครอยู่' : 'ปิดรับสมัคร'}</span>
          </div>
          <form id="hvhCfgForm" class="stack" style="gap:10px">
            <div class="grid-2" style="gap:10px">
              <div class="field"><span>ชื่อรายการ</span><input id="hcTitle" value="${esc(c.title)}" /></div>
              <div class="field"><span>จำนวนรับสูงสุด (0 = ไม่จำกัด)</span><input id="hcMax" type="number" min="0" value="${Number(c.max_slots || 0)}" /></div>
            </div>
            <div class="field"><span>คำอธิบายสั้น</span><input id="hcSub" value="${esc(c.subtitle)}" /></div>
            <div class="field"><span>กติกาการแข่งขัน</span><textarea id="hcRules" rows="4">${esc(c.rules)}</textarea></div>
            <div class="field"><span>Discord Webhook แจ้งเตือนเมื่อมีผู้สมัครใหม่ (ไม่บังคับ)</span><input id="hcHook" placeholder="https://discord.com/api/webhooks/..." value="${esc(c.webhook_url || '')}" /></div>
            <div class="row wrap" style="gap:16px;padding-top:4px">
              <label class="row" style="gap:6px;cursor:pointer"><input id="hcOpen" type="checkbox" ${c.open ? 'checked' : ''} /> <span>เปิดรับสมัคร</span></label>
              <label class="row" style="gap:6px;cursor:pointer"><input id="hcReqAct" type="checkbox" ${c.require_active_key ? 'checked' : ''} /> <span>รับเฉพาะคีย์ที่ยังไม่หมดอายุ (ถ้าไม่ติ๊ก = ลูกค้าเก่าทุกคนลงได้)</span></label>
              <button type="submit" class="btn primary sm" style="margin-left:auto">บันทึกการตั้งค่า</button>
            </div>
          </form>
        </div>

        <div class="card">
          <div class="row between wrap" style="gap:10px;margin-bottom:12px">
            <div class="row wrap" style="gap:8px">
              <h3 style="margin:0">รายชื่อผู้สมัคร (${regs.length})</h3>
              <span class="badge warn">รอตรวจ ${cntPending}</span>
              <span class="badge ok">อนุมัติแล้ว ${cntApproved}</span>
            </div>
            <div class="row wrap" style="gap:8px">
              <div class="segmented" id="hvhFiltSeg">
                <button type="button" data-fs="all" class="${filterStatus === 'all' ? 'active' : ''}">ทั้งหมด</button>
                <button type="button" data-fs="pending" class="${filterStatus === 'pending' ? 'active' : ''}">รอตรวจ</button>
                <button type="button" data-fs="approved" class="${filterStatus === 'approved' ? 'active' : ''}">อนุมัติ</button>
                <button type="button" data-fs="rejected" class="${filterStatus === 'rejected' ? 'active' : ''}">ปฏิเสธ</button>
              </div>
              <input id="hvhSearch" placeholder="ค้นหาตั๋ว / Discord / คีย์..." value="${esc(searchQ)}" style="width:220px" />
            </div>
          </div>

          <div class="table-wrap">
            <table class="tbl">
              <thead>
                <tr>
                  <th>ตั๋ว</th>
                  <th>Discord (OAuth)</th>
                  <th>คีย์ลูกค้าที่ยืนยัน</th>
                  <th>สถานะ</th>
                  <th>เวลา</th>
                  <th>จัดการ</th>
                </tr>
              </thead>
              <tbody>
                ${filtered.length ? filtered.map((r) => {
                  const [stTxt, stCls] = ST_MAP[r.status] || ['รอตรวจ', 'warn'];
                  return `<tr>
                    <td class="mono"><b>${esc(r.ticket_code)}</b></td>
                    <td><div><b>${esc(r.discord_global_name || r.discord_username)}</b></div><div class="sub mono">@${esc(r.discord_username)} · ${esc(r.discord_id)}</div></td>
                    <td><div class="mono">${esc(r.key_code)}</div><div class="sub">${esc(r.key_game || '')} · ${esc(r.key_plan || '')} (${esc(r.key_status || '')})</div></td>
                    <td><span class="badge ${stCls}">${esc(stTxt)}</span></td>
                    <td class="sub">${fmtTs(r.created_at)}</td>
                    <td>
                      <div class="row" style="gap:4px">
                        ${r.status !== 'approved' ? `<button type="button" class="btn ok xs" data-hs="approved" data-id="${r.id}">อนุมัติ</button>` : ''}
                        ${r.status !== 'rejected' ? `<button type="button" class="btn warn xs" data-hs="rejected" data-id="${r.id}">ปฏิเสธ</button>` : ''}
                        <button type="button" class="btn crit xs" data-hd="${r.id}">ลบ</button>
                      </div>
                    </td>
                  </tr>`;
                }).join('') : '<tr><td colspan="6" style="text-align:center;padding:24px;color:var(--muted)">ยังไม่มีผู้สมัคร</td></tr>'}
              </tbody>
            </table>
          </div>
        </div>
      </div>
    `;

    $('hvhCopyLink').onclick = () => copyText(hvhUrl(), 'คัดลอกลิงก์ฟอร์ม HvH แล้ว');
    $('hvhExportCsv').onclick = exportCsv;
    $('hvhFiltSeg').onclick = (e) => {
      const b = e.target.closest('[data-fs]');
      if (b) { filterStatus = b.dataset.fs; render(); }
    };
    $('hvhSearch').oninput = (e) => { searchQ = e.target.value.trim().toLowerCase(); render(); };

    $('hvhCfgForm').onsubmit = async (e) => {
      e.preventDefault();
      try {
        const res = await api('/api/admin/hvh/config', {
          method: 'POST',
          body: JSON.stringify({
            open: $('hcOpen').checked,
            title: $('hcTitle').value.trim(),
            subtitle: $('hcSub').value.trim(),
            rules: $('hcRules').value.trim(),
            max_slots: parseInt($('hcMax').value, 10) || 0,
            require_active_key: $('hcReqAct').checked,
            webhook_url: $('hcHook').value.trim(),
          }),
        });
        cfg = res.config;
        toast('บันทึกการตั้งค่า HvH แล้ว');
        render();
      } catch (err) { toast('บันทึกไม่สำเร็จ: ' + errMsg(err), 'crit'); }
    };

    root.querySelectorAll('[data-hs]').forEach((b) => {
      b.onclick = async () => {
        try {
          await api('/api/admin/hvh/status', { method: 'POST', body: JSON.stringify({ id: Number(b.dataset.id), status: b.dataset.hs }) });
          toast('อัปเดตสถานะผู้สมัครแล้ว');
          await load(true);
        } catch (err) { toast('ไม่สำเร็จ: ' + errMsg(err), 'crit'); }
      };
    });
    root.querySelectorAll('[data-hd]').forEach((b) => {
      b.onclick = async () => {
        if (!confirm('ลบผู้สมัครรายนี้ออกจากระบบ?')) return;
        try {
          await api('/api/admin/hvh/delete', { method: 'POST', body: JSON.stringify({ id: Number(b.dataset.hd) }) });
          toast('ลบผู้สมัครแล้ว');
          await load(true);
        } catch (err) { toast('ลบไม่สำเร็จ: ' + errMsg(err), 'crit'); }
      };
    });
  }

  function exportCsv() {
    const rows = [['Ticket', 'DiscordID', 'DiscordUser', 'KeyCode', 'Game', 'Plan', 'KeyStatus', 'Status', 'CreatedAt']];
    for (const r of regs) {
      rows.push([r.ticket_code, r.discord_id, r.discord_username, r.key_code, r.key_game, r.key_plan, r.key_status, r.status, new Date((r.created_at || 0) * 1000).toISOString()]);
    }
    const csv = '\uFEFF' + rows.map((row) => row.map((v) => '"' + String(v ?? '').replace(/"/g, '""') + '"').join(',')).join('\n');
    const a = document.createElement('a');
    a.href = URL.createObjectURL(new Blob([csv], { type: 'text/csv;charset=utf-8' }));
    a.download = 'hvh-registrations.csv';
    a.click();
  }

  async function load() {
    try {
      const res = await api('/api/admin/hvh');
      cfg = res.config;
      regs = res.registrations || [];
      const cnt = $('cntHvh');
      if (cnt) cnt.textContent = regs.length ? String(regs.length) : '';
      render();
    } catch (err) {
      toast('โหลดข้อมูล HvH ไม่สำเร็จ: ' + errMsg(err), 'crit');
    }
  }

  App.registerView('hvh', { load });
})();
