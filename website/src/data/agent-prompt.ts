// Prompt users paste into their local AI agent (Claude Code, Codex, Cursor, …).
// Used by the homepage hero and the Getting Started page.
export const agentPrompt = `Set up loopwind (https://loopwind.dev) in this project — a fast CLI for generating images and looping videos from React + Tailwind CSS templates.

1. Install the CLI (requires Node.js 18+):
   curl -fsSL https://loopwind.dev/install.sh | bash
2. Install the loopwind agent skill:
   npx skills add https://github.com/tomtev/loopwind -y
3. Read https://loopwind.dev/llm.txt for the full docs.
4. Run \`loopwind init\` in this project.

Then ask me what image or video I want to create, build the template in loopwind/templates/, and render it (output goes to loopwind/out/) with \`loopwind render\`.`;
