# PB-LICENSE — Obsidian Studio Design System (v2 · 60fps)

> Unified design system shared across `/admin`, `/reseller`, `/get` (`/shop/:id`), and `admin-app`.
> Source of truth: `ui-src/shared/tokens.css`, `ui-src/shared/components.css`, `ui-src/shared/icons.svg`, `ui-src/shared/runtime.js`.

## 1. Core Principles

1. **60fps Compositor-First** — Zero `backdrop-filter` on scrolling/persistent surfaces; animate only `transform` and `opacity`; progress/chart bars use `scaleX` / `scaleY`.
2. **Constant O(visible) DOM** — Large tables (`#keysBody`, `#keysList`) use `UI.createVirtualTable()`; icons use a single `<svg id="iconSprite"><symbol>` sheet (`<use href="#i-..."/>`); calendar sparklines use 1 SVG `<path>` per day.
3. **Zero Blocking Dialogs** — Never use native `prompt()` / `confirm()` / `alert()` or full-screen blocking spinners; use `UI.modal`, `UI.drawer`, and optimistic row patching.
4. **One Unified Palette** — Obsidian charcoal dark mode (`#0c0d10` / `#111318` / `#14171e`) + clean light mode (`body[data-mode="light"]`), cobalt accent `#3b82f6`, crisp 1px hairlines.

## 2. Build & Sync Workflow

```powershell
cd serverlicens+discoard
node sync-ui.js --check   # syntax-check JS modules & bundle sizes without writing
node sync-ui.js           # build admin.html, reseller.html, get.html & sync into worker.js
powershell -File deploy.ps1  # build + deploy to Cloudflare Workers
```
