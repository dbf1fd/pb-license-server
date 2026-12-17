ALTER TABLE orders ADD COLUMN pay_method TEXT NOT NULL DEFAULT '';
INSERT OR IGNORE INTO bot_settings (key, value, updated_at) VALUES ('pay_discord_enabled','1',0),('pay_bank_enabled','1',0),('pay_wallet_enabled','1',0),('pay_voucher_enabled','0',0);
