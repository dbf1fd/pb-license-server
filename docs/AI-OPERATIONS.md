# AI Operations Handoff â€” discoard / PB-LICENSE

à¹€à¸­à¸à¸ªà¸²à¸£à¸™à¸µà¹‰à¸ªà¸³à¸«à¸£à¸±à¸š AI/à¸œà¸¹à¹‰à¸žà¸±à¸’à¸™à¸²à¸„à¸™à¸–à¸±à¸”à¹„à¸›à¸—à¸µà¹ˆà¹€à¸‚à¹‰à¸²à¸¡à¸²à¸—à¸³à¸‡à¸²à¸™à¹ƒà¸™à¹‚à¸›à¸£à¹€à¸ˆà¸à¸•à¹Œà¸™à¸µà¹‰ à¹€à¸žà¸·à¹ˆà¸­à¹„à¸¡à¹ˆà¸•à¹‰à¸­à¸‡à¸–à¸²à¸¡à¸«à¸² **Discord bot token** à¸«à¸£à¸·à¸­ **Cloudflare token/key** à¸ˆà¸²à¸à¹€à¸ˆà¹‰à¸²à¸‚à¸­à¸‡à¸‹à¹‰à¸³à¸­à¸µà¸

> à¸à¸Žà¹€à¸«à¸¥à¹‡à¸: à¸«à¹‰à¸²à¸¡à¸žà¸´à¸¡à¸žà¹Œà¸„à¹ˆà¸² secret/token/private key à¸¥à¸‡à¹à¸Šà¸— à¹„à¸Ÿà¸¥à¹Œ à¸«à¸£à¸·à¸­ git à¹à¸¥à¸°à¸«à¹‰à¸²à¸¡ hardcode à¸¥à¸‡ source

## 1. à¸žà¸´à¸à¸±à¸”à¹‚à¸›à¸£à¹€à¸ˆà¸à¸•à¹Œ

- Root: `C:\Users\YoruDekD\Documents\discoard`
- Live Worker source: `license-server/live-download/worker.js` (bundled single-file worker)
- Wrangler config: `license-server/live-download/wrangler.toml`
- Admin UI source: `admin.html` â†’ sync à¹€à¸‚à¹‰à¸² `worker.js` à¸”à¹‰à¸§à¸¢ `node sync-ui.js`
- Customer page source: `get.html` â†’ sync à¸”à¹‰à¸§à¸¢ `node sync-ui.js`
- Deploy script: `powershell -File deploy.ps1` (sync-ui à¹à¸¥à¹‰à¸§ wrangler deploy)
- Live base URL: `https://pb-license-server.l41nzxgen1c3.workers.dev`
- Worker name: `pb-license-server`
- GitHub repo: `rlrclt/pb-license-server` (branch `main`, remote `origin`)
- Release repo: `rlrclt/pb-native-releases` (à¹ƒà¸Šà¹‰ `gh releases`, à¸•à¹‰à¸­à¸‡à¸¡à¸µ gh CLI login)

## 2. Cloudflare â€” à¹ƒà¸Šà¹‰ wrangler à¸—à¸µà¹ˆ login à¹„à¸§à¹‰à¹à¸¥à¹‰à¸§ à¹„à¸¡à¹ˆà¸•à¹‰à¸­à¸‡à¸‚à¸­ token à¸ˆà¸²à¸à¸œà¸¹à¹‰à¹ƒà¸Šà¹‰

à¹€à¸„à¸£à¸·à¹ˆà¸­à¸‡à¸™à¸µà¹‰ login Wrangler à¹„à¸§à¹‰à¹à¸¥à¹‰à¸§ (OAuth token à¹ƒà¸™ credential store à¸‚à¸­à¸‡ Windows user):

```powershell
cd C:\Users\YoruDekD\Documents\discoard\license-server\live-download
npx wrangler whoami
# à¸„à¸²à¸”à¸«à¸§à¸±à¸‡: logged in à¸”à¹‰à¸§à¸¢ email l41nzxgen1c3@gmail.com
```

**Deploy worker**

```powershell
cd C:\Users\YoruDekD\Documents\discoard\license-server\live-download
node ..\..\..\sync-ui.js   # à¸–à¹‰à¸²à¹à¸à¹‰ admin.html/get.html (à¸«à¸£à¸·à¸­à¹ƒà¸Šà¹‰ deploy.ps1)
npx wrangler deploy
```

Deploy à¸ˆà¸° preserve Worker secrets à¹€à¸”à¸´à¸¡à¸­à¸±à¸•à¹‚à¸™à¸¡à¸±à¸•à¸´ à¹„à¸¡à¹ˆà¸•à¹‰à¸­à¸‡à¸ªà¹ˆà¸‡ secret à¹ƒà¸«à¸¡à¹ˆ

**D1 database**

```powershell
cd C:\Users\YoruDekD\Documents\discoard\license-server\live-download
npx wrangler d1 execute pb-licenses --remote --json --command "SELECT ..."
```

- D1 binding: `DB`, database name: `pb-licenses`, id: `f6f49ed1-95b1-43ce-a860-717df2be0461`
- KV binding: `EMERGENCY_KV`, id: `1f2ad1961e594716b8d6b4a9abf41284`

**à¸•à¸£à¸§à¸ˆà¸«à¸¥à¸±à¸‡ deploy**

```powershell
Invoke-RestMethod https://pb-license-server.l41nzxgen1c3.workers.dev/api/health
# à¸•à¹‰à¸­à¸‡à¹„à¸”à¹‰ { ok = true; runtime = cloudflare-workers }
```

à¸–à¹‰à¸² `wrangler whoami` à¸«à¸¡à¸”à¸­à¸²à¸¢à¸¸/à¸Ÿà¹‰à¸­à¸‡ login à¹ƒà¸«à¹‰à¹ƒà¸Šà¹‰ `npx wrangler login` (à¸•à¹‰à¸­à¸‡à¸¡à¸µ browser) à¸à¹ˆà¸­à¸™; à¸­à¸¢à¹ˆà¸²à¸‚à¸­ token à¸”à¸´à¸šà¸ˆà¸²à¸à¸œà¸¹à¹‰à¹ƒà¸Šà¹‰à¹€à¸›à¹‡à¸™à¸­à¸¢à¹ˆà¸²à¸‡à¹à¸£à¸

## 3. Worker secrets (à¸­à¸¢à¸¹à¹ˆà¸šà¸™ Cloudflare à¹„à¸¡à¹ˆà¹„à¸”à¹‰à¹€à¸à¹‡à¸šà¹ƒà¸™à¹€à¸„à¸£à¸·à¹ˆà¸­à¸‡)

Secrets à¸—à¸µà¹ˆ Worker à¸¡à¸µà¹ƒà¸«à¹‰à¹ƒà¸Šà¹‰à¸œà¹ˆà¸²à¸™ `env.*` à¹ƒà¸™ runtime:

- Discord: `DISCORD_BOT_TOKEN`, `DISCORD_PUBLIC_KEY`, `DISCORD_GUILD_ID`, `DISCORD_GUARD_WEBHOOK`, `DISCORD_GUARD_CHANGE_WEBHOOK`, `DISCORD_GUARD_ALERT_WEBHOOK`, `DISCORD_LOG_WEBHOOK`
- Cloudflare/Worker app: `PB_ADMIN_KEY`, `GUARD_WATCH_TOKEN`, `DOWNLOAD_TICKET_SECRET`, `ED25519_PRIVATE_KEY_PEM`
- à¸­à¸·à¹ˆà¸™à¹†: `GITHUB_TOKEN`, `SUPABASE_SERVICE_KEY`, `SUPABASE_URL`, `THUNDER_API_KEY` (à¸•à¸£à¸§à¸ˆà¸ªà¸¥à¸´à¸› Thunder v2)

**à¸­à¸¢à¹ˆà¸²à¸–à¸²à¸¡à¸œà¸¹à¹‰à¹ƒà¸Šà¹‰à¸«à¸² Discord bot token / Cloudflare token** â€” à¹ƒà¸Šà¹‰ ë°©ë²•à¸‚à¹‰à¸²à¸‡à¸¥à¹ˆà¸²à¸‡à¸™à¸µà¹‰à¹à¸—à¸™

### à¸§à¸´à¸˜à¸µà¹€à¸£à¸µà¸¢à¸ Discord API à¹‚à¸”à¸¢à¹„à¸¡à¹ˆà¸•à¹‰à¸­à¸‡à¸£à¸¹à¹‰ token

Worker à¸¡à¸µ helper `discordApi(botToken, path, method, body)` à¸­à¸¢à¸¹à¹ˆà¹ƒà¸™ `worker.js` à¹à¸¥à¸°à¸¡à¸µ token à¹ƒà¸™ `env.DISCORD_BOT_TOKEN`

à¸–à¹‰à¸²à¸•à¹‰à¸­à¸‡ inspect/create channel/message/role:

1. Backup `worker.js` à¹„à¸› temp:
   ```powershell
   Copy-Item license-server/live-download/worker.js "$env:TEMP\opencode\worker.backup.js" -Force
   ```
2. à¹€à¸žà¸´à¹ˆà¸¡ route à¸Šà¸±à¹ˆà¸§à¸„à¸£à¸²à¸§à¹ƒà¸™ `worker.js` à¸«à¸¥à¸±à¸‡à¸šà¸£à¸£à¸—à¸±à¸”à¸™à¸µà¹‰:
   ```js
   env = withDualDb(env);
   const url = new URL(request.url);
   ```
   à¸•à¸±à¸§à¸­à¸¢à¹ˆà¸²à¸‡:
   ```js
   if (request.method === "POST" && url.pathname === "/__tmp_probe_<random>") {
     const channels = await discordApi(env.DISCORD_BOT_TOKEN, `/guilds/${env.DISCORD_GUILD_ID}/channels`);
     return json({ ok: true, channels });
   }
   ```
3. `node --check` + `npx wrangler deploy`
4. à¹€à¸£à¸µà¸¢à¸ route à¸”à¹‰à¸§à¸¢ `curl.exe`/`Invoke-RestMethod`
5. Restore backup à¹à¸¥à¹‰à¸§ deploy à¸à¸¥à¸±à¸šà¸—à¸±à¸™à¸—à¸µ
6. à¸•à¸£à¸§à¸ˆà¸§à¹ˆà¸² route à¸Šà¸±à¹ˆà¸§à¸„à¸£à¸²à¸§à¸•à¸­à¸š **404** à¹à¸¥à¸° `/api/health` = 200

**à¸«à¹‰à¸²à¸¡ commit route à¸Šà¸±à¹ˆà¸§à¸„à¸£à¸²à¸§** à¹à¸¥à¸°à¸«à¹‰à¸²à¸¡à¸—à¸´à¹‰à¸‡ route à¸—à¸µà¹ˆà¹„à¸¡à¹ˆà¸¡à¸µ auth à¹„à¸§à¹‰à¸šà¸™ production

### Admin API

`/api/admin/*` à¸•à¹‰à¸­à¸‡à¹ƒà¸Šà¹‰ `PB_ADMIN_KEY` à¸‹à¸¶à¹ˆà¸‡à¹„à¸¡à¹ˆà¹„à¸”à¹‰à¹€à¸à¹‡à¸šà¹ƒà¸™à¹€à¸„à¸£à¸·à¹ˆà¸­à¸‡ nÃ y à¸–à¹‰à¸²à¸•à¹‰à¸­à¸‡à¸—à¸³à¸‡à¸²à¸™à¸à¸±à¸š panel/keys à¹‚à¸”à¸¢à¹„à¸¡à¹ˆà¸•à¹‰à¸­à¸‡à¸£à¸¹à¹‰ key à¹ƒà¸«à¹‰à¹à¸à¹‰à¸œà¹ˆà¸²à¸™ Worker/D1 à¹‚à¸”à¸¢à¸•à¸£à¸‡ à¸«à¸£à¸·à¸­à¹ƒà¸Šà¹‰ route à¸Šà¸±à¹ˆà¸§à¸„à¸£à¸²à¸§à¸•à¸²à¸¡à¸§à¸´à¸˜à¸µà¸‚à¹‰à¸²à¸‡à¸šà¸™; à¸­à¸¢à¹ˆà¸²à¸‚à¸­ key à¸ˆà¸²à¸à¸œà¸¹à¹‰à¹ƒà¸Šà¹‰à¹€à¸§à¹‰à¸™à¹à¸•à¹ˆà¸ˆà¸³à¹€à¸›à¹‡à¸™à¸ˆà¸£à¸´à¸‡à¹†

## 4. Discord server / channel IDs

- Guild ID: `1577283604252200990`
- Bot: `Nexus_Bot` (token à¸­à¸¢à¸¹à¹ˆà¹ƒà¸™ Worker secret)

**Categories / channels à¸ªà¸³à¸„à¸±à¸**
- `ðŸ“¢ãƒ»announcements`: `1577797539304972428`
  - à¹€à¸§à¸¥à¸²à¹‚à¸žà¸ªà¸•à¹Œà¹à¸œà¸‡à¸›à¸£à¸°à¸à¸²à¸¨à¹ƒà¸«à¸¡à¹ˆà¸œà¹ˆà¸²à¸™ `/api/admin/panel/post` à¹€à¸‚à¹‰à¸²à¸«à¹‰à¸­à¸‡à¸™à¸µà¹‰ à¸£à¸°à¸šà¸šà¸ˆà¸°à¹€à¸•à¸´à¸¡ `@everyone` à¸­à¸±à¸•à¹‚à¸™à¸¡à¸±à¸•à¸´ (à¸–à¹‰à¸²à¸¢à¸±à¸‡à¹„à¸¡à¹ˆà¸¡à¸µ), à¹€à¸›à¸´à¸” allowed_mentions, à¹à¸¥à¸°à¸›à¸±à¸à¸«à¸¡à¸¸à¸”à¹ƒà¸«à¹‰
  - Templates `update`, `announce`, `maintenance` à¸‚à¸¶à¹‰à¸™à¸•à¹‰à¸™à¸”à¹‰à¸§à¸¢ `@everyone`
- `ðŸŽ« SUPPORT` category: `1577797578869969016`
  - `ðŸ“Œãƒ»à¸„à¸£à¸šà¸ˆà¸šà¸—à¸µà¹ˆà¹€à¸”à¸µà¸¢à¸§` (panel à¹€à¸”à¸´à¸¡): `1577797581109461012`
  - `ðŸ›ãƒ»bug-report`: `1577797583483703508`
  - à¹à¸¢à¸à¸«à¹‰à¸­à¸‡à¹ƒà¸«à¸¡à¹ˆà¸•à¹ˆà¸­à¸›à¸¸à¹ˆà¸¡ (à¸ªà¸£à¹‰à¸²à¸‡à¹à¸¥à¹‰à¸§):
    - `ðŸ“¥ãƒ»à¸£à¸±à¸šà¹‚à¸›à¸£à¹à¸à¸£à¸¡`: `1583776084791660676`
    - `â±ãƒ»à¹€à¸Šà¹‡à¸„à¸ªà¸–à¸²à¸™à¸°à¸„à¸µà¸¢à¹Œ`: `1583776086188359772`
    - `ðŸ”‘ãƒ»à¸„à¸µà¸¢à¹Œà¸—à¸µà¹ˆà¹ƒà¸Šà¹‰à¸‡à¸²à¸™à¹„à¸”à¹‰`: `1583776087811432518`
    - `ðŸ”„ãƒ»à¸£à¸µà¹€à¸‹à¹‡à¸•-hwid`: `1583776089975554048`
    - `ðŸ› ãƒ»à¹à¸ˆà¹‰à¸‡à¸›à¸±à¸à¸«à¸²`: `1583776091460341870`
    - `ðŸ›’ãƒ»à¸‹à¸·à¹‰à¸­-à¸•à¹ˆà¸­à¸­à¸²à¸¢à¸¸`: `1583776092811165737`
- `ðŸ”’ STAFF & LOGS` category: `1577798081909358683`
  - `ðŸ”‘ãƒ»key-admin`: `1577798089324896346`
  - `ðŸ“‹ãƒ»ticket-logs`: `1577798083901915250`
  - `ðŸ“Šãƒ»usage-logs`: `1577799380428394596`
  - `ðŸ›¡ï¸ãƒ»guard-alerts`: `1581773389352144930`
  - `order-nykk`: `1583487899637252256`
- `#guard-change-report`: `1583235081286328380`
- `â›‘ï¸announce-stop-play`: `1583235087120474253`

## 5. Discord bot behavior à¸—à¸µà¹ˆà¹à¸à¹‰à¸¥à¹ˆà¸²à¸ªà¸¸à¸”

- Panel buttons: `ticket_hwid`, `key_check_btn`, `rental_download_btn`, `my_keys_btn`, `ticket_support`, `ticket_buy`
- `ticket_hwid` (à¸›à¸¸à¹ˆà¸¡à¸£à¸µà¹€à¸‹à¹‡à¸• HWID): à¸•à¸­à¸™à¸à¸”à¸ˆà¸°à¸•à¸­à¸šà¹€à¸›à¹‡à¸™ select menu `hwid_pick_key` à¹ƒà¸«à¹‰à¹€à¸¥à¸·à¸­à¸à¸„à¸µà¸¢à¹Œà¸‚à¸­à¸‡à¸•à¸±à¸§à¹€à¸­à¸‡ (à¹€à¸‰à¸žà¸²à¸°à¸„à¸µà¸¢à¹Œà¸—à¸µà¹ˆà¸œà¸¹à¸ `discord_id` à¹à¸¥à¸°à¸¥à¹‡à¸­à¸à¹€à¸„à¸£à¸·à¹ˆà¸­à¸‡à¸­à¸¢à¸¹à¹ˆ) à¸ˆà¸²à¸à¸™à¸±à¹‰à¸™ **auto reset `hwid = NULL` à¸—à¸±à¸™à¸—à¸µ** à¹„à¸¡à¹ˆà¹€à¸›à¸´à¸” ticket à¸£à¸­à¹à¸­à¸”à¸¡à¸´à¸™; à¸šà¸±à¸™à¸—à¸¶à¸ `audit_logs.action = 'hwid_self_reset'` à¹à¸¥à¸°à¸›à¸´à¸” `hwid_requests` pending à¸‚à¸­à¸‡à¸„à¸µà¸¢à¹Œà¸™à¸±à¹‰à¸™
- `hwid_reset_modal` à¹€à¸”à¸´à¸¡à¸¢à¸±à¸‡à¸­à¸¢à¸¹à¹ˆà¹ƒà¸™à¹‚à¸„à¹‰à¸”à¹€à¸›à¹‡à¸™ dead path; flow à¸«à¸¥à¸±à¸à¸„à¸·à¸­ select menu
- `bot_panels` à¹€à¸à¹‡à¸š panel à¹à¸•à¹ˆà¸¥à¸°à¸«à¹‰à¸­à¸‡ (id 20-25 à¸„à¸·à¸­à¸«à¹‰à¸­à¸‡à¹ƒà¸«à¸¡à¹ˆà¸—à¸±à¹‰à¸‡ 6)
- à¸›à¸£à¸°à¸à¸²à¸¨:`POST /api/admin/panel/post` à¹€à¸‚à¹‰à¸² channel `1577797539304972428` â†’ auto `@everyone` + pin; `POST /api/admin/panel` (à¹à¸à¹‰ panel) à¹à¸¥à¸° `/api/admin/panel/sync` à¸ªà¹ˆà¸‡ `allowed_mentions` à¹ƒà¸«à¹‰ everyone à¸–à¹‰à¸²à¹€à¸™à¸·à¹‰à¸­à¸«à¸²à¸¡à¸µ `@everyone`/`@here`
- à¸—à¸”à¸ªà¸­à¸šà¸›à¸£à¸°à¸à¸²à¸¨à¸¥à¹ˆà¸²à¸ªà¸¸à¸”: message id `1583778752213549073` à¸–à¸¹à¸à¸›à¸±à¸à¸«à¸¡à¸¸à¸”à¹ƒà¸™ announcements (à¸–à¹‰à¸²à¸•à¹‰à¸­à¸‡à¸¥à¸š à¹ƒà¸«à¹‰à¹ƒà¸Šà¹‰ Discord API à¸œà¹ˆà¸²à¸™ temp route)

## 6. Release / auto-update (PC + Android)

- Signing key (à¸«à¹‰à¸²à¸¡à¸žà¸´à¸¡à¸žà¹Œà¹€à¸™à¸·à¹‰à¸­à¸«à¸²): `C:\Users\YoruDekD\AppData\Local\PBStealth\update-private.pem`
- APK manifest script: `C:\Users\YoruDekD\Documents\PB-old-checkpoint1\PBStealthMobile\scripts\make-apk-update-manifest.mjs`
- Release repo: `rlrclt/pb-native-releases`
- Manifest endpoints:
  - PC: `/api/v1/pc-update/manifest` (à¸¥à¹ˆà¸²à¸ªà¸¸à¸” 0.8.26)
  - APK: `/api/v1/apk-update/manifest`
- **à¸ªà¸–à¸²à¸™à¸°à¸Šà¸±à¹ˆà¸§à¸„à¸£à¸²à¸§à¸—à¸µà¹ˆà¸•à¹‰à¸­à¸‡à¸£à¸¹à¹‰**: à¸•à¸­à¸™à¸™à¸µà¹‰ `android-v4.9.0` à¸–à¸¹à¸à¹à¸—à¸™ `apk-update.json` à¸”à¹‰à¸§à¸¢ manifest `versionCode: 1` à¹€à¸žà¸·à¹ˆà¸­à¸›à¸´à¸” auto-update à¸Šà¸±à¹ˆà¸§à¸„à¸£à¸²à¸§à¸£à¸°à¸«à¸§à¹ˆà¸²à¸‡à¹€à¸—à¸ª APK à¹€à¸à¹ˆà¸² â€” à¹€à¸¡à¸·à¹ˆà¸­à¹€à¸—à¸ªà¹€à¸ªà¸£à¹‡à¸ˆà¸•à¹‰à¸­à¸‡à¸„à¸·à¸™ manifest vc38 (versionName 4.9.0, sha `fe9199097e1841962831dd300b7f9444f6664bdb495701c4a2e5903974e6078b`) à¸”à¹‰à¸§à¸¢ `make-apk-update-manifest.mjs` + `gh release upload android-v4.9.0 apk-update.json -R rlrclt/pb-native-releases --clobber`

## 7. Workflow à¹à¸™à¸°à¸™à¸³

1. à¸­à¹ˆà¸²à¸™ `README.md` à¹à¸¥à¸° source à¸—à¸µà¹ˆà¹€à¸à¸µà¹ˆà¸¢à¸§à¸‚à¹‰à¸­à¸‡à¸à¹ˆà¸­à¸™à¹à¸à¹‰
2. à¹à¸à¹‰ `admin.html`/`get.html` â†’ `node sync-ui.js`; à¹à¸à¹‰ `worker.js` à¹‚à¸”à¸¢à¸•à¸£à¸‡à¹„à¸”à¹‰
3. à¸•à¸£à¸§à¸ˆ syntax: copy à¹€à¸›à¹‡à¸™ `.mjs` à¹à¸¥à¹‰à¸§ `node --check`
4. `npx wrangler deploy` â†’ verify `/api/health` = 200
5. à¸–à¹‰à¸²à¹ƒà¸Šà¹‰ temp route: backup â†’ deploy â†’ call â†’ restore â†’ deploy â†’ verify route 404
6. Commit/push à¹€à¸‰à¸žà¸²à¸°à¹„à¸Ÿà¸¥à¹Œà¸—à¸µà¹ˆà¹à¸à¹‰ (à¸£à¸°à¸§à¸±à¸‡à¸­à¸¢à¹ˆà¸² add `artifacts/` à¸«à¸£à¸·à¸­ temp files)
7. à¸­à¸¢à¹ˆà¸²à¹à¸•à¸° APK artifact à¸«à¸£à¸·à¸­ source `PB-old-checkpoint1` à¸£à¸°à¸«à¸§à¹ˆà¸²à¸‡ publish release

## 8. à¹à¸œà¸‡à¸¥à¸¹à¸ (Reseller / Child panel)

- à¸«à¸™à¹‰à¸²à¹€à¸§à¹‡à¸šà¸¥à¸¹à¸: `/reseller` â€” Login with Discord OAuth2 PKCE (scope `identify`); app id à¸”à¸¶à¸‡à¸ˆà¸²à¸ bot token à¸œà¹ˆà¸²à¸™ `/applications/@me` à¸­à¸±à¸•à¹‚à¸™à¸¡à¸±à¸•à¸´
- **à¸•à¹‰à¸­à¸‡à¹€à¸žà¸´à¹ˆà¸¡ Redirect URI à¹ƒà¸™ Discord Developer Portal à¸‚à¸­à¸‡à¹à¸­à¸› Nexus_Bot (id `1555970692812505099`) â†’ OAuth2 â†’ Redirects**: `https://pb-license-server.l41nzxgen1c3.workers.dev/reseller/auth/callback` â€” à¸–à¹‰à¸²à¹„à¸¡à¹ˆà¹€à¸žà¸´à¹ˆà¸¡ Discord à¸ˆà¸°à¸•à¸­à¸š invalid redirect_uri
- à¹à¸œà¸‡à¹à¸¡à¹ˆ: `/admin` â†’ à¹€à¸„à¸£à¸·à¹ˆà¸­à¸‡à¸¡à¸·à¸­ â†’ ðŸª à¹à¸œà¸‡à¸¥à¸¹à¸ (à¸ªà¸£à¹‰à¸²à¸‡/à¹à¸à¹‰à¸Šà¸·à¹ˆà¸­à¸£à¹‰à¸²à¸™, Discord ID à¹€à¸ˆà¹‰à¸²à¸‚à¸­à¸‡à¸£à¹‰à¸²à¸™, à¹‚à¸„à¸§à¸•à¸²à¸„à¸µà¸¢à¹Œà¸£à¸²à¸¢ à¹€à¸à¸¡ Ã— à¹à¸žà¸¥à¸•à¸Ÿà¸­à¸£à¹Œà¸¡ PC/APK/iOS, à¸£à¸°à¸‡à¸±à¸šà¸£à¹‰à¸²à¸™, à¸”à¸¹à¸„à¸µà¸¢à¹Œ, à¸£à¸°à¸‡à¸±à¸š/à¸›à¸¥à¸”à¸£à¸°à¸‡à¸±à¸šà¸„à¸µà¸¢à¹Œà¸—à¸±à¹‰à¸‡à¸£à¹‰à¸²à¸™)
- à¸•à¸²à¸£à¸²à¸‡: `resellers` (PK `discord_id`), `reseller_quotas` (PK `reseller_id, game, platform`, à¹€à¸à¹‡à¸š `quota` + `used`), à¹à¸¥à¸°à¸„à¸­à¸¥à¸±à¸¡à¸™à¹Œ `reseller_id` à¹ƒà¸™ `keys` + `audit_logs`
- Schema: `license-server/live-download/schema.reseller.sql`; apply à¸—à¸±à¹‰à¸‡ D1 + Supabase `pb` schema (dual backend)
- à¹‚à¸„à¸§à¸•à¸²: à¸™à¸±à¸šà¸—à¸±à¸™à¸—à¸µà¸•à¸­à¸™à¸ªà¸£à¹‰à¸²à¸‡à¸„à¸µà¸¢à¹Œ à¹„à¸¡à¹ˆà¸„à¸·à¸™à¹€à¸¡à¸·à¹ˆà¸­à¸¥à¸šà¸„à¸µà¸¢à¹Œ; à¸¥à¸”à¹‚à¸„à¸§à¸•à¸²à¹„à¸”à¹‰à¹à¸•à¹ˆà¹„à¸¡à¹ˆà¸¥à¸š used; à¸£à¹‰à¸²à¸™à¸—à¸µà¹ˆà¸–à¸¹à¸à¸£à¸°à¸‡à¸±à¸š login à¹„à¸”à¹‰à¹à¸„à¹ˆà¸«à¸™à¹‰à¸²à¹à¸ˆà¹‰à¸‡à¸£à¸°à¸‡à¸±à¸š (me) à¹à¸•à¹ˆ API à¸„à¸µà¸¢à¹Œ/à¸ªà¸£à¹‰à¸²à¸‡à¸„à¸µà¸¢à¹Œà¸•à¸­à¸š 403; à¸„à¸µà¸¢à¹Œà¹€à¸”à¸´à¸¡à¸¢à¸±à¸‡à¹ƒà¸Šà¹‰à¹„à¸”à¹‰à¸ˆà¸™à¸à¸§à¹ˆà¸²à¹à¸¡à¹ˆà¸ˆà¸°à¸à¸” "à¸£à¸°à¸‡à¸±à¸šà¸„à¸µà¸¢à¹Œà¸—à¸±à¹‰à¸‡à¸«à¸¡à¸”"
- Login cookie: `pb_reseller_session` HMAC-SHA256 HttpOnly à¸­à¸²à¸¢à¸¸ 7 à¸§à¸±à¸™; PKCE state/verifier à¹€à¸à¹‡à¸š cookie à¸­à¸²à¸¢à¸¸ 10 à¸™à¸²à¸—à¸µ; routes: `GET /reseller/auth/start`, `GET /reseller/auth/callback`, `POST /reseller/auth/logout`
- à¹‚à¸„à¸§à¸•à¸²à¸•à¹ˆà¸­à¹€à¸à¸¡/à¹à¸žà¸¥à¸•à¸Ÿà¸­à¸£à¹Œà¸¡: `shootingpoint`, `sfgo`, `pbmobile`, `sdplus` Ã— `pc`, `mobile` (APK), `ios`
- iOS à¹€à¸›à¹‡à¸™à¹à¸žà¸¥à¸•à¸Ÿà¸­à¸£à¹Œà¸¡à¸—à¸µà¹ˆ 3 à¹à¸¢à¸à¸ˆà¸²à¸ mobile à¹à¸¥à¹‰à¸§ (normalizePlatform: ios/ipa -> ios, mobile/android/apk -> mobile); auto-update PC/APK à¹„à¸¡à¹ˆà¹ƒà¸«à¹‰à¸à¸±à¸šà¸„à¸µà¸¢à¹Œ iOS

## 9. à¸«à¸¡à¸²à¸¢à¹€à¸«à¸•à¸¸à¹€à¸„à¸£à¸·à¹ˆà¸­à¸‡à¸¡à¸·à¸­ (2026-12-22)

- `tools.shell` (PowerShell) à¸¡à¸µà¸›à¸±à¸à¸«à¸² spawn error 740 "requires elevation" à¹ƒà¸™à¹€à¸‹à¸ªà¸Šà¸±à¸™à¸™à¸µà¹‰ â€” à¹ƒà¸Šà¹‰ Cloudflare API à¸œà¹ˆà¸²à¸™ OAuth token à¹ƒà¸™ `%APPDATA%\xdg.config\.wrangler\config\default.toml` (refresh à¸œà¹ˆà¸²à¸™ `https://dash.cloudflare.com/oauth2/token` client_id `54d11594-84e4-41aa-b438-e81b8fa78ee7`) à¸­à¸±à¸›à¹‚à¸«à¸¥à¸” Worker à¹à¸šà¸š multipart `PUT /client/v4/accounts/{acc}/workers/scripts/pb-license-server` à¹à¸¥à¸° D1 query à¸œà¹ˆà¸²à¸™ `POST /client/v4/accounts/{acc}/d1/database/{db}/query`; Supabase DDL à¸œà¹ˆà¸²à¸™ Supabase MCP project `rivufpvxrfjfhsyamiet`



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
  `onRecoil`; `AssistJs` leaves `recV`/`kick` natural â€” only camera look,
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
  Admin UI dashboard card (ðŸ”’ à¸„à¸§à¸šà¸„à¸¸à¸¡à¸£à¸°à¸šà¸š) -> `GET/POST /api/admin/lockdown`
  (x-admin-key). Public `GET /api/v1/lockdown` returns current state.
  While locked: `/api/v1/activate`, `/api/v1/heartbeat`, `/api/v1/payload`
  return HTTP 423 `{ok:false,reason:"lockdown",message}`. Clients show message
  and cannot enter/continue; PC v0.8.56 shows NoticeForm + closes browser +
  exits on mid-play heartbeat; Host/CLI launcher shows server message on 423.
- Live users: KV `live:<KEY>` TTL 240s written by activate/heartbeat/payload
  with key, hwid, platform, game, client, app_version, ip, action, last_seen.
  Admin dashboard card `ðŸ‘¥ à¸œà¸¹à¹‰à¹ƒà¸Šà¹‰à¸—à¸µà¹ˆà¸à¸³à¸¥à¸±à¸‡à¹ƒà¸Šà¹‰à¸‡à¸²à¸™à¸•à¸­à¸™à¸™à¸µà¹‰ (Live)` polls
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
- Done: Android pro `PBStealthGecko` **v0.3.42** (2026-12-25) — guard-load race
  fixed (unknown `/bundle/*.js` held max 1500 ms for signed policy before patch
  or passthrough), blocked guard gate reloads once per policy seq, Toast for
  `guardSafeDefaults` migration, Chrome-Android UA override on main + Discord
  overlay sessions; APK ARM `versionCode 110` SHA-256 `a50cc9de...57a87ff4`,
  emu `111` SHA-256 `c6473fc3...43f7b6` (`dist\PBStealthGecko-v0.3.42*-*.apk`,
  v2+v3, zipalign `-P 16`); payload `payload:android:latest` updated 97,668 B
  sha256 `fb9d88ae1d68c1ae48e81ce89341765a2c87323afe010169b8473f5f436740cb`
  (read-back verified). Not device-tested.
- Done source: iOS pro `PBStealthIOS` guard policy/prelude/GameViewController
generic `slotCore-*`, signed auto guard on rename/mismatch, 60s heartbeat +
lockdown kick with server message, AssetVault 423 message + client/app_version;
`payload:ios:latest` updated SHA `61b42123...c5443` (105,870 B, read-back
verified).
- Done source: iOS marcro `PBStealthGecko-marcroIOS` v0.8.20 generic slotCore auto
guard, lockdown heartbeat, platform reporting, rAF FPS unlock; payload
`payload:ios_macro:latest` SHA `d0eb8450...1d09` (102,200 B, read-back verified).
- Pending: Android marcro APK rebuild (`payload:android_macro:latest` source
updated); IPA rebuilds on macOS for iOS pro + iOS marcro; live admin toggle +
live list smoke test still to verify in browser.


## Discord AI free-model presets (2026-12-27)
- Admin UI `ui-src/admin/js/view-discord.js`: replaced single free preset
  with 9 free-model buttons (data-aifree): `deepseek-v4.1-flash-free`
  ("DeepSeek V4.1 Flash 1214 Free"), `flint-v1.1-free` (Flint 1.1 Free),
  `hy4-flash-free` (Hy4.1 flash Free), `iceman-free` (Iceman Free),
  `jev-1.13-free` (Jev 1.13 Free), `mimo-v2.6-flash-free`
  (MiMo-V2.6-Flash Free), `muse-ember-1.1-free` (Muse Ember 1.1 Free),
  `nemotron-3.5-lightning-free` (Nemotron 3.5 Lightning Free),
  `nemotron-3.5-super-vl-free` (Nemotron 3.5 Super VL Free). All set
  base URL `https://opencode.ai/zen/v1`; Go buttons stay
  `https://opencode.ai/zen/go/v1`. Form default fallback updated to free.
- Worker `DISCORD_AI_DEFAULTS` changed to `base_url:
  "https://opencode.ai/zen/v1"`, `model: "deepseek-v4.1-flash-free"`.
  Built via `node sync-ui.js` (admin.html 367,678 B), `node --check`
  exit 0, deployed `pb-license-server` version
  `1f159299-0fc1-4fa6-99b6-445772c36e9e`. Live `/admin` verified 9
  `data-aifree` buttons + `opencode.ai/zen/v1`.
- D1 `bot_settings.discord_ai_config` updated in place (api_key kept, 51
  chars): `base_url = https://opencode.ai/zen/v1`, `model =
  deepseek-v4.1-flash-free`, enabled=true, allow_self_bind=true,
  max_tokens=550, memory_turns=12, updated_at 1798380337.
- Live probe via `/zen/v1/chat/completions` with stored key: all 9 free
  model IDs return HTTP 429 `FreeUsageLimitError` ("Free usage limit
  reached"), `retry-after: 3906` (~65 min) on the probe. Paid models:
  `deepseek-v4.1-flash` on `/inference/openai/v1` -> 402 (balance
  empty); on `/zen/go/v1` (team key) -> 403 (team key cannot call Go
  models).
- Free limit is tracked per API key/account; after retry-after window the
  preset works without more code changes. For paid Go models the key must
  be a personal Go subscription key (not team key, balance not empty).
- `callOpenCodeAi` appends `/chat/completions` to base_url unless already
  present (worker.js ~2910), so `/zen/v1` is valid.
- 2026-12-27 follow-up: Base URL now auto-switches from Model in admin UI
  (`view-discord.js`): preset buttons call `setAiModel()`; `#aiModel`
  `input`/`change` calls `syncAiBaseFromModel()`; free set / any `-free`
  suffix -> `https://opencode.ai/zen/v1`, Go set (`deepseek-v4.1-flash`,
  `glm-5.3-flash`, `kimi-k3.2-flash`) -> `https://opencode.ai/zen/go/v1`,
  unknown model leaves URL unchanged. Mapping self-check 13/13 OK. Rebuilt
  via `node sync-ui.js`, redeployed worker version
  `b91f9098-794f-4dbd-9f29-8b9cdb5b6efa`; live `/admin` 368,709 B contains
  helper + listeners.
