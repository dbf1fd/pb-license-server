/* View: System — Audit Logs, IP Bans, Watermark Trace, Health */
(() => {
  'use strict';
  const { $, esc, short, ico, fmtTs, toast, modal } = UI;
  const { api, errMsg, gameBadge, gameMeta, platText, ACTION_TH, logDetailText, customerChip } = App;

  let mounted = false;

  function mount() {
    if (mounted) return;
    mounted = true;
    $('view-system').innerHTML = `
      <div class="subtabs" id="sysTabs">
        <button class="subtab active" data-sub="logs">${ico('file', 'sm')} บันทึกการใช้งาน</button>
        <button class="subtab" data-sub="ips">${ico('ban', 'sm')} แบน IP</button>
        <button class="subtab" data-sub="trace">${ico('search', 'sm')} ตรวจสอบลายน้ำ</button>
        <button class="subtab" data-sub="health">${ico('activity', 'sm')} สถานะระบบ</button>
      </div>

      <div id="sysPaneLogs" class="card">
        <div class="card-head">
          <h2>${ico('file')} บันทึกการใช้งานล่าสุด</h2>
          <button id="btnLogsRef" class="btn ghost xs" type="button">${ico('refresh', 'sm')} โหลดใหม่</button>
        </div>
        <div class="table-wrap">
          <table class="data" style="min-width:900px">
            <thead><tr><th>เวลา</th><th>เกม</th><th>แพลตฟอร์ม</th><th>การกระทำ</th><th>คีย์</th><th>ลูกค้า</th><th>HWID</th><th>IP</th><th>รายละเอียด</th></tr></thead>
            <tbody id="logsBody"><tr><td colspan="9" class="empty">กำลังโหลด...</td></tr></tbody>
          </table>
        </div>
      </div>

      <div id="sysPaneIps" class="hidden">
        <div class="card">
          <div class="card-head"><h2>${ico('ban')} เพิ่มการแบน IP</h2><button id="btnIpsRef" class="btn ghost xs" type="button">${ico('refresh', 'sm')} รีเฟรช</button></div>
          <div class="card-body">
            <div class="form-grid">
              <label class="field"><span>IP Address</span><input id="ipAddr" class="mono" placeholder="203.0.113.10" /></label>
              <label class="field"><span>เหตุผล</span><input id="ipReason" placeholder="แชร์คีย์ / สคริปต์" /></label>
              <label class="field"><span>ระยะเวลา (ชั่วโมง · 0 = ถาวร)</span><input id="ipHours" class="mono" type="number" min="0" value="0" /></label>
              <button id="btnBanIp" class="btn danger" type="button">${ico('ban', 'sm')} แบน IP นี้</button>
            </div>
          </div>
        </div>
        <div class="card">
          <div class="card-head"><h2>IP ที่ถูกแบนอยู่</h2></div>
          <div class="table-wrap"><table class="data"><thead><tr><th>IP</th><th>ผู้ใช้ / คีย์</th><th>เกม</th><th>เหตุผล</th><th>แบนเมื่อ</th><th>หมดอายุ</th><th>โดย</th><th></th></tr></thead><tbody id="banIpBody"></tbody></table></div>
        </div>
        <div class="card">
          <div class="card-head"><h2>IP ล่าสุดที่เข้าใช้งาน</h2></div>
          <div class="table-wrap"><table class="data"><thead><tr><th>IP</th><th>ครั้ง</th><th>ล่าสุด</th><th>ผู้ใช้ / คีย์</th><th>เกม</th><th></th></tr></thead><tbody id="recIpBody"></tbody></table></div>
        </div>
      </div>

      <div id="sysPaneTrace" class="card hidden">
        <div class="card-head"><div><h2>${ico('search')} ตรวจสอบลายน้ำ (Watermark Trace)</h2><span class="hint">วางข้อความที่มีรหัส pb-wm:xxxxxxxxxxxxxxxx</span></div></div>
        <div class="card-body stack" style="gap:10px">
          <div class="row wrap" style="gap:8px">
            <input id="traceIn" class="mono" style="flex:1;min-width:240px" placeholder="pb-wm:0123456789abcdef หรือ __pb_wm = '...'" />
            <button id="btnTrace" class="btn primary" type="button">${ico('search', 'sm')} ค้นหาเจ้าของ</button>
          </div>
          <div id="traceOut" class="stack"></div>
        </div>
      </div>

      <div id="sysPaneHealth" class="card hidden">
        <div class="card-head"><h2>${ico('activity')} สถานะระบบ Worker</h2><button id="btnHealth" class="btn primary xs" type="button">${ico('refresh', 'sm')} ตรวจสอบ /api/health</button></div>
        <div class="card-body"><div id="healthOut" class="notice">กดปุ่มตรวจสอบเพื่อเช็กสถานะ Cloudflare Worker</div></div>
      </div>
    `;

    $('sysTabs').addEventListener('click', (e) => {
      const b = e.target.closest('.subtab'); if (!b) return;
      const s = b.dataset.sub;
      $('sysTabs').querySelectorAll('.subtab').forEach((x) => x.classList.toggle('active', x === b));
      ['logs', 'ips', 'trace', 'health'].forEach((n) => $('sysPane' + n[0].toUpperCase() + n.slice(1)).classList.toggle('hidden', n !== s));
      if (s === 'ips') loadIps();
      if (s === 'health') checkHealth();
    });
    $('btnLogsRef').onclick = () => loadLogs(true);
    $('btnIpsRef').onclick = () => loadIps(true);
    $('btnBanIp').onclick = () => doBanIp('');
    $('banIpBody').addEventListener('click', async (e) => {
      const b = e.target.closest('[data-unban-ip]'); if (!b) return;
      if (!await modal.confirm({ title: 'ปลดแบน IP', message: 'ปลดแบน IP ' + b.dataset.unbanIp + '?' })) return;
      try { await api('/api/admin/ips/unban', { method: 'POST', body: JSON.stringify({ ip: b.dataset.unbanIp }) }); toast('ปลดแบนแล้ว'); loadIps(); }
      catch (err) { toast(errMsg(err), 'err'); }
    });
    $('recIpBody').addEventListener('click', (e) => {
      const b = e.target.closest('[data-ban-ip]'); if (!b) return;
      $('ipAddr').value = b.dataset.banIp;
      doBanIp(b.dataset.banIp);
    });
    $('btnTrace').onclick = runTrace;
    $('traceIn').onkeydown = (e) => { if (e.key === 'Enter') runTrace(); };
    $('traceOut').addEventListener('click', (e) => {
      const b = e.target.closest('[data-open-k]');
      if (b && App.openKeyDrawer) App.ensureKeys().then(() => App.openKeyDrawer(b.dataset.openK));
    });
    $('btnHealth').onclick = checkHealth;
  }

  async function loadLogs(notify = false) {
    try {
      const data = await api('/api/admin/logs?limit=80');
      const logs = data.logs || [];
      $('logsBody').innerHTML = logs.length ? logs.map((l) => `<tr>
        <td class="sub">${fmtTs(l.ts)}</td>
        <td>${l.game ? gameBadge(l.game) : '-'}</td>
        <td>${l.platform ? `<span class="badge">${esc(platText(l.platform))}</span>` : '-'}</td>
        <td>${esc(ACTION_TH[l.action] || l.action)}</td>
        <td class="mono">${esc(l.key_code || '-')}</td>
        <td>${l.discord_id ? customerChip(l) : '-'}</td>
        <td class="mono sub">${short(l.hwid, 13)}</td>
        <td class="mono sub">${esc(l.ip || '-')}</td>
        <td class="sub">${esc(logDetailText(l.detail || '-'))}</td>
      </tr>`).join('') : '<tr><td colspan="9" class="empty">-- ยังไม่มีบันทึก --</td></tr>';
      if (notify) toast('โหลดบันทึกใหม่แล้ว');
    } catch (e) { toast(errMsg(e), 'err'); }
  }

  async function loadIps(notify = false) {
    try {
      const [banned, recent] = await Promise.all([api('/api/admin/ips/banned?limit=200'), api('/api/admin/ips/recent?limit=60')]);
      const now = Math.floor(Date.now() / 1000);
      const list = banned.ips || [];
      const uCell = (r) => {
        const parts = (r.users || []).map((u) => customerChip({ discord_id: u.discord_id, discord_username: u.username, discord_display_name: u.display_name, discord_avatar: u.avatar }));
        if (!parts.length && (r.keys || []).length) parts.push(...r.keys.map((k) => `<div class="mono sub">${esc(k)}</div>`));
        return parts.join('') || '-';
      };
      $('banIpBody').innerHTML = list.length ? list.map((r) => `<tr>
        <td class="mono">${esc(r.ip)}</td><td>${uCell(r)}</td>
        <td>${(r.games || []).map(gameBadge).join(' ') || '-'}</td>
        <td class="sub">${esc(r.reason || '-')}</td><td class="sub">${fmtTs(r.created_at)}</td>
        <td class="sub">${r.expires_at ? (r.expires_at <= now ? '<span style="color:var(--crit)">หมดอายุ</span>' : fmtTs(r.expires_at)) : 'ถาวร'}</td>
        <td class="sub">${esc(r.created_by || '-')}</td>
        <td><button type="button" class="btn ghost xs" data-unban-ip="${esc(r.ip)}">ปลดแบน</button></td>
      </tr>`).join('') : '<tr><td colspan="8" class="empty">-- ไม่มี IP ที่ถูกแบน --</td></tr>';
      const rec = (recent.ips || []).filter((r) => !list.some((b) => b.ip === r.ip));
      $('recIpBody').innerHTML = rec.length ? rec.map((r) => `<tr>
        <td class="mono">${esc(r.ip)}</td><td class="mono">${r.c}</td><td class="sub">${fmtTs(r.last_ts)}</td>
        <td>${uCell(r)}</td><td>${(r.games || []).map(gameBadge).join(' ') || '-'}</td>
        <td><button type="button" class="btn danger xs" data-ban-ip="${esc(r.ip)}">แบน</button></td>
      </tr>`).join('') : '<tr><td colspan="6" class="empty">-- ไม่มีข้อมูล --</td></tr>';
      if (notify) toast('อัปเดตรายการ IP แล้ว');
    } catch (e) { toast(errMsg(e), 'err'); }
  }

  async function doBanIp(ip) {
    const addr = String(ip || $('ipAddr').value || '').trim();
    if (!addr) { toast('กรอก IP ก่อน', 'err'); return; }
    const reason = $('ipReason').value.trim(), hours = Number($('ipHours').value || 0);
    if (!await modal.confirm({ title: 'แบน IP', message: `แบน IP ${addr}${hours > 0 ? ` (${hours} ชม.)` : ' (ถาวร)'}?`, variant: 'danger-solid' })) return;
    try { await api('/api/admin/ips/ban', { method: 'POST', body: JSON.stringify({ ip: addr, reason, hours }) }); toast('แบน IP แล้ว'); loadIps(); }
    catch (e) { toast(errMsg(e), 'err'); }
  }

  async function runTrace() {
    const raw = ($('traceIn').value || '').trim();
    const m = raw.match(/pb-wm:([0-9a-f]{16})/i) || raw.match(/__pb_wm\s*=\s*["']([0-9a-f]{16})["']/i) || raw.match(/\b([0-9a-f]{16})\b/i);
    if (!m) { $('traceOut').innerHTML = '<div class="notice err">ไม่พบรหัสลายน้ำ 16 หลัก (hex)</div>'; return; }
    try {
      const d = await api('/api/admin/trace?wm=' + encodeURIComponent(m[1].toLowerCase()));
      const list = d.matches || [];
      $('traceOut').innerHTML = list.length ? list.map((r) => `
        <div class="list-row">
          <div class="lr-main">
            <strong class="mono" style="color:var(--crit)">${esc(r.key_code)}</strong> <span class="muted">(${esc(r.plan || '-')} · ${esc(r.note || '-')})</span>
            <span class="sub mono">HWID: ${esc(r.hwid || '-')} · IP: ${esc(r.ip || '-')} · ${fmtTs(r.ts)}</span>
          </div>
          <button type="button" class="btn danger xs" data-open-k="${esc(r.key_code)}">จัดการคีย์</button>
        </div>`).join('') : `<div class="notice warn">ไม่พบประวัติลายน้ำ ${esc(m[1])}</div>`;
    } catch (e) { toast(errMsg(e), 'err'); }
  }

  async function checkHealth() {
    const t0 = performance.now();
    try {
      const res = await fetch('/api/health');
      const data = await res.json();
      const ms = Math.round(performance.now() - t0);
      const ok = res.ok && data.ok;
      $('healthOut').className = 'notice ' + (ok ? 'ok' : 'err');
      $('healthOut').textContent = `${ok ? 'ONLINE' : 'ERROR'} · runtime: ${data.runtime || '-'} · HTTP ${res.status} · ${ms} ms`;
    } catch (e) {
      $('healthOut').className = 'notice err';
      $('healthOut').textContent = 'เชื่อมต่อไม่ได้: ' + e.message;
    }
  }

  App.registerView('system', { load: () => { mount(); return loadLogs(); } });
})();
