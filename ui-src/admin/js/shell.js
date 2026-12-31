/* Admin Shell: Auth, Lazy SWR Router, Sidebar, Command Palette (Ctrl+K), Timers */
(() => {
  'use strict';
  const { $, esc, ico, toast, modal, createTheme, mountEmbers } = UI;
  const { state, VIEW_META, api, errMsg, ensureKeys } = App;

  const theme = createTheme('pb_admin_theme_v2', { mode: 'dark', accent: '' });
  theme.init();
  mountEmbers($('loginGate'), 22);
  const THEME_PRESETS = [
    { name: 'Violet', color: '#8b5cf6' },
    { name: 'Cobalt', color: '#3b82f6' },
    { name: 'Emerald', color: '#10b981' },
    { name: 'Amber', color: '#f59e0b' },
    { name: 'Rose', color: '#f43f5e' },
    { name: 'Cyan', color: '#06b6d4' },
  ];

  let dashTimer = 0, liveTimer = 0;
  const isMobile = () => window.innerWidth <= 900;

  function updateThemeBtn() {
    const mode = theme.get().mode;
    const b = $('btnTheme');
    if (b) b.innerHTML = `${ico('palette', 'sm')}<span>${mode === 'dark' ? 'ธีม' : 'สว่าง'}</span>`;
  }
  function openThemePicker() {
    const t = theme.get();
    modal.open({
      title: 'ปรับธีม & โทนสี Admin Panel',
      body: `<div class="stack" style="gap:14px">
        <div class="field"><span>โหมดการแสดงผล</span>
          <div class="segmented" id="__atMode">
            <button class="${t.mode === 'dark' ? 'active' : ''}" data-m="dark">${ico('moon', 'sm')} โหมดมืด (Obsidian)</button>
            <button class="${t.mode === 'light' ? 'active' : ''}" data-m="light">${ico('sun', 'sm')} โหมดสว่าง (Clean)</button>
          </div>
        </div>
        <div class="field"><span>โทนสีหลัก (Accent Preset)</span>
          <div class="swatches">${THEME_PRESETS.map((p) => `<button type="button" class="swatch${(t.accent || '#8b5cf6') === p.color ? ' active' : ''}" data-c="${p.color}"><i style="background:${p.color}"></i>${esc(p.name)}</button>`).join('')}</div>
        </div>
      </div>`,
      foot: '<button type="button" class="btn ghost" id="__atReset">ค่าเริ่มต้น</button><button type="button" class="btn primary" data-mclose="1">เสร็จสิ้น</button>',
      onMount: ({ body, foot }) => {
        const syncPick = () => {
          const cur = theme.get();
          const curCol = (cur.accent || '#8b5cf6').toLowerCase();
          body.querySelectorAll('[data-m]').forEach((b) => b.classList.toggle('active', b.dataset.m === cur.mode));
          body.querySelectorAll('[data-c]').forEach((b) => b.classList.toggle('active', b.dataset.c.toLowerCase() === curCol));
        };
        body.onclick = (e) => {
          const m = e.target.closest('[data-m]'); if (m) { theme.apply({ mode: m.dataset.m }); updateThemeBtn(); syncPick(); return; }
          const c = e.target.closest('[data-c]'); if (c) { theme.apply({ accent: c.dataset.c }); syncPick(); }
        };
        foot.querySelector('#__atReset').onclick = () => { theme.apply({ mode: 'dark', accent: '' }); updateThemeBtn(); syncPick(); };
      }
    });
  }
  updateThemeBtn();
  $('btnTheme').onclick = openThemePicker;

  function syncTopNotif() {
    if (!state.adminKey) return;
    const hwid = Number($('cntHwid')?.textContent || 0) || 0;
    const ord = Number($('cntOrders')?.textContent || 0) || 0;
    const brd = Number($('cntBoard')?.textContent || 0) || 0;
    const tot = hwid + ord + brd;
    const dot = $('notifDot');
    if (dot) dot.textContent = tot > 0 ? (tot > 99 ? '99+' : String(tot)) : '';
    const pill = $('tbStatusPill');
    const txt = $('tbStatusTxt');
    if (pill && txt) {
      const locked = !!state.lockdown?.locked;
      pill.classList.toggle('locked', locked);
      txt.textContent = locked ? 'LOCKDOWN' : 'ONLINE';
    }
  }
  setInterval(syncTopNotif, 2000);
  $('tbStatusPill').onclick = () => go('dash');
  $('btnNotif').onclick = () => {
    const hwid = Number($('cntHwid')?.textContent || 0) || 0;
    const ord = Number($('cntOrders')?.textContent || 0) || 0;
    const brd = Number($('cntBoard')?.textContent || 0) || 0;
    modal.open({
      title: 'รายการรอดำเนินการ (Action Center)',
      body: `<div class="list-stack">
        <button type="button" class="list-row" style="width:100%;text-align:left" data-nj="hwid"><span class="row">${ico('cpu')} <span>คำขอรีเซ็ต HWID รออนุมัติ</span></span><span class="badge ${hwid ? 'crit' : 'ok'}">${hwid} รายการ</span></button>
        <button type="button" class="list-row" style="width:100%;text-align:left" data-nj="orders"><span class="row">${ico('cart')} <span>ออเดอร์รอตรวจสอบ</span></span><span class="badge ${ord ? 'warn' : 'ok'}">${ord} รายการ</span></button>
        <button type="button" class="list-row" style="width:100%;text-align:left" data-nj="board"><span class="row">${ico('board')} <span>งานจากแผงลูกที่ยังไม่เสร็จ</span></span><span class="badge ${brd ? 'accent' : 'ok'}">${brd} งาน</span></button>
      </div>`,
      foot: '<button type="button" class="btn" data-mclose="1">ปิด</button>',
      onMount: ({ body, close }) => {
        body.onclick = (e) => { const b = e.target.closest('[data-nj]'); if (b) { close(); go(b.dataset.nj); } };
      }
    });
  };

  /* ---------- Router (Lazy load + SWR cache) ---------- */
  async function go(viewName, force = false) {
    if (!VIEW_META[viewName]) viewName = 'dash';
    state.activeView = viewName;
    document.querySelectorAll('#sbNav .nav-btn').forEach((b) => b.classList.toggle('active', b.dataset.view === viewName));
    for (const k of Object.keys(VIEW_META)) {
      const sec = $('view-' + k);
      if (!sec) continue;
      const show = k === viewName;
      sec.classList.toggle('hidden', !show);
      if (show) {
        sec.classList.remove('view-enter');
        void sec.offsetWidth;
        sec.classList.add('view-enter');
      }
    }
    const [title, sub] = VIEW_META[viewName];
    $('pageTitle').textContent = title;
    $('pageSub').textContent = sub;
    $('mainScroll').scrollTop = 0;
    if (isMobile()) $('dashboard').classList.remove('sb-open');

    const mod = state.views[viewName];
    if (mod && mod.load) {
      const now = Date.now();
      const stale = !state.loaded[viewName] || (now - state.loaded[viewName] > 45000);
      if (force || stale) {
        state.loaded[viewName] = now;
        await mod.load(force);
      } else if (viewName === 'keys' && mod.refresh) {
        mod.refresh();
      }
    }
    syncTopNotif();
  }
  App.go = go;

  $('sbNav').addEventListener('click', (e) => {
    const b = e.target.closest('.nav-btn[data-view]');
    if (b) go(b.dataset.view);
  });

  /* ---------- Sidebar Collapse / Mobile Drawer ---------- */
  if (!isMobile() && localStorage.getItem('pb_sb_mini') === '1') $('dashboard').classList.add('sb-collapsed');
  $('btnSbToggle').onclick = () => {
    if (isMobile()) {
      $('dashboard').classList.toggle('sb-open');
    } else {
      const on = $('dashboard').classList.toggle('sb-collapsed');
      localStorage.setItem('pb_sb_mini', on ? '1' : '0');
    }
  };
  $('sbBackdrop').onclick = () => $('dashboard').classList.remove('sb-open');
  window.addEventListener('resize', () => { if (!isMobile()) $('dashboard').classList.remove('sb-open'); }, { passive: true });

  /* ---------- Topbar Actions ---------- */
  $('btnQuickCreate').onclick = () => { if (App.openCreateKey) App.openCreateKey(); };
  $('btnRefreshView').onclick = async () => {
    await go(state.activeView, true);
    toast('อัปเดตข้อมูลแล้ว');
  };

  /* ---------- Command Palette (Ctrl+K) ---------- */
  function openCmdk() {
    if (!state.adminKey) return;
    ensureKeys(false).catch(() => {});
    let activeIdx = 0;
    let items = [];

    modal.open({
      title: 'ค้นหาด่วน (Command Palette)',
      body: `<div class="cmdk-input-wrap">${ico('search')}<input id="__ckIn" placeholder="พิมพ์ชื่อหน้า, รหัสคีย์, HWID, Discord ID หรือคำสั่ง..." autocomplete="off" /><kbd class="kbd">ESC</kbd></div><div id="__ckList" class="cmdk-list"></div>`,
      onMount: ({ body, close }) => {
        const inp = body.querySelector('#__ckIn');
        const listEl = body.querySelector('#__ckList');

        const build = () => {
          const q = inp.value.trim().toLowerCase();
          items = [];
          const actions = [
            { grp: 'คำสั่งด่วน', label: '+ สร้างคีย์ใหม่', meta: 'N', run: () => { close(); App.openCreateKey?.(); } },
            { grp: 'คำสั่งด่วน', label: '+ เพิ่มเกมใหม่ (Auto-Sync บอท)', meta: 'Catalog', run: () => { close(); go('orders').then(() => App.openAddGame?.()); } },
            { grp: 'คำสั่งด่วน', label: 'สลับโหมดมืด / สว่าง', meta: 'Theme', run: () => { theme.toggleMode(); updateThemeBtn(); close(); } },
            { grp: 'คำสั่งด่วน', label: 'รีเฟรชหน้าปัจจุบัน', meta: 'Refresh', run: () => { close(); go(state.activeView, true); } },
          ];
          const navs = Object.entries(VIEW_META).map(([k, [t, s]]) => ({
            grp: 'ไปที่หน้า', label: t, meta: s, run: () => { close(); go(k); }
          }));
          const keyHits = q
            ? state.keys.filter((k) => (k._q || '').includes(q)).slice(0, 8).map((k) => ({
                grp: 'คีย์ที่ตรงกัน', label: k.key_code, meta: `${k.plan} · ${k.note || k.status}`,
                run: () => { close(); App.openKeyDrawer?.(k.key_code); }
              }))
            : [];
          const pool = [...keyHits, ...actions, ...navs].filter((it) => !q || it.label.toLowerCase().includes(q) || it.meta.toLowerCase().includes(q) || it.grp === 'คีย์ที่ตรงกัน');
          items = pool.slice(0, 14);
          activeIdx = 0;
          renderList();
        };

        const renderList = () => {
          if (!items.length) { listEl.innerHTML = '<div class="sub" style="padding:14px;text-align:center">ไม่พบรายการที่ตรงกัน</div>'; return; }
          let lastGrp = '', html = '';
          items.forEach((it, idx) => {
            if (it.grp !== lastGrp) { lastGrp = it.grp; html += `<div class="cmdk-group">${esc(it.grp)}</div>`; }
            html += `<button type="button" class="cmdk-item${idx === activeIdx ? ' active' : ''}" data-ci="${idx}"><span class="truncate">${esc(it.label)}</span><span class="cmdk-meta truncate">${esc(it.meta)}</span></button>`;
          });
          listEl.innerHTML = html;
        };

        inp.addEventListener('input', build);
        inp.addEventListener('keydown', (e) => {
          if (e.key === 'ArrowDown') { e.preventDefault(); activeIdx = Math.min(items.length - 1, activeIdx + 1); renderList(); }
          else if (e.key === 'ArrowUp') { e.preventDefault(); activeIdx = Math.max(0, activeIdx - 1); renderList(); }
          else if (e.key === 'Enter' && items[activeIdx]) { e.preventDefault(); items[activeIdx].run(); }
        });
        listEl.onclick = (e) => { const b = e.target.closest('[data-ci]'); if (b) items[Number(b.dataset.ci)]?.run(); };
        build();
      }
    });
  }
  $('btnCmdk').onclick = openCmdk;

  document.addEventListener('keydown', (e) => {
    if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'k') { e.preventDefault(); openCmdk(); return; }
    if (!state.adminKey) return;
    if (e.key.toLowerCase() === 'n' && !e.ctrlKey && !e.metaKey && !e.altKey && !['INPUT', 'TEXTAREA', 'SELECT'].includes(document.activeElement?.tagName)) {
      e.preventDefault(); App.openCreateKey?.();
    }
  });

  /* ---------- Auth & Lazy Boot (Zero 12-request waterfall!) ---------- */
  function lock(err = '') {
    clearInterval(dashTimer); clearInterval(liveTimer);
    state.adminKey = ''; state.keys = []; state.keysLoadedAt = 0; state.loaded = {};
    sessionStorage.removeItem('pb_admin_key');
    $('dashboard').classList.add('hidden');
    $('loginGate').classList.remove('hidden');
    $('loginErr').textContent = err;
  }
  App.setUnauthorizedHandler(lock);

  async function unlock(key) {
    const k = String(key || '').trim();
    if (!k) return;
    state.adminKey = k;
    $('loginErr').textContent = '';
    const btn = $('btnLogin');
    btn.disabled = true; btn.innerHTML = '<span class="spin"></span> กำลังตรวจสอบ...';
    try {
      // Minimal fast boot: verify key via lightweight lockdown + dashboard only!
      await Promise.all([api('/api/admin/lockdown'), App.loadCatalog(true)]);
      sessionStorage.setItem('pb_admin_key', k);
      $('loginGate').classList.add('hidden');
      $('dashboard').classList.remove('hidden');
      await go('dash', true);
      // Lightweight background badge checks (non-blocking)
      state.views.hwid?.loadBadge?.()?.then(syncTopNotif);
      syncTopNotif();
      clearInterval(dashTimer); clearInterval(liveTimer);
      dashTimer = setInterval(() => { if (state.activeView === 'dash' && !document.hidden) state.views.dash?.refreshDash?.(); }, 60000);
      liveTimer = setInterval(() => { if (state.activeView === 'dash' && !document.hidden) state.views.dash?.refreshLive?.(); }, 15000);
    } catch (e) {
      if (e.message !== 'unauthorized') lock('เชื่อมต่อไม่สำเร็จ: ' + errMsg(e));
    } finally {
      btn.disabled = false; btn.textContent = 'เข้าสู่ระบบ';
    }
  }

  $('loginForm').onsubmit = (e) => { e.preventDefault(); unlock($('adminKey').value); };
  $('btnLogout').onclick = () => { $('adminKey').value = ''; lock(''); };

  const saved = sessionStorage.getItem('pb_admin_key');
  if (saved) { $('adminKey').value = saved; unlock(saved); }
})();
