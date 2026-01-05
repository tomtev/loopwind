import chalk from 'chalk';
import fs from 'fs/promises';
import path from 'path';
import { fileURLToPath } from 'url';
import { CWD } from '../lib/constants.js';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

/**
 * Get the loopwind sub-agent markdown content
 * Uses AGENTS.md as the base and adds YAML frontmatter for Claude Code
 */
async function getAgentMarkdown(): Promise<string> {
  // Read AGENTS.md from the package
  const agentsPath = path.join(__dirname, '..', 'default-templates', 'AGENTS.md');
  const agentsContent = await fs.readFile(agentsPath, 'utf-8');

  // Add YAML frontmatter for Claude Code sub-agent
  const frontmatter = `---
name: loopwind
description: MUST BE USED when working with .loopwind/ templates or loopwind CLI. Use PROACTIVELY when user mentions .loopwind/, template rendering, OG images, social cards, or animated videos.
tools: Read, Write, Edit, Bash, Glob, Grep
---

`;

  return frontmatter + agentsContent;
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
    await fs.writeFile(agentPath, await getAgentMarkdown(), 'utf-8');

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
  await fs.writeFile(agentPath, await getAgentMarkdown(), 'utf-8');
}
