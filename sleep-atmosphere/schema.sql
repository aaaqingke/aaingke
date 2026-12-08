CREATE TABLE IF NOT EXISTS visits (
  session_id TEXT PRIMARY KEY,
  started_at TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ','now')),
  duration_seconds INTEGER NOT NULL DEFAULT 0,
  clicked INTEGER NOT NULL DEFAULT 0 CHECK (clicked IN (0, 1)),
  updated_at TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ','now'))
);

CREATE INDEX IF NOT EXISTS idx_visits_started_at ON visits(started_at);
