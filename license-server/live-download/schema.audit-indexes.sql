-- Indexes for audit_logs read-heavy queries (fixes D1 free-tier rows-read blowups).
-- Apply: npx wrangler d1 execute pb-licenses --remote --file=schema.audit-indexes.sql
CREATE INDEX IF NOT EXISTS idx_audit_logs_key_id ON audit_logs(key_code, id);
CREATE INDEX IF NOT EXISTS idx_audit_logs_action_ts ON audit_logs(action, ts);
CREATE INDEX IF NOT EXISTS idx_audit_logs_ts ON audit_logs(ts);
