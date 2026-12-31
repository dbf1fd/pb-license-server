/* Shared Optional Discord Auth Strip across /shop, /get, /key, /link, /reset */
(() => {
  'use strict';
  const esc = (s) => String(s == null ? '' : s).replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;').replace(/"/g,'&quot;');

  const mount = document.getElementById('pbAuthMount');
  const bodyWrap = document.getElementById('pbPortalBody');
  if (bodyWrap) bodyWrap.classList.remove('hidden');
  if (!mount) return;

  const qs = new URLSearchParams(location.search);

  // Skip Discord strip on reseller white-label download pages (/shop/<discordId> and /get?shop=<discordId>)
  const isResellerShop = /^\/shop\/\d{5,25}\/?$/.test(location.pathname)
    || (location.pathname.replace(/\/+$/, '') === '/get' && /^\d{5,25}$/.test((qs.get('shop') || '').trim()));
  if (isResellerShop) {
    mount.innerHTML = '';
    window.__pbAuth = { ok: true, discord: null, reseller_shop: true, active_keys: [], expired_keys: [], bound_keys: [] };
    window.dispatchEvent(new CustomEvent('pb:auth', { detail: window.__pbAuth }));
    return;
  }

  const portalPath = document.body.dataset.portalPath || location.pathname.replace(/\/+$/, '') || '/key';
  const loginErr = qs.get('login_error') || '';
  const errMap = {
    state: 'เซสชันล็อกอิน Discord หมดอายุ กรุณากดเข้าสู่ระบบใหม่อีกครั้ง',
    token: 'ไม่สามารถยืนยันสิทธิ์กับ Discord ได้ กรุณาลองใหม่',
    user: 'ดึงข้อมูลบัญชี Discord ไม่สำเร็จ กรุณาลองใหม่',
    error: 'เกิดข้อผิดพลาดระหว่างล็อกอิน Discord กรุณาลองใหม่',
  };

  function loginHref() {
    const p = new URLSearchParams({ next: portalPath });
    const k = (qs.get('key') || '').trim().toUpperCase();
    const c = (qs.get('code') || '').trim().toUpperCase();
    if (k) p.set('key', k);
    if (c) p.set('code', c);
    return '/link/auth/start?' + p.toString();
  }

  function renderGuestBar() {
    const errHtml = loginErr ? `<div class="pb-auth-err">${esc(errMap[loginErr] || ('เข้าสู่ระบบ Discord ไม่สำเร็จ: ' + loginErr))}</div>` : '';
    mount.innerHTML = `
      ${errHtml}
      <section class="pb-card pb-userbar guest">
        <div class="pb-ub-left">
          <div>
            <div class="pb-ub-name"><span class="pb-ub-badge">Discord · ไม่บังคับ</span> เชื่อมบัญชี Discord เพื่อใช้งานสะดวกขึ้น</div>
            <div class="pb-ub-meta">ล็อกอินเพื่อรวมคีย์ทั้งหมด ดูรหัสรีเซ็ต HWID และกดรีเซ็ตเครื่อง 1 คลิก — หรือใช้งานด้านล่างต่อได้ทันทีโดยไม่ต้องล็อกอิน</div>
          </div>
        </div>
        <a class="pb-dc-mini" href="${esc(loginHref())}">เข้าสู่ระบบ Discord</a>
      </section>`;
  }

  function renderUserBar(u) {
    const av = u.avatar
      ? ('https://cdn.discordapp.com/avatars/' + encodeURIComponent(u.id) + '/' + encodeURIComponent(u.avatar) + '.png?size=128')
      : '/ui-assets/logo_36.png?v=1';
    mount.innerHTML = `
      <section class="pb-card pb-userbar">
        <div class="pb-ub-left">
          <img class="pb-ub-av" src="${esc(av)}" alt="Discord" />
          <div>
            <div class="pb-ub-name">${esc(u.global_name || u.username || 'Discord User')} <span class="pb-ub-ok">เชื่อมต่อ Discord แล้ว ✓</span></div>
            <div class="pb-ub-meta mono">@${esc(u.username || '-')} · ID ${esc(u.id)}</div>
          </div>
        </div>
        <form method="POST" action="/link/auth/logout?next=${encodeURIComponent(portalPath)}">
          <button type="submit" class="pb-ub-out">ออกจากระบบ</button>
        </form>
      </section>`;
  }

  async function loadAuth() {
    try {
      const r = await fetch('/api/key/me', { cache: 'no-store' });
      const d = await r.json().catch(() => ({}));
      if (!r.ok || !d.ok || !d.discord) {
        const guest = { ok: true, discord: null, active_keys: [], expired_keys: [], bound_keys: [] };
        window.__pbAuth = guest;
        renderGuestBar();
        window.dispatchEvent(new CustomEvent('pb:auth', { detail: guest }));
        return guest;
      }
      window.__pbAuth = d;
      renderUserBar(d.discord);
      window.dispatchEvent(new CustomEvent('pb:auth', { detail: d }));
      return d;
    } catch {
      const guest = { ok: true, discord: null, active_keys: [], expired_keys: [], bound_keys: [] };
      window.__pbAuth = guest;
      renderGuestBar();
      window.dispatchEvent(new CustomEvent('pb:auth', { detail: guest }));
      return guest;
    }
  }

  window.PBPortalAuth = { reload: loadAuth, get: () => window.__pbAuth, loginHref };
  renderGuestBar();
  loadAuth();
})();
