/* PB-LICENSE Shared 60fps Runtime Primitives */
const UI = (() => {
  'use strict';

  const $ = (id) => document.getElementById(id);
  const esc = (s) => String(s ?? '').replace(/[&<>"']/g, (m) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[m]));
  const short = (s, n = 14) => (s && String(s).length > n ? esc(String(s).slice(0, n)) + '…' : esc(s || '-'));
  const ico = (name, cls = '') => `<svg class="ico${cls ? ' ' + cls : ''}" aria-hidden="true"><use href="#i-${name}"/></svg>`;

  const toDate = (ts) => {
    if (ts === null || ts === undefined || ts === '') return null;
    if (typeof ts === 'number') return new Date(ts < 1e12 ? ts * 1000 : ts);
    const n = Number(ts);
    if (!Number.isNaN(n) && n !== 0) return new Date(n < 1e12 ? n * 1000 : n);
    const d = new Date(ts);
    return Number.isNaN(d.getTime()) ? null : d;
  };
  const fmtTs = (ts) => {
    const d = toDate(ts);
    return d ? d.toLocaleString('th-TH', { dateStyle: 'short', timeStyle: 'short' }) : '-';
  };
  const remainText = (ts) => {
    const d = toDate(ts);
    if (!d) return 'ถาวร';
    const ms = d.getTime() - Date.now();
    if (ms <= 0) return 'หมดอายุแล้ว';
    const s = Math.floor(ms / 1000), m = Math.floor(s / 60), h = Math.floor(m / 60), dd = Math.floor(h / 24);
    if (dd > 0) return `เหลือ ${dd} ว ${h % 24} ชม.`;
    if (h > 0) return `เหลือ ${h} ชม. ${m % 60} น.`;
    if (m > 0) return `เหลือ ${m} น. ${s % 60} วิ`;
    return `เหลือ ${s} วิ`;
  };
  const fmtDur = (sec) => {
    const s = Math.max(0, Math.floor(Number(sec) || 0));
    const d = Math.floor(s / 86400), h = Math.floor((s % 86400) / 3600), m = Math.floor((s % 3600) / 60);
    const out = [];
    if (d) out.push(d + ' วัน');
    if (h) out.push(h + ' ชม.');
    if (m) out.push(m + ' น.');
    return out.join(' ') || (s + ' วิ');
  };
  const fmtMoney = (n) => Math.round(Number(n || 0)).toLocaleString('th-TH') + ' ฿';

  const debounceRaf = (fn, ms = 60) => {
    let t = 0, raf = 0;
    return (...args) => {
      if (t) clearTimeout(t);
      if (raf) cancelAnimationFrame(raf);
      t = setTimeout(() => { raf = requestAnimationFrame(() => fn(...args)); }, ms);
    };
  };

  async function copyText(text, okMsg = 'คัดลอกแล้ว') {
    try {
      await navigator.clipboard.writeText(String(text || ''));
      toast(okMsg);
      return true;
    } catch {
      try {
        const ta = document.createElement('textarea');
        ta.value = String(text || '');
        ta.style.cssText = 'position:fixed;opacity:0;pointer-events:none';
        document.body.appendChild(ta);
        ta.select();
        document.execCommand('copy');
        ta.remove();
        toast(okMsg);
        return true;
      } catch {
        toast('คัดลอกไม่สำเร็จ', 'err');
        return false;
      }
    }
  }

  let toastEl = null, toastTimer = 0;
  function toast(msg, type = 'ok') {
    if (!toastEl) {
      toastEl = document.createElement('div');
      toastEl.className = 'toast';
      toastEl.setAttribute('role', 'status');
      document.body.appendChild(toastEl);
    }
    toastEl.textContent = String(msg || '');
    const kind = type === true ? 'err' : (type === false ? 'ok' : (type || 'ok'));
    toastEl.className = 'toast show' + (kind === 'err' ? ' err' : kind === 'warn' ? ' warn' : '');
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => { toastEl.classList.remove('show'); }, 2600);
  }

  /* ---------- Modal Controller (replaces native prompt/confirm/alert) ---------- */
  const modal = (() => {
    let root = null, card = null, titleEl = null, bodyEl = null, footEl = null, onKey = null, closeCb = null;
    function ensure() {
      if (root) return;
      root = document.createElement('div');
      root.className = 'modal-root';
      root.innerHTML =
        '<div class="modal-backdrop" data-mclose="1"></div>' +
        '<div class="modal-card" role="dialog" aria-modal="true">' +
          '<div class="modal-head"><h3 id="__mTitle"></h3><button type="button" class="btn ghost icon-only xs" data-mclose="1" aria-label="ปิด">' + ico('close') + '</button></div>' +
          '<div class="modal-body" id="__mBody"></div>' +
          '<div class="modal-foot" id="__mFoot"></div>' +
        '</div>';
      document.body.appendChild(root);
      card = root.querySelector('.modal-card');
      titleEl = root.querySelector('#__mTitle');
      bodyEl = root.querySelector('#__mBody');
      footEl = root.querySelector('#__mFoot');
      root.addEventListener('click', (e) => {
        if (e.target.closest('[data-mclose]')) close();
      });
      onKey = (e) => { if (e.key === 'Escape' && root.classList.contains('open')) close(); };
      document.addEventListener('keydown', onKey);
    }
    function open({ title = '', body = '', foot = '', wide = false, onMount = null, onClose = null } = {}) {
      ensure();
      closeCb = onClose || null;
      card.classList.toggle('wide', !!wide);
      titleEl.textContent = title;
      bodyEl.innerHTML = body;
      footEl.innerHTML = foot;
      footEl.classList.toggle('hidden', !foot);
      requestAnimationFrame(() => root.classList.add('open'));
      if (onMount) onMount({ root, body: bodyEl, foot: footEl, close });
      const firstInput = bodyEl.querySelector('input:not([type=hidden]):not([disabled]), textarea:not([disabled]), select:not([disabled])');
      if (firstInput) setTimeout(() => firstInput.focus(), 40);
    }
    function close() {
      if (!root) return;
      root.classList.remove('open');
      const cb = closeCb; closeCb = null;
      if (cb) cb();
    }
    function confirm({ title = 'ยืนยันการทำรายการ', message = '', detail = '', okText = 'ยืนยัน', cancelText = 'ยกเลิก', variant = 'primary' } = {}) {
      return new Promise((resolve) => {
        let settled = false;
        const done = (v) => { if (settled) return; settled = true; close(); resolve(v); };
        open({
          title,
          body: '<div class="notice' + (variant === 'danger' || variant === 'danger-solid' ? ' err' : variant === 'warn' ? ' warn' : '') + '">' + esc(message) + '</div>' +
            (detail ? '<div class="mono sub" style="margin-top:10px;word-break:break-all">' + esc(detail) + '</div>' : ''),
          foot: '<button type="button" class="btn ghost" id="__mcNo">' + esc(cancelText) + '</button>' +
            '<button type="button" class="btn ' + esc(variant) + '" id="__mcYes">' + esc(okText) + '</button>',
          onMount: ({ foot }) => {
            foot.querySelector('#__mcNo').onclick = () => done(false);
            const yes = foot.querySelector('#__mcYes');
            yes.onclick = () => done(true);
            setTimeout(() => yes.focus(), 40);
          },
          onClose: () => { if (!settled) { settled = true; resolve(false); } }
        });
      });
    }
    function prompt({ title = 'กรอกข้อมูล', label = '', value = '', placeholder = '', hint = '', okText = 'บันทึก', chips = [], variant = 'primary', multiline = false } = {}) {
      return new Promise((resolve) => {
        let settled = false;
        const done = (v) => { if (settled) return; settled = true; close(); resolve(v); };
        const chipHtml = chips.length
          ? '<div class="row wrap" style="margin-bottom:10px;gap:6px">' + chips.map((c) => '<button type="button" class="btn xs" data-pchip="' + esc(c.value) + '">' + esc(c.label) + '</button>').join('') + '</div>'
          : '';
        const inputHtml = multiline
          ? '<textarea id="__mpIn" rows="3" placeholder="' + esc(placeholder) + '">' + esc(value) + '</textarea>'
          : '<input id="__mpIn" value="' + esc(value) + '" placeholder="' + esc(placeholder) + '" />';
        open({
          title,
          body: chipHtml + '<label class="field">' + (label ? '<span>' + esc(label) + '</span>' : '') + inputHtml + (hint ? '<span class="sub">' + esc(hint) + '</span>' : '') + '</label>',
          foot: '<button type="button" class="btn ghost" id="__mpNo">ยกเลิก</button><button type="button" class="btn ' + esc(variant) + '" id="__mpYes">' + esc(okText) + '</button>',
          onMount: ({ body, foot }) => {
            const inp = body.querySelector('#__mpIn');
            body.querySelectorAll('[data-pchip]').forEach((b) => {
              b.onclick = () => { inp.value = b.dataset.pchip; inp.focus(); };
            });
            inp.addEventListener('keydown', (e) => { if (e.key === 'Enter' && !multiline) { e.preventDefault(); done(inp.value); } });
            foot.querySelector('#__mpNo').onclick = () => done(null);
            foot.querySelector('#__mpYes').onclick = () => done(inp.value);
          },
          onClose: () => { if (!settled) { settled = true; resolve(null); } }
        });
      });
    }
    return { open, close, confirm, prompt };
  })();

  /* ---------- Centered Form Dialog Controller (stacks cleanly under modal) ---------- */
  const drawer = (() => {
    let root = null, panel = null, titleEl = null, subEl = null, bodyEl = null, footEl = null;
    function ensure() {
      if (root) return;
      root = document.createElement('div');
      root.className = 'drawer-root';
      root.innerHTML =
        '<div class="drawer-backdrop" data-dclose="1"></div>' +
        '<div class="drawer-panel" role="dialog" aria-modal="true">' +
          '<div class="drawer-head"><div style="min-width:0"><h3 id="__dTitle"></h3><div id="__dSub" class="sub mono truncate"></div></div><button type="button" class="btn ghost icon-only" data-dclose="1" aria-label="ปิด">' + ico('close') + '</button></div>' +
          '<div class="drawer-body" id="__dBody"></div>' +
          '<div class="drawer-foot" id="__dFoot"></div>' +
        '</div>';
      document.body.appendChild(root);
      panel = root.querySelector('.drawer-panel');
      titleEl = root.querySelector('#__dTitle');
      subEl = root.querySelector('#__dSub');
      subEl.classList.add('key-copy-pill');
      subEl.style.marginTop = '4px';
      subEl.title = 'คลิกเพื่อคัดลอก';
      subEl.addEventListener('click', () => {
        const v = (subEl.dataset.copyVal || subEl.textContent || '').trim();
        if (!v) return;
        copyText(v, 'คัดลอกแล้ว: ' + v);
        subEl.classList.add('copied');
        setTimeout(() => subEl.classList.remove('copied'), 700);
      });
      bodyEl = root.querySelector('#__dBody');
      footEl = root.querySelector('#__dFoot');
      root.addEventListener('click', (e) => { if (e.target.closest('[data-dclose]')) close(); });
      document.addEventListener('keydown', (e) => { if (e.key === 'Escape' && root.classList.contains('open')) close(); });
    }
    function open({ title = '', sub = '', body = '', foot = '', wide = false, onMount = null } = {}) {
      ensure();
      panel.classList.toggle('wide', !!wide);
      titleEl.textContent = title;
      subEl.dataset.copyVal = sub || '';
      subEl.innerHTML = sub ? esc(sub) + ' ' + ico('copy', 'sm') : '';
      subEl.classList.toggle('hidden', !sub);
      bodyEl.innerHTML = body;
      footEl.innerHTML = foot;
      footEl.classList.toggle('hidden', !foot);
      bodyEl.scrollTop = 0;
      requestAnimationFrame(() => root.classList.add('open'));
      if (onMount) onMount({ root, body: bodyEl, foot: footEl, close });
      const firstInput = bodyEl.querySelector('input:not([type=hidden]):not([type=checkbox]):not([disabled]), textarea:not([disabled]), select:not([disabled])');
      if (firstInput) setTimeout(() => firstInput.focus(), 50);
    }
    function close() { if (root) root.classList.remove('open'); }
    function isOpen() { return !!(root && root.classList.contains('open')); }
    return { open, close, isOpen };
  })();

  /* ---------- Virtualized Windowed Table (60fps constant O(visible) DOM) ---------- */
  function fitTableWrap(wrap, bottomGap = 8) {
    if (!wrap) return 0;
    const rect = wrap.getBoundingClientRect();
    if (rect.width < 8 && rect.height < 8 && wrap.clientHeight < 8) return 0;
    const top = Math.max(0, rect.top);
    const h = Math.max(220, Math.floor(window.innerHeight - top - bottomGap));
    if (Math.abs((parseInt(wrap.style.height, 10) || 0) - h) >= 1) {
      wrap.style.height = h + 'px';
      wrap.style.maxHeight = h + 'px';
    }
    return h;
  }

  function createVirtualTable({ wrap, tbody, colCount, rowHeight = 44, overscan = 8, renderRow, emptyHtml = '' }) {
    let items = [];
    let rafId = 0;
    let lastRange = '';
    let rh = Math.max(28, Number(rowHeight) || 44);
    const measure = () => {
      const row = tbody.querySelector('tr[data-row-key], tr[data-rk], tr:not(.vpad)');
      if (!row || row.querySelector('.empty')) return false;
      const h = Math.round(row.getBoundingClientRect().height);
      if (h >= 28 && Math.abs(h - rh) >= 1) { rh = h; return true; }
      return false;
    };
    const render = (force = false) => {
      rafId = 0;
      const n = items.length;
      if (!n) {
        if (force || lastRange !== 'empty') {
          lastRange = 'empty';
          tbody.innerHTML = emptyHtml || `<tr><td colspan="${colCount}" class="empty">-- ไม่มีข้อมูล --</td></tr>`;
        }
        return;
      }
      const viewH = wrap.clientHeight || 0;
      if (viewH < 40) { lastRange = ''; return; }
      const scrollTop = wrap.scrollTop || 0;
      const start = Math.max(0, Math.floor(scrollTop / rh) - overscan);
      const visibleCount = Math.ceil(viewH / rh) + overscan * 2;
      const end = Math.min(n, start + visibleCount);
      const key = `${start}:${end}:${n}:${rh}:${viewH}`;
      if (!force && key === lastRange) return;
      lastRange = key;
      const topH = start * rh;
      const botH = Math.max(0, (n - end) * rh);
      const parts = [];
      if (topH > 0) parts.push(`<tr class="vpad"><td colspan="${colCount}" style="height:${topH}px"></td></tr>`);
      for (let i = start; i < end; i++) parts.push(renderRow(items[i], i));
      if (botH > 0) parts.push(`<tr class="vpad"><td colspan="${colCount}" style="height:${botH}px"></td></tr>`);
      tbody.innerHTML = parts.join('');
      if (measure()) {
        lastRange = '';
        const viewH2 = wrap.clientHeight || 0;
        if (viewH2 >= 40) {
          const start2 = Math.max(0, Math.floor((wrap.scrollTop || 0) / rh) - overscan);
          const end2 = Math.min(n, start2 + Math.ceil(viewH2 / rh) + overscan * 2);
          const topH2 = start2 * rh;
          const botH2 = Math.max(0, (n - end2) * rh);
          const parts2 = [];
          if (topH2 > 0) parts2.push(`<tr class="vpad"><td colspan="${colCount}" style="height:${topH2}px"></td></tr>`);
          for (let i = start2; i < end2; i++) parts2.push(renderRow(items[i], i));
          if (botH2 > 0) parts2.push(`<tr class="vpad"><td colspan="${colCount}" style="height:${botH2}px"></td></tr>`);
          tbody.innerHTML = parts2.join('');
          lastRange = `${start2}:${end2}:${n}:${rh}:${viewH2}`;
        }
      }
    };
    const schedule = (force = false) => {
      if (force) { if (rafId) cancelAnimationFrame(rafId); render(true); return; }
      if (!rafId) rafId = requestAnimationFrame(() => render(false));
    };
    wrap.addEventListener('scroll', () => schedule(false), { passive: true });
    if (typeof ResizeObserver !== 'undefined') new ResizeObserver(() => schedule(true)).observe(wrap);
    window.addEventListener('resize', () => schedule(true), { passive: true });
    return {
      setItems(next, resetScroll = false) {
        items = Array.isArray(next) ? next : [];
        if (resetScroll) wrap.scrollTop = 0;
        schedule(true);
      },
      refresh() { schedule(true); },
      getItems() { return items; }
    };
  }

  /* ---------- Theme Helper ---------- */
  function createTheme(storageKey, defaults = { mode: 'dark', accent: '' }) {
    let state = { ...defaults };
    const normHex = (v) => {
      let s = String(v || '').trim();
      if (/^#[0-9a-fA-F]{3}$/.test(s)) s = '#' + s[1] + s[1] + s[2] + s[2] + s[3] + s[3];
      return /^#[0-9a-fA-F]{6}$/.test(s) ? s.toLowerCase() : '';
    };
    const hexRgba = (hex, a) => {
      const h = normHex(hex); if (!h) return '';
      return `rgba(${parseInt(h.slice(1, 3), 16)},${parseInt(h.slice(3, 5), 16)},${parseInt(h.slice(5, 7), 16)},${a})`;
    };
    const shade = (hex, pct) => {
      const h = normHex(hex); if (!h) return '';
      const f = 1 - pct / 100;
      const p = (i) => Math.max(0, Math.min(255, Math.round(parseInt(h.slice(i, i + 2), 16) * f))).toString(16).padStart(2, '0');
      return '#' + p(1) + p(3) + p(5);
    };
    function apply(next = {}, persist = true) {
      state = {
        mode: next.mode === 'light' ? 'light' : (next.mode === 'dark' ? 'dark' : state.mode),
        accent: next.accent !== undefined ? normHex(next.accent) : state.accent
      };
      document.body.dataset.mode = state.mode;
      const rs = document.documentElement.style;
      if (state.accent) {
        const darker = shade(state.accent, 16);
        rs.setProperty('--accent', state.accent);
        rs.setProperty('--accent-2', darker);
        rs.setProperty('--accent-hover', shade(state.accent, 12));
        rs.setProperty('--accent-soft', hexRgba(state.accent, state.mode === 'dark' ? 0.17 : 0.10));
        rs.setProperty('--accent-ring', hexRgba(state.accent, state.mode === 'dark' ? 0.34 : 0.22));
        rs.setProperty('--accent-glow', hexRgba(state.accent, state.mode === 'dark' ? 0.30 : 0.22));
        rs.setProperty('--accent-grad', `linear-gradient(135deg, ${state.accent} 0%, ${darker} 100%)`);
      } else {
        rs.removeProperty('--accent');
        rs.removeProperty('--accent-2');
        rs.removeProperty('--accent-hover');
        rs.removeProperty('--accent-soft');
        rs.removeProperty('--accent-ring');
        rs.removeProperty('--accent-glow');
        rs.removeProperty('--accent-grad');
      }
      if (persist) { try { localStorage.setItem(storageKey, JSON.stringify(state)); } catch {} }
      return state;
    }
    function init() {
      try {
        const saved = JSON.parse(localStorage.getItem(storageKey) || 'null');
        if (saved) return apply(saved, false);
      } catch {}
      return apply(defaults, false);
    }
    return { init, apply, get: () => ({ ...state }), toggleMode: () => apply({ mode: state.mode === 'dark' ? 'light' : 'dark' }, true) };
  }

  /* ---------- 60fps Micro-FX: Animated Counter, Sparkline, Cursor Spotlight, Plasma Embers ---------- */
  const prefersReducedMotion = () => !!(window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches);

  function animateCount(el, target, suffix = '') {
    if (!el) return;
    const to = Math.round(Number(target) || 0);
    const prev = Number(el.dataset.cntVal);
    el.dataset.cntVal = String(to);
    if (prefersReducedMotion() || prev === to) {
      el.textContent = to.toLocaleString('th-TH') + suffix;
      return;
    }
    const from = Number.isFinite(prev) ? prev : 0;
    const start = performance.now();
    const dur = 480;
    const step = (now) => {
      const p = Math.min(1, (now - start) / dur);
      const ease = 1 - Math.pow(1 - p, 3);
      const val = Math.round(from + (to - from) * ease);
      el.textContent = val.toLocaleString('th-TH') + suffix;
      if (p < 1) requestAnimationFrame(step);
    };
    requestAnimationFrame(step);
  }

  function sparklineSvg(points, strokeColor = 'var(--accent)') {
    const arr = (Array.isArray(points) && points.length >= 2) ? points.map((n) => Number(n) || 0) : [2, 4, 3, 6, 5, 8, 7];
    const max = Math.max(...arr, 1), min = Math.min(...arr, 0);
    const span = Math.max(max - min, 1);
    const W = 120, H = 22, pad = 2;
    const coords = arr.map((v, i) => {
      const x = (i / (arr.length - 1)) * W;
      const y = H - pad - ((v - min) / span) * (H - pad * 2);
      return [x.toFixed(1), y.toFixed(1)];
    });
    const dLine = coords.map((c, i) => (i === 0 ? 'M' : 'L') + c[0] + ',' + c[1]).join(' ');
    const dArea = `${dLine} L${W},${H} L0,${H} Z`;
    const last = coords[coords.length - 1];
    return `<svg class="stat-spark" viewBox="0 0 ${W} ${H}" preserveAspectRatio="none" aria-hidden="true">` +
      `<path class="sp-area" d="${dArea}" fill="${strokeColor}"/>` +
      `<path class="sp-line" d="${dLine}" stroke="${strokeColor}"/>` +
      `<circle cx="${last[0]}" cy="${last[1]}" r="2.3" fill="${strokeColor}"/>` +
      `</svg>`;
  }

  // Delegated 60fps cursor spotlight for cards & quick tiles
  (() => {
    if (prefersReducedMotion()) return;
    let raf = 0, lastEv = null, activeCard = null;
    const update = () => {
      raf = 0;
      if (!lastEv) return;
      const card = lastEv.target && lastEv.target.closest ? lastEv.target.closest('.stat-card, .q-tile') : null;
      if (activeCard && activeCard !== card) {
        activeCard.style.removeProperty('--mx');
        activeCard.style.removeProperty('--my');
      }
      activeCard = card;
      if (card) {
        const r = card.getBoundingClientRect();
        card.style.setProperty('--mx', Math.round(lastEv.clientX - r.left) + 'px');
        card.style.setProperty('--my', Math.round(lastEv.clientY - r.top) + 'px');
      }
    };
    document.addEventListener('pointermove', (e) => {
      lastEv = e;
      if (!raf) raf = requestAnimationFrame(update);
    }, { passive: true });
  })();

  // Ultra-lightweight floating plasma embers canvas (~20 particles, auto-pauses when hidden)
  function mountEmbers(container, count = 20) {
    if (!container || prefersReducedMotion()) return;
    if (container.querySelector(':scope > canvas.ember-canvas')) return;
    const cv = document.createElement('canvas');
    cv.className = 'ember-canvas';
    cv.setAttribute('aria-hidden', 'true');
    container.prepend(cv);
    const ctx = cv.getContext('2d');
    if (!ctx) return;
    let w = 0, h = 0, dpr = 1;
    const pts = Array.from({ length: count }, () => ({
      x: Math.random(), y: Math.random(),
      r: 1.1 + Math.random() * 2.1,
      vy: 0.0005 + Math.random() * 0.0011,
      vx: (Math.random() - 0.5) * 0.0004,
      a: 0.25 + Math.random() * 0.55,
      hue: Math.random() > 0.35 ? '168,85,247' : '216,180,254'
    }));
    const resize = () => {
      const r = container.getBoundingClientRect();
      w = Math.max(1, Math.round(r.width));
      h = Math.max(1, Math.round(r.height));
      dpr = Math.min(window.devicePixelRatio || 1, 1.5);
      cv.width = Math.round(w * dpr);
      cv.height = Math.round(h * dpr);
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    };
    resize();
    if (window.ResizeObserver) new ResizeObserver(resize).observe(container);
    const tick = () => {
      if (!document.hidden && container.offsetParent !== null && w > 4 && h > 4) {
        ctx.clearRect(0, 0, w, h);
        for (const p of pts) {
          p.y -= p.vy;
          p.x += p.vx;
          if (p.y < -0.05) { p.y = 1.05; p.x = Math.random(); }
          if (p.x < -0.05) p.x = 1.05;
          if (p.x > 1.05) p.x = -0.05;
          const px = p.x * w, py = p.y * h;
          const g = ctx.createRadialGradient(px, py, 0, px, py, p.r * 3.2);
          g.addColorStop(0, `rgba(${p.hue},${p.a})`);
          g.addColorStop(1, `rgba(${p.hue},0)`);
          ctx.fillStyle = g;
          ctx.beginPath();
          ctx.arc(px, py, p.r * 3.2, 0, Math.PI * 2);
          ctx.fill();
        }
      }
      requestAnimationFrame(tick);
    };
    requestAnimationFrame(tick);
  }

  return { $, esc, short, ico, toDate, fmtTs, remainText, fmtDur, fmtMoney, debounceRaf, copyText, toast, modal, drawer, createVirtualTable, fitTableWrap, createTheme, animateCount, sparklineSvg, mountEmbers };
})();
