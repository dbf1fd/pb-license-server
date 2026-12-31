// Build modular ui-src/* into admin.html, reseller.html, get.html and sync into worker.js.
// Usage: node sync-ui.js [--check] [--no-worker]
// Then deploy: cd license-server/live-download && npx wrangler deploy
'use strict';

const fs = require('fs');
const path = require('path');

const root = __dirname;
const args = new Set(process.argv.slice(2));
const CHECK_ONLY = args.has('--check');
const SKIP_WORKER = args.has('--no-worker');

const workerPath = path.join(root, 'license-server', 'live-download', 'worker.js');
const uiRoot = path.join(root, 'ui-src');

function minifyCss(css) {
  return css
    .replace(/\/\*[\s\S]*?\*\//g, '')
    .replace(/\r?\n\s*/g, ' ')
    .replace(/\s*([{}:;,>~+])\s*/g, '$1')
    .replace(/;}/g, '}')
    .replace(/\s{2,}/g, ' ')
    .trim();
}

function minifySvg(svg) {
  return svg
    .replace(/<!--[\s\S]*?-->/g, '')
    .replace(/>\s+</g, '><')
    .replace(/\s{2,}/g, ' ')
    .trim();
}

function readUtf8(rel) {
  return fs.readFileSync(path.join(root, rel), 'utf8');
}

function buildTarget(cfg) {
  const tplPath = path.join(uiRoot, cfg.template);
  if (!fs.existsSync(tplPath)) {
    // Fallback to existing root HTML if target hasn't been modularized yet
    return { html: readUtf8(cfg.out), fromSrc: false };
  }
  let html = fs.readFileSync(tplPath, 'utf8');
  const cssBundle = cfg.css.map((f) => fs.readFileSync(path.join(uiRoot, f), 'utf8')).join('\n');
  const jsBundle = cfg.js.map((f) => fs.readFileSync(path.join(uiRoot, f), 'utf8')).join('\n\n');
  const svgSprite = cfg.svg ? minifySvg(fs.readFileSync(path.join(uiRoot, cfg.svg), 'utf8')) : '';

  // Syntax-check assembled JS before writing
  try {
    new Function(jsBundle);
  } catch (err) {
    throw new Error(`JS syntax error in ${cfg.out}: ${err.message}`);
  }

  html = html
    .replace('<!--__STYLE__-->', '<style>' + minifyCss(cssBundle) + '</style>')
    .replace('<!--__SVG_SPRITE__-->', svgSprite)
    .replace('<!--__SCRIPT__-->', '<script>\n' + jsBundle + '\n</script>');

  return { html, fromSrc: true };
}

const TARGETS = [
  {
    varName: 'ADMIN_HTML',
    out: 'admin.html',
    template: 'admin/index.html',
    svg: 'shared/icons.svg',
    css: ['shared/tokens.css', 'shared/components.css', 'admin/admin.css'],
    js: [
      'shared/runtime.js',
      'admin/js/state.js',
      'admin/js/download-links.js',
      'admin/js/view-dash.js',
      'admin/js/view-live.js',
      'admin/js/view-analytics.js',
      'admin/js/view-keys.js',
      'admin/js/view-orders.js',
      'admin/js/view-hwid.js',
      'admin/js/view-board.js',
      'admin/js/view-resellers.js',
      'admin/js/view-downloads.js',
      'admin/js/view-iosmacro.js',
      'admin/js/view-announcements.js',
      'admin/js/view-app.js',
      'admin/js/view-discord.js',
      'admin/js/view-hvh.js',
      'admin/js/view-system.js',
      'admin/js/shell.js',
    ],
  },
  {
    varName: 'RESELLER_HTML',
    out: 'reseller.html',
    template: 'reseller/index.html',
    svg: 'shared/icons.svg',
    css: ['shared/tokens.css', 'shared/components.css', 'reseller/reseller.css'],
    js: ['shared/runtime.js', 'reseller/reseller.js'],
  },
  {
    varName: 'GET_HTML',
    out: 'get.html',
    template: 'get/index.html',
    svg: 'shared/icons.svg',
    css: ['shared/tokens.css', 'shared/components.css', 'shared/portal.css', 'get/get.css'],
    js: ['shared/runtime.js', 'shared/portal-auth.js', 'get/get.js'],
  },
  {
    varName: 'HVH_HTML',
    out: 'hvh.html',
    template: 'hvh/index.html',
    svg: 'shared/icons.svg',
    css: ['shared/tokens.css', 'shared/components.css', 'hvh/hvh.css'],
    js: ['shared/runtime.js', 'hvh/hvh.js'],
  },
  {
    varName: 'RESET_HTML',
    out: 'reset.html',
    template: 'reset/index.html',
    svg: 'shared/icons.svg',
    css: ['shared/tokens.css', 'shared/components.css', 'shared/portal.css', 'reset/reset.css'],
    js: ['shared/portal-auth.js', 'reset/reset.js'],
  },
  {
    varName: 'SHOP_HTML',
    out: 'shop.html',
    template: 'shop/index.html',
    svg: 'shared/icons.svg',
    css: ['shared/tokens.css', 'shared/components.css', 'shared/portal.css', 'shop/shop.css'],
    js: ['shared/portal-auth.js', 'shop/shop.js'],
  },
  {
    varName: 'LINK_HTML',
    out: 'link.html',
    template: 'link/index.html',
    svg: 'shared/icons.svg',
    css: ['shared/tokens.css', 'shared/components.css', 'shared/portal.css', 'link/link.css'],
    js: ['shared/portal-auth.js', 'link/link.js'],
  },
  {
    varName: 'KEY_HTML',
    out: 'key.html',
    template: 'key/index.html',
    svg: 'shared/icons.svg',
    css: ['shared/tokens.css', 'shared/components.css', 'shared/portal.css', 'key/key.css'],
    js: ['shared/portal-auth.js', 'key/key.js'],
  },
];

function literalEnd(text, from) {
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

const built = [];
for (const cfg of TARGETS) {
  const res = buildTarget(cfg);
  built.push({ cfg, ...res });
  if (!CHECK_ONLY && res.fromSrc) {
    fs.writeFileSync(path.join(root, cfg.out), res.html, 'utf8');
  }
  const kb = (Buffer.byteLength(res.html, 'utf8') / 1024).toFixed(1);
  console.log(`${res.fromSrc ? 'built' : 'kept '} ${cfg.out.padEnd(14)} ${kb.padStart(6)} KB  (${cfg.varName})`);
}

if (!SKIP_WORKER && fs.existsSync(workerPath)) {
  let src = fs.readFileSync(workerPath, 'utf8');
  for (const item of built) {
    const literal = JSON.stringify(item.html);
    const marker = 'var ' + item.cfg.varName + ' = ';
    const at = src.indexOf(marker);
    if (at >= 0) {
      const end = literalEnd(src, at + marker.length);
      if (src[end + 1] !== ';') throw new Error(item.cfg.varName + ': expected ; after literal');
      src = src.slice(0, at) + marker + literal + ';' + src.slice(end + 2);
    } else {
      const adminMarker = 'var ADMIN_HTML = ';
      const adminAt = src.indexOf(adminMarker);
      if (adminAt < 0) throw new Error('ADMIN_HTML not found');
      const adminEnd = literalEnd(src, adminAt + adminMarker.length);
      if (src[adminEnd + 1] !== ';') throw new Error('ADMIN_HTML: expected ; after literal');
      src = src.slice(0, adminEnd + 2) + '\nvar ' + item.cfg.varName + ' = ' + literal + ';' + src.slice(adminEnd + 2);
    }
  }
  if (!CHECK_ONLY) {
    fs.writeFileSync(workerPath, src, 'utf8');
  }
  const wkb = (Buffer.byteLength(src, 'utf8') / 1024).toFixed(1);
  console.log(`${CHECK_ONLY ? 'checked' : 'updated'} worker.js     ${wkb.padStart(6)} KB`);
}
