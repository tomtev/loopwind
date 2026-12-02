-- Render jobs: queued in a Cloudflare Queue, progress written by the consumer, cancellable.
CREATE TABLE jobs (
  id TEXT PRIMARY KEY,
  team_id TEXT NOT NULL REFERENCES teams(id),
  project_id TEXT NOT NULL,
  template TEXT NOT NULL,
  props TEXT NOT NULL DEFAULT '{}',
  format TEXT,
  source TEXT NOT NULL,
  created_by TEXT,
  status TEXT NOT NULL DEFAULT 'queued', -- queued | running | done | failed | cancelled
  cancel_requested INTEGER NOT NULL DEFAULT 0,
  stage TEXT,
  done INTEGER,
  total INTEGER,
  render_key TEXT,
  bytes INTEGER,
  render_ms INTEGER,
  cost_micros INTEGER,
  cached INTEGER NOT NULL DEFAULT 0,
  error TEXT,
  log TEXT,
  created_at INTEGER NOT NULL,
  started_at INTEGER,
  updated_at INTEGER NOT NULL,
  finished_at INTEGER
);
CREATE INDEX jobs_team_created ON jobs(team_id, created_at DESC);
CREATE INDEX jobs_team_status ON jobs(team_id, status);
