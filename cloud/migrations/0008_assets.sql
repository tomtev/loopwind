-- Images (and video clips) a team uploads to use as template props: stored once in R2 by content hash
-- (assets/<hash>.<ext>), listed per team here.
CREATE TABLE assets (
  team_id TEXT NOT NULL,
  hash TEXT NOT NULL,
  ext TEXT NOT NULL,
  name TEXT NOT NULL,
  bytes INTEGER NOT NULL,
  created_at INTEGER NOT NULL,
  PRIMARY KEY (team_id, hash)
);
CREATE INDEX assets_team_created ON assets (team_id, created_at DESC);
