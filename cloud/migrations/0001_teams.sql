-- Teams own templates (stored in R2) and API keys.
CREATE TABLE teams (
  id TEXT PRIMARY KEY,
  name TEXT NOT NULL,
  created_at INTEGER NOT NULL
);

-- Only a SHA-256 of each key is stored; the key itself is shown once at creation.
CREATE TABLE api_keys (
  id TEXT PRIMARY KEY,
  team_id TEXT NOT NULL REFERENCES teams(id),
  key_hash TEXT NOT NULL UNIQUE,
  prefix TEXT NOT NULL,
  name TEXT,
  created_at INTEGER NOT NULL,
  last_used_at INTEGER,
  revoked_at INTEGER
);
CREATE INDEX api_keys_team ON api_keys(team_id);

-- One row per render request (cached = served from R2 without a container).
CREATE TABLE renders (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  team_id TEXT NOT NULL REFERENCES teams(id),
  render_key TEXT NOT NULL,
  template TEXT NOT NULL,
  format TEXT NOT NULL,
  bytes INTEGER,
  render_ms INTEGER,
  cached INTEGER NOT NULL DEFAULT 0,
  created_at INTEGER NOT NULL
);
CREATE INDEX renders_team_created ON renders(team_id, created_at DESC);
