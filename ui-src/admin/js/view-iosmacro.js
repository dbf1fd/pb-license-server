/* View: ROGMacroIOS Allowed Web Games */
(() => {
  const { $, esc, toast } = UI;
  const { api, errMsg } = App;
  let mounted = false;
  let sites = [];
  function mount() {
    if (mounted) return;
    mounted = true;
    $('view-iosmacro').innerHTML = `
      <div class="card" style="padding:18px;max-width:980px">
        <div style="display:flex;align-items:center;justify-content:space-between;gap:12px;flex-wrap:wrap;margin-bottom:14px">
          <div>
            <div style="font-size:15px;font-weight:700;color:var(--text)">รายการเว็บเกมที่ ROGMacroIOS เปิดเล่นได้</div>
            <div class="sub" style="margin-top:3px">แก้ไข URL, เปิด/ปิดเว็บ หรือเพิ่มเว็บใหม่ได้ทันทีโดยไม่ต้องบิลด์ IPA ใหม่ · หากติ๊ก "ทุกคีย์" คีย์ IOS-MACRO_EXTERNAL ทุกตัวจะเปิดเว็บนั้นได้ทันที</div>
          </div>
          <div style="display:flex;gap:8px">
            <button class="btn" id="iosAddSiteBtn">+ เพิ่มเว็บเกม</button>
            <button class="btn primary" id="iosSaveSitesBtn">บันทึกการตั้งค่า</button>
          </div>
        </div>
        <div id="iosSitesList" style="display:flex;flex-direction:column;gap:10px"></div>
      </div>
    `;
    $('iosAddSiteBtn').addEventListener('click', () => {
      sites.push({ key: '', label: '', url: 'https://', enabled: true, all_keys: false, allowed_keys: '' });
      render();
    });
    $('iosSaveSitesBtn').addEventListener('click', save);
  }
  function render() {
    const box = $('iosSitesList');
    if (!box) return;
    if (!sites.length) {
      box.innerHTML = '<div class="sub">ยังไม่มีรายการเว็บเกม กด "+ เพิ่มเว็บเกม" ด้านบน</div>';
      return;
    }
    box.innerHTML = sites.map((s, idx) => `
      <div class="card" style="padding:12px;background:var(--surface-2);border:1px solid var(--border-2);display:flex;flex-direction:column;gap:8px">
        <div style="display:grid;grid-template-columns:130px 160px 1fr auto auto auto;gap:8px;align-items:center">
          <input class="in mono" data-i="${idx}" data-f="key" placeholder="key เช่น pbmobile" value="${esc(s.key || '')}" />
          <input class="in" data-i="${idx}" data-f="label" placeholder="ชื่อแสดง" value="${esc(s.label || '')}" />
          <input class="in mono" data-i="${idx}" data-f="url" placeholder="https://..." value="${esc(s.url || '')}" />
          <label style="display:flex;align-items:center;gap:5px;font-size:12px;color:var(--text-2);white-space:nowrap">
            <input type="checkbox" data-i="${idx}" data-f="enabled" ${s.enabled !== false ? 'checked' : ''} /> เปิดใช้
          </label>
          <label style="display:flex;align-items:center;gap:5px;font-size:12px;color:var(--text-2);white-space:nowrap" title="อนุญาตให้คีย์ IOS-MACRO_EXTERNAL ทุกคีย์เข้าเว็บนี้ได้">
            <input type="checkbox" data-i="${idx}" data-f="all_keys" ${s.all_keys ? 'checked' : ''} /> ทุกคีย์
          </label>
          <button class="btn danger" data-del="${idx}" style="padding:6px 10px">ลบ</button>
        </div>
        <div style="display:flex;align-items:center;gap:8px">
          <span class="sub" style="white-space:nowrap;min-width:118px">ล็อกคีย์เฉพาะ:</span>
          <input class="in mono" style="flex:1" data-i="${idx}" data-f="allowed_keys" placeholder="เว้นว่าง = ใช้ตามเกมที่ผูกกับคีย์ · หรือระบุคีย์คั่นด้วย , เช่น YORU-AAAA-1111, YORU-BBBB-2222" value="${esc(s.allowed_keys || '')}" />
        </div>
      </div>
    `).join('');
    box.querySelectorAll('input[data-i]').forEach((el) => {
      const sync = () => {
        const i = Number(el.dataset.i);
        const f = el.dataset.f;
        sites[i][f] = el.type === 'checkbox' ? el.checked : el.value;
      };
      el.addEventListener('input', sync);
      el.addEventListener('change', sync);
    });
    box.querySelectorAll('button[data-del]').forEach((btn) => {
      btn.addEventListener('click', () => {
        sites.splice(Number(btn.dataset.del), 1);
        render();
      });
    });
  }
  async function load() {
    mount();
    try {
      const res = await api('/api/admin/ios-macro-sites');
      sites = Array.isArray(res.sites) ? res.sites : [];
      render();
    } catch (e) {
      toast('โหลดรายการเว็บ ROGMacroIOS ไม่สำเร็จ: ' + errMsg(e), 'err');
    }
  }
  async function save() {
    const btn = $('iosSaveSitesBtn');
    if (btn) btn.disabled = true;
    try {
      const res = await api('/api/admin/ios-macro-sites', { method: 'POST', body: JSON.stringify({ sites }) });
      sites = Array.isArray(res.sites) ? res.sites : sites;
      render();
      toast('บันทึกรายการเว็บ ROGMacroIOS เรียบร้อย (มีผลทันที)', 'ok');
    } catch (e) {
      toast('บันทึกไม่สำเร็จ: ' + errMsg(e), 'err');
    } finally {
      if (btn) btn.disabled = false;
    }
  }
  App.registerView('iosmacro', { load });
})();
