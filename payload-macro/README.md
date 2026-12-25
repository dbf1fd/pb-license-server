# payload-macro — PBStealthGecko-marcro ASSIST payload

Remote, encrypted WebExtension payload for the ASSIST-only Android client `PBStealthGecko-marcro`.

## Contents

- `src-readable/background.js` — source of truth for:
  - guard intercept + `patchGuardSource` (default guard pin `slotCore-CugpYYeR.js`; intercept follows the signed policy file name, any `^[A-Za-z0-9_-]+\.js# payload-macro — PBStealthGecko-marcro ASSIST payload

Remote, encrypted WebExtension payload for the ASSIST-only Android client `PBStealthGecko-marcro`.

## Contents

- `src-readable/background.js` — source of truth for:
  , prefix-agnostic)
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

- `dist/bg.dat` with prefix-agnostic guard policy intercept: SHA-256 `496A56BBF95D6BA23E0E370713561EBD4432D4C3EFAB236CD62FDCFE1E012D91`
  (plain background.js obfuscated sha256 `7d5274c453e532094f4b20c10bf85c8d0f48d8110154b9de0da3d0ae7ef8df8e`, 90,257 bytes packed)

## Guard rename / update

- Live guard rotated again on 2026-12-25 after `slotCore-CugpYYeR.js`:
  `slotCore-BR0xPf0R.js` (sha `af9999de...60ee9`, policy seq `1798162975891`).
  The deployed `android_macro` payload follows the signed policy file, so no
  payload rebuild was needed for this rotation; `GUARD_FILE = slotCore-CugpYYeR.js`
  is fallback only — update it on the next payload rebuild.
- Resolver: `node ..\..\PB-old-checkpoint1\scripts\pb\guard-resolve.mjs --policy https://pb-license-server.l41nzxgen1c3.workers.dev/api/v1/guard-policy` (finds guard by `pb.attest` markers, no filename prefix).
- Full runbook: `C:\Users\YoruDekD\Documents\PB-old-checkpoint1\docs\GUARD_UPDATE_2026-12-25.md`.

## Native config contract

`ctrl_config` keys consumed: `enabled`, `fireOn`, `fireOnce`, `fireSwap`, `fireGun`, `fireGunDelayMs`,
`scopeOn`, `scopeOnce`, `scopeOff`, `triggerOn`, `trigger`,
`noRecoilOn`, `noRecoilOnce`, `nrMs1`, `nrMs2`, `nrMs3`.
Reports back: `ctrl` with `onceDone` (FIRE/Q-SCOPE one-shot) and `nrOnceDone` (NORECOIL one-shot).
