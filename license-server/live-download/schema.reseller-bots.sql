CREATE TABLE IF NOT EXISTS reseller_bots (
  app_id TEXT PRIMARY KEY,
  reseller_id TEXT NOT NULL DEFAULT '',
  shop_name TEXT DEFAULT '',
  guild_id TEXT DEFAULT '',
  public_key TEXT DEFAULT '',
  bot_token TEXT DEFAULT '',
  promptpay_phone TEXT DEFAULT '',
  order_category_id TEXT DEFAULT '',
  enabled INTEGER NOT NULL DEFAULT 1,
  hide_parent INTEGER NOT NULL DEFAULT 1,
  note TEXT DEFAULT '',
  created_at INTEGER NOT NULL,
  updated_at INTEGER NOT NULL
);
ALTER TABLE orders ADD COLUMN reseller_id TEXT DEFAULT '';
ALTER TABLE orders ADD COLUMN bot_app_id TEXT DEFAULT '';
