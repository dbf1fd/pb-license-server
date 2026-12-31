/* Reseller Portal 60fps Controller — preserves Discord OAuth2 + Theme + All APIs */
(() => {
  'use strict';
  const { $, esc, short, ico, toDate, fmtTs, remainText, fmtMoney, debounceRaf, copyText, toast, modal, drawer, createVirtualTable, fitTableWrap, createTheme, animateCount, mountEmbers } = UI;

  const LOGIN_ERR = { not_registered: 'ไม่พบ Discord ID นี้ในรายการแผงลูก กรุณาติดต่อแผงแม่', state: 'เซสชัน login หมดอายุ กรุณาลองใหม่', token: 'ยืนยัน Discord ไม่สำเร็จ', user: 'อ่านข้อมูล Discord ไม่สำเร็จ', error: 'เกิดข้อผิดพลาดระหว่าง login' };
  const PAGE_TITLE = { overview: 'ภาพรวม', create: 'สร้างคีย์', keys: 'คีย์ของร้าน', orders: 'ออเดอร์บอท', analytics: 'วิเคราะห์รายได้', downloads: 'ลิงก์ดาวน์โหลด', issues: 'แจ้งปัญหา' };
  const ISSUE_ST = { new: ['ใหม่', 'warn'], received: ['รับเรื่องแล้ว', 'info'], checking: ['กำลังตรวจสอบ', 'accent'], waiting: ['รอข้อมูลลูกค้า', 'warn'], done: ['เสร็จสิ้น', 'ok'] };
  const GAME_HEX = { shootingpoint: '#8b5cf6', sfgo: '#3b82f6', pbmobile: '#10b981', sdplus: '#f59e0b' };
  const PRESETS = [
    { name: 'Violet', color: '#8b5cf6' }, { name: 'Cobalt', color: '#3b82f6' }, { name: 'Emerald', color: '#10b981' },
    { name: 'Amber', color: '#f59e0b' }, { name: 'Rose', color: '#f43f5e' }, { name: 'Cyan', color: '#06b6d4' }
  ];

  const theme = createTheme('pb_reseller_theme_v2', { mode: 'dark', accent: '' });
  theme.init();
  mountEmbers($('loginView'), 20);
  mountEmbers($('resHeroBannerStage'), 14);

  let ME = null, KEYS = [], ORDERS = [], activePage = 'overview';

  const fmtBonus = (s) => { const n = Number(s || 0); if (!n) return ''; if (n % 86400 === 0) return (n / 86400) + 'd'; if (n % 3600 === 0) return (n / 3600) + 'h'; return Math.round(n / 60) + 'm'; };
  const quotaOf = (g, p) => { const q = (ME?.quotas || []).find((x) => x.game === g && x.platform === p); return { quota: Number(q?.quota || 0), used: Number(q?.used || 0) }; };
  const gameObj = (g) => (ME?.games || []).find((x) => x.key === g) || { key: g, label: g || '-', short: g || '-', color: GAME_HEX[g] || '#3b82f6' };
  const gameLabel = (g) => gameObj(g).label;
  const gameColor = (g) => gameObj(g).color || GAME_HEX[g] || '#3b82f6';
  const platLabel = (p) => (ME?.platforms || []).find((x) => x.key === p)?.label || p || 'ทุกแพลตฟอร์ม';
  const platShort = (p) => (ME?.platforms || []).find((x) => x.key === p)?.short || p || 'ทุกแพลตฟอร์ม';
  const platCsvText = (raw) => {
    const parts = String(raw || '').split(',').map((s) => s.trim()).filter(Boolean);
    return parts.length ? parts.map((p) => platShort(p)).join('+') : 'ทุกแพลตฟอร์ม';
  };
  const planLabel = (p) => {
    const hit = (ME?.plans || []).find((x) => x.key === p)?.label; if (hit) return hit;
    const s = String(p || ''); if (s === 'lifetime') return 'ถาวร';
    const m = /^d?(\d+)d?$/.exec(s); return m ? Number(m[1]) + ' วัน' : (s || '-');
  };
  const keyGames = (k) => {
    const raw = String(k.games || '').split(',').map((s) => s.trim()).filter(Boolean);
    if (raw.length) return [...new Set(raw)];
    return k.game ? [k.game] : [];
  };
  const gamePlatOf = (k, g) => {
    const gp = String(k.game_platforms || '').trim();
    if (gp) {
      if (gp.startsWith('{')) { try { const obj = JSON.parse(gp); if (obj && Object.hasOwn(obj, g)) return String(obj[g] || ''); } catch {} }
      for (const pair of gp.split(',')) {
        const idx = pair.indexOf(':');
        if (idx > 0 && pair.slice(0, idx).trim() === g) return pair.slice(idx + 1).trim();
      }
    }
    return String(k.platform || '').trim();
  };
  const keyPlatformSummary = (k) => {
    const gs = keyGames(k);
    if (!gs.length) return platCsvText(k.platform);
    const parts = gs.map((g) => {
      const p = gamePlatOf(k, g);
      return `${gameObj(g).short}:${p ? platCsvText(p) : 'ทั้งหมด'}`;
    });
    return parts.join(' · ');
  };
  const gamePill = (g) => {
    const m = gameObj(g);
    if (GAME_HEX[g]) return `<span class="badge game-pill game-${esc(g)}" title="${esc(m.label)}">${esc(m.short || m.label)}</span>`;
    return `<span class="badge game-pill" style="color:${esc(m.color)};background:${esc(m.color)}24;border-color:${esc(m.color)}55" title="${esc(m.label)}">${esc(m.short || m.label)}</span>`;
  };
  const gameBadges = (k) => keyGames(k).map(gamePill).join(' ') || '<span class="muted">-</span>';
  const platPill = (p) => {
    const parts = String(p || '').split(',').map((s) => s.trim()).filter(Boolean);
    if (!parts.length) return '<span class="badge">ทุกแพลตฟอร์ม</span>';
    return parts.map((x) => `<span class="badge ${['pc', 'mobile', 'ios', 'android_macro', 'ios_macro'].includes(x) ? 'plat-' + x : ''}">${esc(platLabel(x))}</span>`).join(' ');
  };
  const customerChip = (k) => {
    const did = String(k.discord_id || '').trim();
    if (!did) return '';
    const name = k.discord_display_name || k.discord_username || did;
    const av = k.discord_avatar
      ? `<img class="cust-avatar" src="${esc(k.discord_avatar)}" alt="" loading="lazy" />`
      : `<span class="cust-avatar fallback">${esc(String(name).slice(0, 1).toUpperCase())}</span>`;
    return `<button type="button" class="cust-btn" data-copy-did="${esc(did)}" title="คลิกเพื่อคัดลอก Discord ID: ${esc(did)}">${av}<span class="cust-name">${esc(name)}</span></button>`;
  };
  const socialHref = (kind, raw) => {
    const s = String(raw || '').trim();
    if (!s) return '';
    if (/^https?:\/\//i.test(s)) return s;
    if (kind === 'tiktok') return 'https://www.tiktok.com/@' + encodeURIComponent(s.replace(/^@+/, ''));
    if (kind === 'facebook') return 'https://www.facebook.com/' + encodeURIComponent(s.replace(/^@+/, ''));
    return '';
  };
  const socialBadgeHtml = (kind, rawId, name, avatar) => {
    const id = String(rawId || '').trim();
    if (!id) return '';
    const href = socialHref(kind, id);
    const shortId = kind === 'tiktok'
      ? id.replace(/^https?:\/\/(www\.)?tiktok\.com\//i, '')
      : id.replace(/^https?:\/\/(www\.|m\.|web\.)?facebook\.com\//i, '');
    const label = String(name || '').trim() || shortId;
    const tag = kind === 'tiktok' ? 'TT' : 'FB';
    const av = avatar
      ? `<img class="cust-avatar" src="${esc(avatar)}" alt="" loading="lazy" referrerpolicy="no-referrer" onerror="this.style.display='none'" />`
      : `<span class="cust-avatar fallback" style="font-size:9px">${tag}</span>`;
    const borderCol = kind === 'tiktok' ? 'rgba(236,72,153,.42)' : 'rgba(56,189,248,.42)';
    return `<a class="cust-btn" style="border-color:${borderCol};text-decoration:none" href="${esc(href)}" target="_blank" rel="noopener" title="${tag}: ${esc(label)} (${esc(id)})">${av}<span class="cust-name">${esc(label.slice(0, 20))}</span></a>`;
  };
  const socialChips = (k) => [
    socialBadgeHtml('tiktok', k?.tiktok_id, k?.tiktok_name, k?.tiktok_avatar),
    socialBadgeHtml('facebook', k?.facebook_id, k?.facebook_name, k?.facebook_avatar),
  ].filter(Boolean).join(' ');

  async function lookupSocialPreview(platform, value, previewEl, btnEl) {
    const val = String(value || '').trim();
    if (!val) { if (previewEl) previewEl.innerHTML = ''; return; }
    if (btnEl) { btnEl.disabled = true; btnEl.classList.add('busy'); }
    if (previewEl) previewEl.innerHTML = '<span class="sub">กำลังดึงรูปและชื่อ...</span>';
    try {
      const r = await api('/api/reseller/social/lookup', { method: 'POST', body: JSON.stringify({ platform, value: val, force: true }) });
      const p = r.profile || {};
      if (!p.name && !p.avatar) {
        previewEl.innerHTML = '<span class="sub" style="color:var(--warn)">ไม่พบรูป/ชื่อสาธารณะ (โปรไฟล์อาจตั้งส่วนตัว)</span>';
      } else {
        const av = p.avatar
          ? `<img class="cust-avatar" src="${esc(p.avatar)}" alt="" referrerpolicy="no-referrer" style="width:28px;height:28px" onerror="this.style.display='none'" />`
          : `<span class="cust-avatar fallback" style="width:28px;height:28px">${esc((p.name || '?').slice(0, 1).toUpperCase())}</span>`;
        previewEl.innerHTML = `<div class="row" style="gap:8px;padding:6px 8px;margin-top:4px;border:1px solid var(--border);border-radius:var(--r-sm);background:var(--surface-2)">${av}<div style="min-width:0"><div style="font-weight:700;font-size:12px" class="truncate">${esc(p.name || p.username || val)}</div><div class="sub mono truncate">${esc(p.username || p.id || '')}</div></div></div>`;
      }
    } catch (e) {
      if (previewEl) previewEl.innerHTML = `<span class="sub" style="color:var(--crit)">ดึงไม่สำเร็จ: ${esc(e.message)}</span>`;
    } finally {
      if (btnEl) { btnEl.disabled = false; btnEl.classList.remove('busy'); }
    }
  }

  const indexKey = (k) => {
    const gs = keyGames(k);
    k._q = [k.key_code, k.note, k.plan, k.game, k.games, k.platform, k.game_platforms, k.hwid, k.hwid_reset_code, k.discord_id, k.discord_username, k.discord_display_name, k.tiktok_id, k.tiktok_name, k.facebook_id, k.facebook_name, ...gs.map((g) => gameLabel(g)), keyPlatformSummary(k)].filter(Boolean).join(' ').toLowerCase();
    return k;
  };

  function keyStatusInfo(k) {
    const isBanned = k.status === 'revoked';
    const isFrozen = Number(k.frozen) === 1;
    const exp = toDate(k.expires_at);
    const isExpired = !isBanned && !isFrozen && exp && exp.getTime() <= Date.now();
    const cls = isBanned ? 'crit' : (isFrozen || isExpired) ? 'warn' : (k.status === 'active' ? 'ok' : 'info');
    const txt = isBanned ? 'ถูกแบน' : isFrozen ? 'ถูกระงับ' : isExpired ? 'หมดอายุ' : (k.status === 'active' ? 'ใช้งานอยู่' : 'ยังไม่ใช้');
    return { isBanned, isFrozen, isExpired, cls, txt };
  }
  const keyBadge = (k) => { const st = keyStatusInfo(k); return `<span class="badge ${st.cls}"><i class="pill-dot"></i>${esc(st.txt)}</span>`; };

  async function api(path, opts = {}) {
    const res = await fetch(path, { ...opts, credentials: 'same-origin', headers: { 'Content-Type': 'application/json', ...(opts.headers || {}) } });
    let data = {};
    try { data = await res.json(); } catch {}
    if (res.status === 401) { showLogin(); throw new Error('unauthorized'); }
    if (!res.ok || data.ok === false) { const e = new Error(data.reason || ('HTTP ' + res.status)); e.data = data; throw e; }
    return data;
  }

  function showLogin() { $('dashView').classList.add('hidden'); $('suspendedView').classList.add('hidden'); $('loginView').classList.remove('hidden'); }
  function showSuspended() { $('dashView').classList.add('hidden'); $('loginView').classList.add('hidden'); $('suspendedView').classList.remove('hidden'); }
  async function logout() { try { await fetch('/reseller/auth/logout', { method: 'POST', credentials: 'same-origin' }); } catch {} location.href = '/reseller'; }

  /* ---------- Virtualized 60fps Keys Table (Admin-Parity Display) ---------- */
  const vtable = createVirtualTable({
    wrap: $('rKeysWrap'),
    tbody: $('keysList'),
    colCount: 8,
    rowHeight: 40,
    overscan: 10,
    emptyHtml: '<tr><td colspan="8" class="empty">-- ไม่พบคีย์ --</td></tr>',
    renderRow: (k) => {
      const st = keyStatusInfo(k);
      const bSec = Number(k.bonus_seconds || 0);
      const bonus = (!k.activated_at && bSec !== 0) ? ` <span class="badge ${bSec > 0 ? 'ok' : 'warn'}">${bSec > 0 ? '+' : '-'}${esc(fmtBonus(Math.abs(bSec)))}</span>` : '';
      const socials = socialChips(k);
      const shopTag = ME?.reseller?.name ? ' · ' + esc(ME.reseller.name) : '';
      const remain = k.expires_at ? remainText(k.expires_at) : (k.plan === 'lifetime' ? 'ถาวร' : 'ยังไม่เริ่ม');
      return `<tr data-rk="${esc(k.key_code)}">
        <td>
          <div class="k-line">
            <span class="key-copy-pill" data-copy-key="${esc(k.key_code)}" title="คลิกเพื่อคัดลอกคีย์">${esc(k.key_code)} ${ico('copy', 'sm')}</span>
            <span class="sub">${k.created_at ? fmtTs(k.created_at) : ''}${shopTag}</span>
          </div>
        </td>
        <td><div class="k-line">${gameBadges(k)}<span class="sub">${esc(keyPlatformSummary(k))}</span></div></td>
        <td class="mono">${esc(k.plan || '-')}${bonus}</td>
        <td>
          <div class="k-line">
            ${keyBadge(k)}
            ${st.isBanned && k.ban_reason ? `<span class="sub" style="color:var(--crit)" title="${esc(k.ban_reason)}">${short(k.ban_reason, 16)}</span>` : ''}
          </div>
        </td>
        <td class="mono sub" title="${esc(k.hwid || '')}">${k.hwid ? short(k.hwid, 13) : '<span class="muted">ยังไม่ผูก</span>'}${Number(k.hwid_lock) === 0 ? ' <span style="color:var(--warn)">ไม่ล็อก</span>' : ''}</td>
        <td class="sub" ${st.isExpired ? 'style="color:var(--crit);font-weight:600"' : ''} title="${esc((k.expires_at ? fmtTs(k.expires_at) : remain) + ' · ' + remain)}">${esc(remain)}</td>
        <td>
          <div class="k-line">
            <span class="truncate" title="${esc(k.note || '')}">${esc(k.note || '-')}</span>
            ${k.discord_id ? customerChip(k) : ''}
            ${socials}
          </div>
        </td>
        <td class="sticky-col"><div class="keys-actions">
          <button type="button" class="btn ghost xs" data-kc="${esc(k.key_code)}" title="คัดลอก">${ico('copy', 'sm')} คัดลอก</button>
          <button type="button" class="btn ghost xs" data-ke="${esc(k.key_code)}" title="ปรับเวลา (+/-)">${ico('clock', 'sm')}</button>
          <button type="button" class="btn primary xs" data-km="${esc(k.key_code)}" title="จัดการคีย์">${ico('sliders', 'sm')} จัดการ</button>
        </div></td>
      </tr>`;
    }
  });
  window.addEventListener('resize', () => {
    if (activePage === 'keys') { fitTableWrap($('rKeysWrap')); vtable.refresh(); }
  }, { passive: true });

  function renderKeys(reset = false) {
    $('navKeysCount').textContent = KEYS.length || '';
    const q = ($('keySearch').value || '').trim().toLowerCase();
    const sf = $('keyStatusFilter').value || 'all';
    const gf = $('keyGameFilter')?.value || 'all';
    const now = Math.floor(Date.now() / 1000);
    const list = KEYS.filter((k) => {
      if (sf === 'frozen') { if (Number(k.frozen) !== 1) return false; }
      else if (sf === 'revoked') { if (k.status !== 'revoked') return false; }
      else if (sf !== 'all') {
        if (k.status !== sf) return false;
        if (sf === 'active' && (Number(k.frozen) === 1 || (k.expires_at && Number(k.expires_at) <= now))) return false;
      }
      if (gf !== 'all' && !keyGames(k).includes(gf)) return false;
      return !q || (k._q || '').includes(q);
    });
    $('keysCount').textContent = `${list.length.toLocaleString('th-TH')} / ${KEYS.length.toLocaleString('th-TH')} คีย์`;
    if ($('rkTotal')) $('rkTotal').textContent = KEYS.length.toLocaleString('th-TH');
    if ($('rkActive')) $('rkActive').textContent = KEYS.filter((k) => k.status === 'active' && Number(k.frozen) !== 1 && (!k.expires_at || Number(k.expires_at) > now)).length.toLocaleString('th-TH');
    if ($('rkUnused')) $('rkUnused').textContent = KEYS.filter((k) => k.status === 'unused').length.toLocaleString('th-TH');
    if ($('rkRevoked')) $('rkRevoked').textContent = KEYS.filter((k) => k.status === 'revoked' || Number(k.frozen) === 1).length.toLocaleString('th-TH');
    vtable.setItems(list, reset);
    updateStats();
  }

  function updateStats() {
    if (!ME) return;
    const now = Math.floor(Date.now() / 1000);
    let remain = 0;
    for (const q of (ME.quotas || [])) remain += Math.max(0, Number(q.quota || 0) - Number(q.used || 0));
    const active = KEYS.filter((k) => k.status === 'active' && Number(k.frozen) !== 1 && (!k.expires_at || Number(k.expires_at) > now)).length;
    animateCount($('stTotal'), KEYS.length);
    animateCount($('stActive'), active);
    animateCount($('stRemain'), remain);
    animateCount($('stSale'), (ME.sale_games || []).length);
  }

  function renderMe() {
    const r = ME.reseller || {}, u = ME.user || {};
    $('sbShopName').textContent = r.name || 'ร้านตัวแทน';
    $('sbShopSub').textContent = u.username ? '@' + u.username : ('ID ' + (r.discord_id || ''));
    if ($('heroShopName')) $('heroShopName').textContent = r.name || 'ร้านตัวแทน';
    if ($('heroHeading')) $('heroHeading').textContent = r.name ? `แผงควบคุมร้าน · ${r.name}` : 'ศูนย์จัดการแผงลูก';
    $('sbAvatarWrap').innerHTML = u.avatar ? `<img class="avatar" src="${esc(u.avatar)}" alt="" />` : `<span class="avatar fallback">${esc(String(r.name || 'R').slice(0, 1).toUpperCase())}</span>`;
    $('meStatus').className = 'live-pill' + (r.status === 'suspended' ? ' locked' : '');
    if ($('meStatusTxt')) $('meStatusTxt').textContent = r.status === 'suspended' ? 'ถูกระงับ' : 'เปิดใช้งาน';
    $('impBadge').classList.toggle('hidden', !ME.impersonated);
    $('impBack').classList.toggle('hidden', !ME.impersonated);

    const enabled = new Set(ME.sale_games || []);
    $('genGame').innerHTML = (ME.games || []).map((g) => `<option value="${esc(g.key)}"${enabled.has(g.key) ? '' : ' disabled'}>${esc(g.label)}${enabled.has(g.key) ? '' : ' (ปิดขาย)'}</option>`).join('');
    const first = (ME.games || []).find((g) => enabled.has(g.key));
    if (first) $('genGame').value = first.key;
    const syncGenPlatforms = () => {
      const curG = gameObj($('genGame').value);
      const allowed = new Set(curG.platforms || (ME.platforms || []).map((p) => p.key));
      const plats = (ME.platforms || []).filter((p) => allowed.has(p.key));
      const prev = $('genPlatform').value;
      $('genPlatform').innerHTML = (plats.length ? plats : (ME.platforms || [])).map((p) => `<option value="${esc(p.key)}">${esc(p.label)}</option>`).join('');
      if ([...$('genPlatform').options].some((o) => o.value === prev)) $('genPlatform').value = prev;
    };
    syncGenPlatforms();
    $('genGame').onchange = () => { syncGenPlatforms(); updateGenHint(); };
    $('genPlan').innerHTML = (ME.plans || []).map((p) => `<option value="${esc(p.key)}">${esc(p.label)}</option>`).join('') + '<option value="__custom">กำหนดเอง...</option>';
    $('btnGen').disabled = !first;

    const gf = $('keyGameFilter');
    if (gf) {
      const prevG = gf.value || 'all';
      gf.innerHTML = '<option value="all">ทุกเกม</option>' + (ME.games || []).map((g) => `<option value="${esc(g.key)}">${esc(g.label)}</option>`).join('');
      if ([...gf.options].some((o) => o.value === prevG)) gf.value = prevG;
    }

    $('quotaBody').innerHTML = (ME.games || []).map((g) => {
      const cells = (ME.platforms || []).map((p) => {
        const q = quotaOf(g.key, p.key);
        const rem = Math.max(0, q.quota - q.used);
        const ratio = q.quota > 0 ? Math.min(1, q.used / q.quota) : 0;
        return `<td><div class="mono" style="font-weight:700">${q.used} / ${q.quota}</div><div class="bar-track" style="margin:4px 0;max-width:100px"><i class="bar-fill-x" style="transform:scaleX(${ratio.toFixed(3)});${q.quota > 0 && rem <= 0 ? 'background:var(--warn)' : ''}"></i></div><span class="sub">เหลือ ${rem}</span></td>`;
      }).join('');
      return `<tr><td><strong>${esc(g.label)}</strong> <span class="badge ${enabled.has(g.key) ? 'ok' : 'warn'}">${enabled.has(g.key) ? 'เปิดขาย' : 'ปิดขาย'}</span></td>${cells}</tr>`;
    }).join('') || '<tr><td colspan="6" class="empty">-- ยังไม่มีโควตา --</td></tr>';
    syncPlanCustom(); updateGenHint(); updateStats();
  }

  const syncPlanCustom = () => { const on = $('genPlan').value === '__custom'; $('genCustomDaysWrap').classList.toggle('hidden', !on); $('genCustomDays').disabled = !on; };
  const updateGenHint = () => {
    if (!ME) return;
    const g = $('genGame').value, p = $('genPlatform').value, q = quotaOf(g, p);
    const rem = Math.max(0, q.quota - q.used);
    $('genHint').textContent = !(ME.sale_games || []).includes(g) ? 'เกมนี้ปิดการขายอยู่' : `เหลือ ${rem} คีย์ (${q.used}/${q.quota})`;
  };

  /* ---------- Key Actions (Slide-over Drawer + Custom Modals) ---------- */
  async function runResellerAct(path, body, okMsg, reloadMe = false) {
    try {
      const r = await api(path, { method: 'POST', body: JSON.stringify(body) });
      toast(okMsg || 'บันทึกแล้ว');
      await loadKeys();
      if (reloadMe) await loadMe();
      return r;
    } catch (e) {
      toast('ไม่สำเร็จ: ' + (e.message === 'quota_exceeded' ? 'โควตาไม่พอ' : (e.message === 'invalid_discord_id' ? 'Discord ID ไม่ถูกต้อง (ต้องเป็นตัวเลข 15-25 หลัก)' : e.message)), 'err');
      return null;
    }
  }

  function openExtendModal(code) {
    const k = KEYS.find((x) => x.key_code === code); if (!k) return;
    modal.open({
      title: 'ปรับเวลา (+/-) · ' + code,
      body: `<div class="row wrap" style="gap:6px;margin-bottom:12px">
          ${[-7, -1].map((d) => `<button type="button" class="btn warn xs" data-qd="${d}">${d} วัน</button>`).join('')}
          <button type="button" class="btn warn xs" data-qh="-3">-3 ชม.</button>
          <button type="button" class="btn xs" data-qh="3">+3 ชม.</button>
          ${[1, 3, 7, 14, 30].map((d) => `<button type="button" class="btn xs" data-qd="${d}">+${d} วัน</button>`).join('')}
        </div>
        <div class="two-col">
          <label class="field"><span>วัน (+ เพิ่ม / - ลด)</span><input id="__reD" type="number" min="-3650" max="3650" value="1" /></label>
          <label class="field"><span>ชั่วโมง (+ เพิ่ม / - ลด)</span><input id="__reH" type="number" min="-87600" max="87600" value="0" /></label>
        </div>`,
      foot: '<button type="button" class="btn ghost" data-mclose="1">ยกเลิก</button><button type="button" class="btn primary" id="__reGo">ยืนยันปรับเวลา</button>',
      onMount: ({ body, foot, close }) => {
        body.onclick = (e) => {
          const bd = e.target.closest('[data-qd]');
          if (bd) { body.querySelector('#__reD').value = bd.dataset.qd; body.querySelector('#__reH').value = '0'; return; }
          const bh = e.target.closest('[data-qh]');
          if (bh) { body.querySelector('#__reD').value = '0'; body.querySelector('#__reH').value = bh.dataset.qh; }
        };
        foot.querySelector('#__reGo').onclick = async () => {
          const days = Number(body.querySelector('#__reD').value || 0), hours = Number(body.querySelector('#__reH').value || 0);
          const total = days * 86400 + hours * 3600;
          if (!Number.isFinite(total) || total === 0) { toast('กรุณาระบุวันหรือชั่วโมงที่ไม่ใช่ 0', 'err'); return; }
          if (await runResellerAct('/api/reseller/keys/extend', { key: code, days, hours }, total < 0 ? 'ลดเวลาแล้ว' : 'เพิ่มเวลาแล้ว', true)) { close(); if (drawer.isOpen()) openKeyDrawer(code); }
        };
      }
    });
  }

  function openOwnerModal(code) {
    const k = KEYS.find((x) => x.key_code === code); if (!k) return;
    modal.open({
      title: 'ผูกช่องทางลูกค้า · ' + code,
      body: `<div class="stack" style="gap:10px">
        <div class="field">
          <span>Discord ID (ซิงก์ยศเกมให้อัตโนมัติ)</span>
          <div class="row" style="gap:4px"><input id="__roDid" class="mono" style="flex:1" value="${esc(k.discord_id || '')}" placeholder="123456789012345678" /><button type="button" class="btn ghost xs" id="__roDidLook">ดึงรูป/ชื่อ</button></div>
          <div id="__roDidPrev">${k.discord_id ? customerChip(k) : ''}</div>
        </div>
        <div class="field">
          <span>TikTok (@ชื่อ หรือ ลิงก์โปรไฟล์)</span>
          <div class="row" style="gap:4px"><input id="__roTt" style="flex:1" value="${esc(k.tiktok_id || '')}" placeholder="@username หรือ https://tiktok.com/@..." /><button type="button" class="btn ghost xs" id="__roTtLook">ดึงรูป/ชื่อ</button></div>
          <div id="__roTtPrev">${k.tiktok_id ? socialBadgeHtml('tiktok', k.tiktok_id, k.tiktok_name, k.tiktok_avatar) : ''}</div>
        </div>
        <div class="field">
          <span>Facebook (ชื่อ หรือ ลิงก์โปรไฟล์)</span>
          <div class="row" style="gap:4px"><input id="__roFb" style="flex:1" value="${esc(k.facebook_id || '')}" placeholder="ชื่อเฟซ หรือ https://facebook.com/..." /><button type="button" class="btn ghost xs" id="__roFbLook">ดึงรูป/ชื่อ</button></div>
          <div id="__roFbPrev">${k.facebook_id ? socialBadgeHtml('facebook', k.facebook_id, k.facebook_name, k.facebook_avatar) : ''}</div>
        </div>
        <div class="sub">เว้นว่างช่องใดเพื่อยกเลิกการผูกช่องนั้น · ค้นหาได้ทั้งชื่อและไอดีจากหน้าคีย์ของร้าน</div>
      </div>`,
      foot: '<button type="button" class="btn ghost" data-mclose="1">ยกเลิก</button><button type="button" class="btn primary" id="__roSave">บันทึกช่องทางลูกค้า</button>',
      onMount: ({ body, foot, close }) => {
        const wire = (plat, iId, bId, pId) => {
          const inp = body.querySelector(iId), btnL = body.querySelector(bId), prev = body.querySelector(pId);
          btnL.onclick = () => lookupSocialPreview(plat, inp.value, prev, btnL);
          inp.addEventListener('blur', () => { if (inp.value.trim()) lookupSocialPreview(plat, inp.value, prev, btnL); else prev.innerHTML = ''; });
        };
        wire('discord', '#__roDid', '#__roDidLook', '#__roDidPrev');
        wire('tiktok', '#__roTt', '#__roTtLook', '#__roTtPrev');
        wire('facebook', '#__roFb', '#__roFbLook', '#__roFbPrev');
        foot.querySelector('#__roSave').onclick = async () => {
          const r = await runResellerAct('/api/reseller/keys/owner', {
            key: code,
            discord_id: body.querySelector('#__roDid').value.trim(),
            tiktok_id: body.querySelector('#__roTt').value.trim(),
            facebook_id: body.querySelector('#__roFb').value.trim(),
          }, 'บันทึกช่องทางลูกค้าแล้ว');
          if (r) { close(); if (drawer.isOpen()) openKeyDrawer(code); }
        };
      }
    });
  }

  function openGamesModal(code) {
    const k = KEYS.find((x) => x.key_code === code); if (!k) return;
    const allGames = ME?.games || [];
    const allPlats = ME?.platforms || [];
    const cur = keyGames(k);
    const renderPills = (selectedCsv, allowedList, disabled) => {
      const sel = new Set(String(selectedCsv || '').split(',').map((s) => s.trim()).filter(Boolean));
      const plats = (allowedList && allowedList.length) ? allPlats.filter((p) => allowedList.includes(p.key)) : allPlats;
      const isAll = sel.size === 0;
      return `<button type="button" class="plat-pill-btn${isAll ? ' active' : ''}" data-pv="" ${disabled ? 'disabled' : ''}>ทั้งหมด</button>` +
        plats.map((p) => `<button type="button" class="plat-pill-btn${sel.has(p.key) ? ' active' : ''}" data-pv="${esc(p.key)}" ${disabled ? 'disabled' : ''}>${esc(p.short || p.label)}</button>`).join('');
    };
    const rows = allGames.map((m) => {
      const on = cur.includes(m.key), pl = gamePlatOf(k, m.key);
      return `<div class="gp-row" data-game="${esc(m.key)}">
        <label class="gp-game"><input type="checkbox" class="gp-on" ${on ? 'checked' : ''} /> ${esc(m.label)}</label>
        <div class="gp-plats">${renderPills(pl, m.platforms, !on)}</div>
      </div>`;
    }).join('');
    modal.open({
      title: 'แก้เกม & แพลตฟอร์ม · ' + code, wide: true,
      body: `<div class="gp-list" id="__rgmList">${rows}</div><div class="sub" style="margin-top:8px">คลิกเลือกได้ทั้งแบบ 1 แพลตฟอร์ม, หลายแพลตฟอร์ม หรือทั้งหมด · ซิงก์ยศ Discord ให้อัตโนมัติ</div>`,
      foot: '<button type="button" class="btn ghost" data-mclose="1">ยกเลิก</button><button type="button" class="btn primary" id="__rgmSave">บันทึก</button>',
      onMount: ({ body, foot, close }) => {
        const listEl = body.querySelector('#__rgmList');
        const setOn = (row, on) => { row.querySelector('.gp-on').checked = on; row.querySelectorAll('.plat-pill-btn').forEach((b) => { b.disabled = !on; }); };
        listEl.addEventListener('change', (e) => { const on = e.target.closest('.gp-on'); if (on) setOn(on.closest('.gp-row'), on.checked); });
        listEl.addEventListener('click', (e) => {
          const pb = e.target.closest('.plat-pill-btn'); if (!pb) return;
          const row = pb.closest('.gp-row');
          if (!row.querySelector('.gp-on').checked) setOn(row, true);
          const wrap = row.querySelector('.gp-plats');
          const pv = pb.dataset.pv || '';
          const allBtn = wrap.querySelector('.plat-pill-btn[data-pv=""]');
          if (!pv) {
            wrap.querySelectorAll('.plat-pill-btn').forEach((b) => b.classList.toggle('active', b === allBtn));
          } else {
            pb.classList.toggle('active');
            const anySpecific = [...wrap.querySelectorAll('.plat-pill-btn:not([data-pv=""])')].some((b) => b.classList.contains('active'));
            if (allBtn) allBtn.classList.toggle('active', !anySpecific);
          }
        });
        foot.querySelector('#__rgmSave').onclick = async () => {
          const picked = [], gp = {};
          for (const row of listEl.querySelectorAll('.gp-row')) {
            if (!row.querySelector('.gp-on').checked) continue;
            const g = row.dataset.game;
            picked.push(g);
            const act = [...row.querySelectorAll('.plat-pill-btn.active')].map((b) => b.dataset.pv).filter(Boolean);
            gp[g] = act.join(',');
          }
          const games = !picked.length ? 'none' : (picked.length === allGames.length ? '*' : picked.join(','));
          const uniqPlats = [...new Set(Object.values(gp))];
          const singlePlat = uniqPlats.length === 1 ? uniqPlats[0] : '';
          try {
            await api('/api/reseller/keys/games', { method: 'POST', body: JSON.stringify({ key: code, games, game_platforms: gp }) });
            await api('/api/reseller/keys/platform', { method: 'POST', body: JSON.stringify({ key: code, platform: singlePlat }) });
            toast('บันทึกเกม & แพลตฟอร์มแล้ว');
            await loadKeys();
            close();
            if (drawer.isOpen()) openKeyDrawer(code);
          } catch (e) { toast('แก้ไม่สำเร็จ: ' + e.message, 'err'); }
        };
      }
    });
  }

  function openKeyDrawer(code) {
    const k = KEYS.find((x) => x.key_code === code); if (!k) return;
    const st = keyStatusInfo(k);
    const frozen = Number(k.frozen) === 1, revoked = k.status === 'revoked', locked = Number(k.hwid_lock) !== 0;
    const bSec = Number(k.bonus_seconds || 0);
    const exp = k.expires_at ? `${fmtTs(k.expires_at)} (${remainText(k.expires_at)})` : (k.plan === 'lifetime' ? '- (ถาวร)' : (bSec !== 0 ? `ยังไม่เริ่ม (${bSec > 0 ? '+' : '-'}${fmtBonus(Math.abs(bSec))})` : '- (ยังไม่เริ่ม)'));
    drawer.open({
      title: 'จัดการคีย์', sub: k.key_code,
      body: `<div class="key-detail-box">
          <div class="row between" style="margin-bottom:8px">${keyBadge(k)}<span class="mono" style="font-weight:700">${esc(k.plan || '-')}</span></div>
          <div class="kv-row"><span class="kv-k">เกม</span><span class="kv-v">${gameBadges(k)}</span></div>
          <div class="kv-row"><span class="kv-k">แพลตฟอร์ม</span><span class="kv-v">${esc(keyPlatformSummary(k))}</span></div>
          <div class="kv-row"><span class="kv-k">หมดอายุ</span><span class="kv-v mono">${esc(exp)}</span></div>
          <div class="kv-row"><span class="kv-k">HWID (${locked ? 'ล็อก' : 'ไม่ล็อก'})</span><span class="kv-v mono">${esc(k.hwid || 'ยังไม่ผูก')}</span></div>
          <div class="kv-row"><span class="kv-k">รหัสรีเซ็ต HWID</span><span class="kv-v mono">${k.hwid_reset_code ? `<b>${esc(k.hwid_reset_code)}</b> <button type="button" class="btn ghost xs" data-ra="copyreset" style="margin-left:6px">คัดลอก</button>` : '-'}</span></div>
          <div class="kv-row"><span class="kv-k">IP ล่าสุด</span><span class="kv-v mono">${esc(k.last_ip || '-')}${k.last_seen ? ' · ' + fmtTs(k.last_seen) : ''}</span></div>
          <div class="kv-row"><span class="kv-k">หมายเหตุ</span><span class="kv-v">${esc(k.note || '-')}</span></div>
          <div class="kv-row"><span class="kv-k">ลูกค้า Discord</span><span class="kv-v">${k.discord_id ? customerChip(k) : '-'}</span></div>
          <div class="kv-row"><span class="kv-k">TikTok</span><span class="kv-v">${k.tiktok_id ? socialBadgeHtml('tiktok', k.tiktok_id, k.tiktok_name, k.tiktok_avatar) : '-'}</span></div>
          <div class="kv-row"><span class="kv-k">Facebook</span><span class="kv-v">${k.facebook_id ? socialBadgeHtml('facebook', k.facebook_id, k.facebook_name, k.facebook_avatar) : '-'}</span></div>
          ${ME?.reseller?.name ? `<div class="kv-row"><span class="kv-k">แผงลูก</span><span class="kv-v">🏪 ${esc(ME.reseller.name)}</span></div>` : ''}
          ${revoked && k.ban_reason ? `<div class="kv-row"><span class="kv-k" style="color:var(--crit)">เหตุผลแบน</span><span class="kv-v" style="color:var(--crit)">${esc(k.ban_reason)}</span></div>` : ''}
        </div>
        <div class="action-section-title">การจัดการทั่วไป</div>
        <div class="action-grid">
          <button type="button" class="btn" data-ra="copy">${ico('copy', 'sm')} คัดลอกคีย์</button>
          <button type="button" class="btn primary" data-ra="extend">${ico('clock', 'sm')} ปรับเวลา (+/-)</button>
          <button type="button" class="btn" data-ra="games">${ico('gamepad', 'sm')} เกม & แพลตฟอร์ม</button>
          <button type="button" class="btn" data-ra="note">${ico('note', 'sm')} แก้หมายเหตุ</button>
          <button type="button" class="btn" data-ra="owner">${ico('user', 'sm')} ช่องทางลูกค้า (DC/TT/FB)</button>
          <button type="button" class="btn" data-ra="resethwid">${ico('rotate', 'sm')} รีเซ็ต HWID</button>
          <button type="button" class="btn ${locked ? 'warn' : 'ok'}" data-ra="hwidlock">${ico(locked ? 'unlock' : 'lock', 'sm')} ${locked ? 'ปลดล็อก HWID' : 'ล็อก HWID กลับ'}</button>
        </div>
        <div class="action-section-title" style="color:var(--crit)">การควบคุม / พื้นที่อันตราย</div>
        <div class="action-grid">
          ${st.isBanned
            ? `<button type="button" class="btn ok" data-ra="unban">${ico('play', 'sm')} ปลดแบน</button>`
            : frozen
              ? `<button type="button" class="btn ok" data-ra="unfreeze">${ico('play', 'sm')} ปลดระงับ</button>`
              : `<button type="button" class="btn warn" data-ra="freeze">${ico('pause', 'sm')} ระงับชั่วคราว</button>`}
          ${st.isBanned ? '' : `<button type="button" class="btn danger" data-ra="revoke">${ico('ban', 'sm')} แบนคีย์</button>`}
          <button type="button" class="btn danger" data-ra="delete">${ico('trash', 'sm')} ลบคีย์ถาวร</button>
        </div>`,
      foot: '<button type="button" class="btn ghost" data-dclose="1">ปิด</button>',
      onMount: ({ body }) => {
        body.onclick = async (e) => {
          const cDid = e.target.closest('[data-copy-did]');
          if (cDid) return copyText(cDid.dataset.copyDid, 'คัดลอก Discord ID แล้ว');
          const b = e.target.closest('[data-ra]'); if (!b) return;
          const a = b.dataset.ra;
          if (a === 'copy') return copyText(code, 'คัดลอกคีย์แล้ว');
          if (a === 'copyreset') return copyText(k.hwid_reset_code || '', 'คัดลอกรหัสรีเซ็ต HWID แล้ว');
          if (a === 'extend') return openExtendModal(code);
          if (a === 'games') return openGamesModal(code);
          if (a === 'owner') return openOwnerModal(code);
          if (a === 'note') {
            const v = await modal.prompt({ title: 'แก้หมายเหตุ', value: k.note || '' });
            if (v !== null && await runResellerAct('/api/reseller/keys/note', { key: code, note: v.trim() }, 'บันทึกหมายเหตุแล้ว')) openKeyDrawer(code);
            return;
          }
          if (a === 'resethwid') {
            if (await modal.confirm({ title: 'รีเซ็ต HWID', message: 'รีเซ็ตรหัสเครื่องของคีย์นี้?', detail: code, variant: 'warn' }) && await runResellerAct('/api/reseller/keys/reset-hwid', { key: code }, 'รีเซ็ต HWID แล้ว')) openKeyDrawer(code);
            return;
          }
          if (a === 'hwidlock') {
            const next = locked ? 0 : 1;
            if (await modal.confirm({ title: next ? 'ล็อก HWID' : 'ปลดล็อก HWID', message: next ? 'ล็อกคีย์นี้กับเครื่องแรก?' : 'ปลดล็อก HWID ให้คีย์นี้?', detail: code }) && await runResellerAct('/api/reseller/keys/hwid-lock', { key: code, lock: next }, next ? 'ล็อก HWID แล้ว' : 'ปลดล็อก HWID แล้ว')) openKeyDrawer(code);
            return;
          }
          if (a === 'freeze' || a === 'unfreeze') {
            if (await runResellerAct('/api/reseller/keys/' + a, { key: code }, a === 'freeze' ? 'ระงับคีย์ชั่วคราวแล้ว' : 'ปลดระงับแล้ว')) openKeyDrawer(code);
            return;
          }
          if (a === 'revoke') {
            const reason = await modal.prompt({ title: 'แบนคีย์ ' + code, label: 'ระบุเหตุผลการแบน (ไม่บังคับ)', value: 'ละเมิดเงื่อนไข', okText: 'ยืนยันแบน' });
            if (reason !== null && await runResellerAct('/api/reseller/keys/revoke', { key: code, reason: reason.trim() || 'revoked_by_reseller' }, 'แบนคีย์แล้ว')) openKeyDrawer(code);
            return;
          }
          if (a === 'unban') {
            if (await modal.confirm({ title: 'ปลดแบนคีย์', message: 'ปลดแบนคีย์นี้?', detail: code, variant: 'ok' }) && await runResellerAct('/api/reseller/keys/unban', { key: code }, 'ปลดแบนแล้ว')) openKeyDrawer(code);
            return;
          }
          if (a === 'delete') {
            if (await modal.confirm({ title: 'ลบคีย์ถาวร', message: 'ลบคีย์นี้ออกจากระบบถาวร? (โควตาไม่คืน)', detail: code, okText: 'ลบถาวร', variant: 'danger-solid' }) && await runResellerAct('/api/reseller/keys/delete', { key: code }, 'ลบคีย์แล้ว', true)) drawer.close();
          }
        };
      }
    });
  }

  /* ---------- Theme Customizer Modal ---------- */
  function openThemeModal() {
    const t = theme.get();
    modal.open({
      title: 'ปรับธีมสี',
      body: `<div class="stack" style="gap:14px">
        <div class="field"><span>โหมดการแสดงผล</span>
          <div class="segmented" id="__tmMode">
            <button class="${t.mode === 'light' ? 'active' : ''}" data-m="light">${ico('sun', 'sm')} สว่าง</button>
            <button class="${t.mode === 'dark' ? 'active' : ''}" data-m="dark">${ico('moon', 'sm')} มืด</button>
          </div>
        </div>
        <div class="field"><span>สีหลัก (Accent)</span>
          <div class="swatches">${PRESETS.map((p) => `<button type="button" class="swatch${p.color === t.accent ? ' active' : ''}" data-c="${p.color}"><i style="background:${p.color}"></i>${esc(p.name)}</button>`).join('')}</div>
          <div class="row" style="margin-top:8px"><input type="color" id="__tmCol" value="${esc(t.accent || '#2563eb')}" style="width:44px;height:34px;padding:2px" /><code id="__tmHex" class="mono sub">${esc(t.accent || '#2563eb')}</code></div>
        </div>
      </div>`,
      foot: '<button type="button" class="btn ghost" id="__tmReset">รีเซ็ต</button><button type="button" class="btn primary" data-mclose="1">เสร็จสิ้น</button>',
      onMount: ({ body, foot }) => {
        const syncPick = () => {
          const cur = theme.get();
          const curCol = (cur.accent || '#2563eb').toLowerCase();
          body.querySelectorAll('[data-m]').forEach((b) => b.classList.toggle('active', b.dataset.m === cur.mode));
          body.querySelectorAll('[data-c]').forEach((b) => b.classList.toggle('active', b.dataset.c.toLowerCase() === curCol));
          const colIn = body.querySelector('#__tmCol'); if (colIn) colIn.value = curCol;
          const hexEl = body.querySelector('#__tmHex'); if (hexEl) hexEl.textContent = curCol;
        };
        body.onclick = (e) => {
          const m = e.target.closest('[data-m]'); if (m) { theme.apply({ mode: m.dataset.m }); syncPick(); return; }
          const c = e.target.closest('[data-c]'); if (c) { theme.apply({ accent: c.dataset.c }); syncPick(); }
        };
        body.querySelector('#__tmCol').oninput = (e) => { theme.apply({ accent: e.target.value }); body.querySelector('#__tmHex').textContent = e.target.value; body.querySelectorAll('[data-c]').forEach((b) => b.classList.toggle('active', b.dataset.c.toLowerCase() === e.target.value.toLowerCase())); };
        foot.querySelector('#__tmReset').onclick = () => { theme.apply({ mode: 'dark', accent: '' }); syncPick(); };
      }
    });
  }

  /* ---------- Reseller Bot Orders (Self-Service Approve / Reject) ---------- */
  const ORD_ST = { pending: ['รอตรวจ', 'warn'], processing: ['กำลังออกคีย์', 'info'], paid: ['ชำระแล้ว', 'ok'], rejected: ['ปฏิเสธ', 'crit'] };
  function renderOrders() {
    const q = ($('ordSearch')?.value || '').trim().toLowerCase();
    const sf = $('ordStatusFilter')?.value || 'all';
    const pendCnt = ORDERS.filter((o) => o.status === 'pending' || o.status === 'processing').length;
    if ($('navOrdersCount')) $('navOrdersCount').textContent = pendCnt || '';
    const list = ORDERS.filter((o) => {
      if (sf !== 'all' && o.status !== sf) return false;
      if (!q) return true;
      const hay = [o.order_code, o.discord_username, o.discord_id, o.key_code, o.slip_ref, o.note, o.game, o.plan].filter(Boolean).join(' ').toLowerCase();
      return hay.includes(q);
    });
    if ($('ordCount')) $('ordCount').textContent = `${list.length} / ${ORDERS.length} รายการ`;
    const tb = $('ordList');
    if (!tb) return;
    tb.innerHTML = list.length ? list.map((o) => {
      const [stTxt, stCls] = ORD_ST[o.status] || [o.status || '-', ''];
      const canDecide = o.status === 'pending' || o.status === 'processing';
      return `<tr>
        <td><div class="mono" style="font-weight:700">${esc(o.order_code || '-')}</div><span class="sub">${o.created_at ? fmtTs(o.created_at) : ''}</span></td>
        <td><div>${esc(o.discord_username || '-')}</div><span class="sub mono">${esc(o.discord_id || '')}</span></td>
        <td>${gamePill(o.game)} <span class="mono">${esc(planLabel(o.plan))}</span><div class="sub">${esc(platLabel(o.platform))}</div></td>
        <td class="mono" style="font-weight:700">${fmtMoney(o.price || 0)}</td>
        <td><span class="badge ${stCls}">${esc(stTxt)}</span></td>
        <td>${o.key_code ? `<span class="key-copy-pill" data-copy-key="${esc(o.key_code)}" title="คลิกเพื่อคัดลอกคีย์">${esc(o.key_code)} ${ico('copy', 'sm')}</span>` : '<span class="muted">-</span>'}</td>
        <td><div class="mono sub">${esc(o.slip_ref || '-')}</div><div class="sub truncate" style="max-width:160px" title="${esc(o.note || '')}">${esc(o.note || '')}</div></td>
        <td style="white-space:nowrap">${canDecide
          ? `<div class="row" style="gap:4px"><button type="button" class="btn ok xs" data-oact="approve" data-ocode="${esc(o.order_code)}">อนุมัติ</button><button type="button" class="btn danger xs" data-oact="reject" data-ocode="${esc(o.order_code)}">ปฏิเสธ</button></div>`
          : `<span class="sub">${esc(o.decided_by || '-')}</span>`}</td>
      </tr>`;
    }).join('') : '<tr><td colspan="8" class="empty">-- ยังไม่มีออเดอร์ของร้าน --</td></tr>';
  }
  async function loadOrders() {
    try {
      const d = await api('/api/reseller/orders');
      ORDERS = d.orders || [];
      renderOrders();
    } catch (e) { if (e.message !== 'unauthorized') toast('โหลดออเดอร์ไม่สำเร็จ: ' + e.message, 'err'); }
  }

  /* ---------- Analytics, Downloads, Issues ---------- */
  async function loadAnalytics() {
    const sel = $('anaRange').value;
    let qs = '?days=' + (parseInt(sel, 10) || 0), label = sel === '0' ? 'ทั้งหมด' : sel + ' วันล่าสุด';
    if (sel === 'custom') {
      const fv = $('anaFrom').value, tv = $('anaTo').value;
      const from = fv ? Math.floor(new Date(fv + 'T00:00:00').getTime() / 1000) : 0;
      const to = tv ? Math.floor(new Date(tv + 'T23:59:59').getTime() / 1000) : 0;
      qs = `?from=${from}&to=${to}`; label = `${fv || 'เริ่มต้น'} – ${tv || 'วันนี้'}`;
    }
    try {
      const data = await api('/api/reseller/analytics' + qs);
      const t = data.totals || {}, games = data.games || [], total = Number(t.revenue || 0);
      $('anaRangeLabel').textContent = label;
      $('stRev').textContent = fmtMoney(total);
      $('stAnaKeys').textContent = Number(t.keys_total || 0).toLocaleString('th-TH');
      $('stAnaActive').textContent = Number(t.keys_active || 0).toLocaleString('th-TH');
      $('stAnaGames').textContent = games.filter((g) => Number(g.revenue || 0) > 0).length;
      $('anaTotalLabel').textContent = 'รวม ' + fmtMoney(total);
      $('anaPlatTotalLabel').textContent = 'รวม ' + fmtMoney(total);

      const R = 52, C = 2 * Math.PI * R; let off = 0;
      const segs = total > 0 ? games.filter((g) => Number(g.revenue || 0) > 0).map((g) => {
        const len = Number(g.revenue) / total * C;
        const s = `<circle cx="70" cy="70" r="${R}" fill="none" stroke="${gameColor(g.game)}" stroke-width="19" stroke-dasharray="${len.toFixed(2)} ${(C - len).toFixed(2)}" stroke-dashoffset="${(-off).toFixed(2)}" transform="rotate(-90 70 70)"/>`;
        off += len; return s;
      }).join('') : '';
      $('anaDonut').innerHTML = `<svg viewBox="0 0 140 140" width="156" height="156"><circle cx="70" cy="70" r="${R}" fill="none" stroke="var(--surface-3)" stroke-width="19"/>${segs}<text x="70" y="66" text-anchor="middle" fill="var(--text)" font-size="13" font-weight="700">${esc(fmtMoney(total))}</text><text x="70" y="82" text-anchor="middle" fill="var(--muted)" font-size="9.5">รายได้รวม</text></svg>`;
      $('anaLegend').innerHTML = games.map((g) => `<div class="row between"><span class="row" style="gap:6px"><i style="width:9px;height:9px;border-radius:50%;background:${gameColor(g.game)};display:inline-block"></i>${esc(g.label || g.game)}</span><span class="mono">${fmtMoney(g.revenue)} <span class="muted">${Number(g.share || 0).toFixed(1)}%</span></span></div>`).join('') || '<div class="sub">-- ไม่มีข้อมูล --</div>';
      $('anaBody').innerHTML = games.length ? games.map((g) => `<tr><td>${gamePill(g.game)}</td><td class="mono">${Number(g.keys_total || 0)}</td><td class="mono">${Number(g.keys_active || 0)}</td><td class="mono" style="font-weight:700">${fmtMoney(g.revenue)}</td><td><div class="row" style="gap:6px"><div class="bar-track" style="max-width:70px"><i class="bar-fill-x" style="background:${gameColor(g.game)};transform:scaleX(${(Math.min(100, Number(g.share || 0)) / 100).toFixed(3)})"></i></div><span class="mono sub">${Number(g.share || 0).toFixed(1)}%</span></div></td></tr>`).join('') : '<tr><td colspan="5" class="empty">-- ไม่มีข้อมูล --</td></tr>';
      const plats = (data.gamePlatforms || []).filter((p) => Number(p.keys_total || 0) > 0);
      $('anaPlatBody').innerHTML = plats.length ? plats.map((p) => `<tr><td>${gamePill(p.game)}</td><td>${platPill(p.platform)}</td><td class="mono">${Number(p.keys_total || 0)}</td><td class="mono">${Number(p.keys_active || 0)}</td><td class="mono" style="font-weight:700">${fmtMoney(p.revenue)}</td><td class="mono sub">${Number(p.share || 0).toFixed(1)}%</td></tr>`).join('') : '<tr><td colspan="6" class="empty">-- ไม่มีข้อมูล --</td></tr>';
    } catch (e) { if (e.message !== 'unauthorized') toast('โหลดวิเคราะห์ไม่สำเร็จ: ' + e.message, 'err'); }
  }

  async function loadDownloads() {
    try {
      const data = await api('/api/reseller/download-links');
      const url = location.origin + (data.share_path || ('/shop/' + (ME?.reseller?.discord_id || '')));
      $('rdlShareUrl').value = url; $('rdlOpen').href = url;
      const games = data.games || [];
      $('rdlMeta').textContent = games.length ? `${games.length} เกม` : 'ยังไม่มีลิงก์';
      $('rdlList').innerHTML = games.length ? games.map((g) => `<div class="rdl-game"><div style="margin-bottom:6px">${gamePill(g.game)}</div>${
        (g.platforms || []).map((p) => `<div class="rdl-plat">${platPill(p.platform)}${(p.links || []).map((l) => l.kind === 'text'
          ? `<div class="stack" style="gap:5px;padding:6px 0"><div class="rdl-link"><span class="row" style="gap:6px">${esc(l.label || 'ข้อความ')} <span class="badge accent">ข้อความ Copy</span></span><button class="btn primary xs" type="button" data-curl="${esc(l.url)}">${ico('copy', 'sm')} คัดลอก</button></div><pre class="code-box" style="max-height:110px">${esc(l.url || '')}</pre></div>`
          : `<div class="rdl-link"><span>${esc(l.label || 'ดาวน์โหลด')}</span><span class="row" style="gap:5px"><a class="btn xs" target="_blank" rel="noopener" href="${esc(l.url)}">เปิด</a><button class="btn ghost xs" type="button" data-curl="${esc(l.url)}">คัดลอก</button></span></div>`).join('')}</div>`).join('')
      }</div>`).join('') : '<div class="sub">ยังไม่มีลิงก์สำหรับร้านนี้</div>';
    } catch (e) { if (e.message !== 'unauthorized') toast(e.message, 'err'); }
  }

  async function loadIssues() {
    if ($('issGame').options.length <= 1) $('issGame').innerHTML = '<option value="">-- ไม่ระบุ --</option>' + (ME?.games || []).map((g) => `<option value="${esc(g.key)}">${esc(g.label)}</option>`).join('');
    try {
      const data = await api('/api/reseller/issues');
      const list = data.issues || [];
      $('navIssuesCount').textContent = list.filter((x) => (x.status || 'new') !== 'done').length || '';
      $('issMeta').textContent = list.length ? list.length + ' เรื่อง' : '';
      $('issList').innerHTML = list.length ? list.map((x) => {
        const [stTxt, stCls] = ISSUE_ST[x.status || 'new'] || [x.status, ''];
        return `<div class="iss-card"><div class="row between"><strong style="font-size:13px">${esc(x.title || '-')}</strong><span class="badge ${stCls}">${esc(stTxt)}</span></div>
          <span class="sub">${fmtTs(x.created_at)}${x.key_code ? ' · ' + esc(x.key_code) : ''}</span>
          <div style="margin-top:6px;white-space:pre-wrap;font-size:12.5px">${esc(x.detail || '')}</div>
          ${x.admin_note ? `<div class="iss-note"><b>แอดมิน:</b> ${esc(x.admin_note)}</div>` : ''}</div>`;
      }).join('') : '<div class="sub">ยังไม่มีปัญหาที่แจ้งไว้</div>';
    } catch (e) { if (e.message !== 'unauthorized') toast(e.message, 'err'); }
  }

  function switchPage(page) {
    activePage = page;
    document.querySelectorAll('#sidebarNav .nav-item').forEach((b) => b.classList.toggle('active', b.dataset.page === page));
    document.querySelectorAll('.main-scroll .page').forEach((p) => {
      const show = p.dataset.page === page;
      p.classList.toggle('hidden', !show);
      if (show) { p.classList.remove('view-enter'); void p.offsetWidth; p.classList.add('view-enter'); }
    });
    $('pageTitle').textContent = PAGE_TITLE[page] || page;
    $('dashView').classList.remove('sb-open');
    if (page === 'keys') { renderKeys(false); requestAnimationFrame(() => { fitTableWrap($('rKeysWrap')); vtable.refresh(); }); }
    if (page === 'orders') loadOrders();
    if (page === 'analytics') loadAnalytics();
    if (page === 'downloads') loadDownloads();
    if (page === 'issues') loadIssues();
  }

  async function loadMe() {
    ME = await api('/api/reseller/me');
    if (ME.reseller?.status === 'suspended') { showSuspended(); return false; }
    $('loginView').classList.add('hidden'); $('suspendedView').classList.add('hidden'); $('dashView').classList.remove('hidden');
    renderMe(); return true;
  }
  async function loadKeys() {
    const d = await api('/api/reseller/keys');
    KEYS = (d.keys || []).map(indexKey);
    renderKeys(false);
    if (activePage === 'keys') requestAnimationFrame(() => { fitTableWrap($('rKeysWrap')); vtable.refresh(); });
  }
  async function refreshAll() {
    try {
      if (await loadMe()) {
        await Promise.all([loadKeys(), loadOrders(), loadIssues()]);
        if (activePage === 'analytics') await loadAnalytics();
        if (activePage === 'downloads') await loadDownloads();
      }
    } catch (e) { if (e.message !== 'unauthorized') toast('โหลดข้อมูลไม่สำเร็จ: ' + e.message, 'err'); }
  }

  /* ---------- Events ---------- */
  $('sidebarNav').onclick = (e) => { const b = e.target.closest('.nav-item'); if (b) switchPage(b.dataset.page); };
  $('btnMenu').onclick = () => $('dashView').classList.toggle('sb-open');
  $('sidebarOverlay').onclick = () => $('dashView').classList.remove('sb-open');
  $('btnLogout').onclick = logout; $('btnLogout2').onclick = logout;
  $('btnTheme').onclick = openThemeModal;
  $('btnRefresh').onclick = () => { refreshAll(); toast('อัปเดตข้อมูลแล้ว'); };
  if ($('btnOrdRefresh')) $('btnOrdRefresh').onclick = loadOrders;
  if ($('ordSearch')) $('ordSearch').addEventListener('input', debounceRaf(renderOrders, 50));
  if ($('ordStatusFilter')) $('ordStatusFilter').onchange = renderOrders;
  if ($('ordList')) $('ordList').onclick = async (e) => {
    const ck = e.target.closest('[data-copy-key]');
    if (ck) { copyText(ck.dataset.copyKey, 'คัดลอกคีย์แล้ว: ' + ck.dataset.copyKey); ck.classList.add('copied'); setTimeout(() => ck.classList.remove('copied'), 700); return; }
    const b = e.target.closest('button[data-oact]');
    if (!b) return;
    const act = b.dataset.oact, code = b.dataset.ocode;
    if (act === 'approve') {
      if (!await modal.confirm({ title: 'อนุมัติออเดอร์ ' + code, message: 'ยืนยันอนุมัติและออกคีย์ให้ลูกค้าทันที? (จะส่งคีย์เข้าห้องบอทด้วย)', variant: 'ok' })) return;
      b.disabled = true;
      try {
        const r = await api('/api/reseller/orders/decide', { method: 'POST', body: JSON.stringify({ code, action: 'approve' }) });
        toast('อนุมัติสำเร็จ ออกคีย์: ' + (r.key || '-'));
        await Promise.all([loadOrders(), loadKeys(), loadMe()]);
      } catch (err) { toast('อนุมัติไม่สำเร็จ: ' + err.message, 'err'); b.disabled = false; }
      return;
    }
    if (act === 'reject') {
      const reason = await modal.prompt({ title: 'ปฏิเสธออเดอร์ ' + code, label: 'ระบุเหตุผล', value: 'สลิปไม่ถูกต้อง / ยอดไม่ตรง', okText: 'ยืนยันปฏิเสธ' });
      if (reason === null) return;
      try {
        await api('/api/reseller/orders/decide', { method: 'POST', body: JSON.stringify({ code, action: 'reject', reason: reason.trim() || 'ปฏิเสธโดยแผงลูก' }) });
        toast('ปฏิเสธออเดอร์แล้ว');
        await loadOrders();
      } catch (err) { toast('ไม่สำเร็จ: ' + err.message, 'err'); }
    }
  };
  $('btnAnaRefresh').onclick = loadAnalytics; $('btnAnaApply').onclick = loadAnalytics;
  $('anaRange').onchange = () => { const c = $('anaRange').value === 'custom'; $('anaCustomRange').classList.toggle('hidden', !c); loadAnalytics(); };
  $('btnRdlRefresh').onclick = loadDownloads;
  $('btnCopyRdlShare').onclick = () => copyText($('rdlShareUrl').value, 'คัดลอกลิงก์ร้านแล้ว');
  $('rdlList').onclick = (e) => { const b = e.target.closest('[data-curl]'); if (b) copyText(b.dataset.curl, 'คัดลอกแล้ว'); };
  $('btnIssuesRefresh').onclick = loadIssues;
  $('btnIssueSubmit').onclick = async () => {
    const payload = { category: $('issCategory').value, game: $('issGame').value, platform: $('issPlatform').value, key_code: $('issKey').value.trim(), title: $('issTitle').value.trim(), detail: $('issDetail').value.trim() };
    if (!payload.title || !payload.detail) { toast('กรอกหัวข้อและรายละเอียดก่อน', 'err'); return; }
    $('btnIssueSubmit').disabled = true;
    try { await api('/api/reseller/issues', { method: 'POST', body: JSON.stringify(payload) }); $('issTitle').value = ''; $('issDetail').value = ''; $('issKey').value = ''; toast('ส่งเรื่องให้แผงแม่แล้ว'); loadIssues(); }
    catch (e) { toast(e.message, 'err'); }
    finally { $('btnIssueSubmit').disabled = false; }
  };
  /* ---------- Centered Create Key Dialog (Admin-Parity + Quota Check) ---------- */
  function openCreateKeyDialog() {
    if (!ME) return;
    const enabled = new Set(ME.sale_games || []);
    const gameOpts = (ME.games || []).map((g) => `<option value="${esc(g.key)}"${enabled.has(g.key) ? '' : ' disabled'}>${esc(g.label)}${enabled.has(g.key) ? '' : ' (ปิดขาย)'}</option>`).join('');
    const planOpts = (ME.plans || []).map((p) => `<option value="${esc(p.key)}">${esc(p.label)}</option>`).join('') + '<option value="__custom">กำหนดเอง...</option>';
    const firstGame = (ME.games || []).find((g) => enabled.has(g.key))?.key || '';
    drawer.open({
      wide: true,
      title: 'สร้างคีย์ใหม่',
      sub: 'เลือกเกม แพลตฟอร์ม แพ็กเกจ และผูก Discord ID ผู้ซื้อ (ซิงก์ยศเกมให้อัตโนมัติ)',
      body: `<div class="stack" style="gap:12px">
        <div class="two-col">
          <label class="field"><span>เกม</span><select id="__rcGame">${gameOpts}</select></label>
          <label class="field"><span>แพลตฟอร์ม</span><select id="__rcPlat"></select></label>
        </div>
        <div class="notice" id="__rcQuota" style="padding:8px 12px;font-size:12px">กำลังตรวจสอบโควตา...</div>
        <div class="two-col">
          <label class="field"><span>แพ็กเกจ</span><select id="__rcPlan">${planOpts}</select></label>
          <label class="field"><span>จำนวนคีย์</span><input id="__rcCount" type="number" min="1" max="500" value="1" /></label>
        </div>
        <div id="__rcCustWrap" class="hidden">
          <label class="field"><span>จำนวนวัน (1-36500)</span><input id="__rcDays" type="number" min="1" max="36500" value="1" /></label>
        </div>
        <div class="two-col">
          <label class="field"><span>คีย์กำหนดเอง (เว้นว่าง = สุ่ม)</span><input id="__rcKey" class="mono" maxlength="64" placeholder="VIP-2026" /></label>
          <div class="field">
            <span>Discord ID ผู้ซื้อ (ซิงก์ยศเกมให้อัตโนมัติ)</span>
            <div class="row" style="gap:4px"><input id="__rcDid" class="mono" style="flex:1" maxlength="32" placeholder="123456789012345678" /><button type="button" class="btn ghost xs" id="__rcDidLook">ดึงรูป</button></div>
            <div id="__rcDidPrev"></div>
          </div>
        </div>
        <div class="two-col">
          <div class="field">
            <span>TikTok ลูกค้า (@ชื่อ หรือ ลิงก์)</span>
            <div class="row" style="gap:4px"><input id="__rcTt" style="flex:1" maxlength="120" placeholder="@username หรือ https://tiktok.com/@..." /><button type="button" class="btn ghost xs" id="__rcTtLook">ดึงรูป</button></div>
            <div id="__rcTtPrev"></div>
          </div>
          <div class="field">
            <span>Facebook ลูกค้า (ชื่อ หรือ ลิงก์)</span>
            <div class="row" style="gap:4px"><input id="__rcFb" style="flex:1" maxlength="120" placeholder="ชื่อเฟซ หรือ https://facebook.com/..." /><button type="button" class="btn ghost xs" id="__rcFbLook">ดึงรูป</button></div>
            <div id="__rcFbPrev"></div>
          </div>
        </div>
        <label class="field"><span>หมายเหตุ</span><input id="__rcNote" maxlength="200" placeholder="ชื่อลูกค้า / ช่องทางขาย" /></label>
        <label class="row" style="cursor:pointer"><input type="checkbox" id="__rcLock" checked /> <span>ล็อก HWID กับเครื่องแรก</span></label>
        <div id="__rcOutWrap" class="hidden">
          <div class="row between" style="margin-bottom:6px"><strong style="font-size:12px">ผลลัพธ์คีย์ที่สร้าง</strong><button type="button" class="btn xs" id="__rcCopy">${ico('copy', 'sm')} คัดลอกทั้งหมด</button></div>
          <pre id="__rcOut" class="code-box"></pre>
        </div>
      </div>`,
      foot: `<button type="button" class="btn ghost" data-dclose="1">ปิด</button><button type="button" class="btn primary" id="__rcGo">${ico('plus', 'sm')} สร้างคีย์</button>`,
      onMount: ({ body, foot }) => {
        const gEl = body.querySelector('#__rcGame');
        const pEl = body.querySelector('#__rcPlat');
        const plEl = body.querySelector('#__rcPlan');
        const cw = body.querySelector('#__rcCustWrap');
        const qBox = body.querySelector('#__rcQuota');
        const btn = foot.querySelector('#__rcGo');
        if (firstGame) gEl.value = firstGame;

        const syncPlats = () => {
          const curG = gameObj(gEl.value);
          const allowed = new Set(curG.platforms || (ME.platforms || []).map((p) => p.key));
          const list = (ME.platforms || []).filter((p) => allowed.has(p.key));
          const prev = pEl.value;
          pEl.innerHTML = (list.length ? list : (ME.platforms || [])).map((p) => {
            const q = quotaOf(gEl.value, p.key);
            const rem = Math.max(0, q.quota - q.used);
            return `<option value="${esc(p.key)}">${esc(p.label)} (เหลือ ${rem})</option>`;
          }).join('');
          if ([...pEl.options].some((o) => o.value === prev)) pEl.value = prev;
        };
        const syncHint = () => {
          const g = gEl.value, p = pEl.value, q = quotaOf(g, p), rem = Math.max(0, q.quota - q.used);
          const ok = enabled.has(g) && rem > 0;
          qBox.className = 'notice ' + (ok ? 'ok' : 'warn');
          qBox.textContent = !enabled.has(g) ? 'เกมนี้ปิดการขายอยู่' : `โควตาคงเหลือ: ${rem} คีย์ (ใช้แล้ว ${q.used}/${q.quota})`;
          btn.disabled = !ok;
        };
        gEl.onchange = () => { syncPlats(); syncHint(); };
        pEl.onchange = syncHint;
        plEl.onchange = () => cw.classList.toggle('hidden', plEl.value !== '__custom');
        syncPlats(); syncHint();

        let lastLines = [];
        const wireRc = (plat, iId, bId, pId) => {
          const inp = body.querySelector(iId), btnL = body.querySelector(bId), prev = body.querySelector(pId);
          btnL.onclick = () => lookupSocialPreview(plat, inp.value, prev, btnL);
          inp.addEventListener('blur', () => { if (inp.value.trim()) lookupSocialPreview(plat, inp.value, prev, btnL); else prev.innerHTML = ''; });
        };
        wireRc('discord', '#__rcDid', '#__rcDidLook', '#__rcDidPrev');
        wireRc('tiktok', '#__rcTt', '#__rcTtLook', '#__rcTtPrev');
        wireRc('facebook', '#__rcFb', '#__rcFbLook', '#__rcFbPrev');
        body.querySelector('#__rcCopy').onclick = () => copyText(lastLines.join('\n'), 'คัดลอกคีย์ทั้งหมดแล้ว');
        btn.onclick = async () => {
          const plan = plEl.value;
          const payload = {
            game: gEl.value,
            platform: pEl.value,
            plan,
            count: Math.max(1, Math.floor(Number(body.querySelector('#__rcCount').value) || 1)),
            custom_key: body.querySelector('#__rcKey').value.trim(),
            discord_id: body.querySelector('#__rcDid').value.trim(),
            tiktok_id: body.querySelector('#__rcTt').value.trim(),
            facebook_id: body.querySelector('#__rcFb').value.trim(),
            note: body.querySelector('#__rcNote').value.trim(),
            hwid_lock: body.querySelector('#__rcLock').checked ? 1 : 0
          };
          if (plan === '__custom') {
            const d = Math.floor(Number(body.querySelector('#__rcDays').value) || 0);
            if (d < 1 || d > 36500) { toast('จำนวนวันต้องอยู่ระหว่าง 1-36500', 'err'); return; }
            payload.custom_days = d;
          }
          btn.disabled = true;
          try {
            const r = await api('/api/reseller/keys/generate', { method: 'POST', body: JSON.stringify(payload) });
            const detMap = Object.fromEntries((r.key_details || []).map((d) => [d.key_code, d.hwid_reset_code || '']));
            lastLines = (r.keys || []).map((k) => detMap[k] ? `${k}  |  Reset HWID: ${detMap[k]}` : k);
            body.querySelector('#__rcOut').textContent = lastLines.join('\n');
            body.querySelector('#__rcOutWrap').classList.remove('hidden');
            body.querySelector('#__rcKey').value = '';
            body.querySelector('#__rcDid').value = '';
            body.querySelector('#__rcTt').value = '';
            body.querySelector('#__rcFb').value = '';
            body.querySelector('#__rcNote').value = '';
            toast(`สร้างคีย์สำเร็จ ${lastLines.length} คีย์`);
            await Promise.all([loadMe(), loadKeys()]);
            syncPlats(); syncHint();
          } catch (e) {
            const d = e.data || {};
            toast(e.message === 'quota_exceeded' ? `โควตาไม่พอ (เหลือ ${d.remaining ?? 0})` : (e.message === 'invalid_discord_id' ? 'Discord ID ไม่ถูกต้อง (ต้องเป็นตัวเลข 15-25 หลัก)' : e.message), 'err');
            if (e.message === 'reseller_suspended') showSuspended();
          } finally { syncHint(); }
        };
      }
    });
  }

  const wirePageLook = (plat, iId, bId, pId) => {
    const inp = $(iId), btnL = $(bId), prev = $(pId);
    if (!inp || !btnL || !prev) return;
    btnL.onclick = () => lookupSocialPreview(plat, inp.value, prev, btnL);
    inp.addEventListener('blur', () => { if (inp.value.trim()) lookupSocialPreview(plat, inp.value, prev, btnL); else prev.innerHTML = ''; });
  };
  wirePageLook('discord', 'genDiscordId', 'genDidLook', 'genDidPrev');
  wirePageLook('tiktok', 'genTiktokId', 'genTtLook', 'genTtPrev');
  wirePageLook('facebook', 'genFacebookId', 'genFbLook', 'genFbPrev');

  $('btnGen').onclick = async () => {
    const plan = $('genPlan').value;
    const payload = {
      game: $('genGame').value,
      platform: $('genPlatform').value,
      plan,
      count: Math.max(1, Math.floor(Number($('genCount').value) || 1)),
      custom_key: $('genCustomKey')?.value.trim() || '',
      discord_id: $('genDiscordId')?.value.trim() || '',
      tiktok_id: $('genTiktokId')?.value.trim() || '',
      facebook_id: $('genFacebookId')?.value.trim() || '',
      note: $('genNote').value.trim(),
      hwid_lock: $('genHwidLock')?.checked === false ? 0 : 1
    };
    if (plan === '__custom') { const d = Math.floor(Number($('genCustomDays').value) || 0); if (d < 1 || d > 36500) { toast('จำนวนวันต้องอยู่ระหว่าง 1-36500', 'err'); return; } payload.custom_days = d; }
    $('btnGen').disabled = true;
    try {
      const r = await api('/api/reseller/keys/generate', { method: 'POST', body: JSON.stringify(payload) });
      $('genNote').value = '';
      if ($('genCustomKey')) $('genCustomKey').value = '';
      if ($('genDiscordId')) $('genDiscordId').value = '';
      if ($('genTiktokId')) $('genTiktokId').value = '';
      if ($('genFacebookId')) $('genFacebookId').value = '';
      await Promise.all([loadMe(), loadKeys()]);
      const detMap = Object.fromEntries((r.key_details || []).map((d) => [d.key_code, d.hwid_reset_code || '']));
      const keys = r.keys || [];
      const lines = keys.map((k) => detMap[k] ? `${k}  |  Reset HWID: ${detMap[k]}` : k);
      modal.open({
        title: `สร้างคีย์สำเร็จ ${keys.length} คีย์`,
        body: `<pre class="code-box">${esc(lines.join('\n'))}</pre>`,
        foot: `<button type="button" class="btn ghost" data-mclose="1">ปิด</button><button type="button" class="btn primary" id="__cpGen">${ico('copy', 'sm')} คัดลอกทั้งหมด</button>`,
        onMount: ({ foot }) => { foot.querySelector('#__cpGen').onclick = () => copyText(lines.join('\n'), 'คัดลอกคีย์ทั้งหมดแล้ว'); }
      });
    } catch (e) {
      const d = e.data || {};
      toast(e.message === 'quota_exceeded' ? `โควตาไม่พอ (เหลือ ${d.remaining ?? 0})` : (e.message === 'invalid_discord_id' ? 'Discord ID ไม่ถูกต้อง (ต้องเป็นตัวเลข 15-25 หลัก)' : e.message), 'err');
      if (e.message === 'reseller_suspended') showSuspended();
    } finally { $('btnGen').disabled = false; updateGenHint(); }
  };

  $('keysList').onclick = (e) => {
    if (e.target.closest('a')) return;
    const ck = e.target.closest('[data-copy-key]');
    if (ck) {
      copyText(ck.dataset.copyKey, 'คัดลอกคีย์แล้ว: ' + ck.dataset.copyKey);
      ck.classList.add('copied');
      setTimeout(() => ck.classList.remove('copied'), 700);
      return;
    }
    const didBtn = e.target.closest('[data-copy-did]');
    if (didBtn) { copyText(didBtn.dataset.copyDid, 'คัดลอก Discord ID แล้ว'); return; }
    const b = e.target.closest('button');
    if (b) {
      if (b.dataset.kc) copyText(b.dataset.kc, 'คัดลอกคีย์แล้ว');
      else if (b.dataset.ke) openExtendModal(b.dataset.ke);
      else if (b.dataset.km) openKeyDrawer(b.dataset.km);
      return;
    }
    const tr = e.target.closest('tr[data-rk]');
    if (tr) openKeyDrawer(tr.dataset.rk);
  };
  $('dashView').addEventListener('click', (e) => {
    if (e.target.closest('[data-open-create]')) { openCreateKeyDialog(); return; }
    const g = e.target.closest('[data-go]');
    if (g) switchPage(g.dataset.go);
  });
  if ($('btnTopCreate')) $('btnTopCreate').onclick = openCreateKeyDialog;
  $('keySearch').addEventListener('input', debounceRaf(() => renderKeys(true), 50));
  $('keyStatusFilter').onchange = () => renderKeys(true);
  if ($('keyGameFilter')) $('keyGameFilter').onchange = () => renderKeys(true);
  $('genPlatform').onchange = updateGenHint; $('genPlan').onchange = syncPlanCustom;

  const qs = new URLSearchParams(location.search);
  if (qs.get('login_error')) { $('loginErr').textContent = LOGIN_ERR[qs.get('login_error')] || ('Login ไม่สำเร็จ: ' + qs.get('login_error')); $('loginErr').classList.remove('hidden'); }
  refreshAll();
})();
