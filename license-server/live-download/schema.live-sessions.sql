CREATE TABLE IF NOT EXISTS live_sessions (
  identity TEXT PRIMARY KEY,
  key_code TEXT DEFAULT '',
  hwid TEXT DEFAULT '',
  platform TEXT DEFAULT '',
  game TEXT DEFAULT '',
  client TEXT DEFAULT '',
  app_version TEXT DEFAULT '',
  ip TEXT DEFAULT '',
  action TEXT DEFAULT '',
  last_seen INTEGER NOT NULL DEFAULT 0
);
CREATE INDEX IF NOT EXISTS live_sessions_last_seen_idx ON live_sessions(last_seen);
