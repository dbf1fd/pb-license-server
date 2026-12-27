/* View: Computer-Lab Live Monitor Wall (NetSupport / Veyon multi-screen monitoring console) */
(() => {
  'use strict';
  const { $, esc, short, ico, fmtTs, remainText, copyText, toast, modal, debounceRaf } = UI;
  const { api, errMsg, state, GAMES, GAME_KEYS, PLATFORMS, gameMeta, gameBadge, platText, ACTION_TH, onCatalogChange } = App;

  let mounted = false;
  let sessions = [];
  let serverNow = Math.floor(Date.now() / 1000);
  let liveTtl = 180;
  let density = localStorage.getItem('pb_live_density') || 'sm';
  let paused = false;
  let wallFull = false;
  let timer = 0;
  let ageTicker = 0;
  const selected = new Set();

  const platShort = (p) => {
    const s = String(p || '').toLowerCase();
    if (s === 'pc') return 'PC';
    if (s === 'mobile') return 'APK';
    if (s === 'ios') return 'iOS';
    if (s === 'android_macro') return 'APK มาโคร';
    if (s === 'ios_macro') return 'iOS มาโคร';
    return p ? platText(p) : 'ทั่วไป';
  };

  const platIcon = (p) => {
    const s = String(p || '').toLowerCase();
    if (s === 'pc') return 'monitor';
    if (s.includes('ios') || s.includes('mobile') || s.includes('android')) return 'phone';
    return 'cpu';
  };

  const ageLabel = (sec) => {
    const s = Math.max(0, Math.floor(sec));
    if (s < 5) return 'สดตอนนี้';
    if (s < 60) return `${s} วิที่แล้ว`;
    const m = Math.floor(s / 60);
    return `${m} น. ${s % 60} วิ`;
  };

  const signalBars = (ageSec, frozen) => {
    if (frozen) return `<span class="sig-bars crit" title="ถูกพักคีย์"><i></i><i></i><i></i><i></i></span>`;
    const lv = ageSec <= 25 ? 4 : ageSec <= 60 ? 3 : ageSec <= 110 ? 2 : 1;
    const cls = lv >= 3 ? 'ok' : lv === 2 ? 'warn' : 'crit';
    return `<span class="sig-bars ${cls}" title="อัปเดต ${ageLabel(ageSec)}">${[1, 2, 3, 4].map((i) => `<i class="${i <= lv ? 'on' : ''}"></i>`).join('')}</span>`;
  };

  const ownerDisplay = (r) => {
    const u = r.discord_user;
    if (u && (u.display || u.username)) return u.display || u.username;
    if (r.note) return r.note;
    if (r.discord_id) return 'ID ' + r.discord_id.slice(-6);
    return 'ไม่ระบุชื่อ';
  };

  const ownerAvatar = (r) => {
    const u = r.discord_user;
    if (u && u.avatar) return `<img class="lm-av" src="${esc(u.avatar)}" alt="" loading="lazy" />`;
    const ch = (ownerDisplay(r).trim()[0] || 'U').toUpperCase();
    return `<span class="lm-av fb">${esc(ch)}</span>`;
  };

  const sessId = (r) => `${r.key || ''}|${r.hwid || ''}|${r.platform || ''}`;

  function syncFiltersOptions() {
    const gSel = $('lvGame');
    if (gSel) {
      const prev = gSel.value;
      gSel.innerHTML = `<option value="">ทุกเกม</option>` + GAME_KEYS.map((g) => `<option value="${esc(g)}">${esc(GAMES[g].label)}</option>`).join('');
      if (prev) gSel.value = prev;
    }
    const pSel = $('lvPlat');
    if (pSel && !pSel.options.length) {
      pSel.innerHTML = `<option value="">ทุกแพลตฟอร์ม</option>` + PLATFORMS.map((p) => `<option value="${esc(p.key)}">${esc(p.label)}</option>`).join('');
    }
  }

  function mount() {
    if (mounted) return;
    mounted = true;
    $('view-live').innerHTML = `
      <div class="lab-shell" id="labShell">
        <div class="lab-toolbar">
          <div class="lab-tb-left">
            <div class="lab-room-title">
              <span class="live-pill"><span class="live-dot"></span> LIVE WALL</span>
              <strong id="lvCountTxt" class="mono">0 เครื่อง</strong>
              <span id="lvStamp" class="sub" style="margin:0">กำลังเชื่อมต่อ...</span>
            </div>
            <div id="lvPlatChips" class="row wrap" style="gap:5px"></div>
          </div>
          <div class="lab-tb-right">
            <div class="segmented" id="lvDensity" title="ขนาดจอคุมเครื่อง">
              <button type="button" data-d="xs">จิ๋ว (8+)</button>
              <button type="button" data-d="sm">เล็ก (6)</button>
              <button type="button" data-d="md">กลาง (4)</button>
              <button type="button" data-d="lg">ใหญ่ (3)</button>
            </div>
            <button type="button" id="btnLvPause" class="btn ghost xs" title="หยุด/เริ่มรีเฟรชอัตโนมัติ">${ico('pause', 'sm')} <span>Auto 8s</span></button>
            <button type="button" id="btnLvWall" class="btn xs" title="ขยายเต็มหน้าจอ (ESC ออก)">${ico('monitor', 'sm')} <span>เต็มจอ</span></button>
            <button type="button" id="btnLvReload" class="btn primary xs">${ico('refresh', 'sm')} รีเฟรช</button>
          </div>
        </div>

        <div class="lab-filterbar">
          <div class="row wrap" style="gap:7px;flex:1;min-width:240px">
            <input id="lvSearch" placeholder="ค้นหาคีย์, ชื่อ Discord, หมายเหตุ, HWID, IP..." style="flex:1;min-width:200px;max-width:340px" />
            <select id="lvGame" style="min-width:130px"></select>
            <select id="lvPlat" style="min-width:130px"></select>
            <select id="lvSort" style="min-width:130px">
              <option value="recent">อัปเดตล่าสุด</option>
              <option value="game">เรียงตามเกม</option>
              <option value="plat">เรียงตามแพลตฟอร์ม</option>
              <option value="exp">ใกล้หมดอายุก่อน</option>
            </select>
          </div>
          <div class="row wrap" style="gap:6px">
            <button type="button" id="btnLvSelAll" class="btn ghost xs">${ico('check', 'sm')} เลือกที่แสดง</button>
            <span id="lvSelWrap" class="row wrap hidden" style="gap:6px">
              <strong id="lvSelCnt" class="badge accent">เลือก 0 จอ</strong>
              <button type="button" id="btnLvBulkExt" class="btn primary xs">${ico('clock', 'sm')} +เวลา</button>
              <button type="button" id="btnLvBulkFreeze" class="btn warn xs">${ico('pause', 'sm')} พักคีย์</button>
              <button type="button" id="btnLvBulkClear" class="btn ghost xs">ล้าง</button>
            </span>
          </div>
        </div>

        <div id="labWall" class="lab-wall d-${esc(density)}"></div>
      </div>
    `;

    syncFiltersOptions();
    onCatalogChange(syncFiltersOptions);

    const applyDensity = (d) => {
      density = ['xs', 'sm', 'md', 'lg'].includes(d) ? d : 'sm';
      localStorage.setItem('pb_live_density', density);
      const wall = $('labWall');
      if (wall) wall.className = 'lab-wall d-' + density;
      $('lvDensity').querySelectorAll('button').forEach((b) => b.classList.toggle('active', b.dataset.d === density));
    };
    applyDensity(density);

    $('lvDensity').onclick = (e) => {
      const b = e.target.closest('button[data-d]');
      if (b) applyDensity(b.dataset.d);
    };

    const setWallFull = (on) => {
      wallFull = !!on;
      $('labShell').classList.toggle('is-full', wallFull);
      $('btnLvWall').innerHTML = wallFull ? `${ico('close', 'sm')} <span>ออกเต็มจอ</span>` : `${ico('monitor', 'sm')} <span>เต็มจอ</span>`;
      $('btnLvWall').classList.toggle('primary', wallFull);
    };
    $('btnLvWall').onclick = () => setWallFull(!wallFull);
    document.addEventListener('keydown', (e) => {
      if (e.key === 'Escape' && wallFull) setWallFull(false);
    });

    $('btnLvPause').onclick = () => {
      paused = !paused;
      $('btnLvPause').innerHTML = paused ? `${ico('play', 'sm')} <span>หยุดอยู่</span>` : `${ico('pause', 'sm')} <span>Auto 8s</span>`;
      $('btnLvPause').classList.toggle('warn', paused);
    };
    $('btnLvReload').onclick = () => load(true);

    const rerender = debounceRaf(() => renderWall(), 40);
    $('lvSearch').addEventListener('input', rerender);
    $('lvGame').addEventListener('change', renderWall);
    $('lvPlat').addEventListener('change', renderWall);
    $('lvSort').addEventListener('change', renderWall);

    $('btnLvSelAll').onclick = () => {
      const list = filteredSessions();
      list.forEach((r) => { if (r.key) selected.add(r.key); });
      renderWall();
    };
    $('btnLvBulkClear').onclick = () => { selected.clear(); renderWall(); };
    $('btnLvBulkExt').onclick = () => runBulkExtend();
    $('btnLvBulkFreeze').onclick = () => runBulkFreeze();

    $('labWall').addEventListener('click', (e) => {
      const chk = e.target.closest('input.lm-chk');
      if (chk) {
        const k = chk.dataset.key;
        if (k) { if (chk.checked) selected.add(k); else selected.delete(k); }
        syncSelBar();
        const card = chk.closest('.lab-mon');
        if (card) card.classList.toggle('is-sel', chk.checked);
        return;
      }
      const act = e.target.closest('[data-la]');
      if (act) {
        e.stopPropagation();
        handleCardAction(act.dataset.la, act.dataset.key, act.dataset.ip, act.dataset.sid);
        return;
      }
      const scr = e.target.closest('.lab-scr');
      if (scr) {
        const r = sessions.find((x) => sessId(x) === scr.dataset.sid);
        if (r) openStationModal(r);
      }
    });
  }

  function syncSelBar() {
    const n = selected.size;
    const w = $('lvSelWrap');
    if (!w) return;
    w.classList.toggle('hidden', n === 0);
    if ($('lvSelCnt')) $('lvSelCnt').textContent = `เลือก ${n} จอ`;
  }

  function filteredSessions() {
    const q = ($('lvSearch')?.value || '').trim().toLowerCase();
    const gf = $('lvGame')?.value || '';
    const pf = $('lvPlat')?.value || '';
    const sort = $('lvSort')?.value || 'recent';
    const out = sessions.filter((r) => {
      if (gf && (r.game || 'shootingpoint') !== gf) return false;
      if (pf && String(r.platform || '').toLowerCase() !== pf) return false;
      if (q) {
        const hay = `${r.key || ''} ${r.hwid || ''} ${r.ip || ''} ${r.note || ''} ${r.discord_id || ''} ${r.discord_user?.display || ''} ${r.discord_user?.username || ''} ${r.client || ''} ${r.app_version || ''}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });
    if (sort === 'game') out.sort((a, b) => String(a.game || '').localeCompare(String(b.game || '')) || (b.last_seen - a.last_seen));
    else if (sort === 'plat') out.sort((a, b) => String(a.platform || '').localeCompare(String(b.platform || '')) || (b.last_seen - a.last_seen));
    else if (sort === 'exp') out.sort((a, b) => (Number(a.expires_at) || 9e12) - (Number(b.expires_at) || 9e12));
    else out.sort((a, b) => Number(b.last_seen || 0) - Number(a.last_seen || 0));
    return out;
  }

  function renderWall() {
    const wall = $('labWall');
    if (!wall) return;
    const list = filteredSessions();
    const nowSec = Math.max(serverNow, Math.floor(Date.now() / 1000));

    // Platform summary chips
    const pCounts = {};
    for (const r of sessions) {
      const p = String(r.platform || 'other').toLowerCase();
      pCounts[p] = (pCounts[p] || 0) + 1;
    }
    const chipEl = $('lvPlatChips');
    if (chipEl) {
      chipEl.innerHTML = Object.entries(pCounts)
        .sort((a, b) => b[1] - a[1])
        .map(([p, c]) => `<span class="badge plat-${esc(p)}">${ico(platIcon(p), 'sm')} ${esc(platShort(p))} <b class="mono">${c}</b></span>`)
        .join('');
    }
    if ($('lvCountTxt')) $('lvCountTxt').textContent = `${list.length}${list.length !== sessions.length ? ' / ' + sessions.length : ''} เครื่อง`;
    if ($('cntLive')) $('cntLive').textContent = sessions.length ? String(sessions.length) : '';
    syncSelBar();

    if (!list.length) {
      wall.innerHTML = `
        <div class="lab-empty">
          <div class="lab-empty-ico">${ico('monitor', 'lg')}</div>
          <h3>${sessions.length ? 'ไม่พบเครื่องที่ตรงกับตัวกรอง' : 'ยังไม่มีเครื่องออนไลน์ในขณะนี้'}</h3>
          <p class="sub">${sessions.length ? 'ลองล้างช่องค้นหาหรือเปลี่ยนตัวกรองเกม/แพลตฟอร์ม' : 'เมื่อลูกค้าเปิดโปรแกรมและส่ง heartbeat เข้ามา หน้าจอคุมเครื่องจะปรากฏขึ้นที่นี่อัตโนมัติ (รีเฟรชทุก 8 วินาที)'}</p>
        </div>`;
      return;
    }

    wall.innerHTML = list.map((r, idx) => {
      const gm = gameMeta(r.game || 'shootingpoint');
      const age = Math.max(0, nowSec - Number(r.last_seen || nowSec));
      const frozen = Number(r.frozen || 0) === 1 || r.key_status === 'revoked';
      const ledCls = frozen ? 'crit' : age <= 30 ? 'ok' : age <= 95 ? 'warn' : 'crit';
      const num = String(idx + 1).padStart(2, '0');
      const sid = sessId(r);
      const isSel = selected.has(r.key);
      const rem = r.plan === 'lifetime' ? 'ถาวร' : (r.expires_at ? remainText(r.expires_at) : (r.plan || '-'));
      const actLabel = ACTION_TH[r.action] || r.action || 'ออนไลน์';
      const plat = String(r.platform || '').toLowerCase();
      return `
        <article class="lab-mon${isSel ? ' is-sel' : ''}${frozen ? ' is-frozen' : ''}" style="--mon-col:${esc(gm.color)}">
          <header class="lm-bezel">
            <label class="lm-id">
              <input type="checkbox" class="lm-chk" data-key="${esc(r.key || '')}" ${isSel ? 'checked' : ''} />
              <span class="lm-led ${ledCls}"></span>
              <span class="mono lm-num">#${num}</span>
            </label>
            <span class="badge plat-${esc(plat)} lm-plat">${ico(platIcon(plat), 'sm')} ${esc(platShort(plat))}</span>
          </header>

          <div class="lab-scr" data-sid="${esc(sid)}" title="คลิกเพื่อขยายจอคุมเครื่องนี้">
            <div class="lm-scr-top">
              <span class="lm-game" style="--gcol:${esc(gm.color)}"><i></i>${esc(gm.short)}</span>
              ${signalBars(age, frozen)}
            </div>
            <div class="lm-user">
              ${ownerAvatar(r)}
              <div class="lm-user-txt">
                <strong class="truncate">${esc(ownerDisplay(r))}</strong>
                <span class="mono truncate">${esc(r.key || '-')}</span>
              </div>
            </div>
            <div class="lm-hud">
              <span class="lm-chip truncate">${esc(r.client || 'client')}${r.app_version ? ' v' + esc(r.app_version) : ''}</span>
              <span class="lm-chip mono">${esc(rem)}</span>
            </div>
            <div class="lm-meta">
              <span class="mono truncate" title="IP: ${esc(r.ip || '-')}">${esc(r.ip || '-')}</span>
              <span class="lm-age" data-ts="${Number(r.last_seen || nowSec)}">${esc(ageLabel(age))}</span>
            </div>
            <div class="lm-submeta mono truncate" title="HWID: ${esc(r.hwid || '-')}">
              ${esc(actLabel)} · HWID ${short(r.hwid, 12)}
            </div>
          </div>

          <footer class="lm-dock">
            <button type="button" class="lm-btn" data-la="inspect" data-sid="${esc(sid)}" title="ขยายดูเครื่องนี้">${ico('eye', 'sm')}</button>
            <button type="button" class="lm-btn" data-la="manage" data-key="${esc(r.key || '')}" title="จัดการคีย์">${ico('sliders', 'sm')}</button>
            <button type="button" class="lm-btn" data-la="extend" data-key="${esc(r.key || '')}" title="เพิ่มเวลา">${ico('clock', 'sm')}</button>
            <button type="button" class="lm-btn ${frozen ? 'ok' : 'warn'}" data-la="${frozen ? 'unfreeze' : 'freeze'}" data-key="${esc(r.key || '')}" title="${frozen ? 'ปลดพักคีย์' : 'พักคีย์ชั่วคราว'}">${ico(frozen ? 'play' : 'pause', 'sm')}</button>
            <button type="button" class="lm-btn crit" data-la="banip" data-key="${esc(r.key || '')}" data-ip="${esc(r.ip || '')}" title="แบน IP เครื่องนี้">${ico('ban', 'sm')}</button>
          </footer>
        </article>`;
    }).join('');
  }

  function openStationModal(r) {
    const gm = gameMeta(r.game || 'shootingpoint');
    const age = Math.max(0, Math.floor(Date.now() / 1000) - Number(r.last_seen || 0));
    const frozen = Number(r.frozen || 0) === 1;
    const rem = r.plan === 'lifetime' ? 'ถาวร (Lifetime)' : (r.expires_at ? `${remainText(r.expires_at)} (${fmtTs(r.expires_at)})` : '-');
    modal.open({
      title: `จอคุมเครื่อง · ${ownerDisplay(r)}`,
      wide: true,
      body: `
        <div class="lab-inspect-scr" style="--mon-col:${esc(gm.color)}">
          <div class="row between wrap" style="gap:10px;margin-bottom:12px">
            <div class="row" style="gap:10px">
              ${ownerAvatar(r)}
              <div>
                <div style="font-weight:700;font-size:15px">${esc(ownerDisplay(r))}</div>
                <div class="sub mono">${esc(r.key || '-')} ${r.discord_id ? '· Discord ' + esc(r.discord_id) : ''}</div>
              </div>
            </div>
            <div class="row" style="gap:6px">
              ${gameBadge(r.game || 'shootingpoint')}
              <span class="badge plat-${esc(String(r.platform || '').toLowerCase())}">${esc(platShort(r.platform))}</span>
              <span class="badge ${frozen ? 'warn' : 'ok'}">${frozen ? 'ถูกพักคีย์' : 'ONLINE · ' + esc(ageLabel(age))}</span>
            </div>
          </div>
          <div class="key-detail-box" style="margin-bottom:12px">
            <div class="kv-row"><span class="kv-k">โปรแกรม / เวอร์ชัน</span><span class="kv-v mono">${esc(r.client || '-')}${r.app_version ? ' v' + esc(r.app_version) : ''}</span></div>
            <div class="kv-row"><span class="kv-k">กิจกรรมล่าสุด</span><span class="kv-v">${esc(ACTION_TH[r.action] || r.action || '-')} · ${fmtTs(r.last_seen)}</span></div>
            <div class="kv-row"><span class="kv-k">IP Address</span><span class="kv-v mono">${esc(r.ip || '-')}</span></div>
            <div class="kv-row"><span class="kv-k">HWID เครื่อง</span><span class="kv-v mono">${esc(r.hwid || '-')}</span></div>
            <div class="kv-row"><span class="kv-k">แพ็กเกจ / คงเหลือ</span><span class="kv-v">${esc(r.plan || '-')} · ${esc(rem)}</span></div>
            <div class="kv-row"><span class="kv-k">หมายเหตุ</span><span class="kv-v">${esc(r.note || '-')}</span></div>
          </div>
          <div class="action-grid">
            <button type="button" class="btn" data-im="copyKey">${ico('copy', 'sm')} คัดลอกคีย์</button>
            <button type="button" class="btn" data-im="copyIp">${ico('copy', 'sm')} คัดลอก IP</button>
            <button type="button" class="btn primary" data-im="manage">${ico('sliders', 'sm')} เปิดจัดการคีย์เต็ม</button>
            <button type="button" class="btn" data-im="extend">${ico('clock', 'sm')} เพิ่มเวลาคีย์</button>
            <button type="button" class="btn ${frozen ? 'ok' : 'warn'}" data-im="${frozen ? 'unfreeze' : 'freeze'}">${ico(frozen ? 'play' : 'pause', 'sm')} ${frozen ? 'ปลดพักคีย์' : 'พักคีย์ชั่วคราว'}</button>
            <button type="button" class="btn danger" data-im="banip">${ico('ban', 'sm')} แบน IP นี้</button>
          </div>
        </div>`,
      foot: '<button type="button" class="btn" data-mclose="1">ปิดหน้าต่าง</button>',
      onMount: ({ body, close }) => {
        body.onclick = async (e) => {
          const b = e.target.closest('[data-im]'); if (!b) return;
          const a = b.dataset.im;
          if (a === 'copyKey') return copyText(r.key || '', 'คัดลอกคีย์แล้ว');
          if (a === 'copyIp') return copyText(r.ip || '', 'คัดลอก IP แล้ว');
          close();
          await handleCardAction(a, r.key, r.ip, sessId(r));
        };
      }
    });
  }

  async function handleCardAction(act, key, ip, sid) {
    if (act === 'inspect') {
      const r = sessions.find((x) => sessId(x) === sid);
      if (r) openStationModal(r);
      return;
    }
    if (act === 'manage') {
      if (!key) return;
      await App.ensureKeys?.();
      App.openKeyDrawer?.(key);
      return;
    }
    if (act === 'extend') {
      if (!key) return;
      const raw = await modal.prompt({
        title: 'เพิ่มเวลาให้คีย์ ' + key,
        label: 'ระยะเวลา (เช่น 3h, 1d, 3d, 7d)',
        value: '1d',
        chips: [{ label: '+3h', value: '3h' }, { label: '+1d', value: '1d' }, { label: '+3d', value: '3d' }, { label: '+7d', value: '7d' }],
        okText: 'เพิ่มเวลา'
      });
      if (!raw) return;
      const m = String(raw).trim().toLowerCase().match(/^(\d+)\s*([dh]?)$/);
      if (!m) { toast('รูปแบบเวลาไม่ถูกต้อง', 'err'); return; }
      const days = m[2] === 'h' ? 0 : Number(m[1]);
      const hours = m[2] === 'h' ? Number(m[1]) : 0;
      try {
        await api('/api/admin/keys/extend', { method: 'POST', body: JSON.stringify({ key, days, hours }) });
        toast('เพิ่มเวลาให้ ' + key + ' แล้ว');
        load(false);
      } catch (e) { toast(errMsg(e), 'err'); }
      return;
    }
    if (act === 'freeze' || act === 'unfreeze') {
      if (!key) return;
      const isF = act === 'freeze';
      try {
        await api('/api/admin/keys/freeze', { method: 'POST', body: JSON.stringify({ key, frozen: isF }) });
        toast(isF ? 'พักคีย์ ' + key + ' แล้ว (ตัดการเชื่อมต่อใน heartbeat ถัดไป)' : 'ปลดพักคีย์ ' + key + ' แล้ว', isF ? 'warn' : 'ok');
        load(false);
      } catch (e) { toast(errMsg(e), 'err'); }
      return;
    }
    if (act === 'banip') {
      if (!ip) { toast('เครื่องนี้ไม่มีข้อมูล IP', 'err'); return; }
      const ok = await modal.confirm({
        title: 'แบน IP ' + ip,
        message: 'เครื่องที่ใช้ IP นี้จะถูกบล็อกไม่ให้เชื่อมต่อระบบทันที',
        detail: `คีย์: ${key || '-'} · IP: ${ip}`,
        okText: 'แบน IP ทันที',
        variant: 'danger-solid'
      });
      if (!ok) return;
      try {
        await api('/api/admin/ips/ban', { method: 'POST', body: JSON.stringify({ ip, reason: 'live-wall ban (' + (key || '-') + ')', hours: 0 }) });
        toast('แบน IP ' + ip + ' แล้ว', 'warn');
        load(false);
      } catch (e) { toast(errMsg(e), 'err'); }
    }
  }

  async function runBulkExtend() {
    const keys = [...selected]; if (!keys.length) return;
    const raw = await modal.prompt({
      title: `เพิ่มเวลาให้ ${keys.length} เครื่องที่เลือก`,
      label: 'ระยะเวลา (ส่ง DM แจ้งลูกค้าอัตโนมัติ)',
      value: '1d',
      chips: [{ label: '+3h', value: '3h' }, { label: '+1d', value: '1d' }, { label: '+3d', value: '3d' }, { label: '+7d', value: '7d' }],
      okText: 'เพิ่มเวลาทั้งหมด'
    });
    if (!raw) return;
    const m = String(raw).trim().toLowerCase().match(/^(\d+)\s*([dh]?)$/);
    if (!m) { toast('รูปแบบเวลาไม่ถูกต้อง', 'err'); return; }
    const days = m[2] === 'h' ? 0 : Number(m[1]);
    const hours = m[2] === 'h' ? Number(m[1]) : 0;
    try {
      let changed = 0, notified = 0;
      for (let i = 0; i < keys.length; i += 5) {
        const r = await api('/api/admin/keys/extend-bulk', { method: 'POST', body: JSON.stringify({ keys: keys.slice(i, i + 5), days, hours }) });
        changed += Number(r.changed || 0); notified += Number(r.notified || 0);
      }
      selected.clear();
      toast(`เพิ่มเวลาแล้ว ${changed} คีย์ · ส่ง DM ${notified}`);
      load(false);
    } catch (e) { toast(errMsg(e), 'err'); }
  }

  async function runBulkFreeze() {
    const keys = [...selected]; if (!keys.length) return;
    const ok = await modal.confirm({
      title: `พักคีย์ ${keys.length} เครื่องที่เลือก`,
      message: 'เครื่องที่เลือกทั้งหมดจะถูกพักการใช้งานชั่วคราวใน heartbeat ถัดไป',
      okText: 'พักคีย์ทั้งหมด',
      variant: 'warn'
    });
    if (!ok) return;
    try {
      await Promise.all(keys.map((key) => api('/api/admin/keys/freeze', { method: 'POST', body: JSON.stringify({ key, frozen: true }) })));
      selected.clear();
      toast(`พักคีย์แล้ว ${keys.length} เครื่อง`, 'warn');
      load(false);
    } catch (e) { toast(errMsg(e), 'err'); }
  }

  async function load(notify = false) {
    mount();
    try {
      const data = await api('/api/admin/live');
      sessions = Array.isArray(data.sessions) ? data.sessions : [];
      serverNow = Number(data.now) || Math.floor(Date.now() / 1000);
      liveTtl = Number(data.ttl) || 180;
      if ($('lvStamp')) $('lvStamp').textContent = `อัปเดต ${fmtTs(serverNow)} · TTL ${liveTtl}s`;
      renderWall();
      if (notify) toast(`รีเฟรชจอคุมเครื่องแล้ว (${sessions.length} เครื่อง)`);
    } catch (e) {
      if (notify) toast(errMsg(e), 'err');
    }
    if (!timer) {
      timer = setInterval(() => {
        if (state.adminKey && state.activeView === 'live' && !paused && !document.hidden) load(false);
      }, 8000);
    }
    if (!ageTicker) {
      ageTicker = setInterval(() => {
        if (state.activeView !== 'live' || document.hidden) return;
        const now = Math.floor(Date.now() / 1000);
        document.querySelectorAll('#labWall .lm-age[data-ts]').forEach((el) => {
          const ts = Number(el.dataset.ts || now);
          el.textContent = ageLabel(now - ts);
        });
      }, 2000);
    }
  }

  state.views.live = { load };
})();
