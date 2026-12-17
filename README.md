# discoard / PB-LICENSE

## สถานะล่าสุด (deployed)

Worker `pb-license-server` ถูก deploy แล้ว (version `c74da376-2251-40bf-b0cf-e7b045d0392e`)

### สิ่งที่แก้และขึ้นจริงแล้ว

0. **Redesign UX/UI ทั้งหน้า** (`admin.html` เขียนใหม่ทั้งไฟล์)
   - โครงใหม่: topbar + tabs (คีย์ / เวอร์ชัน / บันทึก / เครื่องมือ), stat cards, การ์ดแยกหมวด
   - ฟอร์มสร้างคีย์แบบ grid — เกม, แพ็กเกจ, จำนวน, คีย์กำหนดเอง, หมายเหตุ
   - ตารางคีย์: คอลัมน์เกมแยกชัด, badge สถานะแยก "ถูกแบน" กับ "หมดอายุ", HWID/โน้ตมี tooltip เต็ม, ปุ่มจัดการรวมกลุ่ม (ปกติ / อันตราย)
   - คลิกปุ่มผ่าน event delegation (`data-act`) ไม่ฝัง key ลงใน onclick
   - เวลา: `toDate/fmtTs/remainText` รับ unix seconds, milliseconds และ ISO string
   - Tools: trace ที่ซ่อม regex แล้ว + การ์ดตรวจ `/api/health`
6. **กำหนดระยะเวลาเองได้** — เลือก "กำหนดเอง..." ในช่องแพ็กเกจ แล้วใส่ชั่วโมง/นาที; worker เก็บเป็น `bonus_seconds` + label เช่น `2h30m`, ตอน activate ใช้เวลาตรงเป๊ะ (แก้ fallback ที่เคยกลายเป็น 1 วัน)
7. **หน้าดาวน์โหลด `/get`** — ลูกค้ากรอกคีย์ → ระบบเช็กว่ามีจริง ไม่ถูกแบน/ระงับ ไม่หมดอายุ → ออก ticket อายุ 5 นาที → ดาวน์โหลดผ่าน `/api/v1/client-download/:ver?ticket=...` (route `/api/v1/download/:ver` เดิมยังเปิดให้ตัวอัปเดตใช้)
8. **แสดงเวลาเหลือละเอียดขึ้น** — ถึงระดับนาที/วินาทีเมื่อเหลือน้อยกว่า 1 ชั่วโมง

1. **admin.html ใหม่** ฝังเข้าไปใน `worker.js` แล้ว (แทน `ADMIN_HTML` เดิม)
   - คอลัมน์ "เกม" แยกชัด (ShootingPoint = PB, Special Force GO = SFGO) + ตัวกรองตามเกม
   - ตอนสร้างคีย์ขึ้นหัวข้อ `# เกม · แพ็กเกจ · จำนวน` เหนือรายการคีย์
   - `fmtTs()` รับได้ทั้ง unix seconds, milliseconds และ ISO string
   - ทุกแถวแสดงเวลาเหลือ ("เหลือ 3 ว 2 ชม.") และไฮไลต์แดงเมื่อหมดอายุ
   - ปุ่ม "ระงับ / ปลดระงับ" (ใช้ revoke/unban เดิม)
   - ปุ่ม "ลบ" เรียก `POST /api/admin/keys/delete`
   - ซ่อม regex ของเครื่องมือ trace
2. **route ใหม่ `POST /api/admin/keys/delete`** + method `deleteKey()` ใน `D1LicenseDb`
   - ลบคีย์ออกจาก D1 `keys` และเขียน audit log `admin_delete`
3. **`GET /api/health`** เพิ่มแล้ว (เดิมมีแค่ `/health`)
4. **`DISCORD_BOT_TOKEN`** อัปเดตเป็น token ใหม่ของ Nexus_Bot แล้ว

### ไฟล์ในโฟลเดอร์นี้

- `admin.html` — dashboard ฉบับที่ deploy ขึ้น worker แล้ว
- `discord-interactions.ts` — ตัวอย่าง handler hardening (worker จริง defer อยู่แล้ว)
- `worker-admin-routes-extra.ts` — ตัวอย่าง route delete แบบ standalone (ของจริงใส่ใน worker แล้ว)

### ซอร์ส worker

`license-server/live-download/worker.js` (backup ก่อนแก้: `worker.bak-before-adminui.js`)

Deploy ซ้ำ:

```bash
cd license-server/live-download
npx wrangler deploy
```

### ยังต้องทำต่อ

- เทส `/support-ticket` ใน Discord ว่าตอบกลับแล้ว
- หมุน (rotate) token / client secret ที่เคยส่งในแชทอีกครั้งถ้าให้คนอื่นเห็น
- ถ้าต้องการสถานะ freeze จริง (แยกจาก ban) ต้องเพิ่มคอลัมน์ `frozen` ใน D1 + เช็คใน activate/heartbeat
