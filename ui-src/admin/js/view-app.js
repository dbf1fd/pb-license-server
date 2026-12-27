/* View: App & Announcement - PBMB THAILAND (android-fulloption) */
(() => {
  'use strict';
  const { $, esc, ico, toast } = UI;
  const { api, errMsg, state } = App;
  let mounted = false;

  function mount() {
    if (mounted) return;
    mounted = true;
    $('view-app').innerHTML = `
      <div class="stack" style="gap:14px">
        <div class="card">
          <div class="card-head"><h2>${ico('bot')} ประกาศหน้าใส่คีย์ (PBMB THAILAND)</h2><button id="appAnnRef" class="btn ghost xs" type="button">${ico('refresh','sm')} รีเฟรช</button></div>
          <div class="card-body">
            <label class="row" style="gap:8px;margin-bottom:8px"><input type="checkbox" id="appAnnEnabled" /> <span>เปิดแสดงประกาศบนหน้าใส่คีย์</span></label>
            <label class="field"><span>ข้อความประกาศ</span><textarea id="appAnnMsg" rows="4" maxlength="500" placeholder="ข้อความถึงผู้ใช้..."></textarea></label>
            <div class="row" style="margin-top:10px;justify-content:flex-end"><button class="btn primary" id="appAnnSave" type="button">บันทึกประกาศ</button></div>
            <div class="mono muted" id="appAnnMeta" style="margin-top:8px"></div>
          </div>
        </div>
        <div class="card">
          <div class="card-head"><h2>${ico('shield')} ปิดปรับปรุงชั่วคราว & Live</h2></div>
          <div class="card-body">
            <div class="row" style="gap:12px;flex-wrap:wrap">
              <label class="row" style="gap:8px"><input type="checkbox" id="appLockOn" /> <span>ล็อกทั้งระบบ (maintenance)</span></label>
              <span class="badge accent" id="appLive">Live: ?</span>
            </div>
            <label class="field" style="margin-top:8px"><span>ข้อความปิดปรับปรุง</span><input id="appLockMsg" maxlength="300" placeholder="ระบบปิดปรับปรุงชั่วคราว..." /></label>
            <div class="row" style="margin-top:10px;justify-content:flex-end"><button class="btn danger" id="appLockSave" type="button">บันทึกสถานะ</button></div>
            <div class="mono muted" id="appLockMeta" style="margin-top:8px"></div>
          </div>
        </div>
        <div class="card">
          <div class="card-head"><h2>${ico('download')} Update Manifest (android-fulloption)</h2></div>
          <div class="card-body">
            <div class="form-grid">
              <label class="field"><span>Version Name</span><input id="appUpdName" placeholder="1.1.2" /></label>
              <label class="field"><span>Version Code</span><input id="appUpdCode" type="number" min="1" placeholder="5" /></label>
              <label class="field"><span>Min Version Code</span><input id="appUpdMin" type="number" min="0" placeholder="4" /></label>
              <label class="field"><span>APK Filename (GitHub release asset)</span><input id="appUpdFile" placeholder="PBMB-THAILAND-v1.1.2.apk" /></label>
              <label class="field"><span>SHA-256</span><input id="appUpdSha" class="mono" placeholder="64 hex" /></label>
              <label class="row" style="gap:8px;align-items:center"><input type="checkbox" id="appUpdForce" /> <span>บังคับอัปเดต (force)</span></label>
            </div>
            <label class="field" style="margin-top:8px"><span>Notes</span><textarea id="appUpdNotes" rows="2" maxlength="2000"></textarea></label>
            <div class="row" style="margin-top:10px;justify-content:space-between;align-items:center">
              <div class="mono muted" id="appUpdMeta">ยังไม่มี manifest</div>
              <button class="btn primary" id="appUpdSave" type="button">เผยแพร่ Manifest</button>
            </div>
          </div>
        </div>
        <div class="card">
          <div class="card-head"><h2>${ico('key')} Payload android-fulloption</h2></div>
          <div class="card-body">
            <div class="mono muted" id="appPlMeta">-</div>
            <div class="row" style="margin-top:10px;gap:8px;flex-wrap:wrap;align-items:center">
              <input id="appPlVer" placeholder="payload version" style="max-width:180px" />
              <input id="appPlFile" type="file" accept=".js,application/javascript,text/javascript" />
              <button class="btn primary" id="appPlUp" type="button">อัปโหลด payload</button>
            </div>
            <div class="sub muted" style="margin-top:8px">ไฟล์ JS (<=8MB) จะถูกเก็บ KV payload:android-fulloption:latest และ server เข้ารหัส pbfo1 ต่อเซสชัน</div>
          </div>
        </div>
        <div class="card">
          <div class="card-head"><h2>${ico('activity')} Discord /pbma</h2></div>
          <div class="card-body">
            <div class="muted">คำสั่ง /pbma (status, announce, maintenance, update, payload) ใช้ได้เฉพาะแอดมินในเซิร์ฟเวอร์หลัก — register ด้วย <code>license-server/register-commands.mjs</code> (DISCORD_APP_ID + DISCORD_BOT_TOKEN + GUILD_ID)</div>
          </div>
        </div>
      </div>`;

    $('appAnnRef').onclick = () => loadAll();
    $('appAnnSave').onclick = async () => {
      try {
        await api('/api/admin/announcement', { method: 'POST', body: JSON.stringify({ enabled: $('appAnnEnabled').checked, message: $('appAnnMsg').value, updated_by: 'admin' }) });
        toast('บันทึกประกาศแล้ว'); loadAll();
      } catch (e) { toast(errMsg(e), 'err'); }
    };
    $('appLockSave').onclick = async () => {
      try {
        await api('/api/admin/lockdown', { method: 'POST', body: JSON.stringify({ locked: $('appLockOn').checked, message: $('appLockMsg').value, updated_by: 'admin' }) });
        toast('บันทึกสถานะปิดปรับปรุงแล้ว'); loadAll();
      } catch (e) { toast(errMsg(e), 'err'); }
    };
    $('appUpdSave').onclick = async () => {
      try {
        await api('/api/admin/app-update', { method: 'POST', body: JSON.stringify({
          versionName: $('appUpdName').value.trim(), versionCode: Number($('appUpdCode').value), minVersionCode: Number($('appUpdMin').value || 0),
          file: $('appUpdFile').value.trim(), sha256: $('appUpdSha').value.trim(), force: $('appUpdForce').checked,
          notes: $('appUpdNotes').value, updated_by: 'admin'
        }) });
        toast('เผยแพร่ manifest แล้ว'); loadAll();
      } catch (e) { toast(errMsg(e), 'err'); }
    };
    $('appPlUp').onclick = async () => {
      const f = $('appPlFile').files && $('appPlFile').files[0];
      if (!f) { toast('เลือกไฟล์ payload ก่อน', 'err'); return; }
      if (f.size > 8 * 1024 * 1024) { toast('ไฟล์ใหญ่เกิน 8MB', 'err'); return; }
      try {
        const buf = await f.arrayBuffer();
        const res = await fetch('/api/admin/payload?platform=android-fulloption&version=' + encodeURIComponent($('appPlVer').value.trim()), {
          method: 'PUT', headers: { 'X-Admin-Key': state.adminKey, 'X-Payload-Version': $('appPlVer').value.trim(), 'Content-Type': 'application/octet-stream' }, body: buf
        });
        const data = await res.json();
        if (!res.ok || !data.ok) throw new Error(data.reason || ('HTTP ' + res.status));
        toast('อัปเดต payload แล้ว ' + data.bytes + ' B'); loadAll();
      } catch (e) { toast(errMsg(e), 'err'); }
    };
  }

  async function loadAll() {
    mount();
    try {
      const [ann, lock, live, upd] = await Promise.all([
        api('/api/admin/announcement').catch(() => null),
        api('/api/admin/lockdown').catch(() => null),
        api('/api/admin/live').catch(() => null),
        api('/api/admin/app-update').catch(() => null)
      ]);
      if (ann && ann.announcement) {
        const a = ann.announcement;
        $('appAnnEnabled').checked = !!a.enabled;
        $('appAnnMsg').value = a.message || '';
        $('appAnnMeta').textContent = a.updated_at ? ('อัปเดต ' + new Date(a.updated_at * 1000).toLocaleString() + (a.updated_by ? ' โดย ' + a.updated_by : '')) : 'ยังไม่มีประกาศ';
      }
      if (lock && lock.lockdown) {
        $('appLockOn').checked = !!lock.lockdown.locked;
        $('appLockMsg').value = lock.lockdown.message || '';
        $('appLockMeta').textContent = lock.lockdown.updated_at ? ('อัปเดต ' + new Date(lock.lockdown.updated_at * 1000).toLocaleString() + (lock.lockdown.updated_by ? ' โดย ' + lock.lockdown.updated_by : '')) : '';
      }
      if (live) $('appLive').textContent = 'Live: ' + ((live.sessions || []).length);
      if (upd && upd.manifest) {
        const m = upd.manifest;
        $('appUpdName').value = m.versionName || '';
        $('appUpdCode').value = m.versionCode || '';
        $('appUpdMin').value = m.minVersionCode || '';
        $('appUpdFile').value = m.file || '';
        $('appUpdSha').value = m.sha256 || '';
        $('appUpdForce').checked = !!m.force;
        $('appUpdNotes').value = m.notes || '';
        $('appUpdMeta').textContent = 'live: v' + (m.versionName || '?') + ' (' + (m.versionCode || '?') + ')-force=' + (m.force ? '1' : '0');
      } else if (upd) { $('appUpdMeta').textContent = 'ยังไม่มี manifest'; }
      if (upd && upd.payload_meta) {
        const p = upd.payload_meta;
        $('appPlMeta').textContent = 'payload ' + (p.bytes || 0) + ' B · sha ' + (p.sha256 || '').slice(0, 16) + '… · v' + (p.version || '') + ' · updated_by ' + (p.updated_by || '');
      } else { $('appPlMeta').textContent = 'ยังไม่มี meta payload'; }
    } catch (e) { toast(errMsg(e), 'err'); }
  }

  App.registerView('app', { load: () => { mount(); return loadAll(); } });
})();
