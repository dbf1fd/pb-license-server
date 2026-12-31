(() => {
  'use strict';
  const $ = (id) => document.getElementById(id);
  const esc = (s) => String(s == null ? '' : s).replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;').replace(/"/g,'&quot;');

  let catalog = null;
  let selGame = '';
  let selPlat = '';
  let selPlan = '';
  let selMethod = '';
  let activeOrder = null;
  let slipFile = null;
  let timerHandle = null;

  const HIST_KEY = 'yoru_web_shop_keys_v1';
  function loadHist() { try { return JSON.parse(localStorage.getItem(HIST_KEY) || '[]'); } catch { return []; } }
  function saveHist(item) {
    const list = loadHist().filter((x) => x.key_code !== item.key_code);
    list.unshift(item);
    localStorage.setItem(HIST_KEY, JSON.stringify(list.slice(0, 10)));
    renderHist();
  }
  function copyText(t, btn) {
    if (!t) return;
    navigator.clipboard?.writeText(t).catch(() => {});
    if (btn) { const prev = btn.textContent; btn.textContent = 'คัดลอกแล้ว ✓'; setTimeout(() => { btn.textContent = prev; }, 1400); }
  }
  function renderHist() {
    const list = loadHist();
    $('shHistoryWrap').classList.toggle('hidden', !list.length);
    $('shHistory').innerHTML = list.map((h) => `
      <div class="sh-hist-item">
        <div>
          <div class="mono" style="font-weight:700;color:#fff">${esc(h.key_code)}</div>
          <div class="sh-sub">${esc(h.game_label || h.game)} · ${esc(h.platform_label || h.platform)} · ${esc(h.plan_label || h.plan)} · Reset: <b class="mono">${esc(h.hwid_reset_code || '-')}</b></div>
        </div>
        <div style="display:flex;gap:6px">
          <a class="sh-mini-btn" style="text-decoration:none" href="/get?key=${encodeURIComponent(h.key_code)}">โหลด</a>
          <a class="sh-mini-btn" style="text-decoration:none" href="/link?key=${encodeURIComponent(h.key_code)}">ผูกบัญชี</a>
          <a class="sh-mini-btn" style="text-decoration:none" href="/reset?key=${encodeURIComponent(h.key_code)}&code=${encodeURIComponent(h.hwid_reset_code || '')}">รีเซ็ต HWID</a>
        </div>
      </div>`).join('');
  }

  function showAlert(msg) {
    const el = $('shAlert');
    if (!msg) { el.classList.add('hidden'); return; }
    el.textContent = msg;
    el.classList.remove('hidden');
  }
  function showPayMsg(msg, ok) {
    const el = $('shPayMsg');
    if (!msg) { el.classList.add('hidden'); return; }
    el.textContent = msg;
    el.className = 'sh-msg ' + (ok ? 'ok' : 'err');
  }

  function curGameObj() { return (catalog?.games || []).find((g) => g.key === selGame) || null; }
  function curPlatObj() { return (curGameObj()?.platforms || []).find((p) => p.key === selPlat) || null; }
  function curPlanObj() { return (curPlatObj()?.plans || []).find((p) => p.plan === selPlan) || null; }

  function renderCatalog() {
    if (!catalog) return;
    $('shLoading').classList.add('hidden');
    if (!catalog.enabled) { showAlert('ระบบซื้ออัตโนมัติปิดปรับปรุงชั่วคราว กรุณาติดต่อแอดมิน'); return; }
    if (!catalog.games.length) { showAlert('ยังไม่มีเกมที่เปิดขายในขณะนี้'); return; }
    $('shCatalog').classList.remove('hidden');

    if (!curGameObj()) selGame = catalog.games[0].key;
    const gObj = curGameObj();
    if (!curPlatObj()) selPlat = gObj.platforms[0]?.key || '';
    const pObj = curPlatObj();
    if (!curPlanObj()) selPlan = pObj?.plans[0]?.plan || '';
    if (!catalog.methods.some((m) => m.id === selMethod)) selMethod = catalog.methods[0]?.id || '';

    $('shGames').innerHTML = catalog.games.map((g) => `
      <button type="button" class="sh-opt ${g.key === selGame ? 'active' : ''}" data-g="${esc(g.key)}">
        <span class="sh-opt-t" style="display:flex;align-items:center;gap:6px"><i style="width:8px;height:8px;border-radius:50%;background:${esc(g.color)};display:inline-block"></i>${esc(g.label)}</span>
        <span class="sh-opt-s">${g.platforms.length} แพลตฟอร์ม</span>
      </button>`).join('');

    $('shPlats').innerHTML = (gObj?.platforms || []).map((p) => `
      <button type="button" class="sh-opt ${p.key === selPlat ? 'active' : ''}" data-p="${esc(p.key)}">
        <span class="sh-opt-t">${esc(p.label)}</span>
        <span class="sh-opt-s">เริ่มต้น ${Math.min(...p.plans.map((x) => x.price))} บาท</span>
      </button>`).join('');

    $('shPlans').innerHTML = (pObj?.plans || []).map((pl) => `
      <button type="button" class="sh-opt ${pl.plan === selPlan ? 'active' : ''}" data-pl="${esc(pl.plan)}">
        <span class="sh-opt-t">${esc(pl.label)}</span>
        <span class="sh-opt-price">${pl.price.toLocaleString('th-TH')} ฿</span>
      </button>`).join('');

    $('shMethods').innerHTML = catalog.methods.map((m) => `
      <button type="button" class="sh-opt ${m.id === selMethod ? 'active' : ''}" data-m="${esc(m.id)}">
        <span class="sh-opt-t">${esc(m.label)}</span>
        <span class="sh-opt-s">${m.type === 'voucher' ? 'วางลิงก์รับคีย์ทันที' : 'แนบสลิปตรวจอัตโนมัติ'}</span>
      </button>`).join('');

    const planObj = curPlanObj();
    if (gObj && pObj && planObj && selMethod) {
      $('shSumDesc').textContent = `${gObj.label} · ${pObj.label} · ${planObj.label}`;
      $('shSumPrice').textContent = `${planObj.price.toLocaleString('th-TH')} บาท`;
      $('shCreateBtn').disabled = false;
    } else {
      $('shSumDesc').textContent = 'กรุณาเลือกรายการให้ครบ';
      $('shSumPrice').textContent = '- บาท';
      $('shCreateBtn').disabled = true;
    }
  }

  $('shGames').addEventListener('click', (e) => { const b = e.target.closest('[data-g]'); if (b) { selGame = b.dataset.g; selPlat = ''; selPlan = ''; renderCatalog(); } });
  $('shPlats').addEventListener('click', (e) => { const b = e.target.closest('[data-p]'); if (b) { selPlat = b.dataset.p; selPlan = ''; renderCatalog(); } });
  $('shPlans').addEventListener('click', (e) => { const b = e.target.closest('[data-pl]'); if (b) { selPlan = b.dataset.pl; renderCatalog(); } });
  $('shMethods').addEventListener('click', (e) => { const b = e.target.closest('[data-m]'); if (b) { selMethod = b.dataset.m; renderCatalog(); } });

  $('shContactCh').addEventListener('change', () => {
    const ch = $('shContactCh').value;
    const inp = $('shContactVal');
    inp.disabled = !ch;
    if (!ch) inp.value = '';
    inp.placeholder = ch === 'discord' ? 'กรอก Discord ID (ตัวเลข 15-25 หลัก)' : ch === 'tiktok' ? 'กรอก @ชื่อ TikTok หรือลิงก์' : ch === 'facebook' ? 'กรอกชื่อ Facebook หรือลิงก์' : 'ไม่บังคับ';
  });

  function startTimer(expTs) {
    clearInterval(timerHandle);
    const tick = () => {
      const left = Math.max(0, Math.floor(expTs - Date.now() / 1000));
      const m = Math.floor(left / 60), s = left % 60;
      $('shTimer').textContent = left > 0 ? `⏳ ชำระภายใน ${String(m).padStart(2,'0')}:${String(s).padStart(2,'0')} นาที` : '⌛ หมดเวลาชำระเงินแล้ว';
    };
    tick();
    timerHandle = setInterval(tick, 1000);
  }

  function showPayment(order) {
    activeOrder = order;
    slipFile = null;
    $('shSlipFile').value = '';
    $('shSlipPreview').innerHTML = '<b>คลิกเพื่อเลือกรูปสลิปโอนเงิน</b><span>รองรับ JPG, PNG, WebP (ไม่เกิน 4MB)</span>';
    $('shVerifySlipBtn').disabled = true;
    showPayMsg('', false);

    $('shBrowse').classList.add('hidden');
    $('shDone').classList.add('hidden');
    $('shPay').classList.remove('hidden');

    $('shOrderTitle').textContent = 'คำสั่งซื้อ ' + order.order_code;
    $('shOrderMeta').textContent = `${order.game_label} · ${order.platform_label} · ${order.plan_label} · ยอด ${order.price} บาท`;
    startTimer(order.expires_at);

    const pi = order.pay_info || {};
    let html = '';
    if (order.method === 'promptpay' && pi.qr_url) {
      html += `<img class="sh-qr" src="${esc(pi.qr_url)}" alt="PromptPay QR" />`;
    }
    html += `<div class="sh-pay-details">`;
    html += `<div class="sh-pay-line"><span>ยอดที่ต้องโอน (ตรงเป๊ะ)</span><strong style="color:#4ade80;font-size:18px">${order.price.toLocaleString('th-TH')} บาท</strong></div>`;
    if (order.method === 'promptpay') {
      html += `<div class="sh-pay-line"><span>พร้อมเพย์ (PromptPay)</span><strong class="mono">${esc(pi.promptpay_phone)}</strong><button type="button" class="sh-mini-btn" data-cp="${esc(pi.promptpay_phone)}">คัดลอก</button></div>`;
    } else if (order.method === 'bank') {
      html += `<div class="sh-pay-line"><span>ธนาคาร</span><strong>${esc(pi.bank || '-')}</strong></div>`;
      html += `<div class="sh-pay-line"><span>เลขบัญชี</span><strong class="mono">${esc(pi.account)}</strong><button type="button" class="sh-mini-btn" data-cp="${esc(pi.account)}">คัดลอก</button></div>`;
    } else if (order.method === 'wallet') {
      html += `<div class="sh-pay-line"><span>TrueMoney Wallet</span><strong class="mono">${esc(pi.tmn_phone)}</strong><button type="button" class="sh-mini-btn" data-cp="${esc(pi.tmn_phone)}">คัดลอก</button></div>`;
    } else if (order.method === 'voucher') {
      html += `<div class="sh-pay-line"><span>ช่องทาง</span><strong>ซองอั่งเปา TrueMoney Wallet (${order.price} บาท)</strong></div>`;
    }
    if (pi.account_name && order.method !== 'voucher') {
      html += `<div class="sh-pay-line"><span>ชื่อบัญชี</span><strong>${esc(pi.account_name)}</strong></div>`;
    }
    html += `</div>`;
    $('shPayBox').innerHTML = html;
    $('shPayBox').querySelectorAll('[data-cp]').forEach((b) => { b.onclick = () => copyText(b.dataset.cp, b); });

    const isVoucher = order.method === 'voucher';
    $('shSlipWrap').classList.toggle('hidden', isVoucher);
    $('shVoucherWrap').classList.toggle('hidden', !isVoucher);
  }

  function showDone(res) {
    clearInterval(timerHandle);
    $('shBrowse').classList.add('hidden');
    $('shPay').classList.add('hidden');
    $('shDone').classList.remove('hidden');
    $('shDoneMeta').textContent = `${res.game_label || res.game} · ${res.platform_label || res.platform} · ${res.plan_label || res.plan}`;
    $('shDoneKey').textContent = res.key_code || '-';
    $('shDoneReset').textContent = res.hwid_reset_code || '-';
    $('shGoGet').href = `/get?key=${encodeURIComponent(res.key_code || '')}`;
    $('shGoLink').href = `/link?key=${encodeURIComponent(res.key_code || '')}`;
    $('shGoReset').href = `/reset?key=${encodeURIComponent(res.key_code || '')}&code=${encodeURIComponent(res.hwid_reset_code || '')}`;
    $('shCopyKey').onclick = () => copyText(res.key_code, $('shCopyKey'));
    $('shCopyReset').onclick = () => copyText(res.hwid_reset_code, $('shCopyReset'));
    saveHist(res);
    window.PBPortalAuth?.reload?.();
  }

  $('shCreateBtn').addEventListener('click', async () => {
    const btn = $('shCreateBtn');
    btn.disabled = true; btn.textContent = 'กำลังสร้างคำสั่งซื้อ...';
    showAlert('');
    try {
      const r = await fetch('/api/shop/order', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          game: selGame, platform: selPlat, plan: selPlan, method: selMethod,
          contact_channel: $('shContactCh').value,
          contact_value: $('shContactVal').value.trim()
        })
      });
      const d = await r.json().catch(() => ({}));
      if (r.status === 401) { window.PBPortalAuth?.reload?.(); return; }
      if (!r.ok || !d.ok) { showAlert(d.message || 'สร้างคำสั่งซื้อไม่สำเร็จ'); return; }
      showPayment(d);
    } catch {
      showAlert('เชื่อมต่อเซิร์ฟเวอร์ไม่สำเร็จ');
    } finally {
      btn.disabled = false; btn.textContent = 'ดำเนินการชำระเงิน';
    }
  });

  $('shBackBtn').addEventListener('click', () => {
    clearInterval(timerHandle);
    $('shPay').classList.add('hidden');
    $('shBrowse').classList.remove('hidden');
  });
  $('shBuyMore').addEventListener('click', () => {
    $('shDone').classList.add('hidden');
    $('shBrowse').classList.remove('hidden');
  });

  $('shSlipFile').addEventListener('change', (e) => {
    const f = e.target.files?.[0];
    if (!f) return;
    if (f.size > 4 * 1024 * 1024) { showPayMsg('ไฟล์สลิปใหญ่เกิน 4MB', false); return; }
    slipFile = f;
    showPayMsg('', false);
    const url = URL.createObjectURL(f);
    $('shSlipPreview').innerHTML = `<img src="${url}" alt="slip" /><span>${esc(f.name)} · คลิกเพื่อเปลี่ยนรูป</span>`;
    $('shVerifySlipBtn').disabled = false;
  });

  $('shVerifySlipBtn').addEventListener('click', async () => {
    if (!activeOrder || !slipFile) return;
    const btn = $('shVerifySlipBtn');
    btn.disabled = true; btn.textContent = 'กำลังตรวจสอบสลิปอัตโนมัติ...';
    showPayMsg('', false);
    try {
      const fd = new FormData();
      fd.append('order_code', activeOrder.order_code);
      fd.append('slip', slipFile, slipFile.name || 'slip.jpg');
      const r = await fetch('/api/shop/verify-slip', { method: 'POST', body: fd });
      const d = await r.json().catch(() => ({}));
      if (r.status === 401) { window.PBPortalAuth?.reload?.(); return; }
      if (!r.ok || !d.ok) {
        showPayMsg(d.message || 'ตรวจสอบสลิปไม่ผ่าน', false);
        btn.disabled = false; btn.textContent = 'ตรวจสอบสลิปและรับคีย์ทันที';
        return;
      }
      showDone(d);
    } catch {
      showPayMsg('เชื่อมต่อไม่สำเร็จ กรุณาลองใหม่', false);
      btn.disabled = false; btn.textContent = 'ตรวจสอบสลิปและรับคีย์ทันที';
    }
  });

  $('shVerifyVoucherBtn').addEventListener('click', async () => {
    if (!activeOrder) return;
    const v = $('shVoucherIn').value.trim();
    if (!v) { showPayMsg('กรุณาวางลิงก์ซองอั่งเปา', false); return; }
    const btn = $('shVerifyVoucherBtn');
    btn.disabled = true; btn.textContent = 'กำลังตรวจสอบซองอั่งเปา...';
    showPayMsg('', false);
    try {
      const r = await fetch('/api/shop/verify-voucher', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ order_code: activeOrder.order_code, voucher_url: v })
      });
      const d = await r.json().catch(() => ({}));
      if (r.status === 401) { window.PBPortalAuth?.reload?.(); return; }
      if (!r.ok || !d.ok) {
        showPayMsg(d.message || 'รับซองอั่งเปาไม่สำเร็จ', false);
        btn.disabled = false; btn.textContent = 'ตรวจสอบซองอั่งเปาและรับคีย์ทันที';
        return;
      }
      showDone(d);
    } catch {
      showPayMsg('เชื่อมต่อไม่สำเร็จ กรุณาลองใหม่', false);
      btn.disabled = false; btn.textContent = 'ตรวจสอบซองอั่งเปาและรับคีย์ทันที';
    }
  });

  function syncAuthContact(d) {
    const sel = $('shContactCh');
    if (!sel) return;
    const loggedIn = !!(d && d.discord);
    const opt0 = sel.querySelector('option[value=""]');
    if (opt0) opt0.textContent = loggedIn ? 'ผูกกับ Discord ที่ล็อกอินไว้ (อัตโนมัติ)' : 'ไม่ผูกช่องทางติดต่อ (ซื้อแบบ Guest)';
    const optDc = sel.querySelector('option[value="discord"]');
    if (optDc) optDc.hidden = loggedIn;
    if (loggedIn && sel.value === 'discord') {
      sel.value = '';
      sel.dispatchEvent(new Event('change'));
    }
  }
  window.addEventListener('pb:auth', (e) => syncAuthContact(e.detail));
  if (window.__pbAuth) syncAuthContact(window.__pbAuth);

  renderHist();
  fetch('/api/shop/catalog')
    .then((r) => r.json())
    .then((d) => { catalog = d; renderCatalog(); })
    .catch(() => { $('shLoading').textContent = 'โหลดข้อมูลร้านค้าไม่สำเร็จ กรุณารีเฟรชหน้านี้'; });
})();
