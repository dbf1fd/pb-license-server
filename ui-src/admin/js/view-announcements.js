/* View: Platform Announcements */
(() => {
  const { $, esc, toast } = UI;
  const { api, errMsg } = App;
  const PLATS = [
    { id: 'ios', name: 'iOS (PBStealthIOS)', desc: 'แสดงบนหน้าใส่คีย์ของแอป PBStealthIOS' },
    { id: 'pc', name: 'PC (PBStealth)', desc: 'แสดงบนหน้าใส่คีย์ของโปรแกรม PC' },
    { id: 'android', name: 'Android (PBStealth)', desc: 'แสดงบนหน้าใส่คีย์ของแอป Android' },
    { id: 'ios_macro', name: 'ROGMacroIOS', desc: 'แสดงบนหน้าใส่คีย์ของแอป ROGMacroIOS' },
    { id: 'android_macro', name: 'Android Macro (Gecko / Overlay)', desc: 'แสดงบนหน้าใส่คีย์ของแอปมาโคร Android' }
  ];
  let data = {};
  let mounted = false;
  function mount() {
    if (mounted) return;
    mounted = true;
    const host = document.getElementById('view-announcements') || (() => {
      const s = document.createElement('section');
      s.id = 'view-announcements';
      s.className = 'view';
      document.querySelector('.main-body, main')?.appendChild(s);
      return s;
    })();
    host.innerHTML = '<div class="card"><div class="card-head"><div><h2>ประกาศหน้าใส่คีย์แยกตามแพลตฟอร์ม</h2><span class="hint">เปิด/ปิด และแก้ไขข้อความประกาศให้ลูกค้าเห็นทันทีตอนเปิดแอป</span></div><button class="btn primary" id="ann-save-btn">บันทึกประกาศทั้งหมด</button></div><div class="card-body"><div id="ann-list" style="display:grid;gap:14px">กำลังโหลด...</div></div></div>';
    const saveBtn = host.querySelector('#ann-save-btn');
    if (saveBtn) saveBtn.onclick = save;
  }
  function render() {
    const host = document.getElementById('view-announcements');
    if (!host) return;
    const list = host.querySelector('#ann-list');
    if (!list) return;
    list.innerHTML = PLATS.map(p => {
      const it = data[p.id] || { enabled: false, title: '', message: '', type: 'info' };
      return '<div class="card" style="background:var(--surface-2);padding:14px" data-plat="' + p.id + '">'
        + '<div style="display:flex;justify-content:space-between;align-items:center;gap:10px;flex-wrap:wrap;margin-bottom:10px">'
        + '<div><div style="font-weight:700;font-size:14px">' + esc(p.name) + '</div><div style="font-size:12px;color:var(--muted)">' + esc(p.desc) + '</div></div>'
        + '<div style="display:flex;align-items:center;gap:10px">'
        + '<select class="ann-type" style="width:130px">'
        + '<option value="info"' + (it.type === 'info' ? ' selected' : '') + '>ทั่วไป (น้ำเงิน)</option>'
        + '<option value="warn"' + (it.type === 'warn' ? ' selected' : '') + '>แจ้งเตือน (เหลือง)</option>'
        + '<option value="danger"' + (it.type === 'danger' ? ' selected' : '') + '>ด่วน/สำคัญ (แดง)</option>'
        + '</select>'
        + '<label style="display:flex;align-items:center;gap:6px;cursor:pointer;font-size:13px"><input type="checkbox" class="ann-en"' + (it.enabled ? ' checked' : '') + ' /> เปิดแสดง</label>'
        + '</div></div>'
        + '<input class="ann-title" placeholder="หัวข้อประกาศ (เช่น แจ้งอัปเดตระบบ)" value="' + esc(it.title || '') + '" style="width:100%;margin-bottom:8px" />'
        + '<textarea class="ann-msg" rows="3" placeholder="ข้อความประกาศ..." style="width:100%;resize:vertical">' + esc(it.message || '') + '</textarea>'
        + '</div>';
    }).join('');
  }
  async function load() {
    mount();
    try {
      const r = await api('/api/admin/announcements');
      data = (r && r.announcements) || {};
      render();
    } catch (e) {
      toast('โหลดประกาศไม่สำเร็จ: ' + errMsg(e), 'crit');
    }
  }
  async function save() {
    const host = document.getElementById('view-announcements');
    if (!host) return;
    const out = {};
    host.querySelectorAll('[data-plat]').forEach(el => {
      const pid = el.getAttribute('data-plat');
      out[pid] = {
        enabled: !!el.querySelector('.ann-en').checked,
        type: el.querySelector('.ann-type').value || 'info',
        title: el.querySelector('.ann-title').value || '',
        message: el.querySelector('.ann-msg').value || ''
      };
    });
    const btn = host.querySelector('#ann-save-btn');
    if (btn) btn.disabled = true;
    try {
      const r = await api('/api/admin/announcements', { method: 'POST', body: JSON.stringify({ announcements: out }) });
      data = (r && r.announcements) || out;
      toast('บันทึกประกาศเรียบร้อยแล้ว', 'ok');
    } catch (e) {
      toast('บันทึกไม่สำเร็จ: ' + errMsg(e), 'crit');
    } finally {
      if (btn) btn.disabled = false;
    }
  }
  App.registerView('announcements', { load, refresh: load });
})();
