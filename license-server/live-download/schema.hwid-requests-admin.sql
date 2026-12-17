-- Split HWID request cards: customer ticket channel vs staff approval channel.
-- Apply with:  npx wrangler d1 execute pb-licenses --remote --file=schema.hwid-requests-admin.sql
ALTER TABLE hwid_requests ADD COLUMN admin_channel_id TEXT DEFAULT '';
ALTER TABLE hwid_requests ADD COLUMN admin_message_id TEXT DEFAULT '';
