// Packs the PBStealthLite android-fulloption WebExtension payload.
// Obfuscates background.js -> dist/bg.js (stored in KV payload:android-fulloption:latest;
// the server encrypts it per-session as pbfo1 for the Android client).
import { createHash } from "node:crypto";
import { execFileSync } from "node:child_process";
import { existsSync, mkdirSync, readFileSync, statSync, writeFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import vm from "node:vm";

const root = join(dirname(fileURLToPath(import.meta.url)), "..");
const dist = join(root, "dist");
const cache = join(root, "build", "ext-obf");
mkdirSync(dist, { recursive: true });
mkdirSync(cache, { recursive: true });

const OBF_ARGS = ["--compact", "true", "--identifier-names-generator", "hexadecimal", "--rename-globals", "true", "--string-array", "false"];
const OBF_SIG = createHash("sha256").update(OBF_ARGS.join("|")).digest("hex").slice(0, 12);

function ensureObf(name) {
  const src = join(root, "src-readable", name);
  const out = join(cache, name);
  const sigPath = out + ".sig";
  const stale = !existsSync(out) || !existsSync(sigPath) || readFileSync(sigPath, "utf8") !== OBF_SIG || statSync(out).mtimeMs < statSync(src).mtimeMs;
  if (stale) {
    const exe = process.platform === "win32" ? "npx.cmd" : "npx";
    execFileSync(exe, ["--yes", "javascript-obfuscator", src, "--output", out, ...OBF_ARGS], { stdio: "inherit", shell: process.platform === "win32" });
    writeFileSync(sigPath, OBF_SIG);
  }
  const code = readFileSync(out, "utf8");
  new vm.Script(code);
  return Buffer.from(code, "utf8");
}

const bg = ensureObf("background.js");
const content = ensureObf("content.js");
writeFileSync(join(dist, "bg.js"), bg);
writeFileSync(join(dist, "content.js"), content);
writeFileSync(join(dist, "manifest.json"), readFileSync(join(root, "src-readable", "manifest.json")));
const sha = (b) => createHash("sha256").update(b).digest("hex");
console.log(`background.js -> dist/bg.js ${bg.length}B sha256 ${sha(bg)}`);
console.log(`content.js ${content.length}B sha256 ${sha(content)}`);
