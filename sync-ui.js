// Sync admin.html / get.html into the worker's ADMIN_HTML / GET_HTML constants.
// Usage: node sync-ui.js       (from the discoard folder)
// Then deploy:  cd license-server/live-download && npx wrangler deploy
const fs = require('fs');
const path = require('path');

const root = __dirname;
const workerPath = path.join(root, 'license-server', 'live-download', 'worker.js');
const uiFiles = [
  { name: 'ADMIN_HTML', html: path.join(root, 'admin.html') },
  { name: 'GET_HTML', html: path.join(root, 'get.html') },
  { name: 'RESELLER_HTML', html: path.join(root, 'reseller.html') },
];

let src = fs.readFileSync(workerPath, 'utf8');

function literalEnd(text, from) {
  // from points at the opening quote of a JSON-style string literal
  if (text[from] !== '"') throw new Error('expected string literal at ' + from);
  let i = from + 1, escaped = false;
  for (; i < text.length; i++) {
    const c = text[i];
    if (escaped) { escaped = false; continue; }
    if (c === '\\') { escaped = true; continue; }
    if (c === '"') return i;
  }
  throw new Error('unterminated string literal');
}

for (const ui of uiFiles) {
  const html = fs.readFileSync(ui.html, 'utf8');
  const literal = JSON.stringify(html);
  const marker = 'var ' + ui.name + ' = ';
  const at = src.indexOf(marker);
  if (at >= 0) {
    const end = literalEnd(src, at + marker.length);
    if (src[end + 1] !== ';') throw new Error(ui.name + ': expected ; after literal');
    src = src.slice(0, at) + marker + literal + ';' + src.slice(end + 2);
  } else {
    // insert right after ADMIN_HTML
    const adminMarker = 'var ADMIN_HTML = ';
    const adminAt = src.indexOf(adminMarker);
    if (adminAt < 0) throw new Error('ADMIN_HTML not found');
    const adminEnd = literalEnd(src, adminAt + adminMarker.length);
    if (src[adminEnd + 1] !== ';') throw new Error('ADMIN_HTML: expected ; after literal');
    src = src.slice(0, adminEnd + 2) + '\nvar ' + ui.name + ' = ' + literal + ';' + src.slice(adminEnd + 2);
  }
  console.log('synced', ui.name, 'from', path.relative(root, ui.html));
}

fs.writeFileSync(workerPath, src);
console.log('worker.js updated:', workerPath);
