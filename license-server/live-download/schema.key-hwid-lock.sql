-- Per-key HWID locking. 1 = normal customer key (bound to first machine), 0 = test key (many machines/emulators).
-- Existing keys stay locked by default.
-- Apply with:  npx wrangler d1 execute pb-licenses --remote --file=schema.key-hwid-lock.sql
ALTER TABLE keys ADD COLUMN hwid_lock INTEGER NOT NULL DEFAULT 1;
