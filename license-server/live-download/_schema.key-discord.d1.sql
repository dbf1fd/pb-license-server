ALTER TABLE keys ADD COLUMN discord_id TEXT NOT NULL DEFAULT '';
CREATE INDEX IF NOT EXISTS idx_keys_discord_id ON keys(discord_id);