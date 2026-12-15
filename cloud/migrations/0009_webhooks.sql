-- Render webhooks: a job can name a URL that gets the finished job POSTed to it (src/lib/webhooks.ts).
ALTER TABLE jobs ADD COLUMN webhook_url TEXT;
ALTER TABLE jobs ADD COLUMN webhook_status TEXT; -- pending | delivered | failed
ALTER TABLE jobs ADD COLUMN webhook_attempts INTEGER NOT NULL DEFAULT 0;
ALTER TABLE jobs ADD COLUMN webhook_error TEXT;
-- The team's signing secret (whsec_…, Standard Webhooks format), made on first use.
ALTER TABLE teams ADD COLUMN webhook_secret TEXT;
