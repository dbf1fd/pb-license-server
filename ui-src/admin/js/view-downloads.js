/* View: Download Links, Temporary Block & Download Audit (Dynamic Game Catalog) */
(() => {
  'use strict';
  const { $, esc, ico, fmtTs, toast } = UI;
  const { api, errMsg, state, GAMES, GAME_KEYS, PLATFORMS, gameBadge, gameMeta, platText, customerChip, onCatalogChange } = App;

  let mounted = false;
  let lastLinksByGame = {};
  let activeGame = '';
  const KIND_TH = { ticket_request: 'ขอ ticket', ticket_denied: 'ขอ ticket ไม่ผ่าน', web_download: 'ดาวน์โหลด (/get)', discord_download: 'ดาวน์โหลด (Discord)', auto_update: 'อัปเดตอัตโนมัติ', legacy_download: 'ลิงก์เก่า', download_denied: 'ถูกปฏิเสธ' };

  function srcBadge(l) {
    if (String(l.kind || 'url') === 'text') return '<span class="badge accent">Copy</span>';
    const u = String(l.url || '');
    if (/^r2:\/\//i.test(u)) return '<span class="badge ok">R2 Direct</span>';
    if (/drive\.google\.com/i.test(u)) return '<span class="badge warn" title="Google Drive มีโควต้าโหลด 24 ชม.">GDrive</span>';
    if (/t\.me|telegram/i.test(u)) return '<span class="badge info">Telegram</span>';
    return '<span class="badge">URL</span>';
  }

  function renderGameBlocksShell() {
    const blk = new Set(state.blockedGames || []);
    const sorted = GAME_KEYS.slice().sort((a, b) => Number(blk.has(a)) - Number(blk.has(b)));
    if (!activeGame || !GAMES[activeGame]) activeGame = sorted[0] || GAME_KEYS[0] || '';
    if ($('dlGameTabs')) {
      $('dlGameTabs').innerHTML = sorted.map((g) => `<button type="button" class="subtab${g === activeGame ? ' active' : ''}" data-dl-game="${esc(g)}">${gameBadge(g)} ${esc(GAMES[g].short)}${blk.has(g) ? ' <span class="badge crit" style="margin-left:4px;font-size:10px">งดโหลด</span>' : ''}</button>`).join('');
    }
    if ($('dlGroupsBox')) {
      const g = activeGame;
      if (!g || !GAMES[g]) { $('dlGroupsBox').innerHTML = '<div class="empty">-- ยังไม่มีเกม --</div>'; return; }
      const isBlk = blk.has(g);
      $('dlGroupsBox').innerHTML = `
        <div class="dl-group">
          <div class="row between wrap" style="gap:8px;margin-bottom:8px">
            <div class="row wrap" style="gap:8px">
              ${gameBadge(g)} <strong>${esc(GAMES[g].label)}</strong>
              <label class="chip" style="margin:0;cursor:pointer;padding:2px 9px">
                <input type="checkbox" id="dlBlkToggle" data-blk-game="${esc(g)}" ${isBlk ? 'checked' : ''} />
                <span>${isBlk ? 'งดดาวน์โหลดเกมนี้อยู่' : 'เปิดให้ดาวน์โหลดปกติ'}</span>
              </label>
            </div>
            <div class="row wrap" style="gap:6px">
              <button type="button" class="btn ghost xs" data-add-dl="${esc(g)}">${ico('link', 'sm')} + เพิ่มลิงก์</button>
              <button type="button" class="btn ghost xs" data-add-txt="${esc(g)}">${ico('copy', 'sm')} + เพิ่มข้อความ</button>
              <button type="button" class="btn primary xs" data-save-dl="${esc(g)}">บันทึก ${esc(GAMES[g].short)}</button>
            </div>
          </div>
          <div id="dlRows_${esc(g)}" class="stack" style="gap:6px"></div>
        </div>`;
      renderRows(g, lastLinksByGame[g] || []);
    }
  }
  onCatalogChange(() => { if (mounted) renderGameBlocksShell(); });

  function mount() {
    if (mounted) return;
    mounted = true;
    $('view-downloads').innerHTML = `
      <div class="subtabs" id="dlTabs">
        <button class="subtab active" data-sub="links">${ico('link', 'sm')} ลิงก์ดาวน์โหลด & งดโหลด</button>
        <button class="subtab" data-sub="audit">${ico('activity', 'sm')} ประวัติดาวน์โหลด</button>
      </div>

      <div id="dlPaneLinks">
        <div class="card">
          <div class="card-head">
            <div><h2>${ico('download')} จัดการลิงก์ดาวน์โหลด & งดโหลด แยกตามเกม (/get & Discord)</h2><span class="hint">รองรับ https://, r2://downloads/..., ลิงก์ Telegram และข้อความ Copy · เลือกแพลตฟอร์มให้ตรงกับคีย์</span></div>
          </div>
          <div class="card-body stack" style="gap:12px">
            <div class="subtabs" id="dlGameTabs" style="margin-bottom:0"></div>
            <div id="dlGroupsBox" class="stack" style="gap:12px"></div>
          </div>
        </div>
      </div>

      <div id="dlPaneAudit" class="hidden">
        <div class="stats-grid">
          <div class="stat-card ok"><div class="stat-body"><div class="stat-label">โหลดสำเร็จ 24 ชม.</div><div id="dl24" class="stat-val">0</div></div><div class="stat-ico">${ico('download')}</div></div>
          <div class="stat-card accent"><div class="stat-body"><div class="stat-label">คีย์ที่โหลด 24 ชม.</div><div id="dlK24" class="stat-val">0</div></div><div class="stat-ico">${ico('key')}</div></div>
          <div class="stat-card crit"><div class="stat-body"><div class="stat-label">ถูกปฏิเสธ 24 ชม.</div><div id="dlDen24" class="stat-val">0</div></div><div class="stat-ico">${ico('ban')}</div></div>
          <div class="stat-card"><div class="stat-body"><div class="stat-label">โหลดสำเร็จ 7 วัน</div><div id="dl7d" class="stat-val">0</div></div><div class="stat-ico">${ico('calendar')}</div></div>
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
      </div>
    `;
    renderGameBlocksShell();

    $('dlTabs').addEventListener('click', (e) => {
      const b = e.target.closest('.subtab'); if (!b) return;
      $('dlTabs').querySelectorAll('.subtab').forEach((x) => x.classList.toggle('active', x === b));
      $('dlPaneLinks').classList.toggle('hidden', b.dataset.sub !== 'links');
      $('dlPaneAudit').classList.toggle('hidden', b.dataset.sub !== 'audit');
      if (b.dataset.sub === 'audit') loadAudit();
    });
    $('dlGameTabs').addEventListener('click', (e) => {
      const b = e.target.closest('[data-dl-game]');
      if (!b) return;
      activeGame = b.dataset.dlGame;
      renderGameBlocksShell();
    });
    $('dlPaneLinks').addEventListener('click', async (e) => {
      const add = e.target.closest('[data-add-dl]');
      if (add) { const g = add.dataset.addDl; const cur = collectRows(g, true); cur.push({ kind: 'url', label: '', url: '', platform: '' }); renderRows(g, cur); return; }
      const addTxt = e.target.closest('[data-add-txt]');
      if (addTxt) { const g = addTxt.dataset.addTxt; const cur = collectRows(g, true); cur.push({ kind: 'text', label: '', url: '', platform: '' }); renderRows(g, cur); return; }
      const rm = e.target.closest('[data-rm-dl]');
      if (rm) { rm.closest('.dl-row')?.remove(); return; }
      const sv = e.target.closest('[data-save-dl]');
      if (sv) {
        const g = sv.dataset.saveDl;
        try {
          await api('/api/admin/download-links', { method: 'POST', body: JSON.stringify({ game: g, links: collectRows(g, false) }) });
          await loadLinks();
          toast('บันทึกรายการของ ' + gameMeta(g).label + ' แล้ว');
        } catch (err) { toast(errMsg(err), 'err'); }
      }
    });
    $('dlPaneLinks').addEventListener('change', async (e) => {
      const blkCb = e.target.closest('#dlBlkToggle');
      if (blkCb) {
        const g = blkCb.dataset.blkGame;
        const set = new Set(state.blockedGames || []);
        if (blkCb.checked) set.add(g); else set.delete(g);
        try {
          const r = await api('/api/admin/download-links/blocked', { method: 'POST', body: JSON.stringify({ blocked_games: [...set] }) });
          state.blockedGames = r.blocked_games || [...set];
          renderGameBlocksShell();
          toast(blkCb.checked ? 'งดดาวน์โหลด ' + gameMeta(g).short + ' แล้ว' : 'เปิดดาวน์โหลด ' + gameMeta(g).short + ' แล้ว');
        } catch (err) { toast(errMsg(err), 'err'); blkCb.checked = !blkCb.checked; }
        return;
      }
      const kSel = e.target.closest('.dl-kind');
      if (!kSel) return;
      const row = kSel.closest('.dl-row');
      const box = row?.parentElement;
      if (!box || !box.id.startsWith('dlRows_')) return;
      const g = box.id.slice('dlRows_'.length);
      renderRows(g, collectRows(g, true));
    });
    $('btnDlAuditRef').onclick = () => loadAudit(true);
    $('dlSt').onchange = () => loadAudit();
    $('dlQ').onkeydown = (e) => { if (e.key === 'Enter') loadAudit(); };
  }

  function renderRows(game, links) {
    const box = $('dlRows_' + game); if (!box) return;
    const list = links && links.length ? links : [{ kind: 'url', label: '', url: '', platform: '' }];
    const opts = (cur) => `<option value="">อัตโนมัติ (ตามชื่อ)</option>` + PLATFORMS.map((p) => `<option value="${p.key}"${String(cur || '').toLowerCase() === p.key ? ' selected' : ''}>${esc(p.label)}</option>`).join('');
    box.innerHTML = list.map((l) => {
      const isTxt = String(l.kind || 'url') === 'text';
      return `
      <div class="dl-row${isTxt ? ' is-text' : ''}">
        <select class="dl-kind" title="รูปแบบรายการ">
          <option value="url"${isTxt ? '' : ' selected'}>ลิงก์ URL</option>
          <option value="text"${isTxt ? ' selected' : ''}>ข้อความ Copy</option>
        </select>
        <input class="dl-lbl" placeholder="${isTxt ? 'หัวข้อ (เช่น คำสั่งรัน / วิธีเปิด)' : 'ชื่อปุ่ม (เช่น ดาวน์โหลด PC)'}" value="${esc(l.label || '')}" maxlength="80" />
        ${isTxt
          ? `<textarea class="dl-url mono dl-txt" rows="2" placeholder="วางข้อความ / คำสั่ง / สคริปต์ ให้ลูกค้ากด Copy ไปรันเอง...">${esc(l.url || '')}</textarea>`
          : `<input class="dl-url mono" placeholder="https://... หรือ r2://downloads/..." value="${esc(l.url || '')}" />`}
        ${srcBadge(l)}
        <select class="dl-pl">${opts(l.platform)}</select>
        <button type="button" class="btn danger icon-only xs" data-rm-dl="1" title="ลบ">${ico('trash', 'sm')}</button>
      </div>`;
    }).join('');
  }
  const collectRows = (game, keepEmpty = false) => [...($('dlRows_' + game)?.querySelectorAll('.dl-row') || [])]
    .map((r) => ({
      kind: r.querySelector('.dl-kind')?.value === 'text' ? 'text' : 'url',
      label: r.querySelector('.dl-lbl').value.trim(),
      url: r.querySelector('.dl-url').value.trim(),
      platform: r.querySelector('.dl-pl').value
    }))
    .filter((x) => keepEmpty || x.url);

  function renderBlocked(list) {
    const set = new Set(Array.isArray(list) ? list : []);
    for (const g of GAME_KEYS) {
      if ($('dlBlk_' + g)) $('dlBlk_' + g).checked = set.has(g);
      const b = document.querySelector(`[data-blk-b="${g}"]`);
      if (b) b.classList.toggle('hidden', !set.has(g));
    }
  }

  async function loadLinks() {
    try {
      await App.loadCatalog(false);
      const data = await api('/api/admin/download-links');
      state.blockedGames = data.blocked_games || [];
      const by = Object.fromEntries(GAME_KEYS.map((g) => [g, []]));
      for (const l of (data.links || [])) (by[l.game] || (by[l.game] = [])).push(l);
      lastLinksByGame = by;
      renderGameBlocksShell();
    } catch (e) { toast(errMsg(e), 'err'); }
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

  App.registerView('downloads', { load: () => { mount(); return loadLinks(); } });
})();
