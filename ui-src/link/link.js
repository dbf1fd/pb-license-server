(() => {
  'use strict';
  const $ = (id) => document.getElementById(id);
  const esc = (s) => String(s == null ? '' : s).replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;').replace(/"/g,'&quot;');

  let meDiscord = null;
  let inspected = null;

  const qs = new URLSearchParams(location.search);
  const initKey = (qs.get('key') || '').trim().toUpperCase();
  if (initKey) $('lkKey').value = initKey;

  function showMsg(text, ok) {
    const el = $('lkMsg');
    if (!text) { el.classList.add('hidden'); return; }
    el.textContent = text;
    el.className = 'lk-msg ' + (ok ? 'ok' : 'err');
  }

  function fmtExp(ts, plan) {
    if (String(plan || '').toLowerCase() === 'lifetime') return 'ถาวร (Lifetime)';
    if (!ts) return 'ยังไม่เริ่มนับเวลา';
    try { return new Date(Number(ts) * 1000).toLocaleString('th-TH'); } catch { return '-'; }
  }

  function syncToggleVisibility() {
    if (!meDiscord) {
      $('lkBindDcWrap').classList.add('hidden');
      return;
    }
    $('lkBindDcWrap').classList.remove('hidden');
    const cb = $('lkBindDc');
    const sub = $('lkBindDcSub');
    if (inspected && inspected.has_discord && !inspected.discord_is_me) {
      cb.checked = false;
      cb.disabled = true;
      sub.textContent = 'คีย์นี้ถูกผูกกับบัญชี Discord อื่นไว้แล้ว ไม่สามารถย้ายเองได้';
    } else if (inspected && inspected.discord_is_me) {
      cb.checked = true;
      cb.disabled = false;
      sub.textContent = 'คีย์นี้ผูกกับ Discord ของคุณอยู่แล้ว (อัปเดต TikTok / Facebook ได้เลย)';
    } else {
      cb.disabled = false;
      sub.textContent = 'ผูก Discord ID ของคุณเข้าคีย์ เพื่อให้ใช้บอทรับโปรแกรมและเช็กสถานะได้ทันที';
    }
  }

  function renderDiscordState(data) {
    meDiscord = data?.discord || null;
    if (!meDiscord) {
      $('lkMyKeysWrap').classList.add('hidden');
      syncToggleVisibility();
      return;
    }
    const keys = [
      ...(Array.isArray(data?.active_keys) ? data.active_keys : []),
      ...(Array.isArray(data?.expired_keys) ? data.expired_keys : []),
    ];
    $('lkMyKeysWrap').classList.toggle('hidden', !keys.length);
    $('lkMyKeysList').innerHTML = keys.map((k) => `
      <div class="lk-mykey-item">
        <div>
          <div class="lk-mykey-code mono">${esc(k.key_code)}</div>
          <div class="lk-mykey-sub">${esc(k.games_label || k.game || '-')} · ${esc(k.plan || '-')} · TT: ${esc(k.tiktok_id || '-')} · FB: ${esc(k.facebook_id || '-')}</div>
        </div>
        <button type="button" class="lk-mini-btn" data-pick-key="${esc(k.key_code)}">เลือกแก้ข้อมูล</button>
      </div>`).join('');
    $('lkMyKeysList').querySelectorAll('[data-pick-key]').forEach((b) => {
      b.onclick = () => {
        $('lkKey').value = b.dataset.pickKey;
        inspectKey();
      };
    });
    syncToggleVisibility();
  }

  function renderKeyInfo(d) {
    inspected = d;
    const box = $('lkKeyInfo');
    if (!d) {
      box.classList.add('hidden');
      $('lkResetWrap').classList.add('hidden');
      syncToggleVisibility();
      return;
    }
    const dcChip = d.discord_is_me
      ? '<span class="lk-chip ok">Discord: ผูกกับคุณแล้ว ✓</span>'
      : (d.has_discord
          ? '<span class="lk-chip lock">Discord: ผูกกับบัญชีอื่นแล้ว 🔒</span>'
          : '<span class="lk-chip">Discord: ยังไม่ผูก</span>');
    const ttChip = d.has_tiktok
      ? `<span class="lk-chip ok">TikTok: ${esc(d.tiktok_display || 'ผูกแล้ว')}</span>`
      : '<span class="lk-chip">TikTok: ยังไม่ผูก</span>';
    const fbChip = d.has_facebook
      ? `<span class="lk-chip ok">Facebook: ${esc(d.facebook_display || 'ผูกแล้ว')}</span>`
      : '<span class="lk-chip">Facebook: ยังไม่ผูก</span>';

    box.innerHTML = `
      <div class="lk-ki-top">
        <b>${esc(d.games_label || d.game || '-')} · ${esc(d.plan || '-')}</b>
        <span class="mono">หมดอายุ: ${esc(fmtExp(d.expires_at, d.plan))}</span>
      </div>
      <div class="lk-chips">${dcChip}${ttChip}${fbChip}</div>`;
    box.classList.remove('hidden');

    if (d.discord_is_me) {
      if (d.tiktok_id && !$('lkTiktok').value.trim()) $('lkTiktok').value = d.tiktok_id;
      if (d.facebook_id && !$('lkFacebook').value.trim()) $('lkFacebook').value = d.facebook_id;
    }
    const needReset = !d.discord_is_me && (d.has_discord || d.has_tiktok || d.has_facebook);
    $('lkResetWrap').classList.toggle('hidden', !needReset);
    syncToggleVisibility();
  }

  async function inspectKey() {
    const key = $('lkKey').value.trim().toUpperCase();
    if (key.length < 4) { renderKeyInfo(null); return; }
    const btn = $('lkCheckBtn');
    btn.disabled = true; btn.textContent = '...';
    showMsg('', false);
    try {
      const r = await fetch('/api/link/inspect', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ key }),
      });
      const d = await r.json().catch(() => ({}));
      if (!r.ok || !d.ok) {
        renderKeyInfo(null);
        showMsg(d.message || 'ไม่พบคีย์นี้ในระบบ', false);
        return;
      }
      renderKeyInfo(d);
    } catch {
      showMsg('เชื่อมต่อเซิร์ฟเวอร์ไม่สำเร็จ กรุณาลองใหม่', false);
    } finally {
      btn.disabled = false; btn.textContent = 'ตรวจคีย์';
    }
  }

  $('lkCheckBtn').addEventListener('click', inspectKey);

  $('lkForm').addEventListener('submit', async (e) => {
    e.preventDefault();
    const key = $('lkKey').value.trim().toUpperCase();
    const bind_discord = !!(meDiscord && !$('lkBindDc').disabled && $('lkBindDc').checked);
    const tiktok_id = $('lkTiktok').value.trim();
    const facebook_id = $('lkFacebook').value.trim();
    const reset_code = $('lkResetCode').value.trim();

    if (!key) { showMsg('กรุณากรอก License Key', false); return; }
    if (!bind_discord && !tiktok_id && !facebook_id) {
      showMsg('กรุณาล็อกอิน Discord หรือกรอก TikTok / Facebook อย่างน้อย 1 ช่องทาง', false);
      return;
    }

    const btn = $('lkSubmit');
    btn.disabled = true; btn.textContent = 'กำลังบันทึก...';
    showMsg('', false);
    $('lkNextActions').classList.add('hidden');
    try {
      const r = await fetch('/api/link/bind', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ key, bind_discord, tiktok_id, facebook_id, reset_code }),
      });
      const d = await r.json().catch(() => ({}));
      if (!r.ok || !d.ok) {
        if (d.need_reset_code) $('lkResetWrap').classList.remove('hidden');
        showMsg(d.message || 'เชื่อมบัญชีไม่สำเร็จ', false);
        return;
      }
      showMsg(d.message || 'เชื่อมบัญชีเข้ากับคีย์สำเร็จแล้ว!', true);
      $('lkGoGet').href = '/get?key=' + encodeURIComponent(key);
      $('lkGoReset').href = '/reset?key=' + encodeURIComponent(key);
      $('lkNextActions').classList.remove('hidden');
      if (meDiscord) await window.PBPortalAuth?.reload?.();
      await inspectKey();
    } catch {
      showMsg('เชื่อมต่อเซิร์ฟเวอร์ไม่สำเร็จ กรุณาลองใหม่', false);
    } finally {
      btn.disabled = false; btn.textContent = 'บันทึกและเชื่อมบัญชี';
    }
  });

  if (initKey) inspectKey();
  window.addEventListener('pb:auth', (e) => renderDiscordState(e.detail));
  if (window.__pbAuth) renderDiscordState(window.__pbAuth);
})();
