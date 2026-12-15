// Prompt users paste into their local AI agent (Claude Code, Codex, …).
// Used by the homepage hero and the Getting Started page.
export const agentPrompt = `Set up loopwind (https://loopwind.dev) in this project — a fast CLI for generating images and looping videos from React + Tailwind CSS templates.

1. Install the CLI (requires Node.js 18+):
   curl -fsSL https://loopwind.dev/install.sh | bash
2. Install the loopwind agent skill:
   npx skills add https://github.com/tomtev/loopwind -y
3. Read https://loopwind.dev/llm.txt for the full docs.
4. Run \`loopwind init\` in this project.

Then ask me what image or video I want to create, build the template in loopwind/templates/, and render it (output goes to loopwind/out/) with \`loopwind render\`.`;

// Prompt for /mcp: the agent connects itself to the loopwind MCP server.
export const mcpPrompt = `Connect yourself to loopwind (https://loopwind.dev/mcp), an MCP server that makes images and videos from templates and gives back links to share.

1. Add the remote MCP server https://loopwind.dev/platform/mcp (Streamable HTTP, OAuth sign-in) with your own command or config, for example:
   - Claude Code: claude mcp add --transport http loopwind https://loopwind.dev/platform/mcp
   - Codex: codex mcp add loopwind --url https://loopwind.dev/platform/mcp
   - Gemini CLI: gemini mcp add --transport http loopwind https://loopwind.dev/platform/mcp
   - Cursor: add "loopwind": { "url": "https://loopwind.dev/platform/mcp" } under mcpServers in ~/.cursor/mcp.json
2. Tell me how to sign in (a browser window opens: I sign in with GitHub, name my team and click Allow) and whether you need a restart to see the new tools.
3. When the loopwind tools work, ask me what image or video I want. Find a template with search_templates, render it, and give me the link.`;
