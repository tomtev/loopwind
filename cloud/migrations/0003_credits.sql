-- Usage credits instead of render counts (like OpenSEO): the Base plan includes $10 of usage per billing
-- cycle; top-ups never expire. Amounts are integer micro-dollars (1 USD = 1,000,000).
ALTER TABLE teams ADD COLUMN included_micros INTEGER NOT NULL DEFAULT 0;
ALTER TABLE teams ADD COLUMN topup_micros INTEGER NOT NULL DEFAULT 0;
-- One free trial grant per person, on the first team they create.
ALTER TABLE users ADD COLUMN trial_granted_at INTEGER;
-- What each render cost (null = cached or self-hosted).
ALTER TABLE renders ADD COLUMN cost_micros INTEGER;

-- Every credit movement except per-render spending (that's on renders): trial, plan grants, top-ups.
-- `ref` (a Stripe invoice or checkout session id) makes webhook retries harmless.
CREATE TABLE credit_grants (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  team_id TEXT NOT NULL REFERENCES teams(id),
  kind TEXT NOT NULL CHECK (kind IN ('trial', 'plan', 'topup', 'adjustment')),
  amount_micros INTEGER NOT NULL,
  ref TEXT UNIQUE,
  created_at INTEGER NOT NULL
);
CREATE INDEX credit_grants_team ON credit_grants(team_id, created_at DESC);

UPDATE teams SET plan = 'free' WHERE plan NOT IN ('free', 'base');
