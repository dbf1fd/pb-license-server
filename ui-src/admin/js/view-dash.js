/* View: Dashboard (Mission Control) */
(() => {
  'use strict';
  const { $, esc, ico, fmtTs, remainText, toast, modal, animateCount, sparklineSvg, mountEmbers } = UI;
  const { api, errMsg, state, gameMeta, gameBadge, keyGames, platText, ACTION_TH } = App;

  let mounted = false;

  function mount() {
    if (mounted) return;
    mounted = true;
    $('view-dash').innerHTML = `
      <div class="dash-hero">
        <div class="hero-banner-stage" id="heroBannerStage">
          <img id="heroBannerImg" class="hero-banner-img" src="/ui-assets/dashboard_hero.webp?v=1" alt="YORUR5R5XHIGHTBLACK Banner" decoding="async" />
          <button type="button" id="btnHeroVfx" class="hero-vfx-toggle" title="สลับแบนเนอร์นิ่ง (60fps เบา) / แอนิเมชัน VFX">${ico('sparkles', 'sm')} <span>VFX</span></button>
        </div>
        <div class="hero-bar">
          <div class="hero-left">
            <div class="hero-kicker">
              <span class="badge accent"><img class="emblem-crown" src="/ui-assets/emblem_crown.webp?v=1" alt="" /> COMMAND CENTER</span>
              <span class="badge ok" id="heroLiveChip"><span class="live-dot"></span> ออนไลน์ <strong id="heroLiveCnt" class="mono">0</strong></span>
            </div>
            <h1 class="hero-title">ศูนย์ควบคุมระบบ YORUR5R5 × HIGHTBLACK</h1>
            <p class="hero-sub" id="heroSub">ซิงก์ข้อมูลเกม ราคา คีย์ และบอท Discord แบบเรียลไทม์ในที่เดียว</p>
            <div class="hero-actions">
              <button type="button" class="btn primary" data-qact="create">${ico('plus', 'sm')} สร้างคีย์ใหม่</button>
              <button type="button" class="btn" data-qact="addgame">${ico('gamepad', 'sm')} เพิ่มเกม & ราคา</button>
              <button type="button" class="btn ghost" data-go-view="keys">${ico('key', 'sm')} ดูคีย์ทั้งหมด</button>
            </div>
          </div>
          <div id="lockStrip" class="hero-right">
            <div class="row between" style="gap:8px">
              <span id="lockBadge" class="badge ok"><img class="emblem-ico" src="/ui-assets/emblem_shield.webp?v=1" alt="" /> เปิดระบบปกติ</span>
              <span id="lockMeta" class="sub" style="margin:0;text-align:right">พร้อมให้บริการ</span>
            </div>
            <div class="hero-lock-row">
              <input id="lockMsg" placeholder="ข้อความแจ้งปิดปรับปรุง (เช่น เกมอัปเดต)" />
              <button id="btnLockOn" class="btn danger xs" type="button">${ico('lock', 'sm')} ปิด</button>
              <button id="btnLockOff" class="btn ok xs" type="button">${ico('unlock', 'sm')} เปิด</button>
            </div>
          </div>
        </div>
      </div>

      <div class="quick-tiles">
        <button type="button" class="q-tile t-blue" data-qact="create"><div class="q-tile-ico">${ico('plus')}</div><div class="q-tile-txt"><strong>สร้างคีย์ใหม่</strong><span>เลือกเกม & แพลตฟอร์ม 1 คลิก</span></div><span class="q-tile-arr">${ico('arrow-right', 'sm')}</span></button>
        <button type="button" class="q-tile t-violet" data-qact="addgame"><div class="q-tile-ico">${ico('gamepad')}</div><div class="q-tile-txt"><strong>เพิ่มเกม & ราคา</strong><span>Auto-Sync บอท + ป้ายราคา</span></div><span class="q-tile-arr">${ico('arrow-right', 'sm')}</span></button>
        <button type="button" class="q-tile t-amber" data-go-view="hwid"><div class="q-tile-ico">${ico('cpu')}</div><div class="q-tile-txt"><strong>ตรวจคำขอ HWID</strong><span>อนุมัติปลดล็อกเครื่องลูกค้า</span></div><span class="q-tile-arr">${ico('arrow-right', 'sm')}</span></button>
        <button type="button" class="q-tile t-indigo" data-go-view="discord"><div class="q-tile-ico">${ico('bot')}</div><div class="q-tile-txt"><strong>แผงข้อความ Discord</strong><span>แก้ Embed พร้อมตัวอย่างสด</span></div><span class="q-tile-arr">${ico('arrow-right', 'sm')}</span></button>
      </div>

      <div class="crystal-divider" aria-hidden="true"><img src="/ui-assets/div_crystal.webp?v=1" alt="" decoding="async" /></div>

      <div class="stats-grid">
        <div class="stat-card ok"><div class="stat-body"><div class="stat-label">คีย์ใช้งานอยู่ตอนนี้</div><div id="dkActive" class="stat-val">0</div><div id="dkGamesSub" class="stat-sub">-</div><div id="spActive"></div></div><div class="stat-ico">${ico('key')}</div></div>
        <div class="stat-card accent"><div class="stat-body"><div class="stat-label">ผู้ใช้ออนไลน์ (Live)</div><div id="dkLive" class="stat-val">0</div><div id="dkLiveSub" class="stat-sub">อัปเดตอัตโนมัติ 15s</div><div id="spLive"></div></div><div class="stat-ico">${ico('users')}</div></div>
        <div class="stat-card warn"><div class="stat-body"><div class="stat-label">ถูกระงับ / คีย์ถาวร</div><div id="dkFrozen" class="stat-val">0</div><div id="dkLifetimeSub" class="stat-sub">ถาวร 0 คีย์</div><div id="spFrozen"></div></div><div class="stat-ico">${ico('pause')}</div></div>
        <div class="stat-card crit"><div class="stat-body"><div class="stat-label">หมดอายุแล้ว</div><div id="dkExpired" class="stat-val">0</div><div id="dkExpSub" class="stat-sub">ใกล้หมดใน 3 วัน: 0</div><div id="spExpired"></div></div><div class="stat-ico">${ico('clock')}</div></div>
      </div>

      <div class="dash-grid">
        <div class="card c7">
          <div class="card-head">
            <h2>${ico('activity')} ผู้ใช้ออนไลน์ตอนนี้ (Live)</h2>
            <div class="row">
              <span id="liveHint" class="hint">-</span>
              <button class="btn primary xs" type="button" data-go-view="live">${ico('monitor', 'sm')} จอคุมเครื่อง</button>
              <button id="btnLiveReload" class="btn ghost xs" type="button">${ico('refresh', 'sm')}</button>
            </div>
          </div>
          <div class="card-body"><div id="liveList" class="list-stack"><div class="sub">กำลังโหลด...</div></div></div>
        </div>

        <div class="card c5">
          <div class="card-head">
            <h2>${ico('clock')} คีย์ใกล้หมดอายุ (3 วัน)</h2>
            <span id="expHint" class="hint">-</span>
          </div>
          <div class="card-body"><div id="expList" class="list-stack"><div class="sub">กำลังโหลด...</div></div></div>
        </div>

        <div class="card c6">
          <div class="card-head">
            <h2>${ico('gamepad')} เกมยอดนิยม</h2>
            <div class="segmented" id="dashRangeSeg">
              <button class="active" data-days="7">7 วัน</button>
              <button data-days="14">14 วัน</button>
              <button data-days="30">30 วัน</button>
            </div>
          </div>
          <div class="card-body"><div id="dashGamesChart" class="hbar-list"></div></div>
        </div>

        <div class="card c6">
          <div class="card-head"><h2>${ico('server')} Cloudflare & ทรัพยากรระบบ</h2><span id="dashUpdated" class="hint">-</span></div>
          <div class="card-body"><div id="dashSysList" class="list-stack"></div></div>
        </div>

        <div class="card c12">
          <div class="card-head">
            <h2>${ico('file')} กิจกรรมล่าสุด</h2>
            <div class="row">
              <button class="btn ghost xs" type="button" data-go-view="analytics">${ico('calendar', 'sm')} ปฏิทิน & กราฟเต็ม</button>
              <button class="btn ghost xs" type="button" data-go-view="system">${ico('file', 'sm')} บันทึกทั้งหมด</button>
            </div>
          </div>
          <div class="card-body"><div id="dashRecent" class="list-stack"></div></div>
        </div>
      </div>
    `;

    $('btnLockOn').onclick = () => saveLockdown(true);
    $('btnLockOff').onclick = () => saveLockdown(false);
    $('btnLiveReload').onclick = () => loadLiveUsers(true);
    const applyHeroVfx = (on) => {
      const img = $('heroBannerImg');
      const btn = $('btnHeroVfx');
      if (img) img.src = on ? '/ui-assets/bonus_vfx.gif?v=1' : '/ui-assets/dashboard_hero.webp?v=1';
      if (btn) {
        btn.classList.toggle('active', on);
        const sp = btn.querySelector('span');
        if (sp) sp.textContent = on ? 'VFX ON' : 'VFX';
      }
    };
    const vfxSaved = localStorage.getItem('pb_hero_vfx') === '1';
    if (vfxSaved) applyHeroVfx(true);
    $('btnHeroVfx').onclick = () => {
      const next = !$('btnHeroVfx').classList.contains('active');
      localStorage.setItem('pb_hero_vfx', next ? '1' : '0');
      applyHeroVfx(next);
    };
    mountEmbers($('heroBannerStage'), 16);
    if ($('spActive')) $('spActive').innerHTML = sparklineSvg([3, 5, 4, 7, 6, 9, 10], 'var(--ok)');
    if ($('spLive')) $('spLive').innerHTML = sparklineSvg([2, 3, 5, 4, 7, 6, 8], 'var(--accent)');
    if ($('spFrozen')) $('spFrozen').innerHTML = sparklineSvg([4, 4, 3, 4, 5, 4, 4], 'var(--warn)');
    if ($('spExpired')) $('spExpired').innerHTML = sparklineSvg([6, 5, 5, 4, 3, 4, 3], 'var(--crit)');
    $('dashRangeSeg').addEventListener('click', (e) => {
      const b = e.target.closest('button[data-days]');
      if (!b) return;
      state.dashRange = Number(b.dataset.days) || 7;
      $('dashRangeSeg').querySelectorAll('button').forEach((x) => x.classList.toggle('active', x === b));
      loadDashboard();
    });
    $('view-dash').addEventListener('click', (e) => {
      const qa = e.target.closest('[data-qact]');
      if (qa) {
        if (qa.dataset.qact === 'create') App.openCreateKey?.();
        else if (qa.dataset.qact === 'addgame') App.go?.('orders').then(() => App.openAddGame?.());
        return;
      }
      const go = e.target.closest('[data-go-view]');
      if (go && App.go) { App.go(go.dataset.goView); return; }
      const ext = e.target.closest('[data-dash-key]');
      if (ext && App.openKeyDrawer) {
        App.ensureKeys().then(() => App.openKeyDrawer(ext.dataset.dashKey));
      }
    });
  }

  async function loadLockdown() {
    try {
      const data = await api('/api/admin/lockdown');
      const l = data.lockdown || {};
      const locked = !!l.locked;
      state.lockdown = l;
      const strip = $('lockStrip');
      if (strip) strip.classList.toggle('is-locked', locked);
      const badge = $('lockBadge');
      if (badge) {
        badge.className = 'badge ' + (locked ? 'crit' : 'ok');
        badge.innerHTML = '<i class="pill-dot"></i> ' + (locked ? 'ปิดระบบอยู่ (LOCKDOWN)' : 'เปิดระบบปกติ');
      }
      const inp = $('lockMsg');
      if (inp && document.activeElement !== inp) inp.value = l.message || '';
      if ($('lockMeta')) $('lockMeta').textContent = l.updated_at ? `อัปเดต ${fmtTs(l.updated_at)}${l.updated_by ? ' โดย ' + l.updated_by : ''}` : 'พร้อมให้บริการ';
    } catch (e) {
      if ($('lockMeta')) $('lockMeta').textContent = 'โหลดสถานะไม่สำเร็จ: ' + errMsg(e);
    }
  }

  async function saveLockdown(locked) {
    const message = ($('lockMsg')?.value || '').trim();
    if (locked) {
      const ok = await modal.confirm({
        title: 'ยืนยันปิดระบบทั้งหมด (LOCKDOWN)',
        message: 'ลูกค้าทุกคนจะถูกตัดการใช้งานทันทีใน heartbeat ถัดไป จนกว่าจะกดเปิดระบบ',
        detail: message ? 'ข้อความแจ้งลูกค้า: ' + message : 'ไม่มีข้อความเพิ่มเติม',
        okText: 'ปิดระบบทันที',
        variant: 'danger-solid'
      });
      if (!ok) return;
    }
    try {
      await api('/api/admin/lockdown', { method: 'POST', body: JSON.stringify({ locked, message }) });
      await loadLockdown();
      toast(locked ? 'ปิดระบบแล้ว (LOCKDOWN)' : 'เปิดระบบให้เล่นตามปกติแล้ว', locked ? 'warn' : 'ok');
    } catch (e) {
      toast('เปลี่ยนสถานะไม่สำเร็จ: ' + errMsg(e), 'err');
    }
  }

  async function loadLiveUsers(notify = false) {
    try {
      const data = await api('/api/admin/live');
      const list = data.sessions || [];
      if ($('dkLive')) animateCount($('dkLive'), list.length);
      if ($('heroLiveCnt')) animateCount($('heroLiveCnt'), list.length);
      if ($('cntLive')) $('cntLive').textContent = list.length ? String(list.length) : '';
      if ($('liveHint')) $('liveHint').textContent = list.length ? `${list.length} เซสชัน · ${fmtTs(data.now || Math.floor(Date.now() / 1000))}` : 'ไม่มีผู้ใช้ออนไลน์';
      const el = $('liveList');
      if (el) {
        el.innerHTML = list.length ? list.slice(0, 12).map((r) => `
          <div class="list-row">
            <div class="lr-main">
              <button type="button" class="btn ghost xs mono" style="padding:0 4px;min-height:20px" data-dash-key="${esc(r.key || '')}">${esc(r.key || '-')}</button>
              ${gameBadge(r.game || 'shootingpoint')}
              <span class="badge">${esc(r.platform ? platText(r.platform) : 'ไม่ระบุ')}</span>
              <span class="sub">${esc(r.client || 'client')}${r.app_version ? ' v' + esc(r.app_version) : ''} · ${esc(r.action || 'heartbeat')}</span>
            </div>
            <div class="lr-val">${esc(r.ip || '-')}<span class="sub">${fmtTs(r.last_seen)}</span></div>
          </div>`).join('') : '<div class="sub">ยังไม่มีผู้ใช้ออนไลน์ในขณะนี้</div>';
      }
      if (notify) toast('อัปเดตผู้ใช้ออนไลน์แล้ว');
    } catch {}
  }

  async function loadDashboard() {
    try {
      const data = await api('/api/admin/dashboard?days=' + state.dashRange);
      const k = data.keys || {};
      animateCount($('dkActive'), k.active_now || 0);
      animateCount($('dkExpired'), k.expired || 0);
      animateCount($('dkFrozen'), k.frozen || 0);
      const cfDays = (data.cloudflare?.byDay || []).slice(-7).map((d) => Number(d.c || 0));
      if (cfDays.length >= 2 && $('spLive')) $('spLive').innerHTML = sparklineSvg(cfDays, 'var(--accent)');
      const gCounts = (data.games || []).map((g) => Number(g.active || 0));
      if (gCounts.length >= 2 && $('spActive')) $('spActive').innerHTML = sparklineSvg([...gCounts, Number(k.active_now || 0)], 'var(--ok)');
      $('dkLifetimeSub').textContent = `คีย์ถาวร ${Number(k.lifetime || 0).toLocaleString('th-TH')} · ทั้งหมด ${Number(k.total || 0).toLocaleString('th-TH')}`;
      $('dkGamesSub').textContent = (data.games || []).map((g) => `${gameMeta(g.game).short} ${g.active}`).join(' · ') || '-';
      $('dashUpdated').textContent = 'อัปเดต ' + fmtTs(data.generated_at);

      const ex = data.expiring || {};
      $('dkExpSub').textContent = `ใน 24 ชม. ${ex.h24 || 0} · ใน 3 วัน ${ex.d3 || 0}`;
      $('expHint').textContent = `${ex.h24 || 0} ใน 24 ชม. · ${ex.d3 || 0} ใน 3 วัน`;
      const expItems = ex.items || [];
      $('expList').innerHTML = expItems.length ? expItems.slice(0, 8).map((r) => `
        <div class="list-row">
          <div class="lr-main">
            <div class="mono" style="font-weight:700">${esc(r.key_code)}</div>
            <span class="sub">${esc(keyGames(r).map((g) => gameMeta(g).short).join(' · '))} · ${esc(r.plan || '-')} · ${remainText(r.expires_at)}</span>
          </div>
          <button type="button" class="btn xs" data-dash-key="${esc(r.key_code)}">จัดการ</button>
        </div>`).join('') : '<div class="sub">ไม่มีคีย์ที่จะหมดอายุใน 3 วัน</div>';

      // Horizontal game activity bars (GPU scaleX)
      const gMap = new Map((data.gameTotals || []).map((x) => [x.game, Number(x.c || 0)]));
      const rows = App.GAME_KEYS.map((gk) => ({ ...gameMeta(gk), k: gk, c: gMap.get(gk) || 0 })).sort((a, b) => b.c - a.c);
      const tot = rows.reduce((s, r) => s + r.c, 0);
      const max = Math.max(1, ...rows.map((r) => r.c));
      $('dashGamesChart').innerHTML = rows.map((r) => {
        const share = tot ? Math.round(r.c / tot * 100) : 0;
        const ratio = r.c ? Math.max(0.03, r.c / max) : 0;
        return `<div class="hbar-row">
          <div class="hbar-lab">${gameBadge(r.k)} ${esc(r.label)}</div>
          <div class="hbar-track"><div class="hbar-fill" style="background:${r.color};transform:scaleX(${ratio.toFixed(3)})"></div></div>
          <div class="hbar-val">${r.c.toLocaleString('th-TH')} <span class="muted">${share}%</span></div>
        </div>`;
      }).join('');

      // System / Cloudflare rows
      const cf = data.cloudflare;
      const res = data.resources || {};
      const sysRows = [];
      if (cf) {
        const today = cf.byDay?.[cf.byDay.length - 1]?.c || 0;
        sysRows.push(['Workers วันนี้', `${today.toLocaleString('th-TH')} · ${(today / 100000 * 100).toFixed(2)}%`]);
        sysRows.push(['Workers 7 วัน / Errors', `${Number(cf.total7d || 0).toLocaleString('th-TH')} / ${Number(cf.errors7d || 0).toLocaleString('th-TH')}`]);
      } else {
        sysRows.push(['Cloudflare Analytics', 'ยังไม่ตั้งค่า CF_ANALYTICS_TOKEN']);
      }
      sysRows.push(['คีย์ทั้งหมด / บันทึกกิจกรรม', `${Number(k.total || 0).toLocaleString('th-TH')} / ${Number(data.logs?.total || 0).toLocaleString('th-TH')}`]);
      sysRows.push(['แผง Discord / ลิงก์ดาวน์โหลด', `${res.panels ?? 0} แผง · ${res.links ?? 0} ลิงก์`]);
      $('dashSysList').innerHTML = sysRows.map(([l, v]) => `<div class="list-row"><span class="lr-main muted">${esc(l)}</span><span class="lr-val">${esc(v)}</span></div>`).join('');

      // Recent activity
      const recent = data.logs?.recent || [];
      $('dashRecent').innerHTML = recent.length ? recent.slice(0, 12).map((r) => `
        <div class="list-row">
          <div class="lr-main">
            <span class="mono" style="font-weight:600">${esc(r.key_code || '-')}</span> · ${esc(ACTION_TH[r.action] || r.action)}
            ${r.game ? gameBadge(r.game) : ''} ${r.platform ? `<span class="badge">${esc(platText(r.platform))}</span>` : ''}
            <span class="sub">${esc(App.logDetailText(r.detail || ''))}</span>
          </div>
          <div class="lr-val sub">${fmtTs(r.ts)}</div>
        </div>`).join('') : '<div class="sub">ยังไม่มีกิจกรรมล่าสุด</div>';
    } catch (e) {
      if ($('dashRecent')) $('dashRecent').innerHTML = `<div class="notice err">โหลดแดชบอร์ดไม่สำเร็จ: ${esc(errMsg(e))}</div>`;
    }
  }

  App.registerView('dash', {
    async load() {
      mount();
      await Promise.all([loadDashboard(), loadLockdown(), loadLiveUsers()]);
    },
    refreshLive: () => loadLiveUsers(false),
    refreshDash: () => { loadDashboard(); loadLockdown(); }
  });
})();
