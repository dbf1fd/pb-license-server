CREATE TABLE IF NOT EXISTS bot_settings (
  key TEXT PRIMARY KEY,
  value TEXT NOT NULL DEFAULT '',
  updated_at INTEGER NOT NULL DEFAULT 0
);
CREATE TABLE IF NOT EXISTS orders (
  order_code TEXT PRIMARY KEY,
  discord_id TEXT NOT NULL DEFAULT '',
  discord_username TEXT NOT NULL DEFAULT '',
  channel_id TEXT NOT NULL DEFAULT '',
  type TEXT NOT NULL DEFAULT 'new',
  plan TEXT NOT NULL DEFAULT '',
  price INTEGER NOT NULL DEFAULT 0,
  game TEXT NOT NULL DEFAULT 'shootingpoint',
  games TEXT NOT NULL DEFAULT '',
  status TEXT NOT NULL DEFAULT 'pending',
  key_code TEXT NOT NULL DEFAULT '',
  slip_ref TEXT NOT NULL DEFAULT '',
  slip_amount REAL,
  slip_detail TEXT NOT NULL DEFAULT '',
  note TEXT NOT NULL DEFAULT '',
  created_at INTEGER NOT NULL,
  paid_at INTEGER,
  decided_by TEXT NOT NULL DEFAULT ''
);
CREATE INDEX IF NOT EXISTS idx_orders_discord ON orders(discord_id);
CREATE INDEX IF NOT EXISTS idx_orders_status_created ON orders(status, created_at DESC);
CREATE INDEX IF NOT EXISTS idx_orders_slip_ref ON orders(slip_ref);
INSERT OR IGNORE INTO bot_settings (key, value, updated_at) VALUES
 ('pay_enabled','1',0),
 ('pay_bank','ธนาคารกรุงไทย',0),
 ('pay_account','6622270333',0),
 ('pay_account_name','',0),
 ('pay_note','',0),
 ('pay_expire_minutes','30',0),
 ('order_category_id','',0);
