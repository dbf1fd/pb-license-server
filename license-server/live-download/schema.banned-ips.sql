-- IP ban list: block activate/heartbeat from banned IPs.
-- Apply with:  npx wrangler d1 execute pb-licenses --remote --file=schema.banned-ips.sql
CREATE TABLE IF NOT EXISTS banned_ips (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  ip TEXT NOT NULL UNIQUE,
  reason TEXT NOT NULL DEFAULT '',
  created_at INTEGER NOT NULL,
  created_by TEXT NOT NULL DEFAULT '',
  expires_at INTEGER
);
CREATE INDEX IF NOT EXISTS idx_banned_ips_ip ON banned_ips(ip);
