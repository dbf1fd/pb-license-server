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
  - AIM (`aim_config` → `applyAimConfig`), ESP frames (`poll_config` → `applyPollConfig`, `frame` reports) and TURBO fields in `ctrl_config` (`turboOn`, `aimFireOn`, `turboReload`, `turboSwitch`, `noRecoil`, `noSpread`, `reloadPct/swapPct/recoilPct/spreadPct`) are enabled again (2026-12-27, PBStealthIOS parity for the Android client). `payload:ios_macro:latest` was NOT rebuilt/uploaded.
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

- 2026-12-27 02:xx (guard auto wired: payload itself fetches `/api/v1/guard-policy` at start / each page_ready /
  on guard mismatch, monotonic `seq`, patches a newly rotated guard in place when the bytes match the
  policy sha; manifest adds the worker origin to permissions):
  `dist/bg.dat` 106,404 B, SHA-256 `D5DD58A5BFF364227300B9B35E210B4BD4D6288402E7AF6296BB0B8A0377471E`
  (plain background.js 106,368 B, sha256 `614978731d5d6a84fc4da832e28fdfc5aae0756dbb77ff4313b20dc5119c76d4`)
- 2026-12-27 01:xx (guard pin = live `slotCore-Dfz5RCQz.js` / `bee1a400…9143`; guard-shaped requests that do not
  match the active policy report `guard_unverified`):
  `dist/bg.dat` 104,748 B, SHA-256 `02364E8E959E7D8131F312471F9567B817FE4626ECBBA1488101663E88E1EC69`
- previous (2026-12-27 00:xx, AIM/ESP/TURBO re-enabled): `dist/bg.dat` 104,637 B, SHA-256
  `9781E44C99E78CFF9F81B51B37ABEC952EF8CB31DB4400E76AE1F72BE8BAD816`
- previous (ASSIST-only, 2026-12-26): `dist/bg.dat` SHA-256 `496A56BBF95D6BA23E0E370713561EBD4432D4C3EFAB236CD62FDCFE1E012D91`

## Guard rename / update

- Live guard rotated again on 2026-12-25 after `slotCore-CugpYYeR.js`:
  `slotCore-BR0xPf0R.js` (sha `af9999de...60ee9`, policy seq `1798162975891`).
  The deployed `android_macro` payload follows the signed policy file, so no
  payload rebuild was needed for this rotation; `GUARD_FILE = slotCore-CugpYYeR.js`
  is fallback only — update it on the next payload rebuild.
- Resolver: `node ..\..\PB-old-checkpoint1\scripts\pb\guard-resolve.mjs --policy https://pb-license-server.l41nzxgen1c3.workers.dev/api/v1/guard-policy` (finds guard by `pb.attest` markers, no filename prefix).
- Full runbook: `C:\Users\YoruDekD\Documents\PB-old-checkpoint1\docs\GUARD_UPDATE_2026-12-25.md`.

## Native config contract

`guard_policy` keys consumed: `file`, `sha256`, `shield_mode`, `shield_ops`, `guard_gate`, `platform`.

`ctrl_config` keys consumed: `enabled`, `fireOn`, `fireOnce`, `fireSwap`, `fireGun`, `fireGunDelayMs`,
`scopeOn`, `scopeOnce`, `scopeOff`, `triggerOn`, `trigger`,
`noRecoilOn`, `noRecoilOnce`, `nrMs1`, `nrMs2`, `nrMs3`,
`turboOn`, `aimFireOn`, `turboReload`, `turboSwitch`, `noRecoil`, `noSpread`,
`reloadPct`, `swapPct`, `recoilPct`, `spreadPct`, `block`.
Reports back: `ctrl` (`onceDone`, `nrOnceDone`, `gameFire`, …).

`aim_config` keys consumed: `enabled`, `active`, `smooth`, `fovDegMode`, `fovDeg`, `fovPx`, `bone`, `block`, `visibleOnly`, `predictMs`, `track`, `hideLock`.

`poll_config` keys consumed: `enabled`, `esp`, `bones`, `maxDist` → frames reported as `frame` with `data = probeMain()` (`{ok,w,h,me,players[]}`).
