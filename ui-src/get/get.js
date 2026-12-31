/* Customer Download Portal (/get & /shop/:id) */
(() => {
  'use strict';
  const { $, esc, ico, fmtTs, remainText, copyText } = UI;

  const shopSlug = (() => {
    const m = location.pathname.match(/^\/shop\/(\d{5,25})\/?$/);
    return m ? m[1] : String(new URLSearchParams(location.search).get('shop') || '').trim();
  })();

  const GAMES = {
    shootingpoint: { label: 'ShootingPoint', short: 'PB', color: '#8b5cf6' },
    sfgo: { label: 'Special Force GO', short: 'SFGO', color: '#3b82f6' },
    pbmobile: { label: 'PBMobile.ch (INDO)', short: 'PBM', color: '#10b981' },
    sdplus: { label: 'SDPLUS (SF Plus)', short: 'SDPLUS', color: '#f59e0b' },
  };
  const gameMeta = (g) => GAMES[g] || { label: g || 'ไม่ระบุ', short: String(g || '?').toUpperCase(), color: '#3b82f6' };
  fetch('/api/v1/catalog').then((r) => r.json()).then((d) => {
    if (d && d.ok && Array.isArray(d.games)) {
      for (const g of d.games) if (g && g.key) GAMES[g.key] = { label: g.label || g.key, short: g.short || g.key, color: g.color || '#3b82f6' };
    }
  }).catch(() => {});

  const REASON_TH = {
    key_not_found: 'ไม่พบคีย์นี้ในระบบ ตรวจสอบแล้วลองใหม่อีกครั้ง',
    key_revoked: 'คีย์นี้ถูกแบนหรือระงับอยู่ ติดต่อผู้ขายเพื่อปลดระงับ',
    key_expired: 'คีย์นี้หมดอายุแล้ว กรุณาต่ออายุหรือซื้อคีย์ใหม่',
    key_frozen: 'คีย์นี้ถูกระงับชั่วคราว ติดต่อผู้ขายเพื่อปลดระงับ',
    invalid_ticket: 'ลิงก์ดาวน์โหลดหมดอายุ กรุณาตรวจสอบคีย์ใหม่',
    ticket_fingerprint_mismatch: 'ลิงก์นี้ใช้ได้เฉพาะเครื่อง/IP ที่ตรวจสอบคีย์เท่านั้น กรุณาตรวจสอบคีย์ใหม่',
    rate_limited: 'ตรวจสอบคีย์บ่อยเกินไป กรุณารอสักครู่แล้วลองใหม่',
    release_not_found: 'ยังไม่มีเวอร์ชันโปรแกรมที่เผยแพร่สำหรับดาวน์โหลด',
    missing_key: 'กรุณากรอกคีย์ก่อนตรวจสอบ',
    no_games_bound: 'คีย์นี้ไม่ได้ผูกกับเกมใด ติดต่อผู้ขายเพื่อเลือกเกมให้คีย์',
    wrong_game: 'คีย์นี้ไม่ได้ผูกกับเกมนี้',
    download_disabled: 'งดให้ดาวน์โหลดเกมนี้ชั่วคราว กรุณาลองใหม่ภายหลัง',
    wrong_shop: 'คีย์นี้ไม่ได้ออกโดยร้านนี้ กรุณาตรวจสอบลิงก์หรือคีย์อีกครั้ง',
    shop_unavailable: 'ร้านนี้ปิดใช้งานชั่วคราว กรุณาติดต่อผู้ขาย',
    discord_login_required: 'กรุณาเข้าสู่ระบบด้วย Discord ก่อนดาวน์โหลดโปรแกรม',
    wrong_owner: 'คีย์นี้ผูกกับบัญชี Discord อื่นอยู่ กรุณาล็อกอินด้วยบัญชี Discord เจ้าของคีย์',
  };

  let cdTimer = 0;

  function setResult(html) {
    clearInterval(cdTimer);
    const el = $('result');
    el.classList.remove('show');
    el.innerHTML = html;
    requestAnimationFrame(() => el.classList.add('show'));
  }

  function startTicketCountdown(seconds = 180) {
    const endAt = Date.now() + seconds * 1000;
    const tick = () => {
      const rem = Math.max(0, Math.ceil((endAt - Date.now()) / 1000));
      const lbl = $('tkLeft'), bar = $('tkBar');
      if (lbl) lbl.textContent = rem > 0 ? `ลิงก์ใช้ได้อีก ${Math.floor(rem / 60)}:${String(rem % 60).padStart(2, '0')} นาที` : 'ลิงก์หมดอายุแล้ว — กดตรวจสอบคีย์ใหม่';
      if (bar) bar.style.transform = `scaleX(${(rem / seconds).toFixed(4)})`;
      if (rem <= 0) clearInterval(cdTimer);
    };
    tick();
    cdTimer = setInterval(tick, 1000);
  }

  async function check() {
    const key = $('key').value.trim();
    if (!key) { setResult(`<div class="notice err">${esc(REASON_TH.missing_key)}</div>`); return; }
    const btn = $('btnCheck');
    btn.disabled = true;
    btn.innerHTML = '<span class="spin"></span> กำลังตรวจสอบ...';
    try {
      const res = await fetch('/api/v1/download-ticket', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(shopSlug ? { key, shop: shopSlug } : { key }),
      });
      const data = await res.json().catch(() => ({}));
      if (res.status === 401 && !shopSlug) {
        window.PBPortalAuth?.reload?.();
        return;
      }
      if (!res.ok || !data.ok) {
        setResult(`<div class="notice err">${esc(data.message || REASON_TH[data.reason] || ('ตรวจสอบไม่สำเร็จ: ' + (data.reason || res.status)))}</div>`);
        return;
      }
      const gameList = Array.isArray(data.games) && data.games.length ? data.games : [data.game];
      const downloads = Array.isArray(data.downloads) && data.downloads.length
        ? data.downloads
        : (data.download_path ? [{ label: 'ดาวน์โหลดโปรแกรม', kind: 'url', path: data.download_path }] : []);
      const hasUrlLinks = downloads.some((d) => d.kind !== 'text' && d.path);
      const textItems = [];

      const itemsHtml = downloads.length
        ? downloads.map((d, i) => {
            if (d.kind === 'text') {
              const ti = textItems.length;
              textItems.push(String(d.text || ''));
              return `<div class="dl-text-card">
                <div class="dl-text-head">
                  <strong>${ico('copy', 'sm')} ${esc(d.label || 'คำสั่ง / ข้อความ')}</strong>
                  <button type="button" class="btn primary xs" data-copy-txt="${ti}">${ico('copy', 'sm')} คัดลอกทั้งหมด</button>
                </div>
                <pre class="code-box dl-text-pre">${esc(d.text || '')}</pre>
              </div>`;
            }
            return `<a class="btn ${i === 0 ? 'primary' : ''} dl-link-btn" href="${esc(d.path)}"><span>${esc(d.label || 'ดาวน์โหลด')}</span>${ico('download', 'sm')}</a>`;
          }).join('')
        : '<div class="notice warn">ยังไม่มีลิงก์ดาวน์โหลดให้ในขณะนี้</div>';

      setResult(`
        <div class="dl-info">
          <div class="dl-info-row"><span class="muted">คีย์</span><span class="mono" style="font-weight:700">${esc(key.toUpperCase())}</span></div>
          <div class="dl-info-row"><span class="muted">เกมที่รองรับ</span><span class="row wrap" style="gap:4px;justify-content:flex-end">${gameList.map((g) => `<span class="badge game-pill game-${esc(g)}">${esc(gameMeta(g).label)}</span>`).join('')}</span></div>
          <div class="dl-info-row"><span class="muted">แพ็กเกจ</span><span class="mono">${esc(data.plan || '-')}</span></div>
          <div class="dl-info-row"><span class="muted">หมดอายุ</span><span class="mono">${fmtTs(data.expires_at)} · ${remainText(data.expires_at)}</span></div>
        </div>
        <div class="dl-links">${itemsHtml}</div>
        ${hasUrlLinks ? `<div class="ticket-timer"><div class="row between"><span id="tkLeft" class="sub">ลิงก์ใช้ได้ 3:00 นาที</span><span class="sub">ผูกกับอุปกรณ์/IP นี้</span></div><div class="bar-track"><i id="tkBar" class="bar-fill-x"></i></div></div>` : ''}`);
      $('result').onclick = (ev) => {
        const b = ev.target.closest('[data-copy-txt]');
        if (!b) return;
        const txt = textItems[Number(b.dataset.copyTxt)] || '';
        copyText(txt, 'คัดลอกข้อความแล้ว');
        const prev = b.innerHTML;
        b.innerHTML = `${ico('check', 'sm')} คัดลอกแล้ว`;
        setTimeout(() => { b.innerHTML = prev; }, 1600);
      };
      if (hasUrlLinks) startTicketCountdown(180);
      if (!shopSlug && window.__pbAuth && Array.isArray(window.__pbAuth.active_keys)) {
        const up = key.toUpperCase();
        if (!window.__pbAuth.active_keys.some((x) => String(x.key_code || '').toUpperCase() === up)) {
          window.PBPortalAuth?.reload?.();
        }
      }
    } catch {
      setResult('<div class="notice err">เชื่อมต่อเซิร์ฟเวอร์ไม่ได้ ลองใหม่อีกครั้ง</div>');
    } finally {
      btn.disabled = false;
      btn.textContent = 'ตรวจสอบคีย์';
    }
  }

  async function bootShop() {
    if (!shopSlug || !/^\d{5,25}$/.test(shopSlug)) return;
    const tb = document.getElementById('pbTopbar');
    if (tb) tb.classList.add('is-reseller-shop');
    try {
      const res = await fetch('/api/shop/' + encodeURIComponent(shopSlug));
      const data = await res.json().catch(() => ({}));
      const box = $('shopInfo');
      if (!res.ok || !data.ok || !data.shop) {
        box.className = 'notice err'; box.textContent = 'ไม่พบร้านนี้ในระบบ กรุณาตรวจสอบลิงก์อีกครั้ง';
        $('key').disabled = true; $('btnCheck').disabled = true; return;
      }
      if (String(data.shop.status || 'active') !== 'active') {
        box.className = 'notice err'; box.textContent = 'ร้านนี้ปิดใช้งานชั่วคราว กรุณาติดต่อผู้ขาย';
        $('key').disabled = true; $('btnCheck').disabled = true; return;
      }
      box.className = 'notice ok';
      box.innerHTML = 'ร้านตัวแทน: <strong>' + esc(data.shop.name || 'ร้านตัวแทน') + '</strong>';
    } catch {}
  }

  bootShop();
  $('btnCheck').onclick = check;
  $('key').onkeydown = (e) => { if (e.key === 'Enter') check(); };

  const initKey = String(new URLSearchParams(location.search).get('key') || '').trim().toUpperCase();
  if (initKey) {
    $('key').value = initKey;
    check();
  }

  function onAuth(d) {
    if (!shopSlug && d && Array.isArray(d.active_keys)) {
      const box = $('dlMyKeys');
      const listEl = $('dlMyKeysList');
      if (box && listEl) {
        box.classList.toggle('hidden', !d.active_keys.length);
        listEl.innerHTML = d.active_keys.map((k) =>
          `<button type="button" class="pb-quick-chip mono" data-dl-key="${esc(k.key_code)}">${esc(k.key_code)} · ${esc(k.plan || '')}</button>`
        ).join('');
        listEl.querySelectorAll('[data-dl-key]').forEach((b) => {
          b.onclick = () => {
            $('key').value = b.dataset.dlKey;
            check();
          };
        });
      }
    }
  }
  window.addEventListener('pb:auth', (e) => onAuth(e.detail));
  if (window.__pbAuth) onAuth(window.__pbAuth);
})();
