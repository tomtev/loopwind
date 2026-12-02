-- Render jobs remember whether the output should be optimized with Cloudflare Images.
ALTER TABLE jobs ADD COLUMN optimize INTEGER NOT NULL DEFAULT 0;
