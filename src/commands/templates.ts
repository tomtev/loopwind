/**
 * Templates command - list published templates
 */

import chalk from 'chalk';
import ora from 'ora';
import { isAuthenticated } from '../lib/auth.js';
import { listTemplates, API_BASE_URL } from '../lib/api.js';

export async function templatesCommand(): Promise<void> {
  // Check authentication
  if (!(await isAuthenticated())) {
    console.log(chalk.yellow('\nNot logged in.'));
    console.log(chalk.dim('Run `loopwind login` to authenticate.\n'));
    process.exit(1);
  }

  const spinner = ora('Fetching templates...').start();

  try {
    const templates = await listTemplates();

    if (templates.length === 0) {
      spinner.succeed(chalk.dim('No templates published yet.'));
      console.log();
      console.log(chalk.dim('Publish a template with: loopwind publish <template>'));
      console.log();
      return;
    }

    spinner.succeed(`Found ${templates.length} template${templates.length !== 1 ? 's' : ''}`);
    console.log();

    // Display templates in a table-like format
    for (const template of templates) {
      const updated = new Date(template.updated_at);
      const timeAgo = getTimeAgo(updated);

      console.log(chalk.white.bold(`  ${template.name}`));
      console.log(chalk.dim(`    Version: ${template.version} • Updated ${timeAgo}`));
    }

    console.log();
    console.log(chalk.dim('View details: loopwind templates <name>'));
    console.log();

  } catch (error) {
    spinner.fail(chalk.red('Failed to fetch templates'));
    console.error(chalk.red(`\nError: ${(error as Error).message}\n`));
    process.exit(1);
  }
}

function getTimeAgo(date: Date): string {
  const now = new Date();
  const diffMs = now.getTime() - date.getTime();
  const diffMins = Math.floor(diffMs / 60000);
  const diffHours = Math.floor(diffMs / 3600000);
  const diffDays = Math.floor(diffMs / 86400000);

  if (diffMins < 1) return 'just now';
  if (diffMins < 60) return `${diffMins}m ago`;
  if (diffHours < 24) return `${diffHours}h ago`;
  if (diffDays < 30) return `${diffDays}d ago`;
  return date.toLocaleDateString();
}
