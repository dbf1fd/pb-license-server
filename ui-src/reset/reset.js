(() => {
  'use strict';
  const $ = (id) => document.getElementById(id);
  const esc = (s) => String(s == null ? '' : s).replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;').replace(/"/g,'&quot;');

  const qs = new URLSearchParams(location.search);
  if (qs.get('key')) $('rsKey').value = qs.get('key').trim().toUpperCase();
  if (qs.get('code')) $('rsCode').value = qs.get('code').trim().toUpperCase();

  function showMsg(text, ok) {
    const el = $('rsMsg');
    el.textContent = text;
    el.className = 'rs-msg ' + (ok ? 'ok' : 'err');
  }

  function onAuth(d) {
    const list = Array.isArray(d?.active_keys) ? d.active_keys : [];
    const box = $('rsMyKeys');
    const el = $('rsMyKeysList');
    if (!box || !el) return;
    box.classList.toggle('hidden', !list.length);
    el.innerHTML = list.map((k) =>
      `<button type="button" class="pb-quick-chip mono" data-rk="${esc(k.key_code)}" data-rc="${esc(k.hwid_reset_code || '')}">${esc(k.key_code)}${k.has_hwid ? ' · ล็อกอยู่' : ' · ว่าง'}</button>`
    ).join('');
    el.querySelectorAll('[data-rk]').forEach((b) => {
      b.onclick = () => {
        $('rsKey').value = b.dataset.rk;
        if (b.dataset.rc) $('rsCode').value = b.dataset.rc;
        $('rsSubmit').focus();
      };
    });
  }

  $('rsForm').addEventListener('submit', async (e) => {
    e.preventDefault();
    const key = $('rsKey').value.trim().toUpperCase();
    const reset_code = $('rsCode').value.trim().toUpperCase();
    if (!key || !reset_code) {
      showMsg('กรุณากรอกคีย์และรหัสรีเซ็ต HWID ให้ครบ', false);
      return;
    }
    const btn = $('rsSubmit');
    btn.disabled = true;
    btn.textContent = 'กำลังตรวจสอบและรีเซ็ต...';
    try {
      const res = await fetch('/api/v1/self-reset', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ key, reset_code })
      });
      const data = await res.json().catch(() => ({}));
      if (res.ok && data.ok) {
        showMsg(data.message || 'รีเซ็ต HWID สำเร็จ!', true);
        if (window.__pbAuth?.discord) window.PBPortalAuth?.reload?.();
      } else {
        showMsg(data.message || data.reason || 'รีเซ็ตไม่สำเร็จ', false);
      }
    } catch {
      showMsg('เชื่อมต่อเซิร์ฟเวอร์ไม่สำเร็จ กรุณาลองใหม่', false);
    } finally {
      btn.disabled = false;
      btn.textContent = 'รีเซ็ต HWID ทันที';
    }
  });

  window.addEventListener('pb:auth', (e) => onAuth(e.detail));
  if (window.__pbAuth) onAuth(window.__pbAuth);
})();
