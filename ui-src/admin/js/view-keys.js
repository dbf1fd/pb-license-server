/* View: Keys Workspace (60fps Virtual Table + 1-Click Multi-Platform Create & Inspector Drawers) */
(() => {
  'use strict';
  const { $, esc, short, ico, toDate, fmtTs, remainText, fmtDur, debounceRaf, copyText, toast, modal, drawer, createVirtualTable, fitTableWrap } = UI;
  const { api, errMsg, state, GAMES, GAME_KEYS, PLATFORMS, STATUS_TH, gameMeta, gameBadges, keyGames, gamePlatOf, platText, keyPlatformSummary, customerChip, socialChips, socialBadgeHtml, socialHref, indexKey, ensureKeys, ensureResellers, renderPlatformPills, handlePlatformPillClick, readPlatformPills, onCatalogChange } = App;

  async function lookupSocialPreview(platform, value, previewEl, btnEl) {
    const val = String(value || '').trim();
    if (!val) { if (previewEl) previewEl.innerHTML = ''; return; }
    if (btnEl) { btnEl.disabled = true; btnEl.classList.add('busy'); }
    if (previewEl) previewEl.innerHTML = '<span class="sub">กำลังดึงรูปและชื่อ...</span>';
    try {
      const r = await api('/api/admin/social/lookup', { method: 'POST', body: JSON.stringify({ platform, value: val, force: true }) });
      const p = r.profile || {};
      if (!p.name && !p.avatar) {
        previewEl.innerHTML = `<span class="sub" style="color:var(--warn)">ไม่พบรูป/ชื่อสาธารณะ (โปรไฟล์อาจตั้งส่วนตัวหรือชื่อไม่ตรง)</span>`;
      } else {
        const av = p.avatar
          ? `<img class="cust-avatar" src="${esc(p.avatar)}" alt="" referrerpolicy="no-referrer" style="width:28px;height:28px" onerror="this.style.display='none'" />`
          : `<span class="cust-avatar fallback" style="width:28px;height:28px">${esc((p.name || '?').slice(0, 1).toUpperCase())}</span>`;
        previewEl.innerHTML = `<div class="row" style="gap:8px;padding:6px 8px;margin-top:4px;border:1px solid var(--border);border-radius:var(--r-sm);background:var(--surface-2)">${av}<div style="min-width:0"><div style="font-weight:700;font-size:12px" class="truncate">${esc(p.name || p.username || val)}</div><div class="sub mono truncate">${esc(p.username || p.id || '')}</div></div></div>`;
      }
    } catch (e) {
      if (previewEl) previewEl.innerHTML = `<span class="sub" style="color:var(--crit)">ดึงไม่สำเร็จ: ${esc(errMsg(e))}</span>`;
    } finally {
      if (btnEl) { btnEl.disabled = false; btnEl.classList.remove('busy'); }
    }
  }

  let mounted = false;
  let vtable = null;
  let filtered = [];
  const selected = new Set();

  function parseDuration(raw) {
    const s = String(raw || '').trim().toLowerCase();
    if (!s) return null;
    const sign = s.startsWith('-') ? -1 : 1;
    const body = (s.startsWith('-') || s.startsWith('+')) ? s.slice(1).trim() : s;
    let days = 0, hours = 0;
    if (body.endsWith('h')) hours = Number(body.slice(0, -1));
    else if (body.endsWith('d')) days = Number(body.slice(0, -1));
    else days = Number(body);
    if ((!days && !hours) || days < 0 || hours < 0 || !Number.isFinite(days) || !Number.isFinite(hours)) return null;
    return { days: sign * days, hours: sign * hours };
  }

  function keyStatusInfo(k) {
    const isBanned = k.status === 'revoked';
    const isFrozen = Number(k.frozen) === 1;
    const exp = toDate(k.expires_at);
    const isExpired = !isBanned && !isFrozen && exp && exp.getTime() <= Date.now();
    const cls = isBanned ? 'crit' : (isFrozen || isExpired) ? 'warn' : (k.status === 'active' ? 'ok' : 'info');
    const txt = isBanned ? 'ถูกแบน' : isFrozen ? 'ถูกระงับ' : isExpired ? 'หมดอายุ' : (STATUS_TH[k.status] || k.status);
    return { isBanned, isFrozen, isExpired, cls, txt };
  }

  function renderRow(k) {
    const st = keyStatusInfo(k);
    const bSec = Number(k.bonus_seconds || 0);
    const bonus = (!k.activated_at && bSec !== 0)
      ? ` <span class="badge ${bSec > 0 ? 'ok' : 'warn'}">${bSec > 0 ? '+' : '-'}${Math.abs(bSec) >= 86400 && Math.abs(bSec) % 86400 === 0 ? (Math.abs(bSec) / 86400) + 'd' : Math.round(Math.abs(bSec) / 3600) + 'h'}</span>`
      : '';
    const socials = socialChips(k);
    const checked = selected.has(k.key_code) ? 'checked' : '';
    const shop = k.reseller_name || k.reseller_id ? ' · ' + esc(k.reseller_name || k.reseller_id) : '';
    return `<tr data-row-key="${esc(k.key_code)}">
      <td style="width:34px"><input type="checkbox" class="key-sel" data-key="${esc(k.key_code)}" ${checked} aria-label="เลือก ${esc(k.key_code)}" /></td>
      <td>
        <div class="k-line">
          <span class="key-copy-pill" data-copy-key="${esc(k.key_code)}" title="คลิกเพื่อคัดลอกคีย์">${esc(k.key_code)} ${ico('copy', 'sm')}</span>
          <span class="sub" title="${esc((k.created_at ? fmtTs(k.created_at) : '') + shop)}">${k.created_at ? fmtTs(k.created_at) : ''}${shop}</span>
        </div>
      </td>
      <td>
        <div class="k-line">${gameBadges(k)}<span class="sub">${esc(keyPlatformSummary(k))}</span></div>
      </td>
      <td class="mono">${esc(k.plan)}${bonus}</td>
      <td>
        <div class="k-line">
          <span class="badge ${st.cls}"><i class="pill-dot"></i>${esc(st.txt)}</span>
          ${st.isBanned && k.ban_reason ? `<span class="sub" style="color:var(--crit)" title="${esc(k.ban_reason)}">${short(k.ban_reason, 16)}</span>` : ''}
        </div>
      </td>
      <td class="mono sub" title="${esc(k.hwid || '')}">${short(k.hwid, 13)}${Number(k.hwid_lock) === 0 ? ' <span style="color:var(--warn)">ไม่ล็อก</span>' : ''}</td>
      <td class="sub" ${st.isExpired ? 'style="color:var(--crit);font-weight:600"' : ''} title="${esc((k.expires_at ? fmtTs(k.expires_at) : '') + ' · ' + (k.expires_at ? remainText(k.expires_at) : (k.plan === 'lifetime' ? 'ถาวร' : 'ยังไม่เริ่ม')))}">${esc(k.expires_at ? remainText(k.expires_at) : (k.plan === 'lifetime' ? 'ถาวร' : 'ยังไม่เริ่ม'))}</td>
      <td>
        <div class="k-line">
          <span class="truncate" title="${esc(k.note || '')}">${esc(k.note || '-')}</span>
          ${k.discord_id ? customerChip(k) : ''}
          ${socials}
        </div>
      </td>
      <td class="sticky-col">
        <div class="keys-actions">
          <button type="button" class="btn ghost xs" data-kact="copy" data-key="${esc(k.key_code)}" title="คัดลอกคีย์">${ico('copy', 'sm')} คัดลอก</button>
          <button type="button" class="btn ghost xs" data-kact="extend" data-key="${esc(k.key_code)}" title="ปรับเวลา (+/-)">${ico('clock', 'sm')}</button>
          <button type="button" class="btn primary xs" data-kact="manage" data-key="${esc(k.key_code)}" title="จัดการคีย์">${ico('sliders', 'sm')} จัดการ</button>
        </div>
      </td>
    </tr>`;
  }

  function syncGameFilter() {
    const sel = $('keyGame');
    if (!sel) return;
    const prev = sel.value || 'all';
    sel.innerHTML = '<option value="all">ทุกเกม</option>' + GAME_KEYS.map((g) => `<option value="${esc(g)}">${esc(GAMES[g].label)}</option>`).join('');
    if ([...sel.options].some((o) => o.value === prev)) sel.value = prev;
  }
  onCatalogChange(() => { if (mounted) { syncGameFilter(); applyFilter(false); } });

  function mount() {
    if (mounted) return;
    mounted = true;
    $('view-keys').classList.add('keys-workspace');
    $('view-keys').innerHTML = `
      <div class="keys-kpis">
        <span class="keys-kpi">ทั้งหมด <b id="kstTotal">0</b></span>
        <span class="keys-kpi ok">ใช้งาน <b id="kstActive">0</b></span>
        <span class="keys-kpi accent">ยังไม่ใช้ <b id="kstUnused">0</b></span>
        <span class="keys-kpi crit">แบน / ระงับ <b id="kstRevoked">0</b></span>
      </div>

      <div class="card keys-card">
        <div class="keys-bar">
          <div class="row wrap" style="flex:1;min-width:240px;gap:6px">
            <input id="keySearch" placeholder="ค้นหาคีย์ / หมายเหตุ / HWID / IP / Discord / TikTok / FB / ร้าน..." style="flex:1;min-width:210px;max-width:360px" />
            <select id="keyStatus">
              <option value="all">ทุกสถานะ</option>
              <option value="active">กำลังใช้งาน</option>
              <option value="unused">ยังไม่ถูกใช้</option>
              <option value="frozen">ถูกระงับ</option>
              <option value="revoked">ถูกแบน</option>
            </select>
            <select id="keyGame"></select>
            <span id="keyMatchCnt" class="sub mono" style="margin-left:4px"></span>
          </div>
          <div class="row wrap" style="gap:6px">
            <button id="btnBulkFilterExtend" class="btn xs" type="button">${ico('clock', 'sm')} ปรับเวลาตามเงื่อนไข (+/-)</button>
            <button id="btnSyncRoles" class="btn ghost xs" type="button" title="ซิงค์ยศเกม Discord">${ico('rotate', 'sm')} ซิงค์ยศเกม</button>
            <button id="btnOpenCreate" class="btn primary xs" type="button">${ico('plus', 'sm')} สร้างคีย์</button>
          </div>
        </div>

        <div id="bulkBar" class="bulk-strip hidden">
          <strong id="bulkCnt" style="font-size:12px">เลือก 0 คีย์</strong>
          <button id="btnBulkExt" class="btn primary xs" type="button">${ico('clock', 'sm')} ปรับเวลาที่เลือก (+/-)</button>
          <select id="bulkResellerSel" style="min-height:26px;padding:2px 8px;font-size:12px"><option value="">-- ย้ายไปแผงลูก --</option></select>
          <button id="btnBulkMove" class="btn xs" type="button">${ico('store', 'sm')} ย้าย</button>
          <button id="btnBulkClear" class="btn ghost xs" type="button">ล้างที่เลือก</button>
        </div>

        <div id="keysWrap" class="vtable-wrap">
          <table class="data keys-table" style="min-width:980px">
            <thead>
              <tr>
                <th style="width:34px"><input type="checkbox" id="keysSelAll" aria-label="เลือกทั้งหมดที่แสดง" /></th>
                <th>คีย์</th><th>เกม & แพลตฟอร์ม</th><th>แพ็กเกจ</th><th>สถานะ</th><th>HWID</th><th>เหลือเวลา</th><th>หมายเหตุ / ลูกค้า</th><th class="sticky-col">จัดการ</th>
              </tr>
            </thead>
            <tbody id="keysBody"></tbody>
          </table>
        </div>
      </div>
    `;
    syncGameFilter();

    vtable = createVirtualTable({
      wrap: $('keysWrap'),
      tbody: $('keysBody'),
      colCount: 9,
      rowHeight: 40,
      overscan: 10,
      renderRow,
      emptyHtml: '<tr><td colspan="9" class="empty">-- ไม่พบรายการคีย์ --</td></tr>'
    });
    const fitKeys = () => { fitTableWrap($('keysWrap')); vtable.refresh(); };
    window.addEventListener('resize', fitKeys, { passive: true });
    requestAnimationFrame(fitKeys);

    const onFilter = debounceRaf(() => applyFilter(true), 50);
    $('keySearch').addEventListener('input', onFilter);
    $('keyStatus').addEventListener('change', () => applyFilter(true));
    $('keyGame').addEventListener('change', () => applyFilter(true));
    $('btnOpenCreate').onclick = openCreateDrawer;
    $('btnBulkFilterExtend').onclick = openFilterExtendModal;
    $('btnSyncRoles').onclick = syncGameRoles;
    $('btnBulkExt').onclick = runBulkExtend;
    $('btnBulkMove').onclick = runBulkAssign;
    $('btnBulkClear').onclick = () => { selected.clear(); syncBulkBar(); vtable.refresh(); };
    $('keysSelAll').onchange = (e) => {
      const on = !!e.target.checked;
      for (const k of filtered) { if (on) selected.add(k.key_code); else selected.delete(k.key_code); }
      syncBulkBar();
      vtable.refresh();
    };
    $('keysBody').addEventListener('change', (e) => {
      const cb = e.target.closest('.key-sel');
      if (!cb) return;
      if (cb.checked) selected.add(cb.dataset.key); else selected.delete(cb.dataset.key);
      syncBulkBar();
    });
    $('keysBody').addEventListener('click', (e) => {
      const ck = e.target.closest('[data-copy-key]');
      if (ck) {
        copyText(ck.dataset.copyKey, 'คัดลอกคีย์แล้ว: ' + ck.dataset.copyKey);
        ck.classList.add('copied');
        setTimeout(() => ck.classList.remove('copied'), 700);
        return;
      }
      const b = e.target.closest('button[data-kact]');
      if (!b) return;
      const code = b.dataset.key;
      if (b.dataset.kact === 'copy') copyText(code, 'คัดลอกคีย์แล้ว: ' + code);
      else if (b.dataset.kact === 'extend') openExtendModal(code);
      else if (b.dataset.kact === 'manage') openKeyDrawer(code);
    });
  }

  function updateStats() {
    const all = state.keys;
    if ($('kstTotal')) $('kstTotal').textContent = all.length.toLocaleString('th-TH');
    if ($('kstActive')) $('kstActive').textContent = all.filter((k) => k.status === 'active').length.toLocaleString('th-TH');
    if ($('kstUnused')) $('kstUnused').textContent = all.filter((k) => k.status === 'unused').length.toLocaleString('th-TH');
    if ($('kstRevoked')) $('kstRevoked').textContent = all.filter((k) => k.status === 'revoked' || Number(k.frozen) === 1).length.toLocaleString('th-TH');
    if ($('cntKeys')) $('cntKeys').textContent = all.length || '';
  }

  function syncBulkBar() {
    const n = selected.size;
    if ($('bulkBar')) $('bulkBar').classList.toggle('hidden', n === 0);
    if ($('bulkCnt')) $('bulkCnt').textContent = `เลือก ${n} คีย์`;
    const sa = $('keysSelAll');
    if (sa) {
      const allSel = filtered.length > 0 && filtered.every((k) => selected.has(k.key_code));
      const someSel = filtered.some((k) => selected.has(k.key_code));
      sa.checked = allSel;
      sa.indeterminate = someSel && !allSel;
    }
  }

  function applyFilter(resetScroll = false) {
    updateStats();
    const q = ($('keySearch')?.value || '').trim().toLowerCase();
    const st = $('keyStatus')?.value || 'all';
    const gm = $('keyGame')?.value || 'all';
    filtered = state.keys.filter((k) => {
      if (st === 'frozen') { if (Number(k.frozen) !== 1) return false; }
      else if (st !== 'all' && k.status !== st) return false;
      if (gm !== 'all' && !keyGames(k).includes(gm)) return false;
      if (!q) return true;
      return (k._q || '').includes(q);
    });
    if ($('keyMatchCnt')) $('keyMatchCnt').textContent = `${filtered.length.toLocaleString('th-TH')} / ${state.keys.length.toLocaleString('th-TH')}`;
    vtable?.setItems(filtered, resetScroll);
    syncBulkBar();
  }

  function fillResellerSelect() {
    const sel = $('bulkResellerSel');
    if (!sel) return;
    const prev = sel.value;
    sel.innerHTML = '<option value="">-- เลือกแผงลูก --</option>' +
      state.resellers.map((r) => `<option value="${esc(r.discord_id)}">${esc(r.name || 'ร้าน')} (${esc(r.discord_username ? '@' + r.discord_username : r.discord_id)})</option>`).join('') +
      '<option value="__mother__">— เอาออกจากแผงลูก (แผงแม่) —</option>';
    if ([...sel.options].some((o) => o.value === prev)) sel.value = prev;
  }

  function patchKey(code, updater) {
    const idx = state.keys.findIndex((k) => k.key_code === code);
    if (idx < 0) return;
    if (updater === null) { state.keys.splice(idx, 1); selected.delete(code); }
    else { Object.assign(state.keys[idx], updater); indexKey(state.keys[idx]); }
    if (mounted) applyFilter(false);
  }

  /* ---------- Create Key Drawer with 1-Click Smart Platform Pills ---------- */
  function openCreateDrawer() {
    const gpRows = GAME_KEYS.map((g, idx) => {
      const m = GAMES[g];
      const on = idx === 0;
      return `<div class="gp-row" data-game="${esc(g)}">
        <label class="gp-game"><input type="checkbox" class="gp-on" value="${esc(g)}" ${on ? 'checked' : ''} /> ${esc(m.label)} <span class="muted">(${esc(m.short)})</span></label>
        <div class="gp-plats">${renderPlatformPills('', m.platforms, !on)}</div>
      </div>`;
    }).join('');

    drawer.open({
      wide: true,
      title: 'สร้างคีย์ใหม่',
      sub: 'คลิกเลือกเกม & แพลตฟอร์มได้ในคลิกเดียว (เลือกหลายแพลตฟอร์มพร้อมกันได้)',
      body: `
        <div class="stack" style="gap:12px">
          <div class="field">
            <div class="row between">
              <span>เกม & แพลตฟอร์มที่ผูกกับคีย์</span>
              <div class="row" style="gap:4px">
                <button type="button" class="btn ghost xs" id="__crAllGames">เลือกทุกเกม</button>
                <button type="button" class="btn ghost xs" id="__crClearGames">ล้าง</button>
              </div>
            </div>
            <div class="gp-list" id="__crGp">${gpRows}</div>
            <span class="sub">กดปุ่มแพลตฟอร์ม เช่น <b>PC</b> เพื่อเลือกเฉพาะ PC ทันที หรือกดเพิ่ม <b>APK</b> เพื่อเลือกหลายแพลตฟอร์มพร้อมกัน</span>
          </div>
          <div class="two-col">
            <label class="field"><span>แพ็กเกจ</span>
              <select id="__crPlan">
                <option value="1d">1 วัน</option>
                <option value="3d">3 วัน</option>
                <option value="7d" selected>7 วัน</option>
                <option value="14d">14 วัน</option>
                <option value="30d">30 วัน</option>
                <option value="lifetime">ถาวร (Lifetime)</option>
                <option value="custom">กำหนดเอง...</option>
              </select>
            </label>
            <label class="field"><span>จำนวนคีย์</span><input id="__crCount" type="number" min="1" max="500" value="1" /></label>
          </div>
          <div id="__crCustomRow" class="two-col hidden">
            <label class="field"><span>ชั่วโมง</span><input id="__crH" type="number" min="0" max="87600" value="0" /></label>
            <label class="field"><span>นาที</span><input id="__crM" type="number" min="0" max="59" value="0" /></label>
          </div>
          <div class="two-col">
            <label class="field"><span>คีย์กำหนดเอง (เว้นว่าง = สุ่ม)</span><input id="__crKey" class="mono" placeholder="VIP-2026" /></label>
            <div class="field">
              <span>Discord ID ผู้ซื้อ (ซิงก์ยศเกมให้อัตโนมัติ)</span>
              <div class="row" style="gap:4px"><input id="__crDid" class="mono" style="flex:1" placeholder="123456789012345678" /><button type="button" class="btn ghost xs" id="__crDidLook">ดึงรูป</button></div>
              <div id="__crDidPrev"></div>
            </div>
          </div>
          <div class="two-col">
            <div class="field">
              <span>TikTok ลูกค้า (@ชื่อ หรือ ลิงก์)</span>
              <div class="row" style="gap:4px"><input id="__crTiktok" style="flex:1" placeholder="@username หรือ https://tiktok.com/@..." /><button type="button" class="btn ghost xs" id="__crTtLook">ดึงรูป</button></div>
              <div id="__crTtPrev"></div>
            </div>
            <div class="field">
              <span>Facebook ลูกค้า (ชื่อ หรือ ลิงก์)</span>
              <div class="row" style="gap:4px"><input id="__crFb" style="flex:1" placeholder="ชื่อเฟซ หรือ https://facebook.com/..." /><button type="button" class="btn ghost xs" id="__crFbLook">ดึงรูป</button></div>
              <div id="__crFbPrev"></div>
            </div>
          </div>
          <label class="field"><span>หมายเหตุ</span><input id="__crNote" placeholder="ชื่อลูกค้า / ช่องทางขาย" /></label>
          <label class="row" style="cursor:pointer"><input type="checkbox" id="__crLock" checked /> <span>ล็อก HWID กับเครื่องแรก</span></label>
          <div id="__crOutWrap" class="hidden">
            <div class="row between" style="margin-bottom:6px"><strong style="font-size:12px">ผลลัพธ์คีย์ที่สร้าง</strong><button type="button" class="btn xs" id="__crCopy">${ico('copy', 'sm')} คัดลอกทั้งหมด</button></div>
            <pre id="__crOut" class="code-box"></pre>
          </div>
        </div>`,
      foot: `<button type="button" class="btn ghost" data-dclose="1">ปิด</button><button type="button" class="btn primary" id="__crSubmit">${ico('plus', 'sm')} สร้างคีย์</button>`,
      onMount: ({ body, foot }) => {
        const plan = body.querySelector('#__crPlan');
        const customRow = body.querySelector('#__crCustomRow');
        const gpBox = body.querySelector('#__crGp');
        plan.onchange = () => customRow.classList.toggle('hidden', plan.value !== 'custom');

        const setRowEnabled = (row, on) => {
          row.querySelector('.gp-on').checked = on;
          row.querySelectorAll('.plat-pill-btn').forEach((b) => { b.disabled = !on; });
        };
        body.querySelector('#__crAllGames').onclick = () => gpBox.querySelectorAll('.gp-row').forEach((r) => setRowEnabled(r, true));
        body.querySelector('#__crClearGames').onclick = () => gpBox.querySelectorAll('.gp-row').forEach((r) => setRowEnabled(r, false));

        gpBox.addEventListener('change', (e) => {
          const on = e.target.closest('.gp-on');
          if (on) setRowEnabled(on.closest('.gp-row'), on.checked);
        });
        gpBox.addEventListener('click', (e) => {
          const pb = e.target.closest('.plat-pill-btn');
          if (!pb) return;
          const row = pb.closest('.gp-row');
          if (!row.querySelector('.gp-on').checked) setRowEnabled(row, true);
          handlePlatformPillClick(pb, row.querySelector('.gp-plats'));
        });

        body.querySelector('#__crCopy').onclick = () => copyText(body.querySelector('#__crOut').textContent, 'คัดลอกคีย์ทั้งหมดแล้ว');
        const wireCreateLook = (plat, inId, btnId, prevId) => {
          const inp = body.querySelector(inId), btnL = body.querySelector(btnId), prev = body.querySelector(prevId);
          btnL.onclick = () => lookupSocialPreview(plat, inp.value, prev, btnL);
          inp.addEventListener('blur', () => { if (inp.value.trim()) lookupSocialPreview(plat, inp.value, prev, btnL); else prev.innerHTML = ''; });
        };
        wireCreateLook('discord', '#__crDid', '#__crDidLook', '#__crDidPrev');
        wireCreateLook('tiktok', '#__crTiktok', '#__crTtLook', '#__crTtPrev');
        wireCreateLook('facebook', '#__crFb', '#__crFbLook', '#__crFbPrev');
        const btn = foot.querySelector('#__crSubmit');
        btn.onclick = async () => {
          const isCustom = plan.value === 'custom';
          const durSec = isCustom ? Number(body.querySelector('#__crH').value || 0) * 3600 + Number(body.querySelector('#__crM').value || 0) * 60 : 0;
          if (isCustom && durSec < 60) { toast('กำหนดเวลาขั้นต่ำ 1 นาที', 'err'); return; }
          const picked = [], gpMap = {};
          for (const row of gpBox.querySelectorAll('.gp-row')) {
            if (!row.querySelector('.gp-on').checked) continue;
            const g = row.dataset.game;
            picked.push(g);
            gpMap[g] = readPlatformPills(row.querySelector('.gp-plats'));
          }
          if (!picked.length) { toast('เลือกเกมอย่างน้อย 1 เกม', 'err'); return; }
          const gamesStr = picked.length === GAME_KEYS.length ? '*' : picked.join(',');
          const uniqPlats = [...new Set(Object.values(gpMap))];
          const singlePlat = uniqPlats.length === 1 ? uniqPlats[0] : '';
          btn.disabled = true; btn.classList.add('busy');
          try {
            const data = await api('/api/admin/keys/generate', {
              method: 'POST',
              body: JSON.stringify({
                plan: isCustom ? '7d' : plan.value,
                duration_seconds: durSec,
                game: picked[0],
                games: gamesStr,
                hwid_lock: body.querySelector('#__crLock').checked ? 1 : 0,
                count: Number(body.querySelector('#__crCount').value || 1),
                custom_key: body.querySelector('#__crKey').value.trim(),
                note: body.querySelector('#__crNote').value.trim(),
                platform: singlePlat,
                game_platforms: gpMap,
                discord_id: body.querySelector('#__crDid').value.trim(),
                tiktok_id: body.querySelector('#__crTiktok').value.trim(),
                facebook_id: body.querySelector('#__crFb').value.trim(),
              })
            });
            const list = data.keys || [];
            const detMap = Object.fromEntries((data.key_details || []).map((d) => [d.key_code, d.hwid_reset_code || '']));
            body.querySelector('#__crKey').value = '';
            body.querySelector('#__crDid').value = '';
            body.querySelector('#__crTiktok').value = '';
            body.querySelector('#__crFb').value = '';
            const gpSummary = picked.map((g) => `${gameMeta(g).short}:${App.platShort(gpMap[g])}`).join(' · ');
            const lines = list.map((k) => detMap[k] ? `${k}  |  Reset HWID: ${detMap[k]}` : k);
            body.querySelector('#__crOut').textContent = `# ${gpSummary} · ${isCustom ? fmtDur(durSec) : plan.value} · ${list.length} คีย์\n` + lines.join('\n');
            body.querySelector('#__crOutWrap').classList.remove('hidden');
            toast(`สร้างคีย์สำเร็จ ${list.length} คีย์`);
            await ensureKeys(true);
            if (mounted) applyFilter(false);
          } catch (e) {
            toast('สร้างไม่สำเร็จ: ' + errMsg(e), 'err');
          } finally { btn.disabled = false; btn.classList.remove('busy'); }
        };
      }
    });
  }

  /* ---------- Key Inspector / Action Drawer ---------- */
  function openKeyDrawer(code) {
    const k = state.keys.find((x) => x.key_code === code);
    if (!k) { toast('ไม่พบคีย์นี้', 'err'); return; }
    const st = keyStatusInfo(k);
    const locked = Number(k.hwid_lock) !== 0;

    drawer.open({
      title: 'จัดการคีย์', sub: k.key_code,
      body: `
        <div class="key-detail-box">
          <div class="row between" style="margin-bottom:8px">
            <span class="badge ${st.cls}">${esc(st.txt)}</span>
            <span class="mono" style="font-weight:700">${esc(k.plan || '-')}</span>
          </div>
          <div class="kv-row"><span class="kv-k">เกม</span><span class="kv-v">${gameBadges(k)}</span></div>
          <div class="kv-row"><span class="kv-k">แพลตฟอร์ม</span><span class="kv-v">${esc(keyPlatformSummary(k))}</span></div>
          <div class="kv-row"><span class="kv-k">หมดอายุ</span><span class="kv-v mono">${fmtTs(k.expires_at)} (${remainText(k.expires_at)})</span></div>
          <div class="kv-row"><span class="kv-k">HWID (${locked ? 'ล็อก' : 'ไม่ล็อก'})</span><span class="kv-v mono">${esc(k.hwid || 'ยังไม่ผูก')}</span></div>
          <div class="kv-row"><span class="kv-k">รหัสรีเซ็ต HWID</span><span class="kv-v mono">${k.hwid_reset_code ? `<b>${esc(k.hwid_reset_code)}</b> <button type="button" class="btn ghost xs" data-da="copyreset" style="margin-left:6px">คัดลอก</button>` : '-'}</span></div>
          <div class="kv-row"><span class="kv-k">IP ล่าสุด</span><span class="kv-v mono">${esc(k.last_ip || '-')}${k.last_seen ? ' · ' + fmtTs(k.last_seen) : ''}</span></div>
          <div class="kv-row"><span class="kv-k">หมายเหตุ</span><span class="kv-v">${esc(k.note || '-')}</span></div>
          <div class="kv-row"><span class="kv-k">ลูกค้า Discord</span><span class="kv-v">${k.discord_id ? customerChip(k) : '-'}</span></div>
          <div class="kv-row"><span class="kv-k">TikTok</span><span class="kv-v">${k.tiktok_id ? socialBadgeHtml('tiktok', k.tiktok_id, k.tiktok_name, k.tiktok_avatar) : '-'}</span></div>
          <div class="kv-row"><span class="kv-k">Facebook</span><span class="kv-v">${k.facebook_id ? socialBadgeHtml('facebook', k.facebook_id, k.facebook_name, k.facebook_avatar) : '-'}</span></div>
          ${k.reseller_name || k.reseller_id ? `<div class="kv-row"><span class="kv-k">แผงลูก</span><span class="kv-v">🏪 ${esc(k.reseller_name || k.reseller_id)}</span></div>` : ''}
          ${st.isBanned && k.ban_reason ? `<div class="kv-row"><span class="kv-k" style="color:var(--crit)">เหตุผลแบน</span><span class="kv-v" style="color:var(--crit)">${esc(k.ban_reason)}</span></div>` : ''}
        </div>
        <div class="action-section-title">การจัดการทั่วไป</div>
        <div class="action-grid">
          <button type="button" class="btn" data-da="copy">${ico('copy', 'sm')} คัดลอกคีย์</button>
          <button type="button" class="btn primary" data-da="extend">${ico('clock', 'sm')} ปรับเวลา (+/-)</button>
          <button type="button" class="btn" data-da="games">${ico('gamepad', 'sm')} เกม & แพลตฟอร์ม</button>
          <button type="button" class="btn" data-da="note">${ico('note', 'sm')} แก้หมายเหตุ</button>
          <button type="button" class="btn" data-da="owner">${ico('user', 'sm')} ช่องทางลูกค้า (DC/TT/FB)</button>
          <button type="button" class="btn" data-da="resethwid">${ico('rotate', 'sm')} รีเซ็ต HWID</button>
          <button type="button" class="btn ${locked ? 'warn' : 'ok'}" data-da="${locked ? 'hwidunlock' : 'hwidlock'}">${ico(locked ? 'unlock' : 'lock', 'sm')} ${locked ? 'ปลดล็อก HWID' : 'ล็อก HWID กลับ'}</button>
        </div>
        <div class="action-section-title" style="color:var(--crit)">การควบคุม / พื้นที่อันตราย</div>
        <div class="action-grid">
          ${st.isBanned
            ? `<button type="button" class="btn ok" data-da="unban">${ico('play', 'sm')} ปลดแบน</button>`
            : st.isFrozen
              ? `<button type="button" class="btn ok" data-da="unfreeze">${ico('play', 'sm')} ปลดระงับ</button>`
              : `<button type="button" class="btn warn" data-da="freeze">${ico('pause', 'sm')} ระงับชั่วคราว</button>`}
          ${st.isBanned ? '' : `<button type="button" class="btn danger" data-da="ban">${ico('ban', 'sm')} แบนคีย์</button>`}
          <button type="button" class="btn danger" data-da="delete">${ico('trash', 'sm')} ลบคีย์ถาวร</button>
        </div>`,
      foot: '<button type="button" class="btn ghost" data-dclose="1">ปิด</button>',
      onMount: ({ body }) => { body.addEventListener('click', (e) => { const b = e.target.closest('button[data-da]'); if (b) runKeyAction(b.dataset.da, code); }); }
    });
  }

  async function openExtendModal(code) {
    const raw = await modal.prompt({
      title: 'ปรับเวลาคีย์ ' + code, label: 'ใส่ค่า + เพื่อเพิ่ม หรือ - เพื่อลดเวลา (เช่น 3h, 7d, -3h, -1d, -7d)', value: '1d',
      chips: [
        { label: '-7 วัน', value: '-7d' }, { label: '-1 วัน', value: '-1d' }, { label: '-3 ชม.', value: '-3h' },
        { label: '+3 ชม.', value: '3h' }, { label: '+1 วัน', value: '1d' }, { label: '+7 วัน', value: '7d' }, { label: '+30 วัน', value: '30d' }
      ],
      okText: 'ยืนยันปรับเวลา'
    });
    if (!raw) return;
    const dur = parseDuration(raw);
    if (!dur) { toast('รูปแบบไม่ถูกต้อง (เช่น 3h, 1d, -3h, -1d)', 'err'); return; }
    try {
      const r = await api('/api/admin/keys/extend', { method: 'POST', body: JSON.stringify({ key: code, days: dur.days, hours: dur.hours }) });
      await ensureKeys(true);
      if (mounted) applyFilter(false);
      if (drawer.isOpen()) openKeyDrawer(code);
      const isReduce = (dur.days * 24 + dur.hours) < 0;
      toast(`${isReduce ? 'ลดเวลา' : 'เพิ่มเวลา'} ${code} แล้ว${r.notified ? ' · แจ้ง DM แล้ว' : ''}`);
    } catch (e) { toast('ปรับเวลาไม่สำเร็จ: ' + errMsg(e), 'err'); }
  }

  function openOwnerModal(code) {
    const k = state.keys.find((x) => x.key_code === code);
    if (!k) return;
    modal.open({
      title: 'ผูกช่องทางลูกค้า · ' + code,
      body: `<div class="stack" style="gap:10px">
        <div class="field">
          <span>Discord ID (ซิงก์ยศเกมให้อัตโนมัติ)</span>
          <div class="row" style="gap:4px"><input id="__owDid" class="mono" style="flex:1" value="${esc(k.discord_id || '')}" placeholder="123456789012345678" /><button type="button" class="btn ghost xs" id="__owDidLook">ดึงรูป/ชื่อ</button></div>
          <div id="__owDidPrev">${k.discord_id ? customerChip(k) : ''}</div>
        </div>
        <div class="field">
          <span>TikTok (@ชื่อ หรือ ลิงก์โปรไฟล์)</span>
          <div class="row" style="gap:4px"><input id="__owTt" style="flex:1" value="${esc(k.tiktok_id || '')}" placeholder="@username หรือ https://tiktok.com/@..." /><button type="button" class="btn ghost xs" id="__owTtLook">ดึงรูป/ชื่อ</button></div>
          <div id="__owTtPrev">${k.tiktok_id ? socialBadgeHtml('tiktok', k.tiktok_id, k.tiktok_name, k.tiktok_avatar) : ''}</div>
        </div>
        <div class="field">
          <span>Facebook (ชื่อ หรือ ลิงก์โปรไฟล์)</span>
          <div class="row" style="gap:4px"><input id="__owFb" style="flex:1" value="${esc(k.facebook_id || '')}" placeholder="ชื่อเฟซ หรือ https://facebook.com/..." /><button type="button" class="btn ghost xs" id="__owFbLook">ดึงรูป/ชื่อ</button></div>
          <div id="__owFbPrev">${k.facebook_id ? socialBadgeHtml('facebook', k.facebook_id, k.facebook_name, k.facebook_avatar) : ''}</div>
        </div>
        <div class="sub">เว้นว่างช่องใดเพื่อยกเลิกการผูกช่องนั้น · ค้นหาได้ทั้งชื่อและไอดีจากหน้าจัดการคีย์</div>
      </div>`,
      foot: '<button type="button" class="btn ghost" data-mclose="1">ยกเลิก</button><button type="button" class="btn primary" id="__owSave">บันทึกช่องทางลูกค้า</button>',
      onMount: ({ body, foot, close }) => {
        const wireLook = (plat, inId, btnId, prevId) => {
          const inp = body.querySelector(inId), btnL = body.querySelector(btnId), prev = body.querySelector(prevId);
          btnL.onclick = () => lookupSocialPreview(plat, inp.value, prev, btnL);
          inp.addEventListener('blur', () => { if (inp.value.trim()) lookupSocialPreview(plat, inp.value, prev, btnL); else prev.innerHTML = ''; });
        };
        wireLook('discord', '#__owDid', '#__owDidLook', '#__owDidPrev');
        wireLook('tiktok', '#__owTt', '#__owTtLook', '#__owTtPrev');
        wireLook('facebook', '#__owFb', '#__owFbLook', '#__owFbPrev');
        foot.querySelector('#__owSave').onclick = async () => {
          const btn = foot.querySelector('#__owSave');
          btn.disabled = true; btn.classList.add('busy');
          try {
            const r = await api('/api/admin/keys/owner', {
              method: 'POST',
              body: JSON.stringify({
                key: code,
                discord_id: body.querySelector('#__owDid').value.trim(),
                tiktok_id: body.querySelector('#__owTt').value.trim(),
                facebook_id: body.querySelector('#__owFb').value.trim(),
              })
            });
            patchKey(code, {
              discord_id: r.discord_id || '',
              tiktok_id: r.tiktok_id || '',
              tiktok_name: r.tiktok_name || '',
              tiktok_avatar: r.tiktok_avatar || '',
              facebook_id: r.facebook_id || '',
              facebook_name: r.facebook_name || '',
              facebook_avatar: r.facebook_avatar || '',
            });
            close();
            if (drawer.isOpen()) openKeyDrawer(code);
            toast('บันทึกช่องทางลูกค้าแล้ว');
          } catch (e) {
            btn.disabled = false; btn.classList.remove('busy');
            toast('บันทึกไม่สำเร็จ: ' + errMsg(e), 'err');
          }
        };
      }
    });
  }

  function openGamesModal(code) {
    const k = state.keys.find((x) => x.key_code === code);
    if (!k) return;
    const cur = keyGames(k);
    const rows = GAME_KEYS.map((g) => {
      const m = GAMES[g], on = cur.includes(g), pl = gamePlatOf(k, g);
      return `<div class="gp-row" data-game="${esc(g)}">
        <label class="gp-game"><input type="checkbox" class="gp-on" ${on ? 'checked' : ''} /> ${esc(m.label)}</label>
        <div class="gp-plats">${renderPlatformPills(pl, m.platforms, !on)}</div>
      </div>`;
    }).join('');
    modal.open({
      title: 'แก้เกม & แพลตฟอร์ม · ' + code, wide: true,
      body: `<div class="gp-list" id="__gmList">${rows}</div><div class="sub" style="margin-top:8px">คลิกเลือกได้ทั้งแบบ 1 แพลตฟอร์ม, หลายแพลตฟอร์ม หรือทั้งหมด · ซิงก์ยศ Discord ให้อัตโนมัติ</div>`,
      foot: '<button type="button" class="btn ghost" data-mclose="1">ยกเลิก</button><button type="button" class="btn primary" id="__gmSave">บันทึก</button>',
      onMount: ({ body, foot, close }) => {
        const listEl = body.querySelector('#__gmList');
        const setOn = (row, on) => { row.querySelector('.gp-on').checked = on; row.querySelectorAll('.plat-pill-btn').forEach((b) => { b.disabled = !on; }); };
        listEl.addEventListener('change', (e) => { const on = e.target.closest('.gp-on'); if (on) setOn(on.closest('.gp-row'), on.checked); });
        listEl.addEventListener('click', (e) => {
          const pb = e.target.closest('.plat-pill-btn'); if (!pb) return;
          const row = pb.closest('.gp-row');
          if (!row.querySelector('.gp-on').checked) setOn(row, true);
          handlePlatformPillClick(pb, row.querySelector('.gp-plats'));
        });
        foot.querySelector('#__gmSave').onclick = async () => {
          const picked = [], gp = {};
          for (const row of listEl.querySelectorAll('.gp-row')) {
            if (!row.querySelector('.gp-on').checked) continue;
            const g = row.dataset.game;
            picked.push(g);
            gp[g] = readPlatformPills(row.querySelector('.gp-plats'));
          }
          const games = !picked.length ? 'none' : (picked.length === GAME_KEYS.length ? '*' : picked.join(','));
          const uniqPlats = [...new Set(Object.values(gp))];
          const singlePlat = uniqPlats.length === 1 ? uniqPlats[0] : '';
          try {
            await api('/api/admin/keys/games', { method: 'POST', body: JSON.stringify({ key: code, games, game_platforms: gp }) });
            await api('/api/admin/keys/platform', { method: 'POST', body: JSON.stringify({ key: code, platform: singlePlat }) });
            patchKey(code, { games, game_platforms: gp, platform: singlePlat });
            close();
            if (drawer.isOpen()) openKeyDrawer(code);
            toast('บันทึกเกม & แพลตฟอร์มแล้ว');
          } catch (e) { toast('แก้ไม่สำเร็จ: ' + errMsg(e), 'err'); }
        };
      }
    });
  }

  async function runKeyAction(act, code) {
    const k = state.keys.find((x) => x.key_code === code);
    if (!k) return;
    if (act === 'copy') return copyText(code, 'คัดลอกคีย์แล้ว: ' + code);
    if (act === 'copyreset') return copyText(k.hwid_reset_code || '', 'คัดลอกรหัสรีเซ็ต HWID แล้ว: ' + (k.hwid_reset_code || ''));
    if (act === 'extend') return openExtendModal(code);
    if (act === 'games') return openGamesModal(code);
    try {
      if (act === 'note') {
        const val = await modal.prompt({ title: 'แก้ไขหมายเหตุ', label: code, value: k.note || '' });
        if (val === null) return;
        await api('/api/admin/keys/note', { method: 'POST', body: JSON.stringify({ key: code, note: val }) });
        patchKey(code, { note: val }); toast('อัปเดตหมายเหตุแล้ว');
      } else if (act === 'owner') {
        openOwnerModal(code); return;
      } else if (act === 'resethwid') {
        if (!await modal.confirm({ title: 'รีเซ็ต HWID', message: 'รีเซ็ตรหัสเครื่องของคีย์นี้?', detail: code, variant: 'warn' })) return;
        await api('/api/admin/keys/reset-hwid', { method: 'POST', body: JSON.stringify({ key: code }) });
        patchKey(code, { hwid: '' }); toast('รีเซ็ต HWID แล้ว');
      } else if (act === 'hwidunlock' || act === 'hwidlock') {
        const lock = act === 'hwidlock' ? 1 : 0;
        if (!lock && !await modal.confirm({ title: 'ปลดล็อก HWID', message: 'คีย์นี้จะเปิดใช้ได้หลายเครื่อง/อีมูเลเตอร์', detail: code, variant: 'warn' })) return;
        await api('/api/admin/keys/hwid-lock', { method: 'POST', body: JSON.stringify({ key: code, lock }) });
        patchKey(code, { hwid_lock: lock }); toast(lock ? 'ล็อก HWID กลับแล้ว' : 'ปลดล็อก HWID แล้ว');
      } else if (act === 'freeze' || act === 'unfreeze') {
        await api('/api/admin/keys/' + act, { method: 'POST', body: JSON.stringify({ key: code }) });
        patchKey(code, { frozen: act === 'freeze' ? 1 : 0 }); toast(act === 'freeze' ? 'ระงับคีย์แล้ว' : 'ปลดระงับคีย์แล้ว');
      } else if (act === 'ban') {
        const reason = await modal.prompt({ title: 'แบนคีย์ ' + code, label: 'สาเหตุการแบน', value: 'แบนโดยแอดมิน', okText: 'ยืนยันแบน', variant: 'danger-solid' });
        if (reason === null) return;
        await api('/api/admin/keys/revoke', { method: 'POST', body: JSON.stringify({ key: code, reason }) });
        patchKey(code, { status: 'revoked', ban_reason: reason }); toast('แบนคีย์แล้ว', 'warn');
      } else if (act === 'unban') {
        if (!await modal.confirm({ title: 'ปลดแบนคีย์', message: 'คืนสิทธิ์การใช้งานให้คีย์นี้?', detail: code, variant: 'ok' })) return;
        await api('/api/admin/keys/unban', { method: 'POST', body: JSON.stringify({ key: code }) });
        patchKey(code, { status: k.activated_at ? 'active' : 'unused', ban_reason: '' }); toast('ปลดแบนคีย์แล้ว');
      } else if (act === 'delete') {
        if (!await modal.confirm({ title: 'ลบคีย์ถาวร', message: 'ลบคีย์นี้ออกจากฐานข้อมูลถาวร?', detail: code, okText: 'ลบถาวร', variant: 'danger-solid' })) return;
        await api('/api/admin/keys/delete', { method: 'POST', body: JSON.stringify({ key: code }) });
        patchKey(code, null); drawer.close(); toast('ลบคีย์ถาวรแล้ว'); return;
      }
      if (drawer.isOpen()) openKeyDrawer(code);
    } catch (e) { toast(errMsg(e), 'err'); }
  }

  function openFilterExtendModal() {
    modal.open({
      title: 'เพิ่มเวลาตามเกม & แพลตฟอร์ม',
      body: `<div class="stack" style="gap:10px">
        <div class="two-col">
          <label class="field"><span>เกมเป้าหมาย</span><select id="__efGame"><option value="all">ทุกเกม</option>${GAME_KEYS.map((g) => `<option value="${esc(g)}">${esc(GAMES[g].label)}</option>`).join('')}</select></label>
          <label class="field"><span>แพลตฟอร์มเป้าหมาย</span><select id="__efPlat"><option value="all">ทุกแพลตฟอร์ม</option>${PLATFORMS.map((p) => `<option value="${p.key}">${esc(p.label)}</option>`).join('')}</select></label>
        </div>
        <label class="field"><span>เวลาที่ปรับ (ใส่ + เพิ่ม หรือ - ลด เช่น 3h, 3d, -1d, -3h)</span><input id="__efTime" value="3d" class="mono" /></label>
        <label class="row" style="cursor:pointer"><input type="checkbox" id="__efNotify" checked /> <span>ส่ง DM แจ้งเจ้าของคีย์ทาง Discord</span></label>
        <div class="sub">ข้ามคีย์ถาวร (lifetime), คีย์ถูกยกเลิก (revoked) และคีย์ที่ไม่ระบุแพลตฟอร์มให้อัตโนมัติ</div>
      </div>`,
      foot: '<button type="button" class="btn ghost" data-mclose="1">ยกเลิก</button><button type="button" class="btn primary" id="__efGo">ยืนยันเพิ่มเวลา</button>',
      onMount: ({ body, foot, close }) => {
        foot.querySelector('#__efGo').onclick = async () => {
          const dur = parseDuration(body.querySelector('#__efTime').value);
          if (!dur) { toast('รูปแบบเวลาไม่ถูกต้อง', 'err'); return; }
          const btn = foot.querySelector('#__efGo');
          btn.disabled = true; btn.classList.add('busy');
          try {
            const r = await api('/api/admin/keys/extend-by-filter', { method: 'POST', body: JSON.stringify({ game: body.querySelector('#__efGame').value, platform: body.querySelector('#__efPlat').value, days: dur.days, hours: dur.hours, notify: body.querySelector('#__efNotify').checked }) });
            close(); await ensureKeys(true); applyFilter(false);
            toast(`เพิ่มเวลาแล้ว ${r.changed || 0} คีย์ · ส่ง DM ${r.notified || 0}${r.notify_failed ? ` (ไม่สำเร็จ ${r.notify_failed})` : ''}`);
          } catch (e) { btn.disabled = false; btn.classList.remove('busy'); toast(errMsg(e), 'err'); }
        };
      }
    });
  }

  async function runBulkExtend() {
    const keys = [...selected]; if (!keys.length) return;
    const raw = await modal.prompt({
      title: `ปรับเวลาให้ ${keys.length} คีย์ที่เลือก`, label: 'ใส่ + เพิ่ม หรือ - ลดเวลา (ส่ง DM แจ้งลูกค้าอัตโนมัติ)', value: '1d',
      chips: [{ label: '-7d', value: '-7d' }, { label: '-1d', value: '-1d' }, { label: '-3h', value: '-3h' }, { label: '+3h', value: '3h' }, { label: '+1d', value: '1d' }, { label: '+7d', value: '7d' }], okText: 'ยืนยันปรับเวลา'
    });
    if (!raw) return;
    const dur = parseDuration(raw); if (!dur) { toast('รูปแบบไม่ถูกต้อง', 'err'); return; }
    let changed = 0, notified = 0;
    try {
      for (let i = 0; i < keys.length; i += 5) {
        const chunk = keys.slice(i, i + 5);
        const r = await api('/api/admin/keys/extend-bulk', { method: 'POST', body: JSON.stringify({ keys: chunk, days: dur.days, hours: dur.hours }) });
        changed += Number(r.changed || 0); notified += Number(r.notified || 0);
        chunk.forEach((c) => selected.delete(c));
      }
      await ensureKeys(true); applyFilter(false);
      toast(`เพิ่มเวลาแล้ว ${changed}/${keys.length} คีย์ · แจ้งเตือน ${notified}`);
    } catch (e) { toast(errMsg(e), 'err'); }
  }

  async function runBulkAssign() {
    const keys = [...selected], target = $('bulkResellerSel')?.value || '';
    if (!keys.length || !target) { toast('เลือกคีย์และแผงลูกก่อน', 'err'); return; }
    if (!await modal.confirm({ title: 'ย้ายคีย์ไปแผงลูก', message: `ยืนยันย้าย ${keys.length} คีย์?` })) return;
    try {
      const r = await api('/api/admin/keys/reseller', { method: 'POST', body: JSON.stringify({ keys, reseller_id: target }) });
      selected.clear(); await ensureKeys(true); applyFilter(false);
      toast(`ย้ายคีย์แล้ว ${r.changed || 0} คีย์`);
    } catch (e) { toast(errMsg(e), 'err'); }
  }

  async function syncGameRoles() {
    if (!await modal.confirm({ title: 'ซิงค์ยศเกม Discord', message: 'สร้างยศเกมที่ยังไม่มี และเพิ่ม/ลบยศ Discord ตามคีย์ของลูกค้าทุกคน?' })) return;
    try {
      const r = await api('/api/admin/roles/sync', { method: 'POST', body: JSON.stringify({}) });
      toast(`ซิงค์ยศแล้ว: เพิ่ม ${r.assigned || 0} · ลบ ${r.removed || 0}`);
    } catch (e) { toast(errMsg(e), 'err'); }
  }

  App.openCreateKey = openCreateDrawer;
  App.openKeyDrawer = openKeyDrawer;

  App.registerView('keys', {
    async load(force = false) {
      mount();
      await Promise.all([App.loadCatalog(false), ensureKeys(force), ensureResellers(false)]);
      fillResellerSelect();
      applyFilter(false);
      requestAnimationFrame(() => { fitTableWrap($('keysWrap')); vtable?.refresh(); });
    },
    refresh() { applyFilter(false); requestAnimationFrame(() => { fitTableWrap($('keysWrap')); vtable?.refresh(); }); }
  });
})();
