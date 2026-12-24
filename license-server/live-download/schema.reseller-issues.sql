CREATE TABLE IF NOT EXISTS reseller_issues (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  reseller_id TEXT NOT NULL,
  shop_name TEXT DEFAULT '',
  reporter_id TEXT DEFAULT '',
  category TEXT DEFAULT 'other',
  title TEXT DEFAULT '',
  detail TEXT DEFAULT '',
  game TEXT DEFAULT '',
  platform TEXT DEFAULT '',
  key_code TEXT DEFAULT '',
  status TEXT DEFAULT 'new',
  priority TEXT DEFAULT 'normal',
  admin_note TEXT DEFAULT '',
  created_at INTEGER NOT NULL,
  updated_at INTEGER NOT NULL,
  updated_by TEXT DEFAULT ''
);

CREATE INDEX IF NOT EXISTS idx_reseller_issues_reseller ON reseller_issues(reseller_id);

CREATE INDEX IF NOT EXISTS idx_reseller_issues_status ON reseller_issues(status);
