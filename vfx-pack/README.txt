YORUR5R5 VFX Pack
=================

ชุดรูปตกแต่งเว็บโทนดำ-ม่วง ใช้กับหน้าเว็บได้ทันที

โฟลเดอร์
- backgrounds/  พื้นหลังเต็มจอ
- overlays/     เลเยอร์เอฟเฟกต์ พื้นดำ ใช้ mix-blend-mode: screen
- sprites/      ลูกแก้ว วงแหวน พอร์ทัล คริสตัล แฟลร์
- frames/       มุมกรอบ เส้นคั่น แถบ HUD
- brand/        แอสเซ็ตเดิมของแบรนด์ (plasma, storm, hex, crystal, bonus gif)
- svg/          ไฟล์เวกเตอร์ของชุดใหม่
- animated/     เอฟเฟกต์เคลื่อนไหว
  - brand-gif/  GIF แบรนด์คุณภาพสูง 11 ไฟล์ วนลูป 48 เฟรม
      Banners/     แถบหัวเว็บ 1560x156
      Backgrounds/ พื้นหลังเคลื่อนไหว 960x540
      Overlays/    วงแหวน วอร์เท็กซ์ อนุภาค 512x512
  - gif/        GIF วนลูปเพิ่มเติม พื้นดำ ใช้ mix-blend-mode: screen
  - svg/        SVG ที่ขยับได้
  - vfx-live.js + vfx-live.css  เลเยอร์สดบนหน้าเว็บ
  - demo.html   หน้าดูเอฟเฟกต์ทั้งหมด

วิธีใช้ overlay
.fx {
  position: absolute;
  inset: 0;
  pointer-events: none;
  background: url("overlays/ov-particles-violet.png") center / cover no-repeat;
  mix-blend-mode: screen;
  opacity: 0.75;
}

พื้นหลัง
body {
  background: #07090f url("backgrounds/bg-plasma-violet.png") center / cover no-repeat;
}

สไปรต์วางมุมการ์ดได้ เพราะพื้นดำจะหายเมื่อใช้ screen blend เช่นกัน

เอฟเฟกต์เคลื่อนไหวแบบเลเยอร์สด
<link rel="stylesheet" href="animated/vfx-live.css">
<div class="hero" data-vfx="particles"></div>
<script src="animated/vfx-live.js"></script>

ค่า data-vfx ที่ใช้ได้: particles, spark, aurora, scan, lightning, plasma, bokeh, constellation

GIF วนลูป
<img class="vfx-gif" src="animated/gif/anim-particles-violet.gif" alt="">

พื้นหลังเคลื่อนไหวแบรนด์
body {
  background: #07090f url("animated/brand-gif/Backgrounds/04_dark_aurora.gif") center / cover no-repeat;
}

แถบหัวเว็บ
<img src="animated/brand-gif/Banners/02_plasma_ribbons.gif" alt="" style="width:100%;height:auto">

โอเวอร์เลย์แบรนด์ (07, 08, 09 โปร่งใส; 10 และ 11 พื้นดำ ใช้ mix-blend-mode: screen)
<img src="animated/brand-gif/Overlays/08_energy_vortex.gif" alt="">
<img src="animated/brand-gif/Overlays/11_energy_vortex_dark.gif" alt="" style="mix-blend-mode:screen">

