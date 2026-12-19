# AGENTS.md — discoard / PB-LICENSE

อ่าน `docs/AI-OPERATIONS.md` ก่อนทำงานใดๆ ในโปรเจกต์นี้

สรุปสั้น:
- Cloudflare Wrangler login ไว้แล้ว (email `l41nzxgen1c3@gmail.com`); deploy ด้วย `cd license-server/live-download; npx wrangler deploy` — ไม่ต้องขอ Cloudflare token จากผู้ใช้
- Discord bot token (`DISCORD_BOT_TOKEN`) และ secrets อื่นอยู่ใน Cloudflare Worker bindings ของ `pb-license-server` — ไม่ต้องขอจากผู้ใช้; เรียก Discord API ผ่าน temp route ที่ใช้ `discordApi(env.DISCORD_BOT_TOKEN, ...)` แล้ว restore/deploy กลับ
- Live URL: `https://pb-license-server.l41nzxgen1c3.workers.dev`; D1: `pb-licenses` (binding `DB`)
- รายละเอียด IDs, channels, release manifest, สถานะชั่วคราว และขั้นตอน temp route อยู่ใน `docs/AI-OPERATIONS.md`
- ห้ามพิมพ์ secret/token/private key ลงแชทหรือไฟล์
