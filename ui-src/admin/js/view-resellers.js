/* View: Resellers & Reseller Bots (Slide-over Drawer Editor for clean table-first UX) */
(() => {
  'use strict';
  const { $, esc, ico, fmtTs, toast, modal, drawer, copyText } = UI;
  const { api, errMsg, state, GAMES, GAME_KEYS, PLATFORMS, gameMeta, gameBadges, keyPlatformSummary, customerChip, ensureResellers } = App;

  let mounted = false;
  let bots = [];

  const qMap = (r) => Object.fromEntries((r?.quotas || []).map((q) => [`${q.game}_${q.platform}`, q]));

  function mount() {
    if (mounted) return;
    mounted = true;
    $('view-resellers').innerHTML = `
      <div class="subtabs" id="rsTabs">
        <button class="subtab active" data-sub="shops">${ico('store', 'sm')} ร้านตัวแทน (แผงลูก)</button>
        <button class="subtab" data-sub="bots">${ico('bot', 'sm')} บอทแผงลูก</button>
      </div>

      <div id="rsPaneShops">
        <div class="card">
          <div class="card-head">
            <h2>${ico('store')} รายการแผงลูก / ร้านตัวแทน</h2>
            <div class="row">
              <button id="btnRsRef" class="btn ghost xs" type="button">${ico('refresh', 'sm')} รีเฟรช</button>
              <button id="btnRsAdd" class="btn primary xs" type="button">${ico('plus', 'sm')} เพิ่มร้านใหม่</button>
            </div>
          </div>
          <div class="table-wrap">
            <table class="data" style="min-width:860px">
              <thead><tr><th>ชื่อร้าน</th><th>Discord เจ้าของ / ตัวแทน</th><th>สถานะ</th><th>โควตา (ใช้/รวม)</th><th>คีย์ Active/Total</th><th>จัดการ</th></tr></thead>
              <tbody id="rsBody"><tr><td colspan="6" class="empty">กำลังโหลด...</td></tr></tbody>
            </table>
          </div>
        </div>
      </div>

      <div id="rsPaneBots" class="hidden">
        <div class="card">
          <div class="card-head">
            <div><h2>${ico('bot')} บอทซื้อขายอัตโนมัติแผงลูก</h2><span class="hint">Interaction Endpoint: <code class="mono">https://pb-license-server.l41nzxgen1c3.workers.dev/api/discord/interactions</code></span></div>
            <div class="row">
              <button id="btnCopyBotEp" class="btn ghost xs" type="button">${ico('copy', 'sm')} คัดลอก Endpoint</button>
              <button id="btnBotAdd" class="btn primary xs" type="button">${ico('plus', 'sm')} เพิ่มบอท</button>
            </div>
          </div>
          <div class="table-wrap">
            <table class="data" style="min-width:820px">
              <thead><tr><th>App ID / ร้าน</th><th>Reseller ID</th><th>PromptPay</th><th>คีย์บอท</th><th>สถานะ</th><th>ยอดแม่</th><th>จัดการ</th></tr></thead>
              <tbody id="botBody"><tr><td colspan="7" class="empty">กำลังโหลด...</td></tr></tbody>
            </table>
          </div>
        </div>
      </div>
    `;

    $('rsTabs').addEventListener('click', (e) => {
      const b = e.target.closest('.subtab'); if (!b) return;
      $('rsTabs').querySelectorAll('.subtab').forEach((x) => x.classList.toggle('active', x === b));
      $('rsPaneShops').classList.toggle('hidden', b.dataset.sub !== 'shops');
      $('rsPaneBots').classList.toggle('hidden', b.dataset.sub !== 'bots');
      if (b.dataset.sub === 'bots') loadBots();
    });
    $('btnRsRef').onclick = () => loadShops(true);
    $('btnRsAdd').onclick = () => openShopDrawer(null);
    $('btnCopyBotEp').onclick = () => copyText('https://pb-license-server.l41nzxgen1c3.workers.dev/api/discord/interactions', 'คัดลอก Endpoint URL แล้ว');
    $('btnBotAdd').onclick = () => openBotDrawer(null);

    $('rsBody').addEventListener('click', async (e) => {
      const b = e.target.closest('button[data-ra]'); if (!b) return;
      const did = b.dataset.did, act = b.dataset.ra;
      const r = state.resellers.find((x) => String(x.discord_id) === did);
      if (act === 'edit') { openShopDrawer(r); return; }
      if (act === 'view') {
        const win = window.open('', '_blank');
        try {
          await api('/api/admin/resellers/impersonate', { method: 'POST', body: JSON.stringify({ discord_id: did }) });
          if (win) win.location.href = '/reseller'; else location.href = '/reseller';
          toast('เปิดแผงลูกในนามร้านแล้ว');
        } catch (err) { if (win) win.close(); toast(errMsg(err), 'err'); }
        return;
      }
      if (act === 'keys') { openShopKeysModal(did, r?.name || did); return; }
      if (act === 'status') {
        const next = r?.status !== 'suspended' ? 'suspended' : 'active';
        if (!await modal.confirm({ title: next === 'suspended' ? 'ระงับร้านตัวแทน' : 'เปิดใช้งานร้านตัวแทน', message: `ยืนยันเปลี่ยนสถานะร้าน ${r?.name || did}?`, variant: next === 'suspended' ? 'warn' : 'ok' })) return;
        try {
          await api('/api/admin/resellers/status', { method: 'POST', body: JSON.stringify({ discord_id: did, status: next }) });
          toast(next === 'suspended' ? 'ระงับร้านแล้ว' : 'เปิดร้านแล้ว');
          loadShops();
        } catch (err) { toast(errMsg(err), 'err'); }
        return;
      }
      if (act === 'revoke' || act === 'unban') {
        const isRev = act === 'revoke';
        if (!await modal.confirm({ title: isRev ? 'ระงับคีย์ทั้งหมดของร้าน' : 'ปลดระงับคีย์ทั้งหมดของร้าน', message: isRev ? 'คีย์ทั้งหมดของร้านนี้จะใช้งานไม่ได้ทันที' : 'คืนสิทธิ์คีย์ที่ถูกแบนของร้านนี้?', variant: isRev ? 'danger-solid' : 'ok' })) return;
        try {
          const res = await api('/api/admin/resellers/' + (isRev ? 'revoke-keys' : 'unban-keys'), { method: 'POST', body: JSON.stringify({ discord_id: did }) });
          toast(`ดำเนินการแล้ว ${res.changed || 0} คีย์`);
          loadShops();
        } catch (err) { toast(errMsg(err), 'err'); }
        return;
      }
      if (act === 'del') {
        if (!await modal.confirm({ title: 'ลบร้านตัวแทน', message: 'ลบร้านนี้ออกจากแผงลูก? (คีย์เดิมยังอยู่ในระบบ)', okText: 'ลบร้าน', variant: 'danger-solid' })) return;
        try {
          await api('/api/admin/resellers/delete', { method: 'POST', body: JSON.stringify({ discord_id: did }) });
          toast('ลบร้านแล้ว');
          loadShops();
        } catch (err) { toast(errMsg(err), 'err'); }
      }
    });

    $('botBody').addEventListener('click', async (e) => {
      const ed = e.target.closest('[data-be]');
      if (ed) { openBotDrawer(bots.find((x) => String(x.app_id) === ed.dataset.be)); return; }
      const del = e.target.closest('[data-bd]');
      if (del) {
        if (!await modal.confirm({ title: 'ลบบอทแผงลูก', message: 'ลบการตั้งค่าบอท App ID ' + del.dataset.bd + '?', okText: 'ลบบอท', variant: 'danger-solid' })) return;
        try {
          await api('/api/admin/reseller-bots/delete', { method: 'POST', body: JSON.stringify({ app_id: del.dataset.bd }) });
          toast('ลบบอทแล้ว');
          loadBots();
        } catch (err) { toast(errMsg(err), 'err'); }
      }
    });
  }

  function openShopDrawer(r) {
    const qm = qMap(r);
    const qRows = GAME_KEYS.map((g) => `<tr>
      <td><strong>${esc(GAMES[g].short)}</strong></td>
      ${PLATFORMS.map((p) => {
        const q = qm[`${g}_${p.key}`] || { quota: 0, used: 0 };
        return `<td><input class="rs-q mono" data-g="${g}" data-p="${p.key}" type="number" min="0" value="${Number(q.quota || 0)}" style="width:66px;min-height:26px;padding:2px 5px" /><span class="sub">ใช้ ${Number(q.used || 0)}</span></td>`;
      }).join('')}
    </tr>`).join('');
    drawer.open({
      wide: true,
      title: r ? 'แก้ไขแผงลูก' : 'เพิ่มแผงลูกใหม่',
      sub: r ? r.discord_id : 'ตั้งชื่อร้าน Discord ID และโควตาคีย์',
      body: `<div class="stack" style="gap:10px">
        <label class="field"><span>ชื่อร้าน</span><input id="__rsName" value="${esc(r?.name || '')}" placeholder="เช่น ร้านพี่หนึ่ง" /></label>
        <div class="two-col">
          <label class="field"><span>Discord ID เจ้าของร้าน</span><input id="__rsDid" class="mono" value="${esc(r?.discord_id || '')}" placeholder="123456789012345678" /></label>
          <label class="field"><span>สถานะ</span><select id="__rsSt"><option value="active"${r?.status !== 'suspended' ? ' selected' : ''}>เปิดใช้งาน</option><option value="suspended"${r?.status === 'suspended' ? ' selected' : ''}>ระงับ</option></select></label>
        </div>
        <label class="field"><span>Discord ID ตัวแทนเพิ่มเติม (คั่นด้วยบรรทัดหรือ ,)</span><textarea id="__rsExtra" rows="2" class="mono">${esc((r?.members || []).map((m) => m.discord_id).join('\n'))}</textarea></label>
        <label class="field"><span>หมายเหตุ</span><input id="__rsNote" value="${esc(r?.note || '')}" /></label>
        <div class="field">
          <span>โควตาคีย์สูงสุด (เกม × แพลตฟอร์ม)</span>
          <div class="table-wrap"><table class="data"><thead><tr><th>เกม</th>${PLATFORMS.map((p) => `<th>${esc(p.short)}</th>`).join('')}</tr></thead><tbody>${qRows}</tbody></table></div>
        </div>
      </div>`,
      foot: '<button type="button" class="btn ghost" data-dclose="1">ยกเลิก</button><button type="button" class="btn primary" id="__rsSave">บันทึกร้าน</button>',
      onMount: ({ body, foot, close }) => {
        foot.querySelector('#__rsSave').onclick = async () => {
          const quotas = {};
          body.querySelectorAll('.rs-q').forEach((el) => {
            if (!quotas[el.dataset.g]) quotas[el.dataset.g] = {};
            quotas[el.dataset.g][el.dataset.p] = Math.max(0, Math.floor(Number(el.value) || 0));
          });
          const payload = {
            name: body.querySelector('#__rsName').value.trim(),
            discord_id: body.querySelector('#__rsDid').value.trim(),
            original_discord_id: r?.discord_id || '',
            extra_discord_ids: body.querySelector('#__rsExtra').value.split(/[\s,]+/).map((x) => x.trim()).filter(Boolean),
            note: body.querySelector('#__rsNote').value.trim(),
            status: body.querySelector('#__rsSt').value,
            quotas
          };
          if (!payload.name || !payload.discord_id) { toast('กรอกชื่อร้านและ Discord ID ก่อน', 'err'); return; }
          try {
            await api('/api/admin/resellers/save', { method: 'POST', body: JSON.stringify(payload) });
            close();
            toast('บันทึกร้าน ' + payload.name + ' แล้ว');
            loadShops();
          } catch (e) { toast(errMsg(e), 'err'); }
        };
      }
    });
  }

  async function openShopKeysModal(did, name) {
    try {
      const data = await api('/api/admin/resellers/keys?discord_id=' + encodeURIComponent(did));
      const keys = data.keys || [];
      modal.open({
        title: `คีย์ของร้าน ${name} (${keys.length})`,
        wide: true,
        body: `<div class="table-wrap"><table class="data"><thead><tr><th>คีย์</th><th>เกม</th><th>แพ็กเกจ</th><th>แพลตฟอร์ม</th><th>สถานะ</th><th>หมดอายุ</th><th>หมายเหตุ</th></tr></thead><tbody>${
          keys.length ? keys.map((k) => `<tr>
            <td class="mono">${esc(k.key_code)}</td>
            <td>${gameBadges(k)}</td>
            <td class="mono">${esc(k.plan)}</td>
            <td class="sub">${esc(keyPlatformSummary(k))}</td>
            <td><span class="badge ${k.status === 'revoked' ? 'crit' : Number(k.frozen) === 1 ? 'warn' : 'ok'}">${esc(k.status === 'revoked' ? 'แบน' : Number(k.frozen) === 1 ? 'ระงับ' : k.status)}</span></td>
            <td class="sub">${fmtTs(k.expires_at)}</td>
            <td class="sub">${esc(k.note || '-')}</td>
          </tr>`).join('') : '<tr><td colspan="7" class="empty">-- ยังไม่มีคีย์ --</td></tr>'
        }</tbody></table></div>`,
        foot: '<button type="button" class="btn" data-mclose="1">ปิด</button>'
      });
    } catch (e) { toast(errMsg(e), 'err'); }
  }

  function openBotDrawer(b) {
    drawer.open({
      title: b ? 'แก้ไขบอทแผงลูก' : 'เพิ่มบอทแผงลูก',
      sub: b ? b.app_id : 'เชื่อมต่อ Discord Bot ของร้านตัวแทน',
      body: `<div class="stack" style="gap:10px">
        <div class="two-col">
          <label class="field"><span>App ID ของบอท</span><input id="__bApp" class="mono" value="${esc(b?.app_id || '')}" /></label>
          <label class="field"><span>Discord ID ร้านแผงลูก</span><input id="__bRid" class="mono" value="${esc(b?.reseller_id || '')}" /></label>
        </div>
        <div class="two-col">
          <label class="field"><span>ชื่อร้าน</span><input id="__bShop" value="${esc(b?.shop_name || '')}" /></label>
          <label class="field"><span>PromptPay รับเงิน</span><input id="__bPp" class="mono" value="${esc(b?.promptpay_phone || '')}" /></label>
        </div>
        <div class="two-col">
          <label class="field"><span>Guild ID (ไม่บังคับ)</span><input id="__bGuild" class="mono" value="${esc(b?.guild_id || '')}" /></label>
          <label class="field"><span>Category ID ห้องออเดอร์</span><input id="__bCat" class="mono" value="${esc(b?.order_category_id || '')}" /></label>
        </div>
        <label class="field"><span>Public Key</span><input id="__bPub" class="mono" value="${esc(b?.public_key || '')}" placeholder="เว้นว่าง = ใช้ค่าเดิม" /></label>
        <label class="field"><span>Bot Token</span><input id="__bTok" type="password" class="mono" autocomplete="new-password" placeholder="${b?.has_token ? 'บันทึกไว้แล้ว (เว้นว่าง = ค่าเดิม)' : 'ใส่ Bot Token'}" /></label>
        <div class="two-col">
          <label class="field"><span>เปิดใช้งาน</span><select id="__bEn"><option value="1"${!b || Number(b.enabled) ? ' selected' : ''}>เปิด</option><option value="0"${b && !Number(b.enabled) ? ' selected' : ''}>ปิด</option></select></label>
          <label class="field"><span>ยอดซื้อในแผงแม่</span><select id="__bHide"><option value="1"${!b || Number(b.hide_parent) ? ' selected' : ''}>ซ่อนยอดจากแผงแม่</option><option value="0"${b && !Number(b.hide_parent) ? ' selected' : ''}>บันทึกปกติ</option></select></label>
        </div>
        <label class="field"><span>หมายเหตุ</span><input id="__bNote" value="${esc(b?.note || '')}" /></label>
      </div>`,
      foot: '<button type="button" class="btn ghost" data-dclose="1">ยกเลิก</button><button type="button" class="btn primary" id="__bSave">บันทึกบอท</button>',
      onMount: ({ body, foot, close }) => {
        foot.querySelector('#__bSave').onclick = async () => {
          const payload = {
            app_id: body.querySelector('#__bApp').value.trim(),
            reseller_id: body.querySelector('#__bRid').value.trim(),
            shop_name: body.querySelector('#__bShop').value.trim(),
            promptpay_phone: body.querySelector('#__bPp').value.trim(),
            guild_id: body.querySelector('#__bGuild').value.trim(),
            order_category_id: body.querySelector('#__bCat').value.trim(),
            public_key: body.querySelector('#__bPub').value.trim(),
            bot_token: body.querySelector('#__bTok').value.trim(),
            enabled: body.querySelector('#__bEn').value,
            hide_parent: body.querySelector('#__bHide').value,
            note: body.querySelector('#__bNote').value.trim()
          };
          if (!/^\d{5,25}$/.test(payload.app_id)) { toast('กรอก App ID ให้ถูกต้อง', 'err'); return; }
          try {
            await api('/api/admin/reseller-bots', { method: 'POST', body: JSON.stringify(payload) });
            close();
            toast('บันทึกบอทแผงลูกแล้ว');
            loadBots();
          } catch (e) { toast(errMsg(e), 'err'); }
        };
      }
    });
  }

  async function loadShops(notify = false) {
    try {
      await ensureResellers(true);
      const list = state.resellers;
      $('rsBody').innerHTML = list.length ? list.map((r) => {
        const qm = qMap(r), lines = [];
        for (const g of GAME_KEYS) for (const p of PLATFORMS) {
          const q = qm[`${g}_${p.key}`];
          if (q && (Number(q.quota) > 0 || Number(q.used) > 0)) lines.push(`${GAMES[g].short} ${p.short}: ${Number(q.used || 0)}/${Number(q.quota || 0)}`);
        }
        const active = r.status !== 'suspended';
        return `<tr>
          <td><strong>${esc(r.name || '-')}</strong>${r.note ? `<span class="sub">${esc(r.note)}</span>` : ''}</td>
          <td>${customerChip(r)}<span class="sub mono">${esc(r.discord_id)}</span>${(r.members || []).length ? `<span class="sub">ตัวแทน: ${r.members.map((m) => esc(m.username ? '@' + m.username : m.discord_id)).join(', ')}</span>` : ''}</td>
          <td><span class="badge ${active ? 'ok' : 'crit'}">${active ? 'เปิดใช้งาน' : 'ระงับ'}</span></td>
          <td class="sub">${lines.length ? lines.map(esc).join('<br>') : '-'}</td>
          <td class="mono">${Number(r.keys_active || 0)} / ${Number(r.keys_total || 0)}</td>
          <td><div class="row wrap" style="gap:4px">
            <button type="button" class="btn xs" data-ra="edit" data-did="${esc(r.discord_id)}">แก้ไข</button>
            <button type="button" class="btn primary xs" data-ra="view" data-did="${esc(r.discord_id)}">สวมสิทธิ์</button>
            <button type="button" class="btn ghost xs" data-ra="keys" data-did="${esc(r.discord_id)}">คีย์</button>
            <button type="button" class="btn ghost xs" data-ra="status" data-did="${esc(r.discord_id)}">${active ? 'ระงับ' : 'เปิด'}</button>
            <button type="button" class="btn warn xs" data-ra="revoke" data-did="${esc(r.discord_id)}">แบนคีย์ร้าน</button>
            <button type="button" class="btn ok xs" data-ra="unban" data-did="${esc(r.discord_id)}">ปลดคีย์</button>
            <button type="button" class="btn danger xs" data-ra="del" data-did="${esc(r.discord_id)}">ลบ</button>
          </div></td>
        </tr>`;
      }).join('') : '<tr><td colspan="6" class="empty">-- ยังไม่มีแผงลูก --</td></tr>';
      if (notify) toast('อัปเดตรายการแผงลูกแล้ว');
    } catch (e) { toast(errMsg(e), 'err'); }
  }

  async function loadBots() {
    try {
      const data = await api('/api/admin/reseller-bots');
      bots = data.bots || [];
      $('botBody').innerHTML = bots.length ? bots.map((b) => `<tr>
        <td class="mono"><strong>${esc(b.app_id)}</strong><span class="sub">${esc(b.shop_name || '')}</span></td>
        <td class="mono sub">${esc(b.reseller_id || '-')}</td>
        <td class="mono">${esc(b.promptpay_phone || '-')}</td>
        <td><span class="badge ${b.has_public_key ? 'ok' : 'crit'}">PubKey</span> <span class="badge ${b.has_token ? 'ok' : 'crit'}">Token</span></td>
        <td><span class="badge ${Number(b.enabled) ? 'ok' : 'crit'}">${Number(b.enabled) ? 'เปิด' : 'ปิด'}</span></td>
        <td><span class="badge ${Number(b.hide_parent) ? 'warn' : 'info'}">${Number(b.hide_parent) ? 'ซ่อนยอด' : 'ปกติ'}</span></td>
        <td><div class="row" style="gap:4px"><button type="button" class="btn xs" data-be="${esc(b.app_id)}">แก้ไข</button><button type="button" class="btn danger xs" data-bd="${esc(b.app_id)}">ลบ</button></div></td>
      </tr>`).join('') : '<tr><td colspan="7" class="empty">-- ยังไม่มีบอทแผงลูก --</td></tr>';
    } catch (e) { toast(errMsg(e), 'err'); }
  }

  App.registerView('resellers', { load: () => { mount(); return loadShops(); } });
})();
