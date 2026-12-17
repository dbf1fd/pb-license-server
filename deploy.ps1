# One-command deploy: sync admin.html / get.html into worker.js, then deploy.
# Usage (from anywhere):  powershell -File deploy.ps1
$ErrorActionPreference = "Stop"
$root = $PSScriptRoot
node "$root\sync-ui.js"
Set-Location "$root\license-server\live-download"
npx wrangler deploy
