-- People sign in (GitHub, or dev login locally), belong to teams, and teams own projects.

CREATE TABLE users (
  id TEXT PRIMARY KEY,
  email TEXT NOT NULL UNIQUE,
  name TEXT,
  avatar_url TEXT,
  github_id TEXT UNIQUE,
  created_at INTEGER NOT NULL
);

-- Only a SHA-256 of the session cookie is stored.
CREATE TABLE sessions (
  id_hash TEXT PRIMARY KEY,
  user_id TEXT NOT NULL REFERENCES users(id),
  expires_at INTEGER NOT NULL,
  created_at INTEGER NOT NULL
);
CREATE INDEX sessions_user ON sessions(user_id);

CREATE TABLE team_members (
  team_id TEXT NOT NULL REFERENCES teams(id),
  user_id TEXT NOT NULL REFERENCES users(id),
  role TEXT NOT NULL CHECK (role IN ('owner', 'admin', 'member')),
  created_at INTEGER NOT NULL,
  PRIMARY KEY (team_id, user_id)
);
CREATE INDEX team_members_user ON team_members(user_id);

-- Invite links: the token is shown once, only its hash is stored.
CREATE TABLE invites (
  id TEXT PRIMARY KEY,
  team_id TEXT NOT NULL REFERENCES teams(id),
  email TEXT,
  role TEXT NOT NULL CHECK (role IN ('admin', 'member')),
  token_hash TEXT NOT NULL UNIQUE,
  invited_by TEXT REFERENCES users(id),
  created_at INTEGER NOT NULL,
  expires_at INTEGER NOT NULL,
  accepted_at INTEGER,
  revoked_at INTEGER
);
CREATE INDEX invites_team ON invites(team_id);

-- A project is one loopwind folder (templates that can import each other).
-- Its files live in R2 at projects/{id}/project.json.
CREATE TABLE projects (
  id TEXT PRIMARY KEY,
  team_id TEXT NOT NULL REFERENCES teams(id),
  slug TEXT NOT NULL,
  name TEXT NOT NULL,
  created_at INTEGER NOT NULL,
  UNIQUE (team_id, slug)
);

ALTER TABLE teams ADD COLUMN slug TEXT;
ALTER TABLE teams ADD COLUMN plan TEXT NOT NULL DEFAULT 'free';
ALTER TABLE teams ADD COLUMN stripe_customer_id TEXT;
ALTER TABLE teams ADD COLUMN stripe_subscription_id TEXT;
ALTER TABLE teams ADD COLUMN subscription_status TEXT;
ALTER TABLE teams ADD COLUMN current_period_end INTEGER;

UPDATE teams SET slug = lower(replace(trim(name), ' ', '-')) || '-' || substr(id, 1, 4) WHERE slug IS NULL;
CREATE UNIQUE INDEX teams_slug ON teams(slug);
CREATE INDEX teams_stripe_customer ON teams(stripe_customer_id);

ALTER TABLE api_keys ADD COLUMN created_by TEXT;
ALTER TABLE renders ADD COLUMN project_id TEXT;
ALTER TABLE renders ADD COLUMN source TEXT;
CREATE INDEX renders_project_created ON renders(project_id, created_at DESC);

-- Every existing team gets a "default" project holding its templates (scripts/migrate-bundles.sh moves the files).
INSERT INTO projects (id, team_id, slug, name, created_at)
  SELECT lower(hex(randomblob(16))), id, 'default', 'Default', created_at FROM teams;
UPDATE renders SET project_id = (SELECT p.id FROM projects p WHERE p.team_id = renders.team_id AND p.slug = 'default');
