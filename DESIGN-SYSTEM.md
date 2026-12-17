# PB-LICENSE — Design System

> macOS Dark IDE · Dense · Calm · Readable
> Source of truth: `design-system.css` · Living preview: `design-system.html`

## 1. หลักการ (Principles)

1. **Density first** — ข้อมูลสำคัญต้องเห็นได้ในจอเดียว ระยะขอบ 4pt base, การ์ด padding 7–11px, ตารางแถว 6px
2. **macOS-native feel** — sidebar เทาเข้ม, glass toolbar, segmented control, traffic lights, พื้นผิวเรียบไม่มี gradient รบกวน
3. **ภาษาเดียวทั้งระบบ** — สีฟ้า `--accent` = action, เขียว/เหลือง/แดง = สถานะ, ม่วง `--brand` = Discord/brand
4. **ตัวเลขอ่านง่าย** — ตัวเลข/คีย์/HWID ใช้ `--mono`, ตัวเลข KPI ขวา-ชิด, format comma
5. **One action, one color** — primary ปุ่มเดียวต่อพื้นที่, destructive ใช้ `danger` และต้อง confirm
6. **Motion เบา** — 120–200ms, เคารพ `prefers-reduced-motion`

## 2. Tokens (`design-system.css`)

### Colors
| Token | Value | ใช้ทำอะไร |
|---|---|---|
| `--bg` | `#101012` | พื้นหลังแอป |
| `--sidebar` | `#18181b` | sidebar |
| `--panel` | `#1c1c1f` | การ์ด / panel |
| `--panel-2` | `#252529` | input, dropdown option |
| `--inset` | `rgba(255,255,255,.055)` | input background, hover เบา |
| `--border` | `rgba(255,255,255,.075)` | เส้นบาง |
| `--border-2` | `rgba(255,255,255,.13)` | เส้น input / control |
| `--text` | `#f2f2f5` | ข้อความหลัก |
| `--muted` | `#9191a0` | ข้อความรอง, label |
| `--accent` | `#0a84ff` | primary action, focus, active nav |
| `--accent-2` | `#64d2ff` | ไอคอน active, เน้นใน login |
| `--brand` | `#bf5af2` | Discord embed, PB |
| `--ok` | `#30d158` | ใช้งานได้ / สำเร็จ |
| `--warn` | `#ffd60a` | ระงับ / ใกล้หมดอายุ |
| `--crit` | `#ff453a` | แบน / error / ลบ |
| `--info` | `#64d2ff` | ยังไม่ถูกใช้ |
| `--game-pb` | `#bf5af2` | ป้ายเกม ShootingPoint |
| `--game-sfgo` | `#1f5fc0` | ป้ายเกม Special Force GO |

Semantic tint: `--ok-tint`, `--warn-tint`, `--crit-tint`, `--info-tint`, `--accent-tint` (10–16% opacity) ใช้เป็นพื้นหลัง badge/ปุ่มสถานะ

### Typography
- `--sans`: `-apple-system, BlinkMacSystemFont, 'SF Pro Text', Inter, 'Segoe UI', Tahoma` — UI ทั้งหมด
- `--mono`: `ui-monospace, 'SF Mono', 'Cascadia Code', 'JetBrains Mono', Consolas` — คีย์, HWID, ตัวเลข, โค้ด, ID

| Role | Size | Weight |
|---|---|---|
| Body | 13px | 400 |
| Toolbar title | 13.5px | 600 |
| Card heading | 12.5px | 600 |
| Field label | 11px | 400 muted |
| Micro / meta | 10–10.5px | 400–500 muted |
| KPI value | 17–18px | 700 mono |

### Spacing / Radius / Elevation
- Spacing scale: `2 4 6 8 10 12 14 16 20 24` (`--sp-1` … `--sp-12`)
- Radius: `4` (xs) · `6` (sm) · `8` (md) · `10` (lg) · `14` (xl) · `999` (pill)
- Shadows: `--shadow-1` (1px subtle) · `--shadow-2` (toast) · `--shadow-3` (login modal)
- Focus ring: `--ring-accent` = `0 0 0 2.5px rgba(10,132,255,.28)`
- Motion: `--t-fast` 120ms · `--t-mid` 200ms · `--ease` `cubic-bezier(.2,.8,.2,1)`

## 3. Layout

```
┌────────────┬──────────────────────────────────────────┐
│ traffic    │ toolbar: h1 + description (44px)         │
│ sidebar    ├──────────────────────────────────────────┤
│ 208px      │ main (scroll) padding 12px 14px 40px     │
│ nav .tab   │  .card / .dash grid 12 col / table       │
│ side-foot  │                                          │
└────────────┴──────────────────────────────────────────┘
```

- `#dashboard.app` → `display:flex; height:100%`
- `.workspace` → `flex:1; min-width:0; flex-direction:column`
- Scroll อยู่ที่ `main` เท่านั้น; sidebar/toolbar ค้าง
- Dashboard: `.dash` 12-col gap 9px, `.card.c3/c4/c5/c6/c7/c8/c12` กำหนด span
- Breakpoints: 1180px (cards ยุบเป็น 6/12), 900px (editor 1 col), 760px (sidebar เป็นแถวบน)
- Mobile <760: sidebar แนวนอน + tabs scroll + stats 2 คอลัมน์

## 4. Components

### App Shell
- `.sidebar` + `.traffic` (จุดแดง/เหลือง/เขียว 11px) + `.app-name`
- `.toolbar` glass `rgba(24,24,27,.86)` + `backdrop-filter: blur(20px)`
- `.side-foot` ปุ่ม ghost 2 ช่องล่างสุด

### Navigation
- `.tabs` แนวตั้ง, `.tab` active = `--active` (ฟ้า 22%) ตัวอักษรขาว, ไอคอน 15px stroke 1.8
- `.count` pill ขวาสุด mono 10px
- `.segmented` (sub-tabs) พื้น `--inset`, ปุ่ม active ยกด้วย shadow-1 — ใช้ในหน้าเครื่องมือ

### Controls
- `input/select/textarea`: min-height 28px, radius 6px, bg `--inset`, focus accent ring
- `.field > span` label 11px muted
- `.form-grid`: `repeat(auto-fit, minmax(132px, 1fr))` gap 8px
- `.btn` variants: default, `.primary` (accent), `.ghost`, `.danger`, `.warn`, `.ok`, `.xs`
- `.icon-btn` 25×25 radius 5px + สี `.warn/.ok/.danger` — ใส่ `title` + `aria-label` เสมอ
- `.actions .sep` เส้นคั่น 1×16px ระหว่างกลุ่ม action

### Cards & KPI
- `.card` > `.card-head` (min-height 34px, bg white 1.8%) + `.card-body` (padding 10 11)
- `.stats` 4 คอลัมน์ แถบ `.stat` เตี้ย: label ซ้าย, ค่าขวา
- `.dash-kpis` 4 ช่อง `.kpi` (label 10px, ค่า mono 17px) + `.dash-games` pills

### Tables
- `th` sticky, 10.5px uppercase muted, bg `#1e1e22`
- `td` padding 6px 10px, hover row white 3.5%
- `.key-cell` mono 600; sub-info ใช้ `.sub` 10.5px muted
- Empty state: `td.empty` กลางการ์ด 22px padding

### Badges
| Class | สี | ความหมาย |
|---|---|---|
| `.badge.active` | เขียว | ใช้งานอยู่ |
| `.badge.unused` | ฟ้า | ยังไม่ถูกใช้ |
| `.badge.expired` | เหลือง | หมดอายุ / ใกล้หมดอายุ |
| `.badge.revoked` | แดง | ถูกแบน |
| `.badge.game-pb` | ม่วง solid | ShootingPoint |
| `.badge.game-sfgo` | น้ำเงิน solid | Special Force GO |

### Data display
- `.dash-list` > `.dash-row` (padding 4 7, radius 5, bg white 3%) + `.dr-main/.dr-sub/.dr-val`
- `.bar-chart` height 118px; `.bar-chart.small` 82px; `.bar-fill` gradient accent ลงเข้ม radius 3px
- `.discord-embed` bg `#313338`, เส้นซ้าย 3px `--brand`, `.de-title/.de-desc/.de-footer`
- `.tpl-grid` template cards / `.panel-item` sidebar list
- `.chip-checks label` pill mono สำหรับตัวแปร `{key} {game}`

### Feedback
- `.toast` มุมขวาล่าง glass, เส้นซ้ายเขียว, `.err` แดง, แสดง 2.6 วินาที
- `.overlay` blur 6px + `.spinner` 16px accent
- `.login-gate` radial accent glow + `.login-card` glass 360px

## 5. Content Rules (UX Writing)

- ภาษาไทย為主, ศัพท์เทคนิคอังกฤษได้เมื่อเป็นชื่อจริง: `Cloudflare Workers`, `D1`, `HWID`, `Channel ID`
- ปุ่มใช้กริยา: **สร้างคีย์**, **บันทึก**, **ลบแผง**, **รีเฟรช**
- Action ในตาราง/log แปลผ่าน `ACTION_TH` เสมอ ไม่โชว์ snake_case ดิบ
- ตัวเลข mille separators + เปอร์เซ็นต์เทียบโควตา (`429 · 0.43%`)
- สถานะใช้ 4 คำนี้เท่านั้น: ใช้งานอยู่ · ยังไม่ถูกใช้ · หมดอายุ · ถูกระงับ / ถูกแบน
- Hint ใต้หัวข้อสั้น ≤ 1 บรรทัด; รายละเอียดยาวอยู่ใน tooltip/placeholder

## 6. Accessibility Checklist

- ปุ่ม icon-only ต้องมี `aria-label` + `title`
- Focus state ชัดด้วย `--ring-accent` (put `:focus-visible` on new controls)
- Contrast: `--text` บน `--panel` ~13:1, `--muted` ~5.6:1 ผ่าน AA
- อย่าใช้สีอย่างเดียวบอกสถานะ — มีข้อความใน badge เสมอ
- Keyboard: Enter ในช่องวางลิงก์ = กดปุ่มหลัก, tab order ตาม DOM
- `prefers-reduced-motion` ปิด animation ใน CSS แล้ว

## 7. How to Use

1. หน้าใหม่: `<link rel="stylesheet" href="design-system.css" />` แล้วประกอบ `.app > .sidebar + .workspace > .toolbar + main`
2. แก้ token ที่ `:root` ใน `design-system.css` — สีทั้งระบบเปลี่ยนตาม
3. Component ใหม่: เพิ่มใน `design-system.css` + ตัวอย่างใน `design-system.html` + บันทึกในเอกสารนี้
4. หน้า `/admin` ฝัง CSS inline (ผ่าน `admin.html` → `sync-ui.js`) — เวลาแก้ token ให้ตามให้ตรงกับ `design-system.css`

## 8. Do / Don't

| Do | Don't |
|---|---|
| ใช้ `.card` + `.card-head` + `.card-body` | สร้างกล่องใหม่ padding ใหญ่ๆ ลอย |
| ตัวเลข/คีย์ด้วย `.mono` | ใช้ sans กับ key code |
| 1 primary button ต่อ 1 พื้นที่ | หลายปุ่ม primary แข่งกัน |
| Badge ข้อความสั้น + สี semantic | ใช้สีล้วนไม่มีข้อความ |
| ระยะ 4/6/8/10px | ระยะ 13/17/23px มั่ว |
| Label 11px muted เหนือ input | placeholder ทำหน้าที่ label |
