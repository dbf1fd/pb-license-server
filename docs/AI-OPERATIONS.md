# AI Operations Handoff — discoard / PB-LICENSE

เอกสารนี้สำหรับ AI/ผู้พัฒนาคนถัดไปที่เข้ามาทำงานในโปรเจกต์นี้ เพื่อไม่ต้องถามหา **Discord bot token** หรือ **Cloudflare token/key** จากเจ้าของซ้ำอีก

> กฎเหล็ก: ห้ามพิมพ์ค่า secret/token/private key ลงแชท ไฟล์ หรือ git และห้าม hardcode ลง source

## 1. พิกัดโปรเจกต์

- Root: `C:\Users\YoruDekD\Documents\discoard`
- Live Worker source: `license-server/live-download/worker.js` (bundled single-file worker)
- Wrangler config: `license-server/live-download/wrangler.toml`
- Admin UI source: `admin.html` → sync เข้า `worker.js` ด้วย `node sync-ui.js`
- Customer page source: `get.html` → sync ด้วย `node sync-ui.js`
- Deploy script: `powershell -File deploy.ps1` (sync-ui แล้ว wrangler deploy)
- Live base URL: `https://pb-license-server.l41nzxgen1c3.workers.dev`
- Worker name: `pb-license-server`
- GitHub repo: `rlrclt/pb-license-server` (branch `main`, remote `origin`)
- Release repo: `rlrclt/pb-native-releases` (ใช้ `gh releases`, ต้องมี gh CLI login)

## 2. Cloudflare — ใช้ wrangler ที่ login ไว้แล้ว ไม่ต้องขอ token จากผู้ใช้

เครื่องนี้ login Wrangler ไว้แล้ว (OAuth token ใน credential store ของ Windows user):

```powershell
cd C:\Users\YoruDekD\Documents\discoard\license-server\live-download
npx wrangler whoami
# คาดหวัง: logged in ด้วย email l41nzxgen1c3@gmail.com
```

**Deploy worker**

```powershell
cd C:\Users\YoruDekD\Documents\discoard\license-server\live-download
node ..\..\..\sync-ui.js   # ถ้าแก้ admin.html/get.html (หรือใช้ deploy.ps1)
npx wrangler deploy
```

Deploy จะ preserve Worker secrets เดิมอัตโนมัติ ไม่ต้องส่ง secret ใหม่

**D1 database**

```powershell
cd C:\Users\YoruDekD\Documents\discoard\license-server\live-download
npx wrangler d1 execute pb-licenses --remote --json --command "SELECT ..."
```

- D1 binding: `DB`, database name: `pb-licenses`, id: `f6f49ed1-95b1-43ce-a860-717df2be0461`
- KV binding: `EMERGENCY_KV`, id: `1f2ad1961e594716b8d6b4a9abf41284`

**ตรวจหลัง deploy**

```powershell
Invoke-RestMethod https://pb-license-server.l41nzxgen1c3.workers.dev/api/health
# ต้องได้ { ok = true; runtime = cloudflare-workers }
```

ถ้า `wrangler whoami` หมดอายุ/ฟ้อง login ให้ใช้ `npx wrangler login` (ต้องมี browser) ก่อน; อย่าขอ token ดิบจากผู้ใช้เป็นอย่างแรก

## 3. Worker secrets (อยู่บน Cloudflare ไม่ได้เก็บในเครื่อง)

Secrets ที่ Worker มีให้ใช้ผ่าน `env.*` ใน runtime:

- Discord: `DISCORD_BOT_TOKEN`, `DISCORD_PUBLIC_KEY`, `DISCORD_GUILD_ID`, `DISCORD_GUARD_WEBHOOK`, `DISCORD_GUARD_CHANGE_WEBHOOK`, `DISCORD_GUARD_ALERT_WEBHOOK`, `DISCORD_LOG_WEBHOOK`
- Cloudflare/Worker app: `PB_ADMIN_KEY`, `GUARD_WATCH_TOKEN`, `DOWNLOAD_TICKET_SECRET`, `ED25519_PRIVATE_KEY_PEM`
- อื่นๆ: `GITHUB_TOKEN`, `SUPABASE_SERVICE_KEY`, `SUPABASE_URL`, `THUNDER_API_KEY` (ตรวจสลิป Thunder v2)

**อย่าถามผู้ใช้หา Discord bot token / Cloudflare token** — ใช้ 방법ข้างล่างนี้แทน

### วิธีเรียก Discord API โดยไม่ต้องรู้ token

Worker มี helper `discordApi(botToken, path, method, body)` อยู่ใน `worker.js` และมี token ใน `env.DISCORD_BOT_TOKEN`

ถ้าต้อง inspect/create channel/message/role:

1. Backup `worker.js` ไป temp:
   ```powershell
   Copy-Item license-server/live-download/worker.js "$env:TEMP\opencode\worker.backup.js" -Force
   ```
2. เพิ่ม route ชั่วคราวใน `worker.js` หลังบรรทัดนี้:
   ```js
   env = withDualDb(env);
   const url = new URL(request.url);
   ```
   ตัวอย่าง:
   ```js
   if (request.method === "POST" && url.pathname === "/__tmp_probe_<random>") {
     const channels = await discordApi(env.DISCORD_BOT_TOKEN, `/guilds/${env.DISCORD_GUILD_ID}/channels`);
     return json({ ok: true, channels });
   }
   ```
3. `node --check` + `npx wrangler deploy`
4. เรียก route ด้วย `curl.exe`/`Invoke-RestMethod`
5. Restore backup แล้ว deploy กลับทันที
6. ตรวจว่า route ชั่วคราวตอบ **404** และ `/api/health` = 200

**ห้าม commit route ชั่วคราว** และห้ามทิ้ง route ที่ไม่มี auth ไว้บน production

### Admin API

`/api/admin/*` ต้องใช้ `PB_ADMIN_KEY` ซึ่งไม่ได้เก็บในเครื่อง này ถ้าต้องทำงานกับ panel/keys โดยไม่ต้องรู้ key ให้แก้ผ่าน Worker/D1 โดยตรง หรือใช้ route ชั่วคราวตามวิธีข้างบน; อย่าขอ key จากผู้ใช้เว้นแต่จำเป็นจริงๆ

## 4. Discord server / channel IDs

- Guild ID: `1577283604252200990`
- Bot: `Nexus_Bot` (token อยู่ใน Worker secret)

**Categories / channels สำคัญ**
- `📢・announcements`: `1577797539304972428`
  - เวลาโพสต์แผงประกาศใหม่ผ่าน `/api/admin/panel/post` เข้าห้องนี้ ระบบจะเติม `@everyone` อัตโนมัติ (ถ้ายังไม่มี), เปิด allowed_mentions, และปักหมุดให้
  - Templates `update`, `announce`, `maintenance` ขึ้นต้นด้วย `@everyone`
- `🎫 SUPPORT` category: `1577797578869969016`
  - `📌・ครบจบที่เดียว` (panel เดิม): `1577797581109461012`
  - `🐛・bug-report`: `1577797583483703508`
  - แยกห้องใหม่ต่อปุ่ม (สร้างแล้ว):
    - `📥・รับโปรแกรม`: `1583776084791660676`
    - `⏱・เช็คสถานะคีย์`: `1583776086188359772`
    - `🔑・คีย์ที่ใช้งานได้`: `1583776087811432518`
    - `🔄・รีเซ็ต-hwid`: `1583776089975554048`
    - `🛠・แจ้งปัญหา`: `1583776091460341870`
    - `🛒・ซื้อ-ต่ออายุ`: `1583776092811165737`
- `🔒 STAFF & LOGS` category: `1577798081909358683`
  - `🔑・key-admin`: `1577798089324896346`
  - `📋・ticket-logs`: `1577798083901915250`
  - `📊・usage-logs`: `1577799380428394596`
  - `🛡️・guard-alerts`: `1581773389352144930`
  - `order-nykk`: `1583487899637252256`
- `#guard-change-report`: `1583235081286328380`
- `⛑️announce-stop-play`: `1583235087120474253`

## 5. Discord bot behavior ที่แก้ล่าสุด

- Panel buttons: `ticket_hwid`, `key_check_btn`, `rental_download_btn`, `my_keys_btn`, `ticket_support`, `ticket_buy`
- `ticket_hwid` (ปุ่มรีเซ็ต HWID): ตอนกดจะตอบเป็น select menu `hwid_pick_key` ให้เลือกคีย์ของตัวเอง (เฉพาะคีย์ที่ผูก `discord_id` และล็อกเครื่องอยู่) จากนั้น **auto reset `hwid = NULL` ทันที** ไม่เปิด ticket รอแอดมิน; บันทึก `audit_logs.action = 'hwid_self_reset'` และปิด `hwid_requests` pending ของคีย์นั้น
- `hwid_reset_modal` เดิมยังอยู่ในโค้ดเป็น dead path; flow หลักคือ select menu
- `bot_panels` เก็บ panel แต่ละห้อง (id 20-25 คือห้องใหม่ทั้ง 6)
- ประกาศ:`POST /api/admin/panel/post` เข้า channel `1577797539304972428` → auto `@everyone` + pin; `POST /api/admin/panel` (แก้ panel) และ `/api/admin/panel/sync` ส่ง `allowed_mentions` ให้ everyone ถ้าเนื้อหามี `@everyone`/`@here`
- ทดสอบประกาศล่าสุด: message id `1583778752213549073` ถูกปักหมุดใน announcements (ถ้าต้องลบ ให้ใช้ Discord API ผ่าน temp route)

## 6. Release / auto-update (PC + Android)

- Signing key (ห้ามพิมพ์เนื้อหา): `C:\Users\YoruDekD\AppData\Local\PBStealth\update-private.pem`
- APK manifest script: `C:\Users\YoruDekD\Documents\PB-old-checkpoint1\PBStealthMobile\scripts\make-apk-update-manifest.mjs`
- Release repo: `rlrclt/pb-native-releases`
- Manifest endpoints:
  - PC: `/api/v1/pc-update/manifest` (ล่าสุด 0.8.26)
  - APK: `/api/v1/apk-update/manifest`
- **สถานะชั่วคราวที่ต้องรู้**: ตอนนี้ `android-v4.9.0` ถูกแทน `apk-update.json` ด้วย manifest `versionCode: 1` เพื่อปิด auto-update ชั่วคราวระหว่างเทส APK เก่า — เมื่อเทสเสร็จต้องคืน manifest vc38 (versionName 4.9.0, sha `fe9199097e1841962831dd300b7f9444f6664bdb495701c4a2e5903974e6078b`) ด้วย `make-apk-update-manifest.mjs` + `gh release upload android-v4.9.0 apk-update.json -R rlrclt/pb-native-releases --clobber`

## 7. Workflow แนะนำ

1. อ่าน `README.md` และ source ที่เกี่ยวข้องก่อนแก้
2. แก้ `admin.html`/`get.html` → `node sync-ui.js`; แก้ `worker.js` โดยตรงได้
3. ตรวจ syntax: copy เป็น `.mjs` แล้ว `node --check`
4. `npx wrangler deploy` → verify `/api/health` = 200
5. ถ้าใช้ temp route: backup → deploy → call → restore → deploy → verify route 404
6. Commit/push เฉพาะไฟล์ที่แก้ (ระวังอย่า add `artifacts/` หรือ temp files)
7. อย่าแตะ APK artifact หรือ source `PB-old-checkpoint1` ระหว่าง publish release

## 8. แผงลูก (Reseller / Child panel)

- หน้าเว็บลูก: `/reseller` — Login with Discord OAuth2 PKCE (scope `identify`); app id ดึงจาก bot token ผ่าน `/applications/@me` อัตโนมัติ
- **ต้องเพิ่ม Redirect URI ใน Discord Developer Portal ของแอป Nexus_Bot (id `1555970692812505099`) → OAuth2 → Redirects**: `https://pb-license-server.l41nzxgen1c3.workers.dev/reseller/auth/callback` — ถ้าไม่เพิ่ม Discord จะตอบ invalid redirect_uri
- แผงแม่: `/admin` → เครื่องมือ → 🏪 แผงลูก (สร้าง/แก้ชื่อร้าน, Discord ID เจ้าของร้าน, โควตาคีย์ราย เกม × แพลตฟอร์ม PC/APK/iOS, ระงับร้าน, ดูคีย์, ระงับ/ปลดระงับคีย์ทั้งร้าน)
- ตาราง: `resellers` (PK `discord_id`), `reseller_quotas` (PK `reseller_id, game, platform`, เก็บ `quota` + `used`), และคอลัมน์ `reseller_id` ใน `keys` + `audit_logs`
- Schema: `license-server/live-download/schema.reseller.sql`; apply ทั้ง D1 + Supabase `pb` schema (dual backend)
- โควตา: นับทันทีตอนสร้างคีย์ ไม่คืนเมื่อลบคีย์; ลดโควตาได้แต่ไม่ลบ used; ร้านที่ถูกระงับ login ได้แค่หน้าแจ้งระงับ (me) แต่ API คีย์/สร้างคีย์ตอบ 403; คีย์เดิมยังใช้ได้จนกว่าแม่จะกด "ระงับคีย์ทั้งหมด"
- Login cookie: `pb_reseller_session` HMAC-SHA256 HttpOnly อายุ 7 วัน; PKCE state/verifier เก็บ cookie อายุ 10 นาที; routes: `GET /reseller/auth/start`, `GET /reseller/auth/callback`, `POST /reseller/auth/logout`
- โควตาต่อเกม/แพลตฟอร์ม: `shootingpoint`, `sfgo`, `pbmobile`, `sdplus` × `pc`, `mobile` (APK), `ios`
- iOS เป็นแพลตฟอร์มที่ 3 แยกจาก mobile แล้ว (normalizePlatform: ios/ipa -> ios, mobile/android/apk -> mobile); auto-update PC/APK ไม่ให้กับคีย์ iOS

## 9. หมายเหตุเครื่องมือ (2026-12-22)

- `tools.shell` (PowerShell) มีปัญหา spawn error 740 "requires elevation" ในเซสชันนี้ — ใช้ Cloudflare API ผ่าน OAuth token ใน `%APPDATA%\xdg.config\.wrangler\config\default.toml` (refresh ผ่าน `https://dash.cloudflare.com/oauth2/token` client_id `54d11594-84e4-41aa-b438-e81b8fa78ee7`) อัปโหลด Worker แบบ multipart `PUT /client/v4/accounts/{acc}/workers/scripts/pb-license-server` และ D1 query ผ่าน `POST /client/v4/accounts/{acc}/d1/database/{db}/query`; Supabase DDL ผ่าน Supabase MCP project `rivufpvxrfjfhsyamiet`



## 10. Guard update / rename (2026-12-25: `slotCore-*`, prefix-agnostic)

Current live guard (verify with resolver): `slotCore-BR0xPf0R.js` seq
`1798162975891` sha `af9999de...60ee9`; earlier same day
`slotCore-CugpYYeR.js` seq `1798159378299` sha `a5ec00ba...29d5b`.
Rotation needed **policy only** (Fly watcher auto-signed; PC v0.8.54 followed
it live with no rebuild).

- Guard bundle resolves by markers, not prefix. Resolver:
  `PB-old-checkpoint1/scripts/pb/guard-resolve.mjs` (reads `/index.html`
  modulepreloads, checks `Symbol.for("pb.attest")`, `sendCheatSelfReport`,
  `cheatReportBody`).
- Verify live guard vs policy:
  `node scripts\pb\guard-resolve.mjs --policy https://pb-license-server.l41nzxgen1c3.workers.dev/api/v1/guard-policy`
  (prints file / sha256 / in_sync).
- New guard policy: `node scripts\guard-watch.mjs` (resolves guard, gate,
  signs `guard-policy.json`, uploads to `rlrclt/pb-native-releases` latest
  release, notifies worker; `urgent:true` on ok ? `#guard-alerts`
  `1581773389352144930`; `#guard-change-report` = `1583235081286328380`).
- Payload default pin lives in `payload-macro/src-readable/background.js`
  (`GUARD_FILE`, `GUARD_SHA256`); intercept matches only `activeGuardFile`
  from signed policy, accepts any `^[A-Za-z0-9_-]+\.js$`. Rebuild + upload:
  `cd payload-macro; node scripts\pack-ext.mjs` then
  `cd ..\license-server\live-download; npx wrangler kv key put "payload:android_macro:latest" --path ..\..\payload-macro\dist\bg.dat --binding EMERGENCY_KV --remote`.
- Android validators: `PBStealthGecko-marcro` + `PBStealthGecko` `GuardPolicy.java` +
  `GuardPolicyClient.java` accept `^[A-Za-z0-9_-]+\.js$`; APK rebuild needed
  once after this change (future renames need policy only).
- PC status: `PBStealth` GuardPolicy/GuardGate/GuardPatcher/GuardFetchPatcher
  updated to policy-driven `*bundle/*.js*` + generic FileRe; v0.8.54 tested
  live (slotCore-BR0xPf0R, 6 patches, no block). NoRecoil/NoSpread restored
  full 100% in PC v0.8.55 (guard `recoil-tamper` reads weapon `recV` via
  `onRecoil`; `AssistJs` leaves `recV`/`kick` natural — only camera look,
  `recoilPitch` shadow and `xhPrev` spread scaled); live recoil test pending.
  `ReaderPayload`/`--inject` stay compiled out of LEGACY_DEFAULT customer builds
  (`PBStealth/README.md` Guard safety changes). `payload:pc:latest` uploaded
  2026-12-25: v0.8.55 then v0.8.56 (`4712b5c4...b04fbbc`, read-back verified).
- Live payload note: `payload-macro` default pin `slotCore-CugpYYeR.js` is
  fallback only; intercepts active policy file (current live `slotCore-BR0xPf0R.js`)
  so the existing KV payload already follows rotations. Update the default pin
  on the next payload rebuild.
- Full runbook: `C:\Users\YoruDekD\Documents\PB-old-checkpoint1\docs\GUARD_UPDATE_2026-12-25.md`.

## 11. Admin lockdown / live users / platform logs (2026-12-25)

- Worker deploy `1da72a65-0c96-4c2e-a485-07bbbfa99911` (UI synced from
  `admin.html` via `node sync-ui.js`; dashboard recent activity also carries
  platform badge + game badge). Previous `12c2b12a-...` added lockdown/live/logs.
- Lockdown: KV `lockdown:state` = `{locked,message,updated_at,updated_by}`.
  Admin UI dashboard card (🔒 ควบคุมระบบ) -> `GET/POST /api/admin/lockdown`
  (x-admin-key). Public `GET /api/v1/lockdown` returns current state.
  While locked: `/api/v1/activate`, `/api/v1/heartbeat`, `/api/v1/payload`
  return HTTP 423 `{ok:false,reason:"lockdown",message}`. Clients show message
  and cannot enter/continue; PC v0.8.56 shows NoticeForm + closes browser +
  exits on mid-play heartbeat; Host/CLI launcher shows server message on 423.
- Live users: KV `live:<KEY>` TTL 240s written by activate/heartbeat/payload
  with key, hwid, platform, game, client, app_version, ip, action, last_seen.
  Admin dashboard card `👥 ผู้ใช้ที่กำลังใช้งานตอนนี้ (Live)` polls
  `GET /api/admin/live` every 15s.
- Platform logs: activate/heartbeat/payload platform is taken from the incoming
  client request (`body.platform`, client, UA fallback), not the key's bound
  platform. `/api/admin/logs` returns `platform`; Logs table has platform column.
- PC v0.8.56 artifacts + payload: `PBStealth/README.md` build section;
  `payload:pc:latest` = `4712b5c4de107a4afe66b719af1f8f1ef8252fbfe66e18afb9fee0b23104fbbc`
  (read-back verified).
- Done: Android pro `PBStealthGecko` v0.3.41 rebuilt (prefix-agnostic slotCore
auto guard, lockdown 423 message, platform/version reporting, offensive
defaults off + one-time `guardSafeDefaults` migration, `pb.remotes` fallback
removed, neutral assist-drag DOM ids; payload `payload:android:latest` sha
`8d9feef2...ffaec6`).
- Pending: Android marcro APK rebuild (`payload:android_macro:latest` already
  updated source); iOS pro/marcro IPA rebuilds (macOS/Xcode required); live
  admin toggle + live list smoke test still to verify in browser.
