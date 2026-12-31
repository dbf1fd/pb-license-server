(() => {
  'use strict';
  const $ = (id) => document.getElementById(id);
  const esc = (s) => String(s == null ? '' : s).replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;').replace(/"/g,'&quot;');

  const qs = new URLSearchParams(location.search);
  const initKey = (qs.get('key') || '').trim().toUpperCase();
  let lastLookupKey = '';

  function showMsg(elId, text, ok) {
    const el = $(elId);
    if (!el) return;
    if (!text) { el.classList.add('hidden'); return; }
    el.textContent = text;
    el.className = 'ky-msg ' + (ok ? 'ok' : 'err');
  }

  function fmtDate(ts) {
    if (!ts) return '-';
    try { return new Date(Number(ts) * 1000).toLocaleString('th-TH'); } catch { return '-'; }
  }

  function fmtRemain(expTs, plan, activatedAt) {
    if (String(plan || '').toLowerCase() === 'lifetime') return 'ถาวร (Lifetime)';
    if (!activatedAt || !expTs) return 'ยังไม่เริ่มนับเวลา (เริ่มนับเมื่อล็อกอินครั้งแรก)';
    const left = Math.floor(Number(expTs) - Date.now() / 1000);
    if (left <= 0) return 'หมดอายุแล้ว';
    const d = Math.floor(left / 86400);
    const h = Math.floor((left % 86400) / 3600);
    const m = Math.floor((left % 3600) / 60);
    if (d > 0) return `เหลือ ${d} วัน ${h} ชม. ${m} นาที`;
    if (h > 0) return `เหลือ ${h} ชม. ${m} นาที`;
    return `เหลือ ${Math.max(1, m)} นาที`;
  }

  function copyText(text, btn) {
    if (!text) return;
    navigator.clipboard?.writeText(text).catch(() => {});
    if (btn) {
      const prev = btn.textContent;
      btn.textContent = 'คัดลอกแล้ว ✓';
      setTimeout(() => { btn.textContent = prev; }, 1400);
    }
  }

  function saveCheckedKey(code) {
    if (!code) return;
    try {
      const list = JSON.parse(localStorage.getItem('yoru_checked_keys_v1') || '[]')
        .filter((x) => String(x).toUpperCase() !== code);
      list.unshift(code);
      localStorage.setItem('yoru_checked_keys_v1', JSON.stringify(list.slice(0, 8)));
      renderRecentChips();
    } catch {}
  }

  function getLocalKeys() {
    const seen = new Set();
    const list = [];
    for (const storeKey of ['yoru_checked_keys_v1', 'yoru_web_shop_keys_v1']) {
      try {
        const raw = JSON.parse(localStorage.getItem(storeKey) || '[]');
        for (const item of raw) {
          const c = String(typeof item === 'string' ? item : (item?.key_code || '')).trim().toUpperCase();
          if (c && !seen.has(c)) {
            seen.add(c);
            list.push(c);
          }
        }
      } catch {}
    }
    return list;
  }

  function renderRecentChips() {
    const list = getLocalKeys();
    $('kyRecentWrap').classList.toggle('hidden', !list.length);
    $('kyRecentChips').innerHTML = list.slice(0, 6)
      .map((c) => `<button type="button" class="ky-local-chip mono" data-lookup-chip="${esc(c)}">${esc(c)}</button>`)
      .join('');
    $('kyRecentChips').querySelectorAll('[data-lookup-chip]').forEach((b) => {
      b.onclick = () => {
        $('kyLookupInput').value = b.dataset.lookupChip;
        lookupKey(b.dataset.lookupChip);
      };
    });
  }

  function renderLocalShopKeys(alreadyBoundSet) {
    const list = getLocalKeys().filter((c) => !alreadyBoundSet.has(c));
    $('kyLocalWrap').classList.toggle('hidden', !list.length);
    $('kyLocalChips').innerHTML = list.slice(0, 6)
      .map((c) => `<button type="button" class="ky-local-chip mono" data-fill-key="${esc(c)}">${esc(c)}</button>`)
      .join('');
    $('kyLocalChips').querySelectorAll('[data-fill-key]').forEach((b) => {
      b.onclick = () => {
        $('kyBindKey').value = b.dataset.fillKey;
        $('kyBindKey').focus();
      };
    });
  }

  async function doQuickReset(code, btnEl, msgElId) {
    if (!code) return;
    const prevTxt = btnEl ? btnEl.textContent : '';
    if (btnEl) { btnEl.disabled = true; btnEl.textContent = 'กำลังรีเซ็ต...'; }
    showMsg(msgElId, '', false);
    try {
      const r = await fetch('/api/key/quick-reset', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ key: code }),
      });
      const d = await r.json().catch(() => ({}));
      if (!r.ok || !d.ok) {
        showMsg(msgElId, d.message || 'รีเซ็ต HWID ไม่สำเร็จ', false);
        if (btnEl) { btnEl.disabled = false; btnEl.textContent = prevTxt; }
        return;
      }
      showMsg(msgElId, d.message || 'รีเซ็ต HWID สำเร็จ!', true);
      if (window.__pbAuth?.discord) await window.PBPortalAuth?.reload?.();
      if (lastLookupKey === code) await lookupKey(code, true);
    } catch {
      showMsg(msgElId, 'เชื่อมต่อเซิร์ฟเวอร์ไม่สำเร็จ กรุณาลองใหม่', false);
      if (btnEl) { btnEl.disabled = false; btnEl.textContent = prevTxt; }
    }
  }

  function renderLookupResult(k) {
    const box = $('kyLookupRes');
    if (!k) { box.classList.add('hidden'); box.innerHTML = ''; return; }
    const kEnc = encodeURIComponent(k.key_code);
    const expTxt = String(k.plan || '').toLowerCase() === 'lifetime'
      ? 'ถาวร'
      : (k.expires_at ? fmtDate(k.expires_at) : 'ยังไม่เริ่มนับเวลา');
    const hwTxt = !k.hwid_locked
      ? 'ไม่ได้เปิดล็อกเครื่อง'
      : (k.has_hwid ? `ล็อกเครื่องอยู่ (${k.hwid_preview || 'bound'})` : 'เครื่องว่าง (พร้อมใช้เครื่องใหม่)');
    const dcChip = k.discord_is_me
      ? '<span class="ky-chip ok">Discord: ผูกกับคุณแล้ว ✓</span>'
      : (k.has_discord ? '<span class="ky-chip ok">Discord: ผูกแล้ว</span>' : '<span class="ky-chip">Discord: ยังไม่ผูก</span>');
    const ttChip = k.has_tiktok
      ? `<span class="ky-chip ok">TikTok: ${esc(k.tiktok_display || 'ผูกแล้ว')}</span>`
      : '<span class="ky-chip">TikTok: ยังไม่ผูก</span>';
    const fbChip = k.has_facebook
      ? `<span class="ky-chip ok">Facebook: ${esc(k.facebook_display || 'ผูกแล้ว')}</span>`
      : '<span class="ky-chip">Facebook: ยังไม่ผูก</span>';

    const resetSection = k.can_view_reset_code
      ? `<div class="ky-ac-reset">
          <div class="ky-ac-reset-left">
            <span>🔐 รหัสรีเซ็ต HWID:</span>
            <code>${esc(k.hwid_reset_code || '-')}</code>
            ${k.hwid_reset_code ? `<button type="button" class="ky-mini-btn" data-cp="${esc(k.hwid_reset_code)}">คัดลอกรหัส</button>` : ''}
          </div>
          <div class="ky-ac-btns">
            <button type="button" class="ky-ac-btn reset" data-lookup-reset="${esc(k.key_code)}" ${k.can_quick_reset ? '' : 'disabled'}>${k.has_hwid ? '🔄 รีเซ็ต HWID ทันที' : '✓ เครื่องว่าง'}</button>
            <a class="ky-ac-btn" href="/get?key=${kEnc}">📥 ดาวน์โหลด</a>
            <a class="ky-ac-btn" href="/link?key=${kEnc}">🔗 ผูกบัญชี</a>
          </div>
        </div>`
      : `<div class="ky-lock-notice">
          <div>🔒 คีย์นี้ผูกกับบัญชี Discord อยู่ — กดเข้าสู่ระบบ Discord เจ้าของคีย์เพื่อดูรหัสรีเซ็ตและกดรีเซ็ต HWID ทันที (หรือกรอกรหัสรีเซ็ตที่หน้า <a class="inline" href="/reset?key=${kEnc}">/reset</a>)</div>
          <div class="ky-ac-btns">
            <a class="pb-dc-mini" href="/link/auth/start?next=/key&key=${kEnc}">เข้าสู่ระบบ Discord เจ้าของคีย์</a>
            <a class="ky-ac-btn" href="/get?key=${kEnc}">📥 ดาวน์โหลด</a>
            <a class="ky-ac-btn" href="/reset?key=${kEnc}">🔄 ไปหน้า /reset</a>
          </div>
        </div>`;

    box.innerHTML = `
      <div class="ky-res-wrap">
        <div class="ky-ac-top">
          <div>
            <div class="ky-ac-code-wrap">
              <span class="ky-mykey-code mono">${esc(k.key_code)}</span>
              <button type="button" class="ky-mini-btn" data-cp="${esc(k.key_code)}">คัดลอกคีย์</button>
            </div>
            <div class="ky-sec-sub">แพ็กเกจ: ${esc(k.plan || '-')} · สร้างเมื่อ: ${esc(fmtDate(k.created_at))}</div>
          </div>
          <span class="ky-badge ${esc(k.status_tone || 'ok')}">${esc(k.status_label || 'ใช้งานได้')}</span>
        </div>

        <div class="ky-info-grid">
          <div class="ky-info-box"><span>เวลาคงเหลือ</span><b>${esc(fmtRemain(k.expires_at, k.plan, k.activated_at))}</b></div>
          <div class="ky-info-box"><span>วันหมดอายุ</span><b class="mono">${esc(expTxt)}</b></div>
          <div class="ky-info-box"><span>เกม &amp; แพลตฟอร์ม</span><b>${esc(k.games_label || k.game || '-')} · ${esc(k.platform_label || '-')}</b></div>
          <div class="ky-info-box"><span>สถานะล็อกเครื่อง (HWID)</span><b>${esc(hwTxt)}</b></div>
        </div>

        <div class="ky-social-bar">
          <div class="ky-social-head">
            <span>บัญชีที่เชื่อมกับคีย์</span>
            <a href="/link?key=${kEnc}">ผูก / แก้ไขบัญชี →</a>
          </div>
          <div class="ky-ac-socials">${dcChip}${ttChip}${fbChip}</div>
        </div>

        ${resetSection}
      </div>`;
    box.classList.remove('hidden');

    box.querySelectorAll('[data-cp]').forEach((b) => {
      b.onclick = () => copyText(b.dataset.cp, b);
    });
    box.querySelectorAll('[data-lookup-reset]').forEach((b) => {
      b.onclick = () => doQuickReset(b.dataset.lookupReset, b, 'kyLookupMsg');
    });
  }

  async function lookupKey(rawCode, keepMsg) {
    const code = String(rawCode || $('kyLookupInput').value || '').trim().toUpperCase();
    if (!code || code.length < 4) {
      showMsg('kyLookupMsg', 'กรุณากรอก License Key ให้ถูกต้อง', false);
      return;
    }
    const btn = $('kyLookupBtn');
    btn.disabled = true; btn.textContent = 'กำลังตรวจ...';
    if (!keepMsg) showMsg('kyLookupMsg', '', false);
    try {
      const r = await fetch('/api/key/lookup', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ key: code }),
      });
      const d = await r.json().catch(() => ({}));
      if (!r.ok || !d.ok) {
        renderLookupResult(null);
        showMsg('kyLookupMsg', d.message || 'ไม่พบคีย์นี้ในระบบ', false);
        return;
      }
      lastLookupKey = d.key_code;
      saveCheckedKey(d.key_code);
      renderLookupResult(d);
    } catch {
      showMsg('kyLookupMsg', 'เชื่อมต่อเซิร์ฟเวอร์ไม่สำเร็จ กรุณาลองใหม่', false);
    } finally {
      btn.disabled = false; btn.textContent = 'ตรวจสอบคีย์';
    }
  }

  function renderDashboard(d) {
    const loggedIn = !!(d && d.discord);
    $('kyActiveSection').classList.toggle('hidden', !loggedIn);
    $('kyBindCard').classList.toggle('hidden', !loggedIn);
    if (!loggedIn) return;

    const active = Array.isArray(d.active_keys) ? d.active_keys : [];
    const expired = Array.isArray(d.expired_keys) ? d.expired_keys : [];
    const boundSet = new Set([...active, ...expired].map((x) => String(x.key_code || '').toUpperCase()));
    renderLocalShopKeys(boundSet);

    $('kyActiveTitle').textContent = `🔑 คีย์ที่ยังไม่หมดอายุของคุณ (${active.length} คีย์)`;
    $('kyActiveCount').textContent = expired.length ? `หมดอายุ/ระงับ ${expired.length} คีย์` : '';

    if (!active.length) {
      $('kyMyKeysList').innerHTML = `
        <div class="ky-empty-box">
          ยังไม่มีคีย์ที่ยังไม่หมดอายุผูกกับบัญชี Discord นี้<br/>
          ถ้าคุณมีคีย์ที่ซื้อจากเว็บ ตัวแทน TikTok หรือ Facebook ให้กรอกคีย์ในกล่อง <b>ผูกคีย์เข้ากับ Discord ของคุณ</b> ด้านล่างได้เลยครับ
        </div>`;
    } else {
      $('kyMyKeysList').innerHTML = active.map((k) => {
        const kEnc = encodeURIComponent(k.key_code);
        const hwTxt = !k.hwid_locked
          ? 'ไม่ได้เปิดล็อกเครื่อง'
          : (k.has_hwid ? `ล็อกเครื่องอยู่ (${k.hwid_preview || 'bound'})` : 'เครื่องว่าง (พร้อมใช้เครื่องใหม่)');
        const expTxt = String(k.plan || '').toLowerCase() === 'lifetime'
          ? 'ถาวร'
          : (k.expires_at ? fmtDate(k.expires_at) : 'ยังไม่เริ่มนับ');
        const ttChip = k.tiktok_id ? `<span class="ky-chip ok">TikTok: ${esc(k.tiktok_id)}</span>` : '<span class="ky-chip">TikTok: ยังไม่ผูก</span>';
        const fbChip = k.facebook_id ? `<span class="ky-chip ok">Facebook: ${esc(k.facebook_id)}</span>` : '<span class="ky-chip">Facebook: ยังไม่ผูก</span>';
        return `
          <div class="ky-active-card">
            <div class="ky-ac-top">
              <div class="ky-ac-code-wrap">
                <span class="ky-mykey-code mono">${esc(k.key_code)}</span>
                <button type="button" class="ky-mini-btn" data-cp="${esc(k.key_code)}">คัดลอกคีย์</button>
              </div>
              <span class="ky-badge ${esc(k.status_tone || 'ok')}">${esc(k.status_label || 'ใช้งานได้')}</span>
            </div>
            <div class="ky-ac-meta">
              🎮 <b>${esc(k.games_label || k.game || '-')}</b> · ${esc(k.platform_label || '-')} · แพ็กเกจ <b>${esc(k.plan || '-')}</b><br/>
              ⏳ ${esc(fmtRemain(k.expires_at, k.plan, k.activated_at))} · หมดอายุ: <span class="mono">${esc(expTxt)}</span><br/>
              💻 ${esc(hwTxt)}
            </div>
            <div class="ky-ac-socials">${ttChip}${fbChip}</div>
            <div class="ky-ac-reset">
              <div class="ky-ac-reset-left">
                <span>🔐 รหัสรีเซ็ต HWID:</span>
                <code>${esc(k.hwid_reset_code || '-')}</code>
                ${k.hwid_reset_code ? `<button type="button" class="ky-mini-btn" data-cp="${esc(k.hwid_reset_code)}">คัดลอกรหัส</button>` : ''}
              </div>
              <div class="ky-ac-btns">
                <button type="button" class="ky-ac-btn reset" data-qreset="${esc(k.key_code)}" ${k.can_quick_reset ? '' : 'disabled'}>${k.has_hwid ? '🔄 รีเซ็ต HWID ทันที' : '✓ เครื่องว่าง'}</button>
                <a class="ky-ac-btn" href="/get?key=${kEnc}">📥 โหลด</a>
                <button type="button" class="ky-ac-btn" data-edit-social="${esc(k.key_code)}" data-tt="${esc(k.tiktok_id || '')}" data-fb="${esc(k.facebook_id || '')}">✏️ TikTok/FB</button>
              </div>
            </div>
          </div>`;
      }).join('');

      $('kyMyKeysList').querySelectorAll('[data-cp]').forEach((b) => {
        b.onclick = () => copyText(b.dataset.cp, b);
      });
      $('kyMyKeysList').querySelectorAll('[data-qreset]').forEach((b) => {
        b.onclick = () => doQuickReset(b.dataset.qreset, b, 'kyMyActionMsg');
      });
      $('kyMyKeysList').querySelectorAll('[data-edit-social]').forEach((b) => {
        b.onclick = () => {
          $('kyBindKey').value = b.dataset.editSocial;
          $('kyBindTiktok').value = b.dataset.tt || '';
          $('kyBindFacebook').value = b.dataset.fb || '';
          $('kyBindCard').scrollIntoView({ behavior: 'smooth', block: 'center' });
          $('kyBindTiktok').focus();
        };
      });
    }

    $('kyExpiredWrap').classList.toggle('hidden', !expired.length);
    if (expired.length) {
      $('kyExpiredSummary').textContent = `ประวัติคีย์ที่หมดอายุ / ระงับ (${expired.length} คีย์)`;
      $('kyExpiredList').innerHTML = expired.map((k) => `
        <div class="ky-exp-row">
          <div>
            <span class="mono" style="font-weight:700;color:#cbd5e1">${esc(k.key_code)}</span>
            <span class="ky-sec-sub"> · ${esc(k.games_label || k.game || '-')} · ${esc(k.plan || '-')}</span>
          </div>
          <span class="ky-badge ${esc(k.status_tone || 'err')}">${esc(k.status_label || 'หมดอายุ')}</span>
        </div>`).join('');
    }
  }

  $('kyLookupForm').addEventListener('submit', (e) => {
    e.preventDefault();
    lookupKey($('kyLookupInput').value);
  });

  $('kyBindForm').addEventListener('submit', async (e) => {
    e.preventDefault();
    const key = $('kyBindKey').value.trim().toUpperCase();
    const tiktok_id = $('kyBindTiktok').value.trim();
    const facebook_id = $('kyBindFacebook').value.trim();
    if (!key) { showMsg('kyBindMsg', 'กรุณากรอก License Key', false); return; }

    const btn = $('kyBindSubmit');
    btn.disabled = true; btn.textContent = 'กำลังผูกคีย์...';
    showMsg('kyBindMsg', '', false);
    try {
      const r = await fetch('/api/link/bind', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ key, bind_discord: true, tiktok_id, facebook_id }),
      });
      const d = await r.json().catch(() => ({}));
      if (!r.ok || !d.ok) {
        showMsg('kyBindMsg', d.message || 'ผูกคีย์ไม่สำเร็จ', false);
        return;
      }
      showMsg('kyBindMsg', d.message || 'ผูกคีย์เข้ากับ Discord ของคุณสำเร็จแล้ว!', true);
      $('kyBindKey').value = '';
      $('kyBindTiktok').value = '';
      $('kyBindFacebook').value = '';
      await window.PBPortalAuth?.reload?.();
      window.scrollTo({ top: 0, behavior: 'smooth' });
    } catch {
      showMsg('kyBindMsg', 'เชื่อมต่อเซิร์ฟเวอร์ไม่สำเร็จ กรุณาลองใหม่', false);
    } finally {
      btn.disabled = false; btn.textContent = '🔗 ผูกคีย์เข้ากับ Discord ของฉัน';
    }
  });

  renderRecentChips();
  if (initKey) {
    $('kyLookupInput').value = initKey;
    $('kyBindKey').value = initKey;
    lookupKey(initKey);
  }

  window.addEventListener('pb:auth', (e) => {
    renderDashboard(e.detail);
    if (e.detail?.discord && lastLookupKey) lookupKey(lastLookupKey, true);
  });
  if (window.__pbAuth) renderDashboard(window.__pbAuth);
})();
