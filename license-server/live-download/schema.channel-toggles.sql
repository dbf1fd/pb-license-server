ALTER TABLE pb.orders ADD COLUMN IF NOT EXISTS pay_method text NOT NULL DEFAULT '';
INSERT INTO pb.bot_settings (key, value, updated_at) VALUES ('pay_discord_enabled','1',0),('pay_bank_enabled','1',0),('pay_wallet_enabled','1',0),('pay_voucher_enabled','0',0) ON CONFLICT (key) DO NOTHING;
