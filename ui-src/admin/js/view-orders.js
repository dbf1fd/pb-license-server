/* View: Unified Games Catalog, Pricing (Auto-Sync Discord Bot) & Auto-Orders */
(() => {
  'use strict';
  const { $, esc, ico, fmtTs, fmtMoney, toast, modal, drawer } = UI;
  const { api, errMsg, state, GAMES, GAME_KEYS, PLATFORMS, PLAT_KEYS, gameMeta, gameBadge, platText, renderPlatformPills, handlePlatformPillClick, readPlatformPills, onCatalogChange } = App;

  let mounted = false;
  let orders = [];
  let plans = ['1d', '3d', '7d', '14d', '30d', 'lifetime'];
  let priceState = {};
  let sub = 'list';
  let catDlGame = '';

  const ORDER_STATUS = { pending: ['รอชำระ', 'warn'], processing: ['กำลังตรวจ', 'info'], paid: ['ชำระแล้ว', 'ok'], expired: ['หมดเวลา', ''], cancelled: ['ยกเลิก', ''], rejected: ['ปฏิเสธ', 'crit'] };
  const PAY_CHANNEL = { bank: '🏦 กรุงไทย', wallet: '🧧 TrueMoney Wallet', voucher: '🎁 ซองอั่งเปา' };
  const PLAN_LABEL = { '1h': '1 ชม.', '3h': '3 ชม.', '6h': '6 ชม.', '12h': '12 ชม.', '1d': '1 วัน', '3d': '3 วัน', '7d': '7 วัน', '14d': '14 วัน', '30d': '30 วัน', lifetime: 'ถาวร' };

  const planDays = (k) => { const m = /^d?(\d+)d?$/.exec(String(k || '')); return k === 'lifetime' ? 0 : (m ? Number(m[1]) : 0); };
  const planLabel = (k) => PLAN_LABEL[k] || (planDays(k) ? planDays(k) + ' วัน' : String(k || '-'));
  const planKeyFromDays = (d) => { d = Math.floor(Number(d) || 0); if (d < 1 || d > 36500) return ''; return [1, 3, 7, 14, 30].includes(d) ? d + 'd' : 'd' + d; };
  const planCmp = (a, b) => (a === 'lifetime' ? 9e7 : planDays(a)) - (b === 'lifetime' ? 9e7 : planDays(b));

  function parseCatalog(raw) {
    let arr = null;
    if (typeof raw === 'string' && raw.trim()) { try { arr = JSON.parse(raw); } catch {} }
    else if (Array.isArray(raw)) arr = raw;
    if (!Array.isArray(arr)) arr = ['1d', '3d', '7d', '14d', '30d', 'lifetime'];
    const out = [];
    for (const x of arr) {
      const k = String(x).trim() === 'lifetime' ? 'lifetime' : planKeyFromDays(planDays(x));
      if (k && !out.includes(k)) out.push(k);
    }
    return out.sort(planCmp);
  }

  function capturePrices() {
    $('view-orders')?.querySelectorAll('[data-skey]').forEach((el) => {
      if (el.type === 'checkbox') priceState[el.dataset.skey] = el.checked ? '0' : '1';
      else priceState[el.dataset.skey] = el.value;
    });
  }

  function renderGameCatalogList() {
    const body = $('catGamesBody');
    if (!body) return;
    const saleSet = new Set(state.saleGames || []);
    const blkSet = new Set(state.blockedGames || []);
    body.innerHTML = GAME_KEYS.map((g) => {
      const m = GAMES[g];
      const onSale = saleSet.has(g);
      const blocked = blkSet.has(g);
      const plats = (m.platforms || PLAT_KEYS).length >= PLAT_KEYS.length
        ? 'ทุกแพลตฟอร์ม'
        : (m.platforms || []).map((p) => App.PLAT_MAP[p]?.short || p).join(' · ');
      const nLinks = App.DlLinks ? App.DlLinks.countOf(g) : 0;
      return `<tr>
        <td>${gameBadge(g)} <strong>${esc(m.label)}</strong><span class="sub mono">${esc(g)}</span></td>
        <td class="sub">${esc(plats)}</td>
        <td><span class="badge ${onSale ? 'ok' : 'warn'}">${onSale ? 'เปิดขาย (บอท + แผงลูก)' : 'ปิดขาย'}</span> ${blocked ? '<span class="badge crit">งดโหลด</span>' : ''}</td>
        <td><span class="badge ${nLinks ? 'ok' : 'warn'}">${nLinks ? nLinks + ' ลิงก์' : 'ยังไม่มีลิงก์'}</span></td>
        <td style="white-space:nowrap"><div class="row" style="gap:4px">
          <button type="button" class="btn xs" data-gedit="${esc(g)}">แก้ไข / ราคา / ลิงก์</button>
          <button type="button" class="btn ghost xs" data-gdl="${esc(g)}">ลิงก์โหลด</button>
          <button type="button" class="btn danger xs" data-gdel="${esc(g)}">ลบ</button>
        </div></td>
      </tr>`;
    }).join('') || '<tr><td colspan="5" class="empty">-- ยังไม่มีเกม --</td></tr>';
  }

  function renderCatDownloadEditor() {
    const tabs = $('catDlGameTabs');
    const box = $('catDlGroupsBox');
    if (!tabs || !box || !App.DlLinks) return;
    const blk = new Set(state.blockedGames || []);
    const sorted = GAME_KEYS.slice().sort((a, b) => Number(blk.has(a)) - Number(blk.has(b)));
    if (!catDlGame || !GAMES[catDlGame]) catDlGame = sorted[0] || GAME_KEYS[0] || '';
    tabs.innerHTML = sorted.map((g) => `<button type="button" class="subtab${g === catDlGame ? ' active' : ''}" data-cat-dl-game="${esc(g)}">${gameBadge(g)} ${esc(GAMES[g].short)}${blk.has(g) ? ' <span class="badge crit" style="margin-left:4px;font-size:10px">งดโหลด</span>' : ''}</button>`).join('');
    const g = catDlGame;
    box.innerHTML = App.DlLinks.editorHtml(g, { rowsId: 'catDlRows_' + g });
    App.DlLinks.renderRows(box.querySelector('[data-dl-rows]'), App.DlLinks.linksOf(g));
  }

  function renderPricing() {
    renderGameCatalogList();
    const baseWrap = $('ordPriceRows');
    if (baseWrap) {
      baseWrap.innerHTML = plans.map((p) => `<span class="chip" style="gap:6px;padding:4px 10px"><strong>${esc(planLabel(p))}</strong><button type="button" class="btn ghost xs" data-rm-plan="${esc(p)}" title="ลบแพ็กเกจนี้" style="padding:0 4px;min-height:18px">✕</button></span>`).join('');
    }
    const saleSet = new Set(state.saleGames || []);
    const gWrap = $('ordGamePriceGrid');
    if (gWrap) {
      const inputs = (prefix, fallbackPrefix = null) => plans.map((p) => {
        const sk = prefix + p;
        const ph = (fallbackPrefix ? (priceState[fallbackPrefix + p] || priceState['plan_price_' + p]) : priceState['plan_price_' + p]) ?? '';
        return `<td style="min-width:86px;padding:4px 6px"><input data-skey="${esc(sk)}" type="number" min="0" value="${esc(String(priceState[sk] ?? ''))}" placeholder="${esc(String(ph || '0'))}" style="width:100%;min-height:28px;text-align:center" /></td>`;
      }).join('');
      const planHeaders = plans.map((p) => `<th style="text-align:center">${esc(planLabel(p))}</th>`).join('');
      gWrap.innerHTML = GAME_KEYS.map((g) => {
        const m = GAMES[g];
        const onSale = saleSet.has(g);
        const supported = PLATFORMS.filter((pl) => !m.platforms?.length || m.platforms.includes(pl.key));
        const rowsHtml = supported.map((pl) => {
          const dKey = `plat_disabled_${g}_${pl.key}`;
          const enabled = String(priceState[dKey] ?? '0') !== '1';
          return `<tr style="${enabled ? '' : 'opacity:.48'}">
            <td style="white-space:nowrap;font-weight:600">${esc(pl.label)}</td>
            <td style="white-space:nowrap;text-align:center">
              <label class="chip" style="margin:0;cursor:pointer;padding:2px 8px">
                <input type="checkbox" data-skey="${esc(dKey)}" ${enabled ? 'checked' : ''} />
                <span>${enabled ? 'เปิดขาย' : 'ปิดขาย'}</span>
              </label>
            </td>
            ${inputs(`plan_price_${g}_${pl.key}_`, `plan_price_${g}_`)}
          </tr>`;
        }).join('');
        return `<div class="gp-game-block" style="margin-bottom:14px;${onSale ? '' : 'opacity:.65'}">
          <div class="row between wrap" style="margin-bottom:8px;gap:8px">
            <div class="row wrap" style="gap:8px">
              <strong style="font-size:13px">${gameBadge(g)} ${esc(m.label)}</strong>
              <label class="chip" style="margin:0;cursor:pointer;padding:2px 9px">
                <input type="checkbox" id="sg_${esc(g)}" value="${esc(g)}" ${onSale ? 'checked' : ''} />
                <span>${onSale ? 'เปิดขายเกมนี้' : 'ปิดขายเกมนี้'}</span>
              </label>
            </div>
            <button type="button" class="btn ghost xs" data-gedit="${esc(g)}">ตั้งค่าเกม</button>
          </div>
          <div class="table-wrap">
            <table class="data" style="min-width:640px">
              <thead><tr><th>แพลตฟอร์ม</th><th style="width:96px;text-align:center">สถานะขาย</th>${planHeaders}</tr></thead>
              <tbody>${rowsHtml}</tbody>
            </table>
          </div>
        </div>`;
      }).join('');
    }
  }

  onCatalogChange(() => { if (mounted) { renderPricing(); renderCatDownloadEditor(); } });

  /* ---------- 1-Click Add / Edit Game Drawer (Auto-Syncs Bot, Prices, Roles, Reseller, /get!) ---------- */
  function openGameDrawer(gameKey = null) {
    const existing = gameKey && GAMES[gameKey] ? GAMES[gameKey] : null;
    const isEdit = !!existing;
    const onSale = isEdit ? state.saleGames.includes(gameKey) : true;
    const blocked = isEdit ? state.blockedGames.includes(gameKey) : false;
    const curPlats = isEdit && existing.platforms?.length < PLAT_KEYS.length ? existing.platforms.join(',') : '';

    drawer.open({
      wide: true,
      title: isEdit ? `แก้ไขเกม · ${existing.label}` : 'เพิ่มเกมใหม่ (Auto-Sync ทั้งระบบ)',
      sub: 'บันทึกทีเดียว → อัปเดตหน้าราคา, สร้างคีย์, แผงลูก, /get, เมนูซื้อบอท, ป้ายราคา และสร้างยศ Discord อัตโนมัติ',
      body: `<div class="stack" style="gap:12px">
        <div class="two-col">
          <label class="field"><span>รหัสเกม (ID ภาษาอังกฤษ)</span><input id="__gKey" class="mono" value="${esc(existing?.key || '')}" placeholder="เช่น valorant, pb_th" ${isEdit ? 'disabled' : ''} /></label>
          <label class="field"><span>ชื่อย่อ (บนป้าย Badge)</span><input id="__gShort" value="${esc(existing?.short || '')}" placeholder="เช่น VAL" maxlength="12" /></label>
        </div>
        <div class="two-col">
          <label class="field"><span>ชื่อเกมที่แสดงในเว็บ & บอท</span><input id="__gLabel" value="${esc(existing?.label || '')}" placeholder="เช่น Valorant External" maxlength="60" /></label>
          <label class="field"><span>สีประจำเกม & ยศ Discord</span><div class="row"><input id="__gColor" type="color" value="${esc(existing?.color || '#3b82f6')}" style="width:44px;height:32px;padding:2px" /><span class="sub" id="__gColorHex">${esc(existing?.color || '#3b82f6')}</span></div></label>
        </div>
        <label class="field"><span>เว็บไซต์เกม (ไม่บังคับ)</span><input id="__gUrl" class="mono" value="${esc(existing?.url || '')}" placeholder="https://..." /></label>
        <div class="field">
          <span>แพลตฟอร์มที่เกมนี้รองรับ (บอทจะโชว์ปุ่มซื้อเฉพาะแพลตฟอร์มที่เลือก)</span>
          <div id="__gPlats" class="gp-plats">${renderPlatformPills(curPlats, PLAT_KEYS, false)}</div>
        </div>
        <div class="row wrap" style="gap:14px">
          <label class="row" style="cursor:pointer"><input type="checkbox" id="__gSale" ${onSale ? 'checked' : ''} /> <span>เปิดขายทันที (บอท Discord + แผงลูก)</span></label>
          <label class="row" style="cursor:pointer"><input type="checkbox" id="__gBlk" ${blocked ? 'checked' : ''} /> <span>งดดาวน์โหลดชั่วคราว</span></label>
        </div>
        <div class="field">
          <span>ราคาแยกของเกมนี้ (บาท · เว้นว่าง = ใช้ราคากลาง)</span>
          <div class="gp-price-inputs">
            ${plans.map((p) => {
              const v = isEdit ? (priceState[`plan_price_${gameKey}_${p}`] ?? '') : '';
              const ph = priceState['plan_price_' + p] ?? '';
              return `<label class="field"><span>${esc(planLabel(p))}</span><input class="__gp" data-p="${esc(p)}" type="number" min="0" value="${esc(String(v))}" placeholder="${esc(String(ph))}" /></label>`;
            }).join('')}
          </div>
        </div>
        <div class="field">
          <span>ลิงก์ดาวน์โหลดของเกมนี้ (/get · แผงลูก · Discord)</span>
          <div id="__gDlHost"><div class="sub">กำลังโหลดลิงก์...</div></div>
        </div>
      </div>`,
      foot: '<button type="button" class="btn ghost" data-dclose="1">ยกเลิก</button><button type="button" class="btn primary" id="__gSave">บันทึก & ซิงก์บอททันที</button>',
      onMount: async ({ body, foot, close }) => {
        const cIn = body.querySelector('#__gColor');
        cIn.oninput = () => { body.querySelector('#__gColorHex').textContent = cIn.value; };
        const pBox = body.querySelector('#__gPlats');
        pBox.addEventListener('click', (e) => {
          const b = e.target.closest('.plat-pill-btn');
          if (b) handlePlatformPillClick(b, pBox);
        });
        const dlHost = body.querySelector('#__gDlHost');
        const draftKey = existing?.key || '__new';
        try { await App.DlLinks.load(); } catch {}
        dlHost.innerHTML = App.DlLinks.editorHtml(isEdit ? gameKey : draftKey, {
          hideSave: true,
          hideBlock: true,
          rowsId: '__gDlRows',
          draft: !isEdit,
          draftKey,
          draftLabel: 'เกมใหม่',
          draftShort: 'NEW'
        });
        App.DlLinks.renderRows(dlHost.querySelector('[data-dl-rows]'), isEdit ? App.DlLinks.linksOf(gameKey) : [{ kind: 'url', label: '', url: '', platform: '' }]);
        App.DlLinks.bind(dlHost, {
          onBlocked: () => { renderGameCatalogList(); renderCatDownloadEditor(); }
        });
        const btn = foot.querySelector('#__gSave');
        btn.onclick = async () => {
          const key = body.querySelector('#__gKey').value.trim().toLowerCase().replace(/[^a-z0-9_-]/g, '');
          const label = body.querySelector('#__gLabel').value.trim();
          const short = body.querySelector('#__gShort').value.trim() || key.toUpperCase().slice(0, 8);
          if (!key || !label) { toast('กรอกรหัสเกมและชื่อเกมก่อน', 'err'); return; }
          const platStr = readPlatformPills(pBox);
          const platforms = platStr ? platStr.split(',') : PLAT_KEYS.slice();
          const prices = {};
          body.querySelectorAll('.__gp').forEach((el) => { prices[el.dataset.p] = el.value.trim(); });
          const download_links = App.DlLinks.collectRows(dlHost.querySelector('[data-dl-rows]'), false);
          btn.disabled = true; btn.classList.add('busy');
          try {
            const r = await api('/api/admin/games', {
              method: 'POST',
              body: JSON.stringify({
                key, label, short, color: cIn.value, url: body.querySelector('#__gUrl').value.trim(),
                platforms, on_sale: body.querySelector('#__gSale').checked,
                download_blocked: body.querySelector('#__gBlk').checked, prices, download_links
              })
            });
            for (const [p, v] of Object.entries(prices)) priceState[`plan_price_${key}_${p}`] = v;
            App.applyCatalog(r.games, r.sale_games, r.blocked_games);
            await App.DlLinks.load(true);
            catDlGame = key;
            close();
            toast(`บันทึกเกม "${label}" ลิงก์ดาวน์โหลด และซิงก์บอท Discord แล้ว` + (r.price_panel?.error ? ' (ป้ายราคา: ' + r.price_panel.error + ')' : ''));
            loadOrders();
          } catch (e) { toast('บันทึกไม่สำเร็จ: ' + errMsg(e), 'err'); }
          finally { btn.disabled = false; btn.classList.remove('busy'); }
        };
      }
    });
  }
  App.openAddGame = () => openGameDrawer(null);

  function mount() {
    if (mounted) return;
    mounted = true;
    $('view-orders').innerHTML = `
      <div class="subtabs" id="ordTabs">
        <button class="subtab active" data-sub="list">${ico('cart', 'sm')} คำสั่งซื้อ</button>
        <button class="subtab" data-sub="catalog">${ico('gamepad', 'sm')} เกม & ราคา (Auto-Sync บอท)</button>
        <button class="subtab" data-sub="pay">${ico('card', 'sm')} ช่องทางรับเงิน</button>
      </div>

      <div id="ordPaneList">
        <div class="stats-grid" style="grid-template-columns:repeat(auto-fit,minmax(200px,1fr))">
          <div class="stat-card ok"><div class="stat-body"><div class="stat-label">รายได้ออเดอร์ชำระแล้ว</div><div id="ordRev" class="stat-val">0 ฿</div></div><div class="stat-ico">${ico('award')}</div></div>
          <div class="stat-card accent"><div class="stat-body"><div class="stat-label">ออเดอร์ชำระแล้ว</div><div id="ordPaid" class="stat-val">0</div></div><div class="stat-ico">${ico('check')}</div></div>
          <div class="stat-card warn"><div class="stat-body"><div class="stat-label">รอชำระ / ตรวจสลิป</div><div id="ordPend" class="stat-val">0</div></div><div class="stat-ico">${ico('clock')}</div></div>
        </div>
        <div class="card">
          <div class="card-head">
            <h2>${ico('cart')} รายการคำสั่งซื้อ</h2>
            <button id="btnOrdReload" class="btn ghost xs" type="button">${ico('refresh', 'sm')} รีเฟรช</button>
          </div>
          <div class="table-wrap">
            <table class="data" style="min-width:860px">
              <thead><tr><th>คำสั่งซื้อ</th><th>ผู้ซื้อ</th><th>แพ็กเกจ / เกม</th><th>ยอด</th><th>สถานะ</th><th>คีย์ / สลิป</th><th>จัดการ</th></tr></thead>
              <tbody id="ordBody"><tr><td colspan="7" class="empty">กำลังโหลด...</td></tr></tbody>
            </table>
          </div>
        </div>
      </div>

      <div id="ordPaneCatalog" class="hidden">
        <div class="card">
          <div class="card-head">
            <div><h2>${ico('gamepad')} แคตตาล็อกเกม (Single Source of Truth)</h2><span class="hint">เพิ่ม/แก้เกมที่นี่ที่เดียว → เชื่อมหน้าราคา, สร้างคีย์, ดาวน์โหลด, แผงลูก, เมนูซื้อบอท และยศ Discord อัตโนมัติ</span></div>
            <button id="btnAddGame" class="btn primary xs" type="button">${ico('plus', 'sm')} เพิ่มเกมใหม่</button>
          </div>
          <div class="table-wrap">
            <table class="data" style="min-width:760px">
              <thead><tr><th>เกม</th><th>แพลตฟอร์มที่รองรับ</th><th>สถานะการขาย / ดาวน์โหลด</th><th>ลิงก์ดาวน์โหลด</th><th style="width:240px">จัดการ</th></tr></thead>
              <tbody id="catGamesBody"></tbody>
            </table>
          </div>
        </div>

        <div class="card" id="catDlCard">
          <div class="card-head">
            <div><h2>${ico('download')} ลิงก์ดาวน์โหลดตามเกม</h2><span class="hint">ตั้งลิงก์ที่นี่ที่เดียว → หน้า /get, แผงลูก และปุ่มดาวน์โหลด Discord ใช้ชุดเดียวกัน · ประวัติโหลดอยู่หน้า ดาวน์โหลด</span></div>
          </div>
          <div class="card-body stack" style="gap:12px">
            <div class="subtabs" id="catDlGameTabs" style="margin-bottom:0"></div>
            <div id="catDlGroupsBox" class="stack" style="gap:12px"></div>
          </div>
        </div>

        <div class="card">
          <div class="card-head">
            <div><h2>${ico('zap')} ตารางราคาแยกตามเกม & แพลตฟอร์ม (ซิงก์บอทอัตโนมัติ)</h2><span class="hint">ใส่ 0 = ไม่ขายแพ็กเกจนั้น · ปิดสวิตช์ = ซ่อนจากบอท · กดบันทึกทีเดียวอัปเดตทั้งบอทและป้ายราคา</span></div>
            <button id="btnSavePrice" class="btn primary xs" type="button">${ico('check', 'sm')} บันทึก & ซิงก์บอท</button>
          </div>
          <div class="card-body stack" style="gap:14px">
            <div class="field">
              <div class="row between wrap" style="gap:8px">
                <span>คอลัมน์จำนวนวันที่เปิดขาย</span>
                <div class="row" style="gap:6px">
                  <input id="newPlanDays" type="number" min="1" max="36500" placeholder="เพิ่มจำนวนวัน" style="width:115px;min-height:26px" />
                  <button id="btnAddPlan" class="btn xs" type="button">+ เพิ่มวัน</button>
                  <button id="btnAddLife" class="btn ghost xs" type="button">+ ถาวร</button>
                </div>
              </div>
              <div id="ordPriceRows" class="row wrap" style="gap:6px"></div>
            </div>
            <div id="ordGamePriceGrid"></div>
            <div class="row between"><span id="payMsg" class="sub"></span></div>
          </div>
        </div>
      </div>

      <div id="ordPanePay" class="hidden">
        <div class="card">
          <div class="card-head">
            <h2>${ico('card')} ตั้งค่าช่องทางรับเงิน & บอทขายอัตโนมัติ</h2>
            <button id="btnSavePay" class="btn primary xs" type="button">${ico('check', 'sm')} บันทึกตั้งค่า</button>
          </div>
          <div class="card-body stack" style="gap:12px">
            <div class="form-grid">
              <label class="field"><span>ระบบซื้ออัตโนมัติ (หลัก)</span><select id="payEnabled"><option value="1">เปิด</option><option value="0">ปิด</option></select></label>
              <label class="field"><span>ขายอัตโนมัติใน Discord</span><select id="payDiscordEnabled"><option value="1">เปิด</option><option value="0">ปิด</option></select></label>
              <label class="field"><span>ธนาคาร (โอน + Thunder)</span><select id="payBankEnabled"><option value="1">เปิด</option><option value="0">ปิด</option></select></label>
              <label class="field"><span>TrueMoney Wallet</span><select id="payWalletEnabled"><option value="1">เปิด</option><option value="0">ปิด</option></select></label>
              <label class="field"><span>TrueMoney ซองอั่งเปา</span><select id="payVoucherEnabled"><option value="0">ปิด</option><option value="1">เปิด</option></select></label>
              <label class="field"><span>พร้อมเพย์ (PromptPay)</span><select id="payPromptpayEnabled"><option value="0">ปิด</option><option value="1">เปิด</option></select></label>
              <label class="field"><span>เบอร์พร้อมเพย์ / เลขบัตร</span><input id="payPromptpayPhone" class="mono" placeholder="0812345678" /></label>
              <label class="field"><span>เบอร์ TrueMoney (10 หลัก)</span><input id="payTmnPhone" class="mono" placeholder="0812345678" /></label>
              <label class="field"><span>ธนาคาร</span><input id="payBank" /></label>
              <label class="field"><span>เลขบัญชี</span><input id="payAccount" class="mono" /></label>
              <label class="field"><span>ชื่อบัญชี</span><input id="payName" /></label>
              <label class="field"><span>เวลาชำระ (นาที · 5-240)</span><input id="payExpire" type="number" min="5" max="240" /></label>
              <label class="field"><span>Category ID ห้องคำสั่งซื้อ</span><input id="payCategory" class="mono" placeholder="ไม่บังคับ" /></label>
              <label class="field span-all"><span>หมายเหตุ / ข้อความเพิ่มเติม</span><input id="payNote" /></label>
            </div>
          </div>
        </div>
      </div>
    `;

    $('ordTabs').addEventListener('click', (e) => {
      const b = e.target.closest('.subtab'); if (!b) return;
      sub = b.dataset.sub;
      $('ordTabs').querySelectorAll('.subtab').forEach((x) => x.classList.toggle('active', x === b));
      $('ordPaneList').classList.toggle('hidden', sub !== 'list');
      $('ordPaneCatalog').classList.toggle('hidden', sub !== 'catalog');
      $('ordPanePay').classList.toggle('hidden', sub !== 'pay');
    });
    $('btnOrdReload').onclick = () => loadOrders(true);
    $('btnAddGame').onclick = () => openGameDrawer(null);
    App.DlLinks.bind($('catDlCard'), {
      onSaved: () => { renderGameCatalogList(); renderCatDownloadEditor(); toast('บันทึกลิงก์ดาวน์โหลดแล้ว'); },
      onBlocked: () => { renderGameCatalogList(); renderCatDownloadEditor(); }
    });
    $('catDlGameTabs').addEventListener('click', (e) => {
      const b = e.target.closest('[data-cat-dl-game]');
      if (!b) return;
      catDlGame = b.dataset.catDlGame;
      renderCatDownloadEditor();
    });
    $('btnAddPlan').onclick = () => {
      const k = planKeyFromDays($('newPlanDays').value);
      if (!k) { toast('กรอกจำนวนวัน 1-36500', 'err'); return; }
      capturePrices();
      if (!plans.includes(k)) { plans.push(k); plans.sort(planCmp); renderPricing(); }
      $('newPlanDays').value = '';
    };
    $('btnAddLife').onclick = () => { capturePrices(); if (!plans.includes('lifetime')) { plans.push('lifetime'); plans.sort(planCmp); renderPricing(); } };

    $('view-orders').addEventListener('click', async (e) => {
      const ge = e.target.closest('[data-gedit]');
      if (ge) { openGameDrawer(ge.dataset.gedit); return; }
      const gdl = e.target.closest('[data-gdl]');
      if (gdl) {
        catDlGame = gdl.dataset.gdl;
        sub = 'catalog';
        $('ordTabs').querySelectorAll('.subtab').forEach((x) => x.classList.toggle('active', x.dataset.sub === 'catalog'));
        $('ordPaneList').classList.add('hidden');
        $('ordPaneCatalog').classList.remove('hidden');
        $('ordPanePay').classList.add('hidden');
        renderCatDownloadEditor();
        $('catDlCard')?.scrollIntoView({ behavior: 'smooth', block: 'start' });
        return;
      }
      const gd = e.target.closest('[data-gdel]');
      if (gd) {
        const g = gd.dataset.gdel;
        if (!await modal.confirm({ title: 'ลบเกมออกจากแคตตาล็อก', message: `ยืนยันลบเกม "${gameMeta(g).label}"? (คีย์เก่าในระบบไม่ถูกลบ)`, okText: 'ลบเกม', variant: 'danger-solid' })) return;
        try {
          const r = await api('/api/admin/games/delete', { method: 'POST', body: JSON.stringify({ key: g }) });
          App.applyCatalog(r.games, r.sale_games, r.blocked_games);
          await App.DlLinks.load(true);
          if (catDlGame === g) catDlGame = '';
          renderCatDownloadEditor();
          toast('ลบเกม ลิงก์ดาวน์โหลด และอัปเดตบอทแล้ว');
        } catch (err) { toast(errMsg(err), 'err'); }
        return;
      }
      const rm = e.target.closest('[data-rm-plan]');
      if (rm) { capturePrices(); plans = plans.filter((p) => p !== rm.dataset.rmPlan); renderPricing(); return; }
      const det = e.target.closest('[data-odet]');
      if (det) { openOrderDetail(det.dataset.odet); return; }
      const dec = e.target.closest('[data-odec]');
      if (dec) decideOrder(dec.dataset.code, dec.dataset.odec);
    });

    const doSave = async () => {
      capturePrices();
      const payload = { plan_catalog: JSON.stringify(plans) };
      for (const p of plans) {
        payload['plan_price_' + p] = priceState['plan_price_' + p] ?? '';
        for (const g of GAME_KEYS) {
          payload[`plan_price_${g}_${p}`] = priceState[`plan_price_${g}_${p}`] ?? '';
          for (const pl of PLATFORMS) {
            payload[`plan_price_${g}_${pl.key}_${p}`] = priceState[`plan_price_${g}_${pl.key}_${p}`] ?? '';
            payload[`plat_disabled_${g}_${pl.key}`] = priceState[`plat_disabled_${g}_${pl.key}`] ?? '0';
          }
        }
      }
      const saleChecked = GAME_KEYS.filter((g) => $('sg_' + g)?.checked);
      Object.assign(payload, {
        pay_enabled: $('payEnabled').value,
        pay_discord_enabled: $('payDiscordEnabled').value,
        pay_bank_enabled: $('payBankEnabled').value,
        pay_wallet_enabled: $('payWalletEnabled').value,
        pay_voucher_enabled: $('payVoucherEnabled').value,
        pay_promptpay_enabled: $('payPromptpayEnabled').value,
        pay_promptpay_phone: $('payPromptpayPhone').value,
        sale_games: saleChecked.join(',') || 'none',
        pay_tmn_phone: $('payTmnPhone').value,
        pay_bank: $('payBank').value,
        pay_account: $('payAccount').value,
        pay_account_name: $('payName').value,
        pay_expire_minutes: $('payExpire').value,
        pay_note: $('payNote').value,
        order_category_id: $('payCategory').value,
      });
      try {
        const r = await api('/api/admin/orders/settings', { method: 'POST', body: JSON.stringify(payload) });
        state.saleGames = saleChecked;
        renderGameCatalogList();
        const pp = r?.price_panel;
        $('payMsg').textContent = pp?.error ? 'บันทึกแล้ว (ซิงก์ป้ายราคา: ' + pp.error + ')' : 'บันทึกและซิงก์บอท Discord เรียบร้อย';
        toast(pp && !pp.error ? 'บันทึกและอัปเดตป้ายราคา Discord แล้ว' : 'บันทึกตั้งค่าแล้ว');
        loadOrders();
      } catch (e) { toast('บันทึกไม่สำเร็จ: ' + errMsg(e), 'err'); }
    };
    $('btnSavePay').onclick = doSave;
    $('btnSavePrice').onclick = doSave;
    $('ordGamePriceGrid')?.addEventListener('change', (e) => {
      const sg = e.target.closest('input[type="checkbox"][id^="sg_"]');
      if (sg) {
        const blk = sg.closest('.gp-game-block');
        if (blk) blk.style.opacity = sg.checked ? '' : '.65';
        const sp = sg.parentElement?.querySelector('span');
        if (sp) sp.textContent = sg.checked ? 'เปิดขายเกมนี้' : 'ปิดขายเกมนี้';
        return;
      }
      const cb = e.target.closest('input[type="checkbox"][data-skey^="plat_disabled_"]');
      if (!cb) return;
      const tr = cb.closest('tr');
      if (tr) tr.style.opacity = cb.checked ? '' : '.48';
      const sp = cb.parentElement?.querySelector('span');
      if (sp) sp.textContent = cb.checked ? 'เปิดขาย' : 'ปิดขาย';
    });
  }

  function openOrderDetail(code) {
    const o = orders.find((x) => x.order_code === code); if (!o) return;
    let slip = '';
    if (o.slip_detail) { try { slip = JSON.stringify(JSON.parse(o.slip_detail), null, 2); } catch { slip = String(o.slip_detail); } }
    const games = o.games === '*' ? 'ทุกเกม' : String(o.games || o.game || '').split(',').filter(Boolean).map((g) => gameMeta(g).label).join(', ');
    const rows = [
      ['รหัสคำสั่งซื้อ', o.order_code], ['สถานะ', (ORDER_STATUS[o.status] || [o.status])[0]],
      ['ช่องทาง', PAY_CHANNEL[o.pay_method] || o.pay_method || '-'], ['แพ็กเกจ', `${planLabel(o.plan)} (${o.plan || '-'})`],
      ['ราคา', fmtMoney(o.price)], ['เกม', games || '-'], ['แพลตฟอร์ม', o.platform ? platText(o.platform) : 'ทุกแพลตฟอร์ม'],
      ['ผู้ซื้อ Discord', `${o.discord_display_name || o.discord_username || '-'} (${o.discord_id || '-'})`],
      ['คีย์ที่ออก', o.key_code || '-'], ['สลิปอ้างอิง', o.slip_ref || '-'],
      ['ยอดสลิป', o.slip_amount != null ? fmtMoney(o.slip_amount) : '-'],
      ['สร้างเมื่อ', fmtTs(o.created_at)], ['ชำระเมื่อ', fmtTs(o.paid_at)], ['หมายเหตุ', o.note || '-']
    ];
    modal.open({
      title: 'คำสั่งซื้อ ' + o.order_code, wide: true,
      body: `<div class="key-detail-box">${rows.map(([k, v]) => `<div class="kv-row"><span class="kv-k">${esc(k)}</span><span class="kv-v mono">${esc(v)}</span></div>`).join('')}</div>` +
        (slip ? `<div class="action-section-title">ข้อมูลสลิป</div><pre class="code-box">${esc(slip)}</pre>` : ''),
      foot: '<button type="button" class="btn" data-mclose="1">ปิด</button>'
    });
  }

  async function decideOrder(code, action) {
    let reason = '';
    if (action === 'reject') {
      const r = await modal.prompt({ title: 'ปฏิเสธคำสั่งซื้อ ' + code, label: 'เหตุผล (ไม่บังคับ)', okText: 'ยืนยันปฏิเสธ', variant: 'danger-solid' });
      if (r === null) return;
      reason = r;
    } else if (!await modal.confirm({ title: 'อนุมัติ & ออกคีย์', message: `ยืนยันออกคีย์ให้คำสั่งซื้อ ${code}?`, okText: 'ออกคีย์ทันที' })) return;
    try {
      const r = await api('/api/admin/orders/decide', { method: 'POST', body: JSON.stringify({ code, action, reason }) });
      toast(action === 'approve' ? 'ออกคีย์แล้ว: ' + (r.key || '') : 'ปฏิเสธคำสั่งซื้อแล้ว');
      loadOrders();
    } catch (e) { toast(errMsg(e), 'err'); }
  }

  async function loadOrders(notify = false) {
    try {
      await App.loadCatalog(true);
      try { await App.DlLinks.load(true); } catch {}
      const data = await api('/api/admin/orders?limit=100');
      const s = data.settings || {};
      $('payEnabled').value = String(s.pay_enabled) === '0' ? '0' : '1';
      $('payDiscordEnabled').value = String(s.pay_discord_enabled) === '0' ? '0' : '1';
      $('payBankEnabled').value = String(s.pay_bank_enabled) === '0' ? '0' : '1';
      $('payWalletEnabled').value = String(s.pay_wallet_enabled) === '0' ? '0' : '1';
      $('payVoucherEnabled').value = String(s.pay_voucher_enabled) === '1' ? '1' : '0';
      if ($('payPromptpayEnabled')) $('payPromptpayEnabled').value = String(s.pay_promptpay_enabled) === '1' ? '1' : '0';
      if ($('payPromptpayPhone')) $('payPromptpayPhone').value = s.pay_promptpay_phone || '';
      const saleRaw = String(s.sale_games ?? '').trim();
      state.saleGames = saleRaw === 'none' ? [] : (saleRaw || GAME_KEYS.join(',')).split(',').map((g) => g.trim()).filter((g) => GAMES[g]);
      plans = parseCatalog(s.plan_catalog);
      priceState = {};
      for (const k of Object.keys(s)) if (k.startsWith('plan_price_') || k.startsWith('plat_disabled_')) priceState[k] = s[k] ?? '';
      renderPricing();
      renderCatDownloadEditor();
      $('payTmnPhone').value = s.pay_tmn_phone || '';
      $('payBank').value = s.pay_bank || '';
      $('payAccount').value = s.pay_account || '';
      $('payName').value = s.pay_account_name || '';
      $('payExpire').value = s.pay_expire_minutes || '30';
      $('payNote').value = s.pay_note || '';
      $('payCategory').value = s.order_category_id || '';

      orders = data.orders || [];
      const rev = data.revenue || {};
      const pendCnt = orders.filter((o) => o.status === 'pending').length;
      $('ordRev').textContent = fmtMoney(rev.total);
      $('ordPaid').textContent = Number(rev.paid_count || 0).toLocaleString('th-TH');
      $('ordPend').textContent = pendCnt.toLocaleString('th-TH');
      if ($('cntOrders')) $('cntOrders').textContent = pendCnt || '';

      $('ordBody').innerHTML = orders.length ? orders.map((o) => {
        const [stTxt, stCls] = ORDER_STATUS[o.status] || [o.status, ''];
        const games = o.games === '*' ? 'ทุกเกม' : String(o.games || o.game || '').split(',').filter(Boolean).map((g) => gameMeta(g).short).join(', ');
        return `<tr>
          <td class="mono"><strong>${esc(o.order_code)}</strong><span class="sub">${fmtTs(o.created_at)}</span></td>
          <td>${App.customerChip(o)}</td>
          <td><span class="mono">${esc(planLabel(o.plan))}</span> · ${esc(games)}<span class="sub">${esc(o.platform ? platText(o.platform) : 'ทุกแพลตฟอร์ม')}${o.pay_method ? ' · ' + esc(PAY_CHANNEL[o.pay_method] || o.pay_method) : ''}</span></td>
          <td class="mono" style="font-weight:700">${fmtMoney(o.price)}</td>
          <td><span class="badge ${stCls}">${esc(stTxt)}</span>${o.note ? `<span class="sub">${esc(o.note)}</span>` : ''}</td>
          <td class="mono">${esc(o.key_code || '-')}${o.slip_ref ? `<span class="sub">${esc(o.slip_ref)}</span>` : ''}</td>
          <td><div class="row" style="gap:4px">
            <button type="button" class="btn ghost xs" data-odet="${esc(o.order_code)}">ดู</button>
            ${o.status === 'pending' ? `<button type="button" class="btn ok xs" data-odec="approve" data-code="${esc(o.order_code)}">ออกคีย์</button><button type="button" class="btn danger xs" data-odec="reject" data-code="${esc(o.order_code)}">ปฏิเสธ</button>` : ''}
          </div></td>
        </tr>`;
      }).join('') : '<tr><td colspan="7" class="empty">-- ยังไม่มีคำสั่งซื้อ --</td></tr>';
      if (notify) toast('อัปเดตออเดอร์แล้ว');
    } catch (e) { toast('โหลดออเดอร์ไม่สำเร็จ: ' + errMsg(e), 'err'); }
  }

  App.registerView('orders', { load: () => { mount(); return loadOrders(); } });
})();
