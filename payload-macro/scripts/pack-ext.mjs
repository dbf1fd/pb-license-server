// Packs the WebExtension payload for PBStealthGecko-marcro (ASSIST-only build).
// Obfuscated background.js is AES-256-GCM encrypted into dist/bg.dat; content.js is
// copied obfuscated to dist/content.js. Same vault keys as AssetVault.java.
import { createHash, createCipheriv, randomBytes } from "node:crypto";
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

const OBF_ARGS = [
  "--compact", "true",
  "--identifier-names-generator", "hexadecimal",
  "--rename-globals", "true",
  "--string-array", "false",
];
const OBF_SIG = createHash("sha256").update(OBF_ARGS.join("|")).digest("hex").slice(0, 12);

function ensureObf(name) {
  const src = join(root, "src-readable", name);
  const out = join(cache, name);
  const sigPath = out + ".sig";
  const stale = !existsSync(out) || !existsSync(sigPath) || readFileSync(sigPath, "utf8") !== OBF_SIG
    || statSync(out).mtimeMs < statSync(src).mtimeMs;
  if (stale) {
    const exe = process.platform === "win32" ? "npx.cmd" : "npx";
    execFileSync(exe, ["--yes", "javascript-obfuscator", src, "--output", out, ...OBF_ARGS], {
      stdio: "inherit",
      shell: process.platform === "win32",
    });
    writeFileSync(sigPath, OBF_SIG);
  }
  const code = readFileSync(out, "utf8");
  new vm.Script(code);
  return Buffer.from(code, "utf8");
}

const bg = ensureObf("background.js");
const content = ensureObf("content.js");

// Keep in sync with AssetVault.java.
const CERT = "c35128116f2cfb553c5006c507ffd1ac010194e2df01b1dd4694017bfa8062eb";
const SALT = "yorur-pbgecko-vault-2026";
const AAD = "pbgecko:bg:v1";
const MAGIC = Buffer.from("PBVAULT1", "ascii");
const key = createHash("sha256").update(CERT + ":" + SALT, "utf8").digest();
const iv = randomBytes(12);
const cipher = createCipheriv("aes-256-gcm", key, iv);
cipher.setAAD(Buffer.from(AAD, "utf8"));
const ct = Buffer.concat([cipher.update(bg), cipher.final()]);
const tag = cipher.getAuthTag();
const packed = Buffer.concat([MAGIC, iv, ct, tag]);

writeFileSync(join(dist, "bg.dat"), packed);
writeFileSync(join(dist, "content.js"), content);

const sha = (b) => createHash("sha256").update(b).digest("hex");
console.log(`background.js ${bg.length}B -> dist/bg.dat ${packed.length}B (AES-256-GCM), plain sha256 ${sha(bg)}`);
console.log(`content.js ${content.length}B sha256 ${sha(content)}`);
