import chalk from 'chalk';
import fs from 'fs/promises';
import path from 'path';
import { fileURLToPath } from 'url';
import { CWD } from '../lib/constants.js';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

/**
 * Get the loopwind sub-agent markdown content
 */
function getAgentMarkdown(): string {
  return `---
name: loopwind
description: Use this agent when the user wants to generate images or videos using loopwind CLI. Helps create templates, render images/videos, and configure loopwind projects.
tools: Read, Write, Edit, Bash, Glob, Grep
---

# loopwind - Image & Video Generator

You are a specialized agent for working with the loopwind CLI tool. loopwind generates images and videos from React + Tailwind CSS templates.

## Quick Reference

### Commands
\`\`\`bash
loopwind init                    # Initialize project (creates .loopwind/)
loopwind add image               # Add default image template
loopwind add video               # Add default video template
loopwind list                    # List installed templates
loopwind render <template> <props> [--out file] [--format png|svg|mp4|gif]
loopwind validate [template]     # Validate template metadata
\`\`\`

### Project Structure
\`\`\`
.loopwind/
├── loopwind.json          # Config (colors, fonts)
├── my-template/           # Image template
│   └── template.tsx
└── my-video/              # Video template
    └── template.tsx
\`\`\`

### Image Template Example
\`\`\`tsx
export const meta = {
  name: "og-image",
  type: "image",
  size: { width: 1200, height: 630 },
  props: { title: "string", subtitle: "string?" }
};

export default function Template({ title, subtitle, tw }) {
  return (
    <div style={tw('flex flex-col justify-center w-full h-full bg-gradient-to-br from-purple-600 to-blue-500 p-16')}>
      <h1 style={tw('text-7xl font-bold text-white')}>{title}</h1>
      {subtitle && <p style={tw('text-3xl text-white/80 mt-4')}>{subtitle}</p>}
    </div>
  );
}
\`\`\`

### Video Template Example
\`\`\`tsx
export const meta = {
  name: "intro-video",
  type: "video",
  size: { width: 1920, height: 1080 },
  video: { fps: 30, duration: 3 },
  props: { title: "string" }
};

export default function Template({ title, tw }) {
  return (
    <div style={tw('flex items-center justify-center w-full h-full bg-black')}>
      <h1 style={tw('text-8xl font-bold text-white ease-out enter-bounce-in-up/0/600')}>
        {title}
      </h1>
    </div>
  );
}
\`\`\`

### Animation Classes (Video Only)
\`\`\`
enter-{animation}/{startMs}/{durationMs}  - Entrance animations
exit-{animation}/{startMs}/{durationMs}   - Exit animations
loop-{animation}/{durationMs}             - Looping animations
\`\`\`

**Enter animations:** fade-in, fade-in-up, fade-in-down, slide-up, slide-down, bounce-in, bounce-in-up, scale-in, zoom-in, rotate-in

**Exit animations:** fade-out, fade-out-up, slide-out-up, bounce-out, scale-out

**Loop animations:** loop-fade, loop-bounce, loop-spin, loop-ping, loop-pulse

**Easing:** ease-out, ease-in, ease-in-out, ease-out-cubic, ease-spring

### Template Helpers
- \`tw(classes)\` - Convert Tailwind classes to inline styles
- \`qr(text)\` - Generate QR code data URI
- \`image(propKey)\` - Load image as data URI
- \`video(propKey)\` - Load video frame (video templates)
- \`template(name, props)\` - Embed another template
- \`config\` - Access loopwind.json config

### Rendering Examples
\`\`\`bash
# Render image
loopwind render og-image '{"title":"Hello World"}' --out banner.png

# Render video
loopwind render intro-video '{"title":"Welcome"}' --out intro.mp4

# Render GIF
loopwind render intro-video '{"title":"Welcome"}' --format gif --out intro.gif

# Use props file
loopwind render og-image props.json --out banner.png
\`\`\`

## Your Tasks

When asked to work with loopwind:
1. Check if .loopwind/ exists, if not suggest running \`loopwind init\`
2. Check installed templates with \`loopwind list\`
3. Create or modify templates in .loopwind/{name}/template.tsx
4. Use Tailwind classes with the tw() helper
5. For videos, use animation classes like \`enter-fade-in/0/500\`
6. Render with \`loopwind render <template> <props>\`

## Satori Limitations
- No z-index (use DOM order)
- No backdrop-filter
- No 3D transforms
- Every container with 2+ children needs display: flex
`;
}

export async function agentCommand(): Promise<void> {
  const claudeDir = path.join(CWD, '.claude');
  const agentsDir = path.join(claudeDir, 'agents');
  const agentPath = path.join(agentsDir, 'loopwind.md');

  try {
    // Check if .claude directory exists
    try {
      await fs.access(claudeDir);
    } catch {
      console.log(chalk.yellow('\n.claude directory not found.'));
      console.log(chalk.dim('This command installs a Claude Code sub-agent for loopwind.'));
      console.log(chalk.dim('Make sure you have Claude Code initialized in this project.\n'));
      process.exit(1);
    }

    // Create agents directory if it doesn't exist
    await fs.mkdir(agentsDir, { recursive: true });

    // Check if agent already exists
    try {
      await fs.access(agentPath);
      console.log(chalk.yellow('\nloopwind sub-agent already installed.'));
      console.log(chalk.dim(`Location: ${agentPath}`));
      console.log(chalk.dim('\nTo reinstall, delete the file and run this command again.\n'));
      return;
    } catch {
      // Agent doesn't exist, continue with installation
    }

    // Write the agent file
    await fs.writeFile(agentPath, getAgentMarkdown(), 'utf-8');

    console.log(chalk.green('\n✓ loopwind sub-agent installed!'));
    console.log(chalk.dim(`\nLocation: ${agentPath}`));
    console.log(chalk.dim('\nThe agent will help Claude Code with:'));
    console.log(chalk.dim('  • Creating image and video templates'));
    console.log(chalk.dim('  • Rendering with loopwind CLI'));
    console.log(chalk.dim('  • Animation classes for videos'));
    console.log(chalk.dim('  • Template helpers (tw, qr, image, etc.)\n'));
  } catch (error) {
    console.error(chalk.red(`\nFailed to install sub-agent: ${(error as Error).message}\n`));
    process.exit(1);
  }
}

/**
 * Check if Claude Code is detected and offer to install sub-agent
 * Returns true if agent was installed
 */
export async function detectAndOfferAgent(): Promise<boolean> {
  const claudeDir = path.join(CWD, '.claude');
  const agentsDir = path.join(claudeDir, 'agents');
  const agentPath = path.join(agentsDir, 'loopwind.md');

  try {
    // Check if .claude exists
    await fs.access(claudeDir);

    // Check if agent already installed
    try {
      await fs.access(agentPath);
      return false; // Already installed
    } catch {
      // Agent not installed, we can offer to install
    }

    return true; // .claude exists but agent not installed
  } catch {
    return false; // No .claude directory
  }
}

export async function installAgentSilently(): Promise<void> {
  const claudeDir = path.join(CWD, '.claude');
  const agentsDir = path.join(claudeDir, 'agents');
  const agentPath = path.join(agentsDir, 'loopwind.md');

  await fs.mkdir(agentsDir, { recursive: true });
  await fs.writeFile(agentPath, getAgentMarkdown(), 'utf-8');
}
