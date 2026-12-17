-- HWID reset requests: customer asks via Discord, admin approves/denies in the support channel or dashboard.
-- Apply with:  npx wrangler d1 execute pb-licenses --remote --file=schema.hwid-requests.sql
CREATE TABLE IF NOT EXISTS hwid_requests (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  key_code TEXT NOT NULL,
  discord_id TEXT NOT NULL DEFAULT '',
  discord_username TEXT NOT NULL DEFAULT '',
  guild_id TEXT NOT NULL DEFAULT '',
  channel_id TEXT NOT NULL DEFAULT '',
  request_channel_id TEXT NOT NULL DEFAULT '',
  request_message_id TEXT NOT NULL DEFAULT '',
  old_hwid TEXT NOT NULL DEFAULT '',
  status TEXT NOT NULL DEFAULT 'pending',
  reason TEXT NOT NULL DEFAULT '',
  decided_by TEXT NOT NULL DEFAULT '',
  decided_by_name TEXT NOT NULL DEFAULT '',
  created_at INTEGER NOT NULL,
  decided_at INTEGER
);
CREATE INDEX IF NOT EXISTS idx_hwid_requests_status ON hwid_requests(status, created_at);
CREATE INDEX IF NOT EXISTS idx_hwid_requests_key ON hwid_requests(key_code);
