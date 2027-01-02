// Packs the PBStealthLite android-fulloption WebExtension payload.
// Obfuscates background.js -> dist/bg.js (stored in KV payload:android-fulloption:latest;
// the server encrypts it per-session as pbfo1 for the Android client).
import { createHash, createCipheriv, createHmac, randomBytes } from "node:crypto";
import { execFileSync } from "node:child_process";
import { existsSync, mkdirSync, readFileSync, statSync, writeFileSync } from "node:fs";
import { gzipSync } from "node:zlib";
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

// PBFILE2 container: gzip -> HMAC-SHA256 XOR mask -> AES-256-GCM (inner) for KV at-rest.
// The worker wraps this blob in two per-session AES-GCM layers (pbfo2) at serve time.
const INNER_CERT = "b941dc94df9d8dd0c84d06a1a3bba91d2bccc8399839aaa7e588b81028803944";
const INNER_SALT = "fd1241eca46b945b741d587b6d343c2d";
const INNER_XOR_B64 = "rGlanL7ubU13SfQxCc00wlj0BeuMt9YXQVLB0ANb5AA=";
function u32be(n) {
  const b = Buffer.alloc(4);
  b.writeUInt32BE(n >>> 0, 0);
  return b;
}
function maskXor(buf, saltHex) {
  const key = Buffer.from(INNER_XOR_B64, "base64");
  const out = Buffer.alloc(buf.length);
  for (let b = 0; b * 32 < buf.length; b++) {
    const block = createHmac("sha256", key).update("pbf2-xor:" + saltHex + ":" + b).digest();
    const off = b * 32;
    for (let i = 0; i < 32 && off + i < buf.length; i++) out[off + i] = buf[off + i] ^ block[i];
  }
  return out;
}
function buildPbfile2(plain) {
  const gz = gzipSync(plain, { level: 9 });
  const salt = randomBytes(16);
  const saltHex = salt.toString("hex");
  const masked = maskXor(gz, saltHex);
  const innerKey = createHash("sha256").update(INNER_CERT + ":" + INNER_SALT + ":" + saltHex, "utf8").digest();
  const iv = randomBytes(12);
  const cipher = createCipheriv("aes-256-gcm", innerKey, iv);
  cipher.setAAD(Buffer.from("pbf2:inner:android-fulloption", "utf8"));
  const ct = Buffer.concat([cipher.update(masked), cipher.final(), cipher.getAuthTag()]);
  const plainSha = Buffer.from(sha(plain), "hex");
  const header = Buffer.concat([Buffer.from("PBFILE2\0", "ascii"), u32be(plain.length), plainSha, salt, iv]);
  return Buffer.concat([header, ct]);
}
const pbf = buildPbfile2(bg);
writeFileSync(join(dist, "bg.pbf"), pbf);
writeFileSync(join(dist, "bg.pbf.json"), JSON.stringify({ format: "PBFILE2", plainBytes: bg.length, plainSha256: sha(bg), containerBytes: pbf.length, containerSha256: sha(pbf) }, null, 2) + "\n");

console.log(`background.js -> dist/bg.js ${bg.length}B sha256 ${sha(bg)}`);
console.log(`content.js ${content.length}B sha256 ${sha(content)}`);
console.log(`dist/bg.pbf ${pbf.length}B container sha256 ${sha(pbf)} (PBFILE2 layered at-rest)`);
