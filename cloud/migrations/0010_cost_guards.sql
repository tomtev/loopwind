-- Failed and cancelled renders are charged for the render time they used; their rows stay out of the render history.
ALTER TABLE renders ADD COLUMN failed INTEGER NOT NULL DEFAULT 0;
-- Renders sent with their own files (render --cloud) run as jobs too; the files wait in R2 at job-files/<id>.json.
ALTER TABLE jobs ADD COLUMN inline INTEGER NOT NULL DEFAULT 0;
-- Expired device sign-ins are deleted on every new one: without an index that read the whole table.
CREATE INDEX cli_logins_expires ON cli_logins(expires_at);
