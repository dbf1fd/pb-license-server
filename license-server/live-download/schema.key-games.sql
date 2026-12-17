-- Multi-game licensing: one key can be bound to several games (comma list) or all of them ('*').
-- Existing keys keep working: games NULL falls back to the legacy `game` column.
-- Apply with:  npx wrangler d1 execute pb-licenses --remote --file=schema.key-games.sql
ALTER TABLE keys ADD COLUMN games TEXT;
