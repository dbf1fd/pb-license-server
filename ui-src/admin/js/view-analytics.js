/* View: Game Analytics & 60fps SVG-Sparkline Calendar Heatmap */
(() => {
  'use strict';
  const { $, esc, ico, fmtTs, fmtMoney, toast, modal } = UI;
  const { api, errMsg, gameBadge, customerChip, state } = App;

  let mounted = false;
  let anaLast = null;
  let anaMetric = 'revenue';
  let hmMonth = '';
  let hmData = null;

  const METRICS = {
    revenue: { label: 'รายได้', money: true },
    paid_orders: { label: 'ออเดอร์', money: false },
    users_count: { label: 'ผู้ใช้', money: false },
    downloads: { label: 'ดาวน์โหลด', money: false },
    keys_active: { label: 'คีย์ active', money: false }
  };
  const COLORS = ['#3b82f6', '#8b5cf6', '#10b981', '#f59e0b', '#ec4899', '#06b6d4'];
  const DOW = ['อา', 'จ', 'อ', 'พ', 'พฤ', 'ศ', 'ส'];
  const DOW_FULL = ['วันอาทิตย์', 'วันจันทร์', 'วันอังคาร', 'วันพุธ', 'วันพฤหัสบดี', 'วันศุกร์', 'วันเสาร์'];
  const MONTHS = ['มกราคม', 'กุมภาพันธ์', 'มีนาคม', 'เมษายน', 'พฤษภาคม', 'มิถุนายน', 'กรกฎาคม', 'สิงหาคม', 'กันยายน', 'ตุลาคม', 'พฤศจิกายน', 'ธันวาคม'];

  const curMonth = () => {
    const d = new Date(Date.now() + 25200000);
    return d.getUTCFullYear() + '-' + String(d.getUTCMonth() + 1).padStart(2, '0');
  };
  const shiftMonth = (s, delta) => {
    const [y, m] = String(s || curMonth()).split('-').map(Number);
    const d = new Date(Date.UTC(y, (m || 1) - 1 + delta, 1));
    return d.getUTCFullYear() + '-' + String(d.getUTCMonth() + 1).padStart(2, '0');
  };
  const monthLabel = (s) => {
    const [y, m] = String(s || '').split('-').map(Number);
    return (MONTHS[(m || 1) - 1] || m) + ' ' + ((y || 2026) + 543);
  };
  const thaiDate = (ds) => {
    const [y, m, d] = String(ds || '').split('-').map(Number);
    const dow = new Date(Date.UTC(y, (m || 1) - 1, d || 1)).getUTCDay();
    return `${DOW_FULL[dow]} ${d} ${MONTHS[(m || 1) - 1] || m} ${(y || 2026) + 543}`;
  };

  function mount() {
    if (mounted) return;
    mounted = true;
    $('view-analytics').innerHTML = `
      <div id="anaStats" class="stats-grid"></div>
      <div class="dash-grid">
        <div class="card c5">
          <div class="card-head">
            <h2>${ico('chart')} สัดส่วนตามเกม</h2>
            <div class="segmented" id="anaMetricSeg">
              <button class="active" data-m="revenue">รายได้</button>
              <button data-m="paid_orders">ออเดอร์</button>
              <button data-m="users_count">ผู้ใช้</button>
              <button data-m="downloads">โหลด</button>
              <button data-m="keys_active">Active</button>
            </div>
          </div>
          <div class="card-body">
            <div class="row wrap" style="gap:18px;align-items:center">
              <div id="anaDonut" style="flex:0 0 auto"></div>
              <div id="anaLegend" class="stack" style="flex:1;min-width:190px;gap:6px"></div>
            </div>
          </div>
        </div>

        <div class="card c7">
          <div class="card-head">
            <div><h2>${ico('calendar')} ปฏิทินช่วงเวลาที่เล่น</h2><span id="hmSummary" class="hint">-</span></div>
            <div class="row" style="gap:4px">
              <button id="hmPrev" class="btn ghost xs" type="button" aria-label="เดือนก่อน">‹</button>
              <input id="hmMonthIn" type="month" style="min-height:26px;padding:2px 6px;font-size:11.5px" />
              <button id="hmNext" class="btn ghost xs" type="button" aria-label="เดือนถัดไป">›</button>
              <button id="hmToday" class="btn ghost xs" type="button">เดือนนี้</button>
            </div>
          </div>
          <div class="card-body">
            <div class="hm-head">${DOW.map((d) => `<span>${d}</span>`).join('')}</div>
            <div id="hmGrid" class="hm-grid"></div>
          </div>
        </div>

        <div class="card c4"><div class="card-head"><h2>${ico('key')} คีย์ใหม่ 7 วัน</h2><span class="hint">สร้างรายวัน</span></div><div class="card-body"><div id="chCreated" class="bar-chart"></div></div></div>
        <div class="card c4"><div class="card-head"><h2>${ico('activity')} กิจกรรมระบบ 7 วัน</h2><span class="hint">จำนวน log/วัน</span></div><div class="card-body"><div id="chLogs" class="bar-chart"></div></div></div>
        <div class="card c4"><div class="card-head"><h2>${ico('clock')} กิจกรรมตามชั่วโมง</h2><span class="hint">เวลาไทย</span></div><div class="card-body"><div id="chHours" class="bar-chart sm"></div></div></div>

        <div class="card c12">
          <div class="card-head"><h2>${ico('gamepad')} สรุปแยกตามเกม</h2><span class="hint">เรียงตามรายได้จากออเดอร์ที่ชำระแล้ว</span></div>
          <div class="table-wrap">
            <table class="data">
              <thead><tr><th>เกม</th><th>ขาย</th><th>ออเดอร์</th><th>รายได้</th><th>30 วัน</th><th>คีย์ Active</th><th>ดาวน์โหลด</th><th>ผู้ใช้</th><th>แพลตฟอร์ม</th></tr></thead>
              <tbody id="anaGamesBody"><tr><td colspan="9" class="empty">กำลังโหลด...</td></tr></tbody>
            </table>
          </div>
        </div>

        <div class="card c12">
          <div class="card-head"><h2>${ico('users')} ลูกค้า / ใครเล่นเกมอะไร</h2><span class="hint">เรียงตามยอดใช้จ่าย</span></div>
          <div class="table-wrap">
            <table class="data">
              <thead><tr><th>ลูกค้า</th><th>เกมที่ใช้</th><th>ออเดอร์</th><th>ยอดใช้จ่าย</th><th>คีย์ Active</th><th>ดาวน์โหลด</th><th>ล่าสุด</th></tr></thead>
              <tbody id="anaCustBody"><tr><td colspan="7" class="empty">กำลังโหลด...</td></tr></tbody>
            </table>
          </div>
        </div>

        <div class="card c12">
          <div class="card-head"><h2>${ico('award')} Top 5 ลูกค้าต่อเกม</h2></div>
          <div class="card-body"><div id="anaTopCards" class="form-grid" style="grid-template-columns:repeat(auto-fit,minmax(240px,1fr))"></div></div>
        </div>
      </div>
    `;

    $('anaMetricSeg').addEventListener('click', (e) => {
      const b = e.target.closest('button[data-m]');
      if (!b) return;
      anaMetric = b.dataset.m;
      $('anaMetricSeg').querySelectorAll('button').forEach((x) => x.classList.toggle('active', x === b));
      renderDonut();
    });
    $('hmPrev').onclick = () => loadMonth(shiftMonth(hmMonth || curMonth(), -1));
    $('hmNext').onclick = () => { const n = shiftMonth(hmMonth || curMonth(), 1); if (n <= curMonth()) loadMonth(n); };
    $('hmToday').onclick = () => loadMonth(curMonth());
    $('hmMonthIn').onchange = () => { if (/^\d{4}-\d{2}$/.test($('hmMonthIn').value)) loadMonth($('hmMonthIn').value); };
    // O(1) class toggle on day click — zero DOM rebuild!
    $('hmGrid').addEventListener('click', (e) => {
      const cell = e.target.closest('.hm-cell[data-date]');
      if (!cell || !hmData) return;
      const prev = $('hmGrid').querySelector('.hm-cell.sel');
      if (prev) prev.classList.remove('sel');
      cell.classList.add('sel');
      openDayModal(cell.dataset.date);
    });
  }

  function renderBars(el, data, labelFn) {
    if (!el) return;
    const max = Math.max(1, ...(data || []).map((d) => d.c || 0));
    el.innerHTML = (data || []).map((d) => {
      const ratio = d.c ? Math.max(0.03, d.c / max) : 0.02;
      return `<div class="bar-col" title="${esc(labelFn(d))}: ${d.c || 0}">
        <span class="bar-val">${d.c || ''}</span>
        <div class="bar-stick-wrap"><div class="bar-stick" style="transform:scaleY(${ratio.toFixed(3)})"></div></div>
        <span class="bar-lab">${esc(labelFn(d))}</span>
      </div>`;
    }).join('') || '<div class="sub">ไม่มีข้อมูล</div>';
  }

  function renderDonut() {
    const games = anaLast?.games || [];
    const meta = METRICS[anaMetric] || METRICS.revenue;
    const parts = games.map((g, i) => ({
      label: g.label || g.game,
      value: Math.max(0, Number(g[anaMetric] || 0)),
      color: COLORS[i % COLORS.length]
    }));
    const total = parts.reduce((s, p) => s + p.value, 0);
    const R = 54, C = 2 * Math.PI * R;
    let offset = 0;
    const segs = total > 0 ? parts.filter((p) => p.value > 0).map((p) => {
      const len = (p.value / total) * C;
      const s = `<circle cx="70" cy="70" r="${R}" fill="none" stroke="${p.color}" stroke-width="20" stroke-dasharray="${len.toFixed(2)} ${(C - len).toFixed(2)}" stroke-dashoffset="${(-offset).toFixed(2)}" transform="rotate(-90 70 70)"/>`;
      offset += len;
      return s;
    }).join('') : '';
    const center = meta.money ? fmtMoney(total) : total.toLocaleString('th-TH');
    $('anaDonut').innerHTML = `<svg viewBox="0 0 140 140" width="164" height="164"><circle cx="70" cy="70" r="${R}" fill="none" stroke="var(--surface-3)" stroke-width="20"/>${segs}<text x="70" y="66" text-anchor="middle" fill="var(--text)" font-size="13.5" font-weight="700">${esc(total ? center : '-')}</text><text x="70" y="82" text-anchor="middle" fill="var(--muted)" font-size="10">${esc(meta.label)}</text></svg>`;
    $('anaLegend').innerHTML = parts.map((p) => {
      const pct = total > 0 ? (p.value / total * 100).toFixed(1) : '0.0';
      const val = meta.money ? fmtMoney(p.value) : p.value.toLocaleString('th-TH');
      return `<div class="row between" style="padding:5px 0;border-bottom:1px solid var(--border)">
        <span class="row" style="gap:7px"><i style="width:9px;height:9px;border-radius:50%;background:${p.color};display:inline-block"></i>${esc(p.label)}</span>
        <span class="mono">${esc(val)} <span class="muted">${pct}%</span></span>
      </div>`;
    }).join('') || '<div class="sub">ไม่มีข้อมูล</div>';
  }

  function renderCalendar(data) {
    hmData = data;
    const t = data.totals || {};
    $('hmSummary').textContent = `${monthLabel(data.month)} · ${Number(t.logs || 0).toLocaleString('th-TH')} กิจกรรม · ${Number(t.unique_keys || 0).toLocaleString('th-TH')} คีย์`;
    let maxH = 1;
    for (const d of (data.days || [])) for (const v of (d.hours || [])) if (v > maxH) maxH = v;
    const lead = Number(data.first_dow) || 0;
    const days = data.days || [];
    const trail = (7 - ((lead + days.length) % 7)) % 7;

    // 1 single SVG <path> per day (31 paths vs 744 <i> nodes!)
    const cells = days.map((day) => {
      const isToday = data.today === day.date;
      let pathD = '';
      (day.hours || []).forEach((v, h) => {
        if (!v) return;
        const bh = Math.max(1.4, (v / maxH) * 9);
        pathD += `M${h + 0.5},10V${(10 - bh).toFixed(1)}`;
      });
      return `<div class="hm-cell${isToday ? ' today' : ''}" data-date="${esc(day.date)}" title="${esc(thaiDate(day.date))} · ${day.total || 0} กิจกรรม">
        <div class="hm-top"><span class="hm-day">${day.day}</span><span class="hm-tot${day.total ? ' has' : ''}">${day.total || ''}</span></div>
        <svg class="hm-spark" viewBox="0 0 24 10" preserveAspectRatio="none">${pathD ? `<path d="${pathD}" stroke="var(--accent)" stroke-width="0.72" stroke-linecap="round"/>` : ''}</svg>
      </div>`;
    }).join('');
    $('hmGrid').innerHTML =
      '<div class="hm-cell empty"></div>'.repeat(lead) + cells + '<div class="hm-cell empty"></div>'.repeat(trail);
  }

  function openDayModal(dateStr) {
    const day = (hmData?.days || []).find((d) => d.date === dateStr);
    if (!day) return;
    const hrs = day.hours || [];
    const max = Math.max(1, ...hrs);
    const peak = Math.max(0, ...hrs);
    const peakHrs = hrs.map((v, h) => (v === peak && v > 0 ? String(h).padStart(2, '0') + ':00' : null)).filter(Boolean);
    const barsHtml = hrs.map((c, h) => {
      const hh = String(h).padStart(2, '0');
      const ratio = c ? Math.max(0.04, c / max) : 0.02;
      return `<div class="bar-col" title="${hh}:00–${hh}:59 · ${c} ครั้ง">
        <span class="bar-val">${c || ''}</span>
        <div class="bar-stick-wrap"><div class="bar-stick" style="transform:scaleY(${ratio.toFixed(3)});${c ? '' : 'opacity:.2'}"></div></div>
        <span class="bar-lab">${h % 3 === 0 ? hh : ''}</span>
      </div>`;
    }).join('');
    modal.open({
      title: thaiDate(day.date),
      wide: true,
      body: `<div class="row wrap" style="gap:8px;margin-bottom:12px">
          <span class="badge accent">รวม ${Number(day.total || 0).toLocaleString('th-TH')} กิจกรรม</span>
          <span class="badge">${Number(day.unique_keys || 0).toLocaleString('th-TH')} คีย์</span>
          <span class="badge ok">${peak ? 'พีค ' + peakHrs.join(', ') + ' (' + peak + ' ครั้ง)' : 'ไม่มีกิจกรรม'}</span>
        </div>
        <div class="bar-chart" style="height:190px">${barsHtml}</div>`,
      foot: '<button type="button" class="btn" data-mclose="1">ปิด</button>'
    });
  }

  async function loadMonth(month) {
    const target = /^\d{4}-\d{2}$/.test(String(month || '')) ? month : (hmMonth || curMonth());
    hmMonth = target;
    if ($('hmMonthIn')) $('hmMonthIn').value = target;
    if ($('hmNext')) $('hmNext').disabled = target >= curMonth();
    try {
      const data = await api('/api/admin/activity-calendar?month=' + encodeURIComponent(target));
      hmMonth = data.month || target;
      renderCalendar(data);
    } catch (e) {
      if ($('hmGrid')) $('hmGrid').innerHTML = `<div class="sub">โหลดปฏิทินไม่สำเร็จ: ${esc(errMsg(e))}</div>`;
    }
  }

  async function loadAnalytics() {
    try {
      const [data, dash] = await Promise.all([
        api('/api/admin/analytics'),
        api('/api/admin/dashboard?days=' + state.dashRange)
      ]);
      anaLast = data;
      renderDonut();
      renderBars($('chCreated'), dash.created || [], (d) => String(d.d || '').slice(5));
      renderBars($('chLogs'), dash.logs?.days || [], (d) => String(d.d || '').slice(5));
      renderBars($('chHours'), dash.logs?.hours || [], (d) => d.h);

      const games = data.games || [];
      const customers = data.customers || [];
      const totals = data.totals || {};
      const top = games.find((g) => g.enabled) || games[0];
      $('anaStats').innerHTML = [
        ['เกมยอดนิยม', top ? top.label : '-', top ? (top.enabled ? 'เปิดขาย' : 'ปิดขาย') : '-', '', 'award'],
        ['รายได้รวม (Paid)', fmtMoney(totals.revenue), `${Number(totals.paid_orders || 0).toLocaleString('th-TH')} ออเดอร์`, 'ok', 'cart'],
        ['คีย์ Active รวม', Number(totals.keys_active || 0).toLocaleString('th-TH'), 'ทุกเกม', 'accent', 'key'],
        ['ลูกค้าที่พบ', Number(totals.customers || 0).toLocaleString('th-TH'), 'คีย์ / ออเดอร์ / โหลด', '', 'users']
      ].map(([l, v, s, c, ic]) => `<div class="stat-card ${c}"><div class="stat-body"><div class="stat-label">${esc(l)}</div><div class="stat-val" style="font-size:19px">${esc(v)}</div><div class="stat-sub">${esc(s)}</div></div><div class="stat-ico">${ico(ic)}</div></div>`).join('');

      const maxRev = Math.max(1, ...games.map((g) => Number(g.revenue || 0)));
      $('anaGamesBody').innerHTML = games.length ? games.map((g) => {
        const plat = [];
        if (g.active_pc) plat.push('PC ' + g.active_pc);
        if (g.active_mobile) plat.push('APK ' + g.active_mobile);
        if (g.active_ios) plat.push('iOS ' + g.active_ios);
        if (g.active_android_macro) plat.push('APK มาโคร ' + g.active_android_macro);
        if (g.active_ios_macro) plat.push('iOS มาโคร ' + g.active_ios_macro);
        if (g.active_all) plat.push('ALL ' + g.active_all);
        const rev = Number(g.revenue || 0);
        const ratio = rev ? Math.max(0.03, rev / maxRev) : 0;
        return `<tr>
          <td>${gameBadge(g.game)} <strong>${esc(g.label)}</strong></td>
          <td><span class="badge ${g.enabled ? 'ok' : 'crit'}">${g.enabled ? 'เปิด' : 'ปิด'}</span></td>
          <td class="mono">${Number(g.paid_orders || 0)}${g.pending_orders ? `<span class="sub">รอ ${g.pending_orders}</span>` : ''}</td>
          <td class="mono">${fmtMoney(rev)}<div class="bar-track" style="margin-top:4px;max-width:96px"><i class="bar-fill-x" style="transform:scaleX(${ratio.toFixed(3)})"></i></div></td>
          <td class="mono">${Number(g.orders_30d || 0)}<span class="sub">${fmtMoney(g.revenue_30d)}</span></td>
          <td class="mono">${Number(g.keys_active || 0)} <span class="muted">/ ${Number(g.keys_total || 0)}</span></td>
          <td class="mono">${Number(g.downloads || 0)}<span class="sub">30d: ${Number(g.downloads_30d || 0)}</span></td>
          <td class="mono">${Number(g.users_count || 0)}<span class="sub">ซื้อ ${Number(g.buyers_count || 0)}</span></td>
          <td class="sub">${esc(plat.join(' · ') || '-')}</td>
        </tr>`;
      }).join('') : '<tr><td colspan="9" class="empty">-- ไม่มีข้อมูล --</td></tr>';

      $('anaCustBody').innerHTML = customers.length ? customers.map((c) => {
        const gs = (c.games || []).filter((x) => x.paid_orders || x.keys_total || x.downloads)
          .sort((a, b) => (b.spend || 0) - (a.spend || 0)).slice(0, 4);
        const gHtml = gs.map((x) => {
          const bits = [];
          if (x.keys_active || x.keys_total) bits.push('คีย์ ' + (x.keys_active || x.keys_total));
          if (x.spend) bits.push(fmtMoney(x.spend));
          if (x.downloads) bits.push('โหลด ' + x.downloads);
          return `${gameBadge(x.game)} <span class="muted" style="font-size:11px">${esc(bits.join(' · '))}</span>`;
        }).join('<br>');
        return `<tr>
          <td>${customerChip({ discord_id: c.discord_id, discord_username: c.username, discord_display_name: c.display_name, discord_avatar: c.avatar })}</td>
          <td>${gHtml || '-'}</td>
          <td class="mono">${Number(c.paid_orders || 0)}</td>
          <td class="mono" style="font-weight:700">${fmtMoney(c.spend)}</td>
          <td class="mono">${Number(c.keys_active || 0)} <span class="muted">/ ${Number(c.keys_total || 0)}</span></td>
          <td class="mono">${Number(c.downloads || 0)}</td>
          <td class="sub">${fmtTs(c.last_ts)}</td>
        </tr>`;
      }).join('') : '<tr><td colspan="7" class="empty">-- ยังไม่มีข้อมูลลูกค้า --</td></tr>';

      $('anaTopCards').innerHTML = games.map((g) => {
        const rows = (g.top_customers || []).length ? g.top_customers.map((c, i) => `
          <div class="row between" style="padding:5px 0;border-bottom:1px solid var(--border)">
            <span class="row" style="gap:6px"><span class="mono muted">${i + 1}.</span>${customerChip({ discord_id: c.discord_id, discord_username: c.username, discord_display_name: c.display_name, discord_avatar: c.avatar })}</span>
            <span class="mono sub">${fmtMoney(c.spend)} · ${Number(c.keys_active || 0)} คีย์</span>
          </div>`).join('') : '<div class="sub">-- ยังไม่มีลูกค้า --</div>';
        return `<div class="card" style="margin:0"><div class="card-head"><div>${gameBadge(g.game)} <strong>${esc(g.label)}</strong></div></div><div class="card-body">${rows}</div></div>`;
      }).join('');
    } catch (e) {
      toast('โหลดวิเคราะห์ไม่สำเร็จ: ' + errMsg(e), 'err');
    }
  }

  App.registerView('analytics', {
    async load() {
      mount();
      await Promise.all([loadAnalytics(), loadMonth(hmMonth || curMonth())]);
    }
  });
})();
