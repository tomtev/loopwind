-- `loopwind login`: personal CLI tokens (one per device) that work across all of a person's teams.
-- Only a SHA-256 of each token is stored; the token itself is handed to the CLI once.
CREATE TABLE cli_tokens (
  id TEXT PRIMARY KEY,
  user_id TEXT NOT NULL REFERENCES users(id),
  token_hash TEXT NOT NULL UNIQUE,
  name TEXT NOT NULL,
  created_at INTEGER NOT NULL,
  last_used_at INTEGER,
  revoked_at INTEGER
);
CREATE INDEX cli_tokens_user ON cli_tokens(user_id);

-- Device sign-in (like `gh auth login`): the CLI shows user_code, the person approves it in the
-- browser, the CLI polls with device_code (only its hash is stored) and gets a token once.
CREATE TABLE cli_logins (
  device_hash TEXT PRIMARY KEY,
  user_code TEXT NOT NULL UNIQUE,
  name TEXT NOT NULL,
  created_at INTEGER NOT NULL,
  expires_at INTEGER NOT NULL,
  user_id TEXT REFERENCES users(id),
  denied INTEGER NOT NULL DEFAULT 0
);
