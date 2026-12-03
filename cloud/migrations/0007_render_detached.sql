-- Renders of a template that was later deleted. They stay in the team's history, but a new
-- template with the same name starts with a clean history and preview.
ALTER TABLE renders ADD COLUMN detached INTEGER NOT NULL DEFAULT 0;
