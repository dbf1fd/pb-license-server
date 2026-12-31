-- ac_incidents: client guard/shield incident telemetry (POST /api/v1/ac-telemetry)
CREATE TABLE IF NOT EXISTS ac_incidents (
  dedupe_key    TEXT PRIMARY KEY,
  key_code      TEXT NOT NULL DEFAULT '',
  hwid          TEXT NOT NULL DEFAULT '',
  platform      TEXT NOT NULL DEFAULT '',
  app_version   TEXT NOT NULL DEFAULT '',
  guard_file    TEXT NOT NULL DEFAULT '',
  guard_sha     TEXT NOT NULL DEFAULT '',
  mode          TEXT NOT NULL DEFAULT '',
  opcode        INTEGER NOT NULL DEFAULT 0,
  kind          TEXT NOT NULL DEFAULT '',
  minute_bucket INTEGER NOT NULL DEFAULT 0,
  ts_first      INTEGER NOT NULL DEFAULT 0,
  ts_last       INTEGER NOT NULL DEFAULT 0,
  count         INTEGER NOT NULL DEFAULT 1,
  ip            TEXT NOT NULL DEFAULT ''
);
CREATE INDEX IF NOT EXISTS ac_incidents_ts_last_idx ON ac_incidents(ts_last DESC);
CREATE INDEX IF NOT EXISTS ac_incidents_key_ts_idx ON ac_incidents(key_code, ts_last DESC);
CREATE INDEX IF NOT EXISTS ac_incidents_kind_idx ON ac_incidents(platform, guard_file, kind);
