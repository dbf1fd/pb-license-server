# payload-android-fulloption

Remote WebExtension payload for PBStealthLite (PBMB THAILAND v1.1.1, platform `android-fulloption`).
The APK contains only a 1,816 B loader; this payload is served encrypted as `pbfo1`
(AES-256-GCM, key = SHA-256(token_sig_b64|hwid|KEY), AAD `pbfo1:android-fulloption`)
and decrypted in RAM by `PayloadVault.java`.

## Files

- `src-readable/background.js` — full payload source (ESP/AIM/DISPLAY/SPECIAL/MARCO/FPS/guard/mobile bypass/device profiles V3).
- `src-readable/content.js` — minimal handshake content script.
- `src-readable/manifest.json` — MV2 extension manifest.
- `scripts/pack-ext.mjs` — obfuscate (`javascript-obfuscator`) + vm syntax check -> `dist/bg.js`, `dist/content.js`, `dist/manifest.json`.
- `dist/` — packed artifacts uploaded to KV.

## Current build (2026-12-27)

- `dist/bg.js`: 157,790 B, SHA-256 `09ac4a2abef3db429bb7f0ed7a05e8ca45c4201e427e782709529275881ad22a` (includes `mouseMode` pointer bridge branch and FPS scheduler smoothness/cancel/counter fix).
- `dist/content.js`: 3,132 B, SHA-256 `46ba002d48ba79193e6477cb2419af0f0afa32dfcbf4ecc228ddddc81ced3aa9` (pointer relay).
- Live KV: binding `EMERGENCY_KV`, key `payload:android-fulloption:latest` — 157,790 B, SHA-256 `09ac4a2abef3db429bb7f0ed7a05e8ca45c4201e427e782709529275881ad22a` (uploaded and read-back hash verified).

```powershell
cd C:\Users\YoruDekD\Documents\PB-old-checkpoint1\serverlicens+discoard\payload-android-fulloption
node scripts\pack-ext.mjs
cd ..\license-server\live-download
npx --no-install wrangler kv key put --binding EMERGENCY_KV "payload:android-fulloption:latest" `
  --path ..\..\payload-android-fulloption\dist\bg.js --remote
```

## Device profiles V3

- **38 international/global profiles, 10 brands, total weight 102**:
  - Samsung 32 (SM-S918B, SM-S916B, SM-S911B, SM-S928B, SM-S938B, SM-S921B, SM-S926B, SM-A566B, SM-A556B)
  - Xiaomi/Redmi/POCO 24 (2211133G, 23127PN0CG, 2405CPX3DG, 24129PN74G, 2306EPN60G, 2407FPN8EG, 2312DRA50G, 24069PC21G, 2311DRK48G)
  - OPPO 13 (CPH2651, CPH2659, CPH2629, CPH2625)
  - vivo 12 (V2308, V2415, V2348)
  - realme 12 (RMX5011, RMX3851, RMX3840, RMX3921)
  - Small brands 9 (8.8%): Google Pixel 7 / 8 / 8 Pro (3), OnePlus CPH2449 / CPH2581 / CPH2649 (3), ASUS AI2401 (1), Nothing A065 (1), nubia NX769J (1)
  - Removed CN-only codes: 23117RK66C, V2307A, V2408A, PHZ110, PGFM10, RMX3888, V2241A.
- **Tiers**: 3 flagship (weight 53), 2 upper-mid (27), 1 mid (22).
  - x86 emulator: never flagship; `cores <= 4` or `memMb < 4096` -> tier 1, else tier 2.
  - Real ARM: native SoC identifiers (`Build.SOC_MODEL` / hardware / board) first, WebGL renderer fallback; conservative fallback to tier 2/1.
- **Deterministic per HWID**: selection = `hash32(seed + "|pb-device|v3|" + tier)` weighted pick. Seed priority: native `profileId` (SharedPreferences bound to HWID) > `localStorage["pbDeviceProfileV3"]` matching seedTag > deterministic from `globalThis.__pbBootIdentity.hwid` + tier. Old APK without boot identity falls back to `localStorage["pbDeviceSeedV1"]`; clearing storage then changes the model, so new APK is required for full HWID lock.
- **Coherent fields**: Chrome 159.0.0.0 UA + UA-CH (`br = Chromium 159|Google Chrome 159|Not_A Brand 24`, full 159.0.8154.113), Android 14/15/16, ANGLE GPU matched to SoC (Adreno 710/720/730/735/740/750/830, Mali-G610/G615/G710/G715/G720/G925-Immortalis, Xclipse 530/540/940), CSS screen/DPR/res computed, touch 5/10, cores 8/9/10, dm 8, hz 90/120/144 (fps cap), `eng=chromium`, `pl=0`, `bb=177`, `md=a0o1v0`, `ow/oh=0`, `c2` from `bid`.
- **Page runtime**: navigator UA/platform/touch/cores/memory/userAgentData/plugins/mimeTypes/pdfViewerEnabled/vendor/productSub/webdriver/oscpu/buildID; matchMedia coarse/no-hover; clears pcInput keys; trusted pointerType -> touch and keyCode -> 229; keeps game desktop controls via `?touch=1`.
- **Wire shield**: 9007 guard-beat/attest pass through, non-beat 9007 dropped; 9003/9096/9030 sanitized with active profile; status `mobile_bypass_injected` includes `profileId`, `profileModel`, `profileTier` so native persists the chosen profile.

## Verification

- `node --check src-readable/background.js` and `dist/bg.js`: PASS.
- VM tests (source + obfuscated dist): 38 unique coherent profiles, brand/tier weights, deterministic same-HWID after storage clear, native profileId priority, legacy fallback, tier mapping, bypass/wire/acStep/appendWireShield: PASS.
- FPS scheduler VM harness (2026-12-27): 60Hz native with stale maxHz 120 target 120 -> native 60fps, 0 timer callbacks; 120Hz target 60 -> skip every 2nd vsync 16.67ms; 120Hz AUTO/120 -> native 120fps; cancelAnimationFrame native+menu cancel pass; disable restores native rAF/cAF: PASS.
- KV read-back: 157,790 B, SHA-256 `09ac4a2abef3db429bb7f0ed7a05e8ca45c4201e427e782709529275881ad22a` matches `dist/bg.js`.

## Known limits

- Profile spoof does not change the real GeckoView engine/TLS/HTTP2 transport, IP/ASIC, or behavior/perf beyond profile tier/hz caps; server-side scoring is not in the client dump.
- x86 emulators are capped at upper-mid/mid by design; no host-GPU flagship override.
- Profile catalog/weights are fixed for V3; changing them later may alter deterministic mapping for HWID-only+cleared-storage cases if native `profileId` cache is gone.


## 2026-01-02 - pbfo2 multi-layer payload (anti-crack)

- `pack-ext.mjs` now also builds `dist/bg.pbf` (PBFILE2 container):
  gzip -> HMAC-SHA256 XOR mask -> AES-256-GCM inner layer (APK secret + random salt/IV/AAD `pbf2:inner:android-fulloption`).
  Header stores `PBFILE2\0`, plaintext length, plaintext SHA-256, salt and inner IV.
- Worker `/api/v1/payload` for `android-fulloption` with `payload_enc=pbfo2` wraps the container in **two** per-session AES-256-GCM layers:
  outer1 key = SHA-256(`pbfo2-outer1|token_sig_b64|hwid|KEY`), outer2 key = SHA-256(`pbfo2-outer2|token_sig_b64|hwid|KEY|nonce`).
  New APK (`PayloadVault.java`) decrypts outer2 -> outer1 -> inner -> XOR -> gunzip; verifies inner/response SHA-256.
- KV keys:
  - `payload:android-fulloption:pbfo2` = `dist/bg.pbf` (42,450 B, SHA-256 `ea724fcd5e62ce68ca4f39af7944581a7c3db4e50f73640a348a95b360ff58a9`)
  - R2 `payloads/android-fulloption/latest.pbf` same bytes (read-back verified)
  - old `payload:android-fulloption:latest` (`dist/bg.js`) kept unchanged for legacy APKs (server returns pbfo1 when client does not request pbfo2).
- PBStealthLite bumped to v1.1.6 (versionCode 9) and requests `payload_enc=pbfo2`.

## 2026-01-02 (2) - match iframe findPb + live guard pin (v1.1.6)

- `findPb` (3 copies) reordered to prefer `w.__pbMatchFrame.win()` before `w.__pb` / `w.frames` (live site match iframe realm).
- Guard default pin updated to `slotCore-BVw779Ig.js` / SHA-256 `dfc4d6edf7a8c212a1adaf2c46dc10efff55ca55fa95b698b72b6ee9d18e971e` (policy auto-fetch unchanged).
- Rebuilt `dist/bg.js` 158,242 B SHA-256 `2ab589132c36d348588163fa2ec420324897f15b4d17dfb01af5b5409c80a77c`; `dist/bg.pbf` 42,471 B SHA-256 `c67220daa76cc349355d49c6788b043d31a612cafc03e172476fabc2fa3d894a`.
- Uploaded KV `payload:android-fulloption:pbfo2` + R2 `payloads/android-fulloption/latest.pbf`; legacy KV `payload:android-fulloption:latest` + R2 `latest.js` updated for old APKs.
