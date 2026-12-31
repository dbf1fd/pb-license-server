/* View: Download Audit — history stays on its own page; link editing lives in game catalog */
(() => {
  'use strict';
  const { $, esc, ico, fmtTs, toast } = UI;
  const { api, errMsg, GAMES, GAME_KEYS, gameBadge, gameMeta, platText, customerChip, onCatalogChange } = App;

  let mounted = false;
  const KIND_TH = { ticket_request: 'ขอ ticket', ticket_denied: 'ขอ ticket ไม่ผ่าน', web_download: 'ดาวน์โหลด (/get)', discord_download: 'ดาวน์โหลด (Discord)', auto_update: 'อัปเดตอัตโนมัติ', legacy_download: 'ลิงก์เก่า', download_denied: 'ถูกปฏิเสธ' };

  function renderLinkSummary() {
    const box = $('dlLinkSummary');
    if (!box) return;
    const blk = new Set(App.state.blockedGames || []);
    box.innerHTML = GAME_KEYS.map((g) => {
      const n = App.DlLinks ? App.DlLinks.countOf(g) : 0;
      return `<div class="list-row">
        <div class="lr-main">${gameBadge(g)} <strong>${esc(GAMES[g].label)}</strong>${blk.has(g) ? ' <span class="badge crit">งดโหลด</span>' : ''}<span class="sub">${n ? n + ' ลิงก์ที่ใช้งาน' : 'ยังไม่มีลิงก์'}</span></div>
        <button type="button" class="btn xs" data-go-cat-dl="${esc(g)}">แก้ที่แคตตาล็อกเกม</button>
      </div>`;
    }).join('') || '<div class="empty">-- ยังไม่มีเกม --</div>';
  }
  onCatalogChange(() => { if (mounted) renderLinkSummary(); });

  function mount() {
    if (mounted) return;
    mounted = true;
    $('view-downloads').innerHTML = `
      <div class="stats-grid">
        <div class="stat-card ok"><div class="stat-body"><div class="stat-label">โหลดสำเร็จ 24 ชม.</div><div id="dl24" class="stat-val">0</div></div><div class="stat-ico">${ico('download')}</div></div>
        <div class="stat-card accent"><div class="stat-body"><div class="stat-label">คีย์ที่โหลด 24 ชม.</div><div id="dlK24" class="stat-val">0</div></div><div class="stat-ico">${ico('key')}</div></div>
        <div class="stat-card crit"><div class="stat-body"><div class="stat-label">ถูกปฏิเสธ 24 ชม.</div><div id="dlDen24" class="stat-val">0</div></div><div class="stat-ico">${ico('ban')}</div></div>
        <div class="stat-card"><div class="stat-body"><div class="stat-label">โหลดสำเร็จ 7 วัน</div><div id="dl7d" class="stat-val">0</div></div><div class="stat-ico">${ico('calendar')}</div></div>
      </div>

      <div class="card">
        <div class="card-head">
          <div><h2>${ico('link')} สถานะลิงก์ดาวน์โหลดตามเกม</h2><span class="hint">แก้ลิงก์และงดโหลดที่หน้า เกม ออเดอร์ & ราคา ที่เดียว · หน้านี้ดูประวัติโหลด</span></div>
          <button type="button" class="btn primary xs" data-go-view="orders">${ico('gamepad', 'sm')} ไปแคตตาล็อกเกม</button>
        </div>
        <div class="card-body">
          <div id="dlLinkSummary" class="list-stack"></div>
        </div>
      </div>

      <div class="card">
        <div class="card-head">
          <h2>${ico('activity')} ประวัติดาวน์โหลดโปรแกรม</h2>
          <div class="row wrap" style="gap:6px">
            <input id="dlQ" placeholder="ค้นหา คีย์ / ลูกค้า / IP / ไฟล์" style="width:220px" />
            <select id="dlSt"><option value="">ทุกสถานะ</option><option value="ok">สำเร็จ</option><option value="denied">ถูกปฏิเสธ</option><option value="error">ผิดพลาด</option></select>
            <button id="btnDlAuditRef" class="btn ghost xs" type="button">${ico('refresh', 'sm')} รีเฟรช</button>
          </div>
        </div>
        <div class="table-wrap">
          <table class="data" style="min-width:860px">
            <thead><tr><th>เวลา</th><th>คีย์ / ลูกค้า</th><th>เกม / แพลตฟอร์ม</th><th>รายการ / ไฟล์</th><th>IP / UA</th><th>สถานะ</th></tr></thead>
            <tbody id="dlAuditBody"><tr><td colspan="6" class="empty">กำลังโหลด...</td></tr></tbody>
          </table>
        </div>
      </div>
    `;
    $('btnDlAuditRef').onclick = () => loadAudit(true);
    $('dlSt').onchange = () => loadAudit();
    $('dlQ').onkeydown = (e) => { if (e.key === 'Enter') loadAudit(); };
    $('view-downloads').addEventListener('click', async (e) => {
      const goCat = e.target.closest('[data-go-view="orders"], [data-go-cat-dl]');
      if (!goCat) return;
      const g = goCat.dataset.goCatDl || '';
      await App.go?.('orders');
      const tab = document.querySelector('#ordTabs .subtab[data-sub="catalog"]');
      tab?.click();
      if (g) document.querySelector(`[data-gdl="${CSS.escape(g)}"]`)?.click();
    });
  }

  async function loadAudit(notify = false) {
    try {
      const q = encodeURIComponent(($('dlQ')?.value || '').trim());
      const st = encodeURIComponent(($('dlSt')?.value || '').trim());
      const data = await api(`/api/admin/downloads?limit=200&q=${q}&status=${st}`);
      const s = data.stats || {};
      $('dl24').textContent = Number(s.downloads24h || 0).toLocaleString('th-TH');
      $('dlK24').textContent = Number(s.keys24h || 0).toLocaleString('th-TH');
      $('dlDen24').textContent = Number(s.denied24h || 0).toLocaleString('th-TH');
      $('dl7d').textContent = Number(s.downloads7d || 0).toLocaleString('th-TH');
      const list = data.events || [];
      $('dlAuditBody').innerHTML = list.length ? list.map((ev) => {
        const cls = ev.status === 'ok' ? 'ok' : ev.status === 'denied' ? 'crit' : 'warn';
        const ua = String(ev.ua || '');
        return `<tr>
          <td class="sub">${fmtTs(ev.ts)}</td>
          <td><span class="mono">${esc(ev.key_code || '-')}</span>${ev.discord_id ? `<div style="margin-top:3px">${customerChip(ev)}</div>` : ''}</td>
          <td>${ev.game ? gameBadge(ev.game) : '-'}<span class="sub">${esc(ev.platform ? platText(ev.platform) : '-')}</span></td>
          <td>${esc(KIND_TH[ev.kind] || ev.kind || '-')}<span class="sub mono">${esc(ev.label || '-')}${ev.file ? ' · ' + esc(ev.file) : ''}</span></td>
          <td class="mono">${esc(ev.ip || '-')}<span class="sub" title="${esc(ua)}">${esc(ua.length > 55 ? ua.slice(0, 55) + '…' : ua || '-')}</span></td>
          <td><span class="badge ${cls}">${esc(ev.status)}</span>${ev.reason ? `<span class="sub">${esc(ev.reason)}</span>` : ''}</td>
        </tr>`;
      }).join('') : '<tr><td colspan="6" class="empty">-- ยังไม่มีประวัติดาวน์โหลด --</td></tr>';
      if (notify) toast('อัปเดตประวัติดาวน์โหลดแล้ว');
    } catch (e) { toast(errMsg(e), 'err'); }
  }

  async function load() {
    mount();
    try {
      await App.loadCatalog(false);
      if (App.DlLinks) await App.DlLinks.load(true);
      renderLinkSummary();
    } catch (e) { toast(errMsg(e), 'err'); }
    return loadAudit();
  }

  App.registerView('downloads', { load });
})();
