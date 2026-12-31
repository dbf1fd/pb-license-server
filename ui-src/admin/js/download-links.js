/* Shared download-link editor — catalog SSOT owns create/edit; downloads page is audit-only */
(() => {
  'use strict';
  const { $, esc, ico, toast } = UI;
  const { api, errMsg, state, GAMES, GAME_KEYS, PLATFORMS, gameBadge, gameMeta } = App;

  let lastLinksByGame = {};
  let loadedAt = 0;

  function srcBadge(l) {
    if (String(l.kind || 'url') === 'text') return '<span class="badge accent">Copy</span>';
    const u = String(l.url || '');
    if (/^r2:\/\//i.test(u)) return '<span class="badge ok">R2 Direct</span>';
    if (/drive\.google\.com/i.test(u)) return '<span class="badge warn" title="Google Drive มีโควต้าโหลด 24 ชม.">GDrive</span>';
    if (/t\.me|telegram/i.test(u)) return '<span class="badge info">Telegram</span>';
    return '<span class="badge">URL</span>';
  }

  function platOpts(cur) {
    return `<option value="">อัตโนมัติ (ตามชื่อ)</option>` + PLATFORMS.map((p) => `<option value="${p.key}"${String(cur || '').toLowerCase() === p.key ? ' selected' : ''}>${esc(p.label)}</option>`).join('');
  }

  function rowHtml(l) {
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
        <select class="dl-pl">${platOpts(l.platform)}</select>
        <button type="button" class="btn danger icon-only xs" data-rm-dl="1" title="ลบ">${ico('trash', 'sm')}</button>
      </div>`;
  }

  function renderRows(box, links) {
    if (!box) return;
    const list = links && links.length ? links : [{ kind: 'url', label: '', url: '', platform: '' }];
    box.innerHTML = list.map(rowHtml).join('');
  }

  function collectRows(box, keepEmpty = false) {
    return [...(box?.querySelectorAll('.dl-row') || [])]
      .map((r) => ({
        kind: r.querySelector('.dl-kind')?.value === 'text' ? 'text' : 'url',
        label: r.querySelector('.dl-lbl')?.value.trim() || '',
        url: r.querySelector('.dl-url')?.value.trim() || '',
        platform: r.querySelector('.dl-pl')?.value || ''
      }))
      .filter((x) => keepEmpty || x.url);
  }

  function linksOf(game) {
    return (lastLinksByGame[game] || []).slice();
  }

  function countOf(game) {
    return (lastLinksByGame[game] || []).filter((l) => String(l.url || '').trim()).length;
  }

  async function load(force = false) {
    if (!force && loadedAt && Date.now() - loadedAt < 15000) return lastLinksByGame;
    const data = await api('/api/admin/download-links');
    state.blockedGames = data.blocked_games || [];
    const by = Object.fromEntries(GAME_KEYS.map((g) => [g, []]));
    for (const l of (data.links || [])) (by[l.game] || (by[l.game] = [])).push(l);
    lastLinksByGame = by;
    loadedAt = Date.now();
    return lastLinksByGame;
  }

  async function save(game, links) {
    await api('/api/admin/download-links', { method: 'POST', body: JSON.stringify({ game, links: links || [] }) });
    loadedAt = 0;
    await load(true);
  }

  async function setBlocked(game, blocked) {
    const set = new Set(state.blockedGames || []);
    if (blocked) set.add(game); else set.delete(game);
    const r = await api('/api/admin/download-links/blocked', { method: 'POST', body: JSON.stringify({ blocked_games: [...set] }) });
    state.blockedGames = r.blocked_games || [...set];
    return state.blockedGames;
  }

  function editorHtml(game, opts = {}) {
    const g = String(game || opts.draftKey || '');
    const meta = GAMES[g] || (opts.draft ? { label: opts.draftLabel || 'เกมใหม่', short: opts.draftShort || 'NEW' } : null);
    if (!g || !meta) return '<div class="empty">-- ยังไม่มีเกม --</div>';
    const isBlk = !opts.draft && (state.blockedGames || []).includes(g);
    const rowsId = opts.rowsId || ('dlRows_' + g);
    const badge = GAMES[g] ? gameBadge(g) : '';
    return `
      <div class="dl-group" data-dl-editor="${esc(g)}">
        <div class="row between wrap" style="gap:8px;margin-bottom:8px">
          <div class="row wrap" style="gap:8px">
            ${badge} <strong>${esc(meta.label)}</strong>
            ${opts.hideBlock ? '' : `<label class="chip" style="margin:0;cursor:pointer;padding:2px 9px">
              <input type="checkbox" class="dl-blk-toggle" data-blk-game="${esc(g)}" ${isBlk ? 'checked' : ''} ${opts.draft ? 'disabled' : ''} />
              <span>${opts.draft ? 'งดโหลดตั้งได้หลังบันทึกเกม' : (isBlk ? 'งดดาวน์โหลดเกมนี้อยู่' : 'เปิดให้ดาวน์โหลดปกติ')}</span>
            </label>`}
          </div>
          <div class="row wrap" style="gap:6px">
            <button type="button" class="btn ghost xs" data-add-dl="${esc(g)}">${ico('link', 'sm')} + เพิ่มลิงก์</button>
            <button type="button" class="btn ghost xs" data-add-txt="${esc(g)}">${ico('copy', 'sm')} + เพิ่มข้อความ</button>
            ${opts.hideSave ? '' : `<button type="button" class="btn primary xs" data-save-dl="${esc(g)}">บันทึกลิงก์ ${esc(meta.short)}</button>`}
          </div>
        </div>
        <div class="hint" style="margin-bottom:8px">รองรับ https://, r2://downloads/..., ลิงก์ Telegram และข้อความ Copy · เลือกแพลตฟอร์มให้ตรงกับคีย์ · ลิงก์ชุดนี้โชว์ที่ /get, แผงลูก และ Discord</div>
        <div id="${esc(rowsId)}" class="stack dl-rows" data-dl-rows="${esc(g)}" style="gap:6px"></div>
      </div>`;
  }

  function bind(root, hooks = {}) {
    if (!root || root.dataset.dlBound) return;
    root.dataset.dlBound = '1';
    root.addEventListener('click', async (e) => {
      const add = e.target.closest('[data-add-dl]');
      if (add) {
        const g = add.dataset.addDl;
        const box = root.querySelector(`[data-dl-rows="${CSS.escape(g)}"]`) || $('dlRows_' + g);
        const cur = collectRows(box, true);
        cur.push({ kind: 'url', label: '', url: '', platform: '' });
        renderRows(box, cur);
        return;
      }
      const addTxt = e.target.closest('[data-add-txt]');
      if (addTxt) {
        const g = addTxt.dataset.addTxt;
        const box = root.querySelector(`[data-dl-rows="${CSS.escape(g)}"]`) || $('dlRows_' + g);
        const cur = collectRows(box, true);
        cur.push({ kind: 'text', label: '', url: '', platform: '' });
        renderRows(box, cur);
        return;
      }
      const rm = e.target.closest('[data-rm-dl]');
      if (rm) { rm.closest('.dl-row')?.remove(); return; }
      const sv = e.target.closest('[data-save-dl]');
      if (sv) {
        const g = sv.dataset.saveDl;
        const box = root.querySelector(`[data-dl-rows="${CSS.escape(g)}"]`) || $('dlRows_' + g);
        try {
          await save(g, collectRows(box, false));
          if (hooks.onSaved) hooks.onSaved(g);
          else toast('บันทึกลิงก์ของ ' + gameMeta(g).label + ' แล้ว');
        } catch (err) { toast(errMsg(err), 'err'); }
      }
    });
    root.addEventListener('change', async (e) => {
      const blkCb = e.target.closest('.dl-blk-toggle');
      if (blkCb) {
        const g = blkCb.dataset.blkGame;
        try {
          await setBlocked(g, blkCb.checked);
          if (hooks.onBlocked) hooks.onBlocked(g, blkCb.checked);
          else toast(blkCb.checked ? 'งดดาวน์โหลด ' + gameMeta(g).short + ' แล้ว' : 'เปิดดาวน์โหลด ' + gameMeta(g).short + ' แล้ว');
        } catch (err) { toast(errMsg(err), 'err'); blkCb.checked = !blkCb.checked; }
        return;
      }
      const kSel = e.target.closest('.dl-kind');
      if (!kSel) return;
      const row = kSel.closest('.dl-row');
      const box = row?.parentElement;
      if (!box) return;
      renderRows(box, collectRows(box, true));
    });
  }

  App.DlLinks = {
    srcBadge, renderRows, collectRows, linksOf, countOf, load, save, setBlocked, editorHtml, bind,
    get cache() { return lastLinksByGame; },
  };
})();
