(() => {
  'use strict';
  const { $, esc, toast, copyText } = UI;

  const STATUS_LABEL = {
    pending: ['รอทีมงานตรวจสอบ', 'warn'],
    approved: ['ยืนยันสิทธิ์เข้าแข่งแล้ว', 'ok'],
    rejected: ['ไม่ผ่านการตรวจสอบ', 'crit'],
  };
  const ERR_LOGIN = {
    state: 'หมดเวลาการยืนยันตัวตน Discord กรุณากดเข้าสู่ระบบใหม่',
    token: 'ยืนยันตัวตน Discord ไม่สำเร็จ กรุณาลองใหม่',
    user: 'ดึงข้อมูลบัญชี Discord ไม่ได้ กรุณาลองใหม่',
    error: 'เกิดข้อผิดพลาดระหว่างเชื่อมต่อ Discord OAuth',
  };

  function avatarUrl(u) {
    if (u && u.avatar) return `https://cdn.discordapp.com/avatars/${encodeURIComponent(u.id)}/${encodeURIComponent(u.avatar)}.png?size=128`;
    return '/ui-assets/logo_256.png?v=1';
  }

  function showErr(msg) {
    const el = $('errBanner');
    if (!msg) { el.classList.add('hidden'); el.textContent = ''; return; }
    el.textContent = msg;
    el.classList.remove('hidden');
  }

  async function load() {
    const qs = new URLSearchParams(location.search);
    if (qs.get('login_error')) {
      showErr(ERR_LOGIN[qs.get('login_error')] || 'เข้าสู่ระบบ Discord ไม่สำเร็จ');
    }
    const r = await fetch('/api/hvh/status', { credentials: 'same-origin' });
    const data = await r.json().catch(() => ({}));
    if (!data.ok) {
      $('mainCard').innerHTML = '<div class="hvh-alert">โหลดข้อมูลไม่สำเร็จ กรุณารีเฟรชหน้านี้</div>';
      return;
    }

    const cfg = data.config || {};
    $('evTitle').textContent = cfg.title || 'HACK VS HACK';
    $('evSub').textContent = cfg.subtitle || '';
    $('evRules').textContent = cfg.rules || '-';

    const full = cfg.max_slots > 0 && data.count >= cfg.max_slots;
    const stBadge = $('evStateBadge');
    if (!cfg.open) { stBadge.className = 'badge crit'; stBadge.textContent = 'ปิดรับสมัคร'; }
    else if (full) { stBadge.className = 'badge warn'; stBadge.textContent = 'เต็มแล้ว'; }
    else { stBadge.className = 'badge ok'; stBadge.textContent = 'เปิดรับสมัคร'; }
    $('evSlots').textContent = cfg.max_slots > 0 ? `${data.count} / ${cfg.max_slots}` : String(data.count);

    const st1 = $('st1'), st2 = $('st2');
    st1.className = 'hvh-step ' + (data.user ? 'done' : 'active');
    st2.className = 'hvh-step ' + (data.registration ? 'done' : (data.user ? 'active' : ''));

    renderMain(data);
  }

  function renderMain(data) {
    const card = $('mainCard');
    const { config: cfg, user, my_keys: myKeys, registration: reg } = data;

    if (!user) {
      card.innerHTML = `
        <div class="hvh-card-hd"><h3>ชั้นที่ 1 · ยืนยันตัวตนด้วย Discord</h3><span class="badge accent">Step 1/2</span></div>
        <p class="sub" style="margin:0 0 16px">กดปุ่มด้านล่างเพื่อล็อกอินบัญชี Discord ของคุณ ระบบจะดึง Discord ID อัตโนมัติเพื่อยืนยันตัวตนก่อนกรอกคีย์ลูกค้า</p>
        <a class="hvh-discord-btn" href="/hvh/auth/start">เข้าสู่ระบบด้วย Discord OAuth2</a>
      `;
      return;
    }

    const userPill = `
      <div class="hvh-user-pill">
        <img class="hvh-avatar" src="${esc(avatarUrl(user))}" alt="" />
        <div class="hvh-user-meta">
          <strong>${esc(user.global_name || user.username)} <span style="color:var(--muted);font-weight:500">@${esc(user.username)}</span></strong>
          <small>Discord Verified · ID: ${esc(user.id)}</small>
        </div>
        <form method="post" action="/hvh/auth/logout" style="margin:0">
          <button type="submit" class="btn ghost xs">สลับบัญชี</button>
        </form>
      </div>
    `;

    if (reg) {
      const [stTxt, stCls] = STATUS_LABEL[reg.status] || ['รอตรวจสอบ', 'warn'];
      card.innerHTML = userPill + `
        <div class="hvh-ticket">
          <div style="display:flex;align-items:center;justify-content:space-between;gap:8px;flex-wrap:wrap">
            <div>
              <div style="font-size:11px;color:#c084fc;font-weight:700">ลงทะเบียนสำเร็จ · บัตรผู้เข้าแข่งขัน</div>
              <div class="hvh-ticket-code">${esc(reg.ticket_code)}</div>
            </div>
            <span class="badge ${stCls}">${esc(stTxt)}</span>
          </div>
          <div class="hvh-ticket-kv">
            <span>Discord</span><b>${esc(reg.discord_global_name || reg.discord_username)} (@${esc(reg.discord_username)})</b>
            <span>คีย์ที่ยืนยัน</span><b class="mono">${esc(reg.key_code)}</b>
            <span>ข้อมูลคีย์</span><b>${esc(reg.key_game || '-')} · ${esc(reg.key_plan || '-')} (${esc(reg.key_status || '-')})</b>
            ${reg.admin_note ? `<span>หมายเหตุทีมงาน</span><b style="color:#fde68a">${esc(reg.admin_note)}</b>` : ''}
          </div>
          <div style="display:flex;gap:8px;margin-top:6px">
            <button type="button" class="btn primary sm" id="btnCopyTicket">คัดลอกรหัสตั๋ว</button>
          </div>
        </div>
      `;
      $('btnCopyTicket').onclick = () => copyText(reg.ticket_code, 'คัดลอกรหัสตั๋วแล้ว');
      return;
    }

    if (!cfg.open) {
      card.innerHTML = userPill + `<div class="hvh-alert">ขณะนี้ปิดรับสมัครการแข่งขันแล้ว</div>`;
      return;
    }

    const chips = (myKeys && myKeys.length)
      ? `<div class="hvh-key-chips">${myKeys.map((k) => `<button type="button" class="hvh-key-chip" data-pick-key="${esc(k.key_code)}">${esc(k.key_code)} (${esc(k.plan || k.game || 'key')})</button>`).join('')}</div>`
      : '';

    card.innerHTML = userPill + `
      <div class="hvh-card-hd"><h3>ชั้นที่ 2 · ยืนยันรหัสคีย์ลูกค้า</h3><span class="badge ok">Step 2/2</span></div>
      <form id="hvhForm" class="hvh-form" autocomplete="off">
        <div class="hvh-field">
          <label>รหัสคีย์ลูกค้า (ใช้ยืนยันว่าเคยซื้อโปรจริง)${cfg.require_active_key ? ' · เฉพาะคีย์ยังไม่หมดอายุ' : ''}</label>
          <input id="fKey" class="mono" placeholder="เช่น YORU-XXXX-XXXX-XXXX" required value="${esc((myKeys && myKeys[0]?.key_code) || '')}" />
          ${chips}
        </div>
        <button id="btnSubmitHvh" type="submit" class="btn primary">ยืนยัน 2 ชั้น &amp; ลงสมัคร HvH</button>
      </form>
    `;

    card.querySelectorAll('[data-pick-key]').forEach((b) => {
      b.onclick = () => { $('fKey').value = b.dataset.pickKey; };
    });

    $('hvhForm').onsubmit = async (e) => {
      e.preventDefault();
      showErr('');
      const btn = $('btnSubmitHvh');
      btn.disabled = true;
      btn.textContent = 'กำลังตรวจสอบคีย์ในระบบ...';
      try {
        const res = await fetch('/api/hvh/register', {
          method: 'POST',
          credentials: 'same-origin',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            key_code: $('fKey').value.trim(),
          }),
        });
        const out = await res.json().catch(() => ({}));
        if (!res.ok || !out.ok) {
          showErr(out.message || 'ลงสมัครไม่สำเร็จ กรุณาตรวจสอบคีย์และลองใหม่');
          btn.disabled = false;
          btn.textContent = 'ยืนยัน 2 ชั้น & ลงสมัคร HvH';
          return;
        }
        toast('ลงสมัคร HvH สำเร็จ!');
        await load();
      } catch {
        showErr('เชื่อมต่อเซิร์ฟเวอร์ไม่ได้ กรุณาลองใหม่');
        btn.disabled = false;
        btn.textContent = 'ยืนยัน 2 ชั้น & ลงสมัคร HvH';
      }
    };
  }

  load();
})();
