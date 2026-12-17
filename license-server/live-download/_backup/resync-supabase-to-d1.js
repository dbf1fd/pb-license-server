// Resync D1 from Supabase (pb schema) — makes D1 an up-to-date mirror after outage.
// Usage: node _backup/resync-supabase-to-d1.js
const fs = require('node:fs');
const { execSync } = require('node:child_process');
const path = require('node:path');
const tmp = process.env.TEMP + '/opencode';
const url = fs.readFileSync(tmp + '/supa_url.txt', 'utf8').trim();
const key = fs.readFileSync(tmp + '/supa_service_key.txt', 'utf8').trim();
const root = path.resolve(__dirname, '..');
async function rpc(q) {
  const res = await fetch(url + '/rest/v1/rpc/pb_exec', { method: 'POST', headers: { 'Content-Type': 'application/json', apikey: key, Authorization: 'Bearer ' + key }, body: JSON.stringify({ q }) });
  const txt = await res.text();
  if (!res.ok) throw new Error(res.status + ' ' + txt.slice(0, 300));
  return JSON.parse(txt);
}
function lit(v) {
  if (v === null || v === undefined) return 'NULL';
  if (typeof v === 'number') return Number.isFinite(v) ? String(v) : 'NULL';
  if (typeof v === 'boolean') return v ? '1' : '0';
  return "'" + String(v).replace(/'/g, "''") + "'";
}
function insertSql(table, rows) {
  if (!rows.length) return '';
  const cols = [...new Set(rows.flatMap(r => Object.keys(r)))];
  return rows.map(r => 'INSERT OR REPLACE INTO ' + table + ' (' + cols.join(',') + ') VALUES (' + cols.map(c => lit(r[c])).join(',') + ');').join('\n') + '\n';
}
const PK = { keys: 'key_code', releases: 'version', bundles: 'name', game_downloads: 'game', download_links: 'id', bot_panel: 'id', bot_panels: 'id', bot_texts: 'key', bot_settings: 'key', orders: 'order_code', hwid_requests: 'id', banned_ips: 'id', audit_logs: 'id' };
const FULL_REPLACE = ['keys','releases','game_downloads','download_links','bot_panel','bot_panels','bot_texts','bot_settings','orders','hwid_requests','banned_ips'];
(async () => {
  const parts = [];
  const report = {};
  for (const t of Object.keys(PK)) {
    const rows = await rpc('SELECT * FROM pb.' + t);
    if (t === 'bundles') {
      // skip large unchanged bundle bodies
      report[t] = (rows || []).length + ' (skipped body sync)';
      continue;
    }
    if (FULL_REPLACE.includes(t)) parts.push('DELETE FROM ' + t + ';\n');
    parts.push(insertSql(t, rows || []));
    report[t] = (rows || []).length;
  }
  const sql = parts.join('');
  const outFile = path.join(__dirname, '_resync-d1.sql');
  fs.writeFileSync(outFile, sql);
  console.log('sql bytes:', sql.length, JSON.stringify(report));
  const out = execSync('npx wrangler d1 execute pb-licenses --remote --file="' + outFile + '"', { cwd: root, encoding: 'utf8', env: { ...process.env, WRANGLER_HIDE_BANNER: 'true' } });
  console.log(out.split('\n').slice(-10).join('\n'));
})().catch(e => { console.error('ERR', e.message); process.exit(1); });
