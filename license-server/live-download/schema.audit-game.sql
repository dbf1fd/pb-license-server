-- Which game/program each audit event came from (activate/heartbeat/guard-report).
-- Apply with:  npx wrangler d1 execute pb-licenses --remote --file=schema.audit-game.sql
ALTER TABLE audit_logs ADD COLUMN game TEXT NOT NULL DEFAULT '';
