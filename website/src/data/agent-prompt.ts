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

// Shared by the homepage and the app-specific connection guide.
export const mcpServer = 'https://loopwind.dev/platform/mcp';
export const resumePrompt = 'Check my Loopwind connection with list_teams and list_projects, then help me make my first image or video.';
export const mcpPrompt = `Help me connect this app to Loopwind Cloud so I can make images and short videos. Handle the setup for me wherever possible. Give me only the next step I need to take, then wait for me. Keep it brief.

1. Check whether Loopwind is already available. If it is, go straight to verification. Otherwise use the remote MCP server ${mcpServer} (Streamable HTTP, OAuth). Reuse a matching connection. Don't overwrite another server or change unrelated settings.

2. Use only the instructions for this app. If you cannot configure it yourself, walk me through the relevant steps at https://loopwind.dev/mcp. Ask which app I'm using only if you can't tell.
- Codex CLI: codex mcp add loopwind --url ${mcpServer} then, if needed, codex mcp login loopwind
- Claude Code: claude mcp add --transport http loopwind ${mcpServer} then guide me to /mcp to authenticate.
- Gemini CLI: gemini mcp add --transport http loopwind ${mcpServer} then /mcp auth loopwind
- Cursor or VS Code: use the install button at https://loopwind.dev/mcp#cursor or https://loopwind.dev/mcp#vscode and help me connect.
- Claude or ChatGPT: guide me through https://loopwind.dev/mcp#claude or https://loopwind.dev/mcp#chatgpt.

3. Start sign-in if needed. Tell me to sign in with GitHub in the browser, create a team if asked, check the app and selected teams, and click Allow if correct. Leave sign-in and approval to me. Never ask me to paste secrets into chat. If a restart or new chat is required, tell me exactly what to reopen and give me this message to paste: "${resumePrompt}"

4. Verify with Loopwind's list_teams. If multiple teams are available, ask which to use. Call list_projects for that team. Only confirm success after a successful response, even if the project list is empty. If blocked, explain the specific issue, guide me through one fix at a time and retry. Don't spend credits to test.

5. Confirm the team by name. Ask what I want to make, or continue with my existing request. Offer an example like a product launch video. Once I choose, use search_templates, get_template and use_template as needed, render my design, wait for any render job to finish and share the resulting link.`;
