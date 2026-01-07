-- Loopwind Platform Initial Schema
-- Run: wrangler d1 migrations apply loopwind

-- Organizations
CREATE TABLE organizations (
  id TEXT PRIMARY KEY,
  name TEXT NOT NULL,
  slug TEXT UNIQUE NOT NULL,
  created_at TEXT DEFAULT CURRENT_TIMESTAMP
);

CREATE INDEX idx_organizations_slug ON organizations(slug);

-- Users
CREATE TABLE users (
  id TEXT PRIMARY KEY,
  github_id INTEGER UNIQUE NOT NULL,
  github_username TEXT NOT NULL,
  email TEXT,
  created_at TEXT DEFAULT CURRENT_TIMESTAMP
);

CREATE INDEX idx_users_github_id ON users(github_id);

-- Organization memberships
CREATE TABLE org_members (
  org_id TEXT NOT NULL REFERENCES organizations(id) ON DELETE CASCADE,
  user_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  role TEXT NOT NULL DEFAULT 'member',
  PRIMARY KEY (org_id, user_id)
);

CREATE INDEX idx_org_members_user ON org_members(user_id);

-- API Keys
CREATE TABLE api_keys (
  id TEXT PRIMARY KEY,
  org_id TEXT NOT NULL REFERENCES organizations(id) ON DELETE CASCADE,
  name TEXT NOT NULL,
  key_hash TEXT UNIQUE NOT NULL,
  last_used_at TEXT,
  created_at TEXT DEFAULT CURRENT_TIMESTAMP
);

CREATE INDEX idx_api_keys_org ON api_keys(org_id);
CREATE INDEX idx_api_keys_hash ON api_keys(key_hash);

-- Templates
CREATE TABLE templates (
  id TEXT PRIMARY KEY,
  org_id TEXT NOT NULL REFERENCES organizations(id) ON DELETE CASCADE,
  name TEXT NOT NULL,
  version INTEGER DEFAULT 1,
  bundle_path TEXT NOT NULL,
  meta TEXT, -- JSON: description, schema, defaults
  created_at TEXT DEFAULT CURRENT_TIMESTAMP,
  updated_at TEXT DEFAULT CURRENT_TIMESTAMP,
  UNIQUE(org_id, name)
);

CREATE INDEX idx_templates_org ON templates(org_id);

-- Render Tokens (short URLs for templates)
CREATE TABLE render_tokens (
  id TEXT PRIMARY KEY,
  template_id TEXT NOT NULL REFERENCES templates(id) ON DELETE CASCADE,
  token TEXT UNIQUE NOT NULL,
  name TEXT, -- Optional friendly name
  config TEXT, -- JSON: defaultProps, dimensions, format
  allowed_hosts TEXT, -- JSON array of allowed referrer hosts
  created_at TEXT DEFAULT CURRENT_TIMESTAMP
);

CREATE INDEX idx_render_tokens_token ON render_tokens(token);
CREATE INDEX idx_render_tokens_template ON render_tokens(template_id);

-- Device codes for CLI OAuth flow
CREATE TABLE device_codes (
  id TEXT PRIMARY KEY,
  device_code TEXT UNIQUE NOT NULL,
  user_code TEXT UNIQUE NOT NULL,
  user_id TEXT REFERENCES users(id),
  org_id TEXT REFERENCES organizations(id),
  status TEXT DEFAULT 'pending', -- pending, authorized, expired
  expires_at TEXT NOT NULL,
  created_at TEXT DEFAULT CURRENT_TIMESTAMP
);

CREATE INDEX idx_device_codes_device ON device_codes(device_code);
CREATE INDEX idx_device_codes_user ON device_codes(user_code);
