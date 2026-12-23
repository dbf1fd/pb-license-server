# payload-macro — PBStealthGecko-marcro ASSIST payload

Remote, encrypted WebExtension payload for the ASSIST-only Android client `PBStealthGecko-marcro`.

## Contents

- `src-readable/background.js` — source of truth for:
  - guard intercept + `patchGuardSource` (default guard pin `pb-guard-hF8O43YM.js`)
  - `ctrl_config` / `ctrlStep` MAIN-world assist logic:
    - FIRE (PBStealth-style timed phases: fire 20 ms → `Digit3` → `Digit1/2` → `fireGunDelayMs` → repeat)
    - Q-SCOPE (AIM `button(2)` + FIRE macro, waits `switchTimer<=0` + delay for a fresh AIM edge, `scopeOff` pulse on release)
    - NORECOIL (page-timer `nrMs1`/`nrMs2`/`nrMs3` pulses on `button(0)`; single tap = one shot via ammo-drop detection)
    - TRIG (read-only crosshair/bone/raycast scan; fires `button(0)` only on clear target; blocked while FIRE macro active)
  - legacy AIM/TURBO code is dormant and disabled (`turboOn`/`aimFireOn` forced false, `aim_config`/`poll_config` ignored)
- `src-readable/content.js` — page-ready message source (no DOM/global writes)
- `src-readable/manifest.json` — reference manifest
- `scripts/pack-ext.mjs` — obfuscate (compact + hex identifiers + rename globals) + AES-256-GCM encrypt → `dist/bg.dat`, copy obfuscated `dist/content.js`
- `dist/bg.dat` — uploaded to license server KV `payload:android_macro:latest`

## Build & publish

```powershell
cd C:\Users\YoruDekD\Documents\discoard\payload-macro
node scripts\pack-ext.mjs

cd ..\license-server\live-download
npx wrangler deploy   # only if worker.js changed (platform android_macro is accepted)
npx wrangler kv key put "payload:android_macro:latest" --path ..\..\payload-macro\dist\bg.dat --binding EMERGENCY_KV --remote
```

Notes:
- Encryption uses the same CERT/SALT/AAD as `AssetVault.java` in `PBStealthGecko-marcro`; keep them in sync.
- Android client requests `POST /api/v1/payload` with `{"platform":"android_macro"}`; pro app `PBStealthGecko` keeps `android`.
- After uploading KV, force-stop/reopen the Android app so it fetches the new payload.
- Do not commit `build/` cache; `dist/bg.dat` is encrypted payload artifact.

## Latest verified payload

- `dist/bg.dat` from PBStealth-style FIRE timing update: SHA-256 `EF44019A4A5AD8D6B430956804D817AF32103E8C0AFB1871D3E8666F5D45D20F`
  (plain background.js obfuscated sha256 `2c93cbddecf989f69290eb7bbc26b2dc3118c944174227c1243c838944232e6c`, 90,233 bytes packed)

## Native config contract

`ctrl_config` keys consumed: `enabled`, `fireOn`, `fireOnce`, `fireSwap`, `fireGun`, `fireGunDelayMs`,
`scopeOn`, `scopeOnce`, `scopeOff`, `triggerOn`, `trigger`,
`noRecoilOn`, `noRecoilOnce`, `nrMs1`, `nrMs2`, `nrMs3`.
Reports back: `ctrl` with `onceDone` (FIRE/Q-SCOPE one-shot) and `nrOnceDone` (NORECOIL one-shot).
