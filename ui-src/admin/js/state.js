/* Admin State, Dynamic Game Catalog, 1-Click Platform Pills, API Client & SWR Cache */
const App = (() => {
  'use strict';
  const { $, esc, ico, toast, modal, copyText } = UI;

  const GAMES = {
    shootingpoint: { label: 'ShootingPoint', short: 'PB', color: '#8b5cf6', url: 'https://shootingpoint.xyz/', platforms: ['pc', 'pc_bypass', 'mobile', 'ios', 'android_macro', 'android_macro_ext', 'ios_macro', 'ios_macro_ext'] },
    sfgo: { label: 'Special Force GO', short: 'SFGO', color: '#3b82f6', url: 'https://sfgo.net/', platforms: ['pc', 'pc_bypass', 'mobile', 'ios', 'android_macro', 'android_macro_ext', 'ios_macro', 'ios_macro_ext'] },
    pbmobile: { label: 'PBMobile.ch (INDO)', short: 'PBM', color: '#10b981', url: 'https://pbmobile.ch/', platforms: ['pc', 'pc_bypass', 'mobile', 'ios', 'android_macro', 'android_macro_ext', 'ios_macro', 'ios_macro_ext'] },
    sdplus: { label: 'SDPLUS (SF Plus)', short: 'SDPLUS', color: '#f59e0b', url: 'https://sf-plus.co/', platforms: ['pc', 'pc_bypass', 'mobile', 'ios', 'android_macro', 'android_macro_ext', 'ios_macro', 'ios_macro_ext'] },
  };
  const GAME_KEYS = Object.keys(GAMES);
  const PLATFORMS = [
    { key: 'pc', label: 'PC-FULLOPTION', short: 'PC Full' },
    { key: 'pc_bypass', label: 'PC-BYPASSMOBILE', short: 'PC Bypass' },
    { key: 'mobile', label: 'APK โปร (Android)', short: 'APK โปร' },
    { key: 'ios', label: 'iOS โปร (IPA)', short: 'iOS โปร' },
    { key: 'android_macro', label: 'APK มาโคร', short: 'APK มาโคร' },
    { key: 'android_macro_ext', label: 'APK-MACRO_EXTERNAL', short: 'APK Macro Ext' },
    { key: 'ios_macro', label: 'iOS มาโคร', short: 'iOS มาโคร' },
    { key: 'ios_macro_ext', label: 'IOS-MACRO_EXTERNAL', short: 'iOS Macro Ext' },
  ];
  const PLAT_KEYS = PLATFORMS.map((p) => p.key);
  const PLAT_MAP = Object.fromEntries(PLATFORMS.map((p) => [p.key, p]));

  const STATUS_TH = { active: 'ใช้งานอยู่', unused: 'ยังไม่ถูกใช้', revoked: 'ถูกแบน' };
  const ACTION_TH = {
    admin_generate: 'สร้างคีย์', admin_revoke: 'แบนคีย์', admin_unban: 'ปลดแบน',
    admin_reset_hwid: 'รีเซ็ตรหัสเครื่อง', admin_note: 'แก้หมายเหตุ', admin_platform: 'เปลี่ยนแพลตฟอร์ม',
    admin_extend: 'เพิ่มเวลา', admin_reduce: 'ลดเวลา', admin_delete: 'ลบคีย์', admin_freeze: 'ระงับชั่วคราว', admin_unfreeze: 'ปลดระงับ',
    admin_hwid_lock: 'ล็อก HWID', admin_hwid_unlock: 'ปลดล็อก HWID', admin_games: 'แก้เกมที่ผูก',
    self_reset_hwid: 'ผู้ใช้รีเซ็ตเครื่องเอง (Discord)', self_bind_key: 'ลูกค้าผูกคีย์เข้า Discord เอง', hwid_request_created: 'ส่งคำขอรีเซ็ต HWID',
    hwid_request_approved: 'อนุมัติรีเซ็ต HWID', hwid_request_denied: 'ปฏิเสธรีเซ็ต HWID',
    admin_ip_ban: 'แบน IP', admin_ip_unban: 'ปลดแบน IP',
    activate_first: 'เปิดใช้งานครั้งแรก', activate_ok: 'เปิดใช้งานสำเร็จ', activate_rebind: 'เปิดใช้งานซ้ำ',
    activate_fail: 'เปิดใช้งานไม่สำเร็จ', heartbeat_expired: 'เซสชันหมดอายุ',
    watermark_issued: 'ออกรหัสลายน้ำ', tamper_detected: 'ตรวจพบการดัดแปลง', auto_ban: 'แบนอัตโนมัติ',
    guard_changed: 'ไฟล์ guard เปลี่ยน', guard_watch_update: 'Guard อัปเดตอัตโนมัติ', guard_watch_fail: 'Guard ตรวจไม่ผ่าน',
    order_paid: 'ชำระเงินอัตโนมัติ', order_slip_fail: 'ตรวจสลิปไม่ผ่าน', order_cancelled: 'ยกเลิกคำสั่งซื้อ',
    hwid_self_reset: 'รีเซ็ต HWID ด้วยรหัสเอง', self_reset_fail: 'ใส่รหัสรีเซ็ตผิด',
    reseller_generate: 'แผงลูก: สร้างคีย์', reseller_extend: 'แผงลูก: เพิ่มเวลา', reseller_reset_hwid: 'แผงลูก: รีเซ็ต HWID',
    reseller_hwid_lock: 'แผงลูก: ล็อก HWID', reseller_hwid_unlock: 'แผงลูก: ปลดล็อก HWID',
    reseller_freeze: 'แผงลูก: พักคีย์', reseller_unfreeze: 'แผงลูก: ปลดพัก', reseller_note: 'แผงลูก: แก้หมายเหตุ',
    reseller_revoke: 'แผงลูก: แบนคีย์', reseller_unban: 'แผงลูก: ปลดแบน', reseller_delete: 'แผงลูก: ลบคีย์',
    reseller_login: 'แผงลูก: เข้าสู่ระบบ', reseller_logout: 'แผงลูก: ออกจากระบบ',
    admin_reseller_save: 'บันทึกร้านตัวแทน', admin_reseller_status: 'เปลี่ยนสถานะร้าน',
    admin_reseller_delete: 'ลบร้านตัวแทน', admin_reseller_impersonate: 'สวมสิทธิ์แผงลูก',
    admin_reseller_revoke_keys: 'ระงับคีย์ทั้งร้าน', admin_reseller_unban_keys: 'ปลดระงับคีย์ทั้งร้าน',
    admin_download_blocked: 'ตั้งค่างดดาวน์โหลด', admin_reseller_assign: 'ย้ายคีย์ไปแผงลูก',
    reseller_issue_create: 'แผงลูก: แจ้งปัญหา', admin_issue_move: 'เลื่อนสถานะงาน', admin_issue_delete: 'ลบงาน',
    admin_reseller_bot_save: 'บันทึกบอทแผงลูก', admin_reseller_bot_delete: 'ลบบอทแผงลูก',
    payload_v2_fetch: 'ดึง Payload (PBV2)', payload_ios_macro_fetch: 'ดึง Payload (iOS Macro)', payload_downgrade_blocked: 'บล็อกการลดระดับ PBV2', payload_rate_limited: 'บล็อกยิง Payload ถี่เกินกำหนด',
  };
  const REASON_TH = {
    invalid_duration: 'รูปแบบเวลาไม่ถูกต้อง (เช่น 3h, 7d, 30)',
    duration_out_of_range: 'ระยะเวลาต้องอยู่ระหว่าง 1 นาที ถึง 10 ปี',
    not_found: 'ไม่พบข้อมูลนี้',
    unauthorized: 'Admin Key ไม่ถูกต้องหรือหมดอายุ',
    missing_key: 'ไม่ได้ระบุคีย์',
    unknown_game: 'ไม่รู้จักเกมนี้',
    invalid_game_key: 'รหัสเกมต้องเป็น a-z, 0-9, - หรือ _ เท่านั้น',
    cannot_delete_last_game: 'ต้องมีเกมในระบบอย่างน้อย 1 เกม',
    invalid_url: 'ลิงก์ต้องขึ้นต้นด้วย https:// หรือ r2://',
    missing_game: 'ไม่ได้ระบุเกม',
    key_frozen: 'คีย์ถูกระงับชั่วคราว',
    no_bot_message_found: 'ไม่พบข้อความของบอทในห้องนี้',
    no_bot_token: 'worker ไม่มี DISCORD_BOT_TOKEN',
    missing_channel_id: 'ต้องมี Channel ID ก่อน',
  };

  const VIEW_META = {
    dash: ['แดชบอร์ด', 'สถานะระบบ ผู้ใช้ออนไลน์ คีย์ใกล้หมดอายุ และกิจกรรมล่าสุด'],
    live: ['จอคุมเครื่อง (Live Wall)', 'หน้าจอมอนิเตอร์รวมเครื่องออนไลน์ทั้งหมดแบบห้องคอม คุมได้ทีละหลายเครื่อง'],
    analytics: ['วิเคราะห์ & ปฏิทิน', 'รายได้และผู้เล่นแยกตามเกม พร้อมปฏิทินกิจกรรมรายชั่วโมง'],
    keys: ['จัดการคีย์', 'ค้นหา สร้าง ต่ออายุ ระงับ และจัดการคีย์ทั้งหมด (Virtual 60fps)'],
    orders: ['เกม ออเดอร์ & ราคา', 'แคตตาล็อกเกมที่เดียว: ราคา สร้างคีย์ ลิงก์ดาวน์โหลด แผงลูก เมนูซื้อบอท และยศ Discord'],
    hwid: ['คำขอรีเซ็ต HWID', 'ตรวจสอบและอนุมัติคำขอปลดล็อกเครื่องจากลูกค้า'],
    board: ['บอร์ดงานแผงลูก', 'ติดตามและลากเปลี่ยนสถานะปัญหาที่ร้านตัวแทนส่งมา'],
    resellers: ['แผงลูก & บอท', 'จัดการโควตาร้านตัวแทน สวมสิทธิ์ และตั้งค่าบอทแผงลูก'],
    downloads: ['ดาวน์โหลด', 'ประวัติดาวน์โหลดโปรแกรม และสถิติโหลดของลูกค้า'],
    iosmacro: ['ROGMacroIOS · เว็บเกมที่อนุญาต', 'กำหนดเว็บไซต์เกมที่แอป ROGMacroIOS เปิดเล่นได้ (มีผลทันที ไม่ต้องบิลด์ IPA ใหม่)'],
    announcements: ['ประกาศหน้าใส่คีย์', 'ตั้งข้อความประกาศหน้าใส่คีย์แยกตามแต่ละแพลตฟอร์ม (มีผลทันที)'],
    discord: ['Discord Bot', 'แก้แผงข้อความ Discord พร้อมตัวอย่างสด และข้อความอัตโนมัติ'],
    hvh: ['ลงสมัคร Hack vs Hack', 'จัดการฟอร์มลงสมัคร HvH ยืนยันตัวตน 2 ชั้น (Discord OAuth + คีย์ลูกค้า) และส่งออก CSV'],
    system: ['บันทึก & ระบบ', 'ประวัติการใช้งาน แบน IP ตรวจสอบลายน้ำ และสถานะ Worker'],
    app: ['แอป & ประกาศ', 'ประกาศหน้าใส่คีย์ · ปิดปรับปรุง · Update Manifest · Payload · Live'],
  };

  const state = {
    adminKey: '',
    activeView: 'dash',
    keys: [],
    keysLoadedAt: 0,
    resellers: [],
    catalog: [],
    saleGames: [],
    blockedGames: [],
    lockdown: { locked: false, message: '' },
    dashRange: 7,
    views: {},
    loaded: {},
  };

  const catalogListeners = [];
  const onCatalogChange = (fn) => { catalogListeners.push(fn); };

  function applyCatalog(gamesList, saleGames, blockedGames) {
    if (Array.isArray(gamesList) && gamesList.length) {
      for (const k of Object.keys(GAMES)) delete GAMES[k];
      GAME_KEYS.length = 0;
      state.catalog = gamesList.map((g) => ({
        key: String(g.key),
        label: String(g.label || g.key),
        short: String(g.short || String(g.key).toUpperCase().slice(0, 8)),
        color: String(g.color || '#3b82f6'),
        url: String(g.url || ''),
        platforms: Array.isArray(g.platforms) && g.platforms.length ? g.platforms.slice() : PLAT_KEYS.slice(),
      }));
      for (const g of state.catalog) {
        GAMES[g.key] = g;
        GAME_KEYS.push(g.key);
      }
    }
    if (Array.isArray(saleGames)) state.saleGames = saleGames.slice();
    if (Array.isArray(blockedGames)) state.blockedGames = blockedGames.slice();
    for (const fn of catalogListeners) { try { fn(); } catch {} }
  }

  async function loadCatalog(force = false) {
    if (!force && state.catalog.length) return state.catalog;
    try {
      const data = await api('/api/admin/catalog');
      applyCatalog(data.games, data.sale_games, data.blocked_games);
    } catch {}
    return state.catalog;
  }

  /* ---------- Multi-Platform Helpers ---------- */
  function platformListOf(v) {
    if (!v) return [];
    const arr = Array.isArray(v) ? v : String(v).split(',');
    const out = [];
    for (const item of arr) {
      const s = String(item || '').trim().toLowerCase();
      if (PLAT_MAP[s] && !out.includes(s)) out.push(s);
    }
    return out;
  }
  function normalizePlatformList(v) {
    const s = String(v == null ? '' : v).trim().toLowerCase();
    if (!s || s === 'all' || s === '*') return '';
    const list = platformListOf(Array.isArray(v) ? v : s);
    if (!list.length || list.length >= PLAT_KEYS.length) return '';
    return PLAT_KEYS.filter((p) => list.includes(p)).join(',');
  }
  const platText = (v) => {
    const list = platformListOf(v);
    if (!list.length || list.length >= PLAT_KEYS.length) return 'ทุกแพลตฟอร์ม';
    if (list.length === 1) return PLAT_MAP[list[0]].label;
    return list.map((p) => PLAT_MAP[p].short).join(' + ');
  };
  const platShort = (v) => {
    const list = platformListOf(v);
    if (!list.length || list.length >= PLAT_KEYS.length) return 'ทุกแพลตฟอร์ม';
    return list.map((p) => PLAT_MAP[p].short).join('+');
  };

  /* ---------- 1-Click Smart Platform Pill Selector ---------- */
  const PLAT_ICO = { pc: 'monitor', mobile: 'phone', ios: 'phone', android_macro: 'zap', ios_macro: 'zap' };
  function renderPlatformPills(selectedVal = '', supportedPlats = PLAT_KEYS, disabled = false) {
    const allowed = Array.isArray(supportedPlats) && supportedPlats.length ? supportedPlats : PLAT_KEYS;
    const picked = platformListOf(selectedVal).filter((p) => allowed.includes(p));
    const isAll = picked.length === 0 || picked.length >= allowed.length;
    const dis = disabled ? ' disabled' : '';
    return `<button type="button" class="plat-pill-btn${isAll ? ' active' : ''}" data-pp="__all"${dis}>${ico('globe', 'sm')} ทั้งหมด</button>` +
      allowed.map((pk) => {
        const p = PLAT_MAP[pk]; if (!p) return '';
        const on = !isAll && picked.includes(pk);
        return `<button type="button" class="plat-pill-btn${on ? ' active' : ''}" data-pp="${pk}"${dis}>${ico(PLAT_ICO[pk] || 'cpu', 'sm')} ${esc(p.short)}</button>`;
      }).join('');
  }

  function handlePlatformPillClick(btn, groupEl) {
    if (!btn || btn.disabled) return;
    const val = btn.dataset.pp;
    const allBtn = groupEl.querySelector('[data-pp="__all"]');
    const itemBtns = [...groupEl.querySelectorAll('[data-pp]:not([data-pp="__all"])')];
    if (val === '__all') {
      allBtn?.classList.add('active');
      itemBtns.forEach((b) => b.classList.remove('active'));
      return;
    }
    if (allBtn?.classList.contains('active')) {
      // 1-click switch from "All" directly to just this platform!
      allBtn.classList.remove('active');
      itemBtns.forEach((b) => b.classList.toggle('active', b === btn));
      return;
    }
    btn.classList.toggle('active');
    const activeItems = itemBtns.filter((b) => b.classList.contains('active'));
    if (!activeItems.length || activeItems.length >= itemBtns.length) {
      allBtn?.classList.add('active');
      itemBtns.forEach((b) => b.classList.remove('active'));
    }
  }

  function readPlatformPills(groupEl) {
    const allBtn = groupEl.querySelector('[data-pp="__all"]');
    if (allBtn?.classList.contains('active')) return '';
    const active = [...groupEl.querySelectorAll('[data-pp].active:not([data-pp="__all"])')].map((b) => b.dataset.pp);
    return normalizePlatformList(active);
  }

  const gameMeta = (g) => GAMES[g] || { label: g || 'ไม่ระบุ', short: String(g || '?').toUpperCase(), color: '#64748b', platforms: PLAT_KEYS };
  const gameBadge = (g) => {
    const m = gameMeta(g);
    const known = ['shootingpoint', 'sfgo', 'pbmobile', 'sdplus'].includes(g);
    if (known) return `<span class="badge game-pill game-${g}" title="${esc(m.label)}"><i class="pill-dot"></i>${esc(m.short)}</span>`;
    return `<span class="badge game-pill" style="background:${esc(m.color)}26;color:${esc(m.color)};border-color:${esc(m.color)}55" title="${esc(m.label)}"><i class="pill-dot"></i>${esc(m.short)}</span>`;
  };
  const keyGames = (k) => {
    const raw = String(k?.games || '').trim();
    if (raw === 'none') return [];
    if (raw === '*') return GAME_KEYS.slice();
    if (raw) {
      const list = raw.split(',').map((g) => g.trim()).filter((g) => GAMES[g]);
      if (list.length) return list;
    }
    return [k?.game || GAME_KEYS[0] || 'shootingpoint'];
  };
  const parseKeyGamePlatforms = (k) => {
    let m = k && k.game_platforms;
    if (typeof m === 'string') { try { m = JSON.parse(m || '{}'); } catch { m = {}; } }
    return (m && typeof m === 'object' && !Array.isArray(m)) ? m : {};
  };
  const gamePlatOf = (k, g) => {
    const m = parseKeyGamePlatforms(k);
    if (Object.prototype.hasOwnProperty.call(m, g)) return normalizePlatformList(m[g]);
    return normalizePlatformList(k && k.platform);
  };
  const keyPlatformSummary = (k) => {
    const games = keyGames(k);
    if (!games.length) return platText(k && k.platform);
    return games.map((g) => `${gameMeta(g).short}:${platShort(gamePlatOf(k, g))}`).join(' · ');
  };
  const gameBadges = (k) => keyGames(k).map(gameBadge).join(' ');
  const gameListText = (raw) => {
    const v = String(raw || '').trim();
    if (v === '*') return 'ทุกเกม';
    if (v === 'none') return 'ไม่ผูกเกม';
    return v.split(/[,+]/).filter(Boolean).map((g) => gameMeta(g).label).join(', ') || '-';
  };
  const logDetailText = (d) => String(d || '')
    .replace(/\bgames=([^\s]+)/g, (_, v) => 'เกม: ' + gameListText(v))
    .replace(/\bgame=([^\s]+)/g, (_, v) => 'เกม: ' + gameListText(v))
    .replace(/\bwrong_game:([^\s]+)->want:([^\s]+)/g, (_, a, b) => 'ไม่ตรงเกม: ' + gameListText(a) + ' -> ' + gameMeta(b).label);

  function indexKey(k) {
    k._q = [
      k.key_code, k.note, k.hwid, k.last_ip, k.ban_reason,
      k.discord_id, k.discord_username, k.discord_display_name,
      k.tiktok_id, k.tiktok_name, k.facebook_id, k.facebook_name,
      k.hwid_reset_code, k.platform, k.reseller_id, k.reseller_name,
      platText(k.platform), keyPlatformSummary(k),
      keyGames(k).map((g) => gameMeta(g).label).join(' ')
    ].filter(Boolean).join(' ').toLowerCase();
    return k;
  }

  function socialHref(kind, raw) {
    const s = String(raw || '').trim();
    if (!s) return '';
    if (/^https?:\/\//i.test(s)) return s;
    if (kind === 'tiktok') return 'https://www.tiktok.com/@' + encodeURIComponent(s.replace(/^@+/, ''));
    if (kind === 'facebook') return 'https://www.facebook.com/' + encodeURIComponent(s.replace(/^@+/, ''));
    return '';
  }
  function socialBadgeHtml(kind, rawId, name, avatar) {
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
  }
  function socialChips(k) {
    return [
      socialBadgeHtml('tiktok', k?.tiktok_id, k?.tiktok_name, k?.tiktok_avatar),
      socialBadgeHtml('facebook', k?.facebook_id, k?.facebook_name, k?.facebook_avatar),
    ].filter(Boolean).join(' ');
  }

  function customerChip(o) {
    const id = String(o.discord_id || o.id || '');
    const username = String(o.discord_username || o.username || '');
    const name = String(o.discord_display_name || o.name || username || (id ? 'ID ' + id : 'ลูกค้า'));
    const avatar = String(o.discord_avatar || o.avatar || '');
    const av = avatar
      ? `<img class="cust-avatar" src="${esc(avatar)}" alt="" loading="lazy" />`
      : `<span class="cust-avatar fallback">${esc(String(name || '?').slice(0, 1).toUpperCase())}</span>`;
    return `<button type="button" class="cust-btn" data-cust-id="${esc(id)}" data-cust-name="${esc(name)}" data-cust-user="${esc(username)}" data-cust-av="${esc(avatar)}" title="ดูโปรไฟล์ลูกค้า">${av}<span class="cust-name">${esc(name)}</span></button>`;
  }

  function openCustomerModal(d) {
    const id = String(d.id || '');
    const name = String(d.name || d.username || 'ลูกค้า');
    const av = d.avatar
      ? `<img class="cust-avatar" src="${esc(d.avatar)}" alt="" style="width:52px;height:52px" />`
      : `<span class="cust-avatar fallback" style="width:52px;height:52px;font-size:18px">${esc(name.slice(0, 1).toUpperCase())}</span>`;
    modal.open({
      title: 'โปรไฟล์ลูกค้า',
      body: `<div class="row" style="gap:12px;padding:10px;border:1px solid var(--border);border-radius:var(--r-md);background:var(--surface-2)">${av}<div><div style="font-weight:700;font-size:14px">${esc(name)}</div><div class="sub mono">${d.username ? '@' + esc(d.username) + ' · ' : ''}ID ${esc(id || '-')}</div></div></div>`,
      foot: id
        ? `<button type="button" class="btn ghost" id="__cpCid">${ico('copy', 'sm')} คัดลอก ID</button><a class="btn primary" href="https://discord.com/users/${encodeURIComponent(id)}" target="_blank" rel="noopener">${ico('external', 'sm')} เปิด Discord</a>`
        : '<button type="button" class="btn" data-mclose="1">ปิด</button>',
      onMount: ({ foot }) => {
        const b = foot.querySelector('#__cpCid');
        if (b) b.onclick = () => copyText(id, 'คัดลอก Discord ID แล้ว');
      }
    });
  }

  document.addEventListener('click', (e) => {
    const chip = e.target.closest('[data-cust-id]');
    if (!chip) return;
    openCustomerModal({ id: chip.dataset.custId, name: chip.dataset.custName, username: chip.dataset.custUser, avatar: chip.dataset.custAv });
  });

  let onUnauthorized = null;
  async function api(path, opts = {}) {
    const res = await fetch(path, {
      ...opts,
      headers: { 'Content-Type': 'application/json', 'X-Admin-Key': state.adminKey, ...(opts.headers || {}) },
    });
    let data = {};
    try { data = await res.json(); } catch {}
    if (res.status === 401) {
      if (onUnauthorized) onUnauthorized('Admin Key ไม่ถูกต้องหรือหมดอายุ');
      throw new Error('unauthorized');
    }
    if (!res.ok || data.ok === false) throw new Error(data.reason || ('HTTP ' + res.status));
    return data;
  }

  const errMsg = (e) => REASON_TH[e?.message || e] || (e?.message || String(e || 'error'));

  async function ensureKeys(force = false) {
    if (!force && state.keysLoadedAt && (Date.now() - state.keysLoadedAt < 30000)) return state.keys;
    const data = await api('/api/admin/keys');
    state.keys = (data.keys || []).map(indexKey);
    state.keysLoadedAt = Date.now();
    const el = $('cntKeys');
    if (el) el.textContent = state.keys.length || '';
    return state.keys;
  }

  async function ensureResellers(force = false) {
    if (!force && state.resellers.length) return state.resellers;
    try {
      const data = await api('/api/admin/resellers');
      state.resellers = data.resellers || [];
    } catch {}
    return state.resellers;
  }

  function registerView(name, mod) { state.views[name] = mod; }
  function setUnauthorizedHandler(fn) { onUnauthorized = fn; }

  return {
    GAMES, GAME_KEYS, PLATFORMS, PLAT_KEYS, PLAT_MAP, STATUS_TH, ACTION_TH, REASON_TH, VIEW_META,
    state, onCatalogChange, applyCatalog, loadCatalog,
    platformListOf, normalizePlatformList, platText, platShort,
    renderPlatformPills, handlePlatformPillClick, readPlatformPills,
    gameMeta, gameBadge, keyGames, parseKeyGamePlatforms, gamePlatOf, keyPlatformSummary,
    gameBadges, gameListText, logDetailText, indexKey, customerChip, socialChips, socialBadgeHtml, socialHref, openCustomerModal,
    api, errMsg, ensureKeys, ensureResellers, registerView, setUnauthorizedHandler,
    go: null, openCreateKey: null, openKeyDrawer: null, openAddGame: null,
  };
})();
