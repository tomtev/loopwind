/**
 * Unpublish command - remove template from Loopwind Platform
 */

import chalk from 'chalk';
import ora from 'ora';
import readline from 'readline';
import { isAuthenticated } from '../lib/auth.js';
import { deleteTemplate } from '../lib/api.js';

async function confirm(question: string): Promise<boolean> {
  const rl = readline.createInterface({
    input: process.stdin,
    output: process.stdout,
  });

  return new Promise((resolve) => {
    rl.question(question, (answer) => {
      rl.close();
      resolve(answer.toLowerCase() === 'y' || answer.toLowerCase() === 'yes');
    });
  });
}

export async function unpublishCommand(templateName: string): Promise<void> {
  // Check authentication
  if (!(await isAuthenticated())) {
    console.log(chalk.red('\nNot logged in.'));
    console.log(chalk.dim('Run `loopwind login` to authenticate.\n'));
    process.exit(1);
  }

  if (!templateName) {
    console.log(chalk.red('\nTemplate name required.'));
    console.log(chalk.dim('Usage: loopwind unpublish <template-name>\n'));
    process.exit(1);
  }

  console.log();
  console.log(chalk.yellow(`This will delete ${chalk.bold(templateName)} and all its render tokens.`));
  console.log(chalk.yellow('Existing URLs will stop working.'));
  console.log();

  const confirmed = await confirm(chalk.red('Are you sure? [y/N] '));

  if (!confirmed) {
    console.log(chalk.dim('\nCancelled.\n'));
    return;
  }

  const spinner = ora(`Deleting ${templateName}...`).start();

  try {
    await deleteTemplate(templateName);
    spinner.succeed(chalk.green(`Deleted ${chalk.bold(templateName)}`));
    console.log();
  } catch (error) {
    spinner.fail(chalk.red('Failed to delete template'));
    console.error(chalk.red(`\nError: ${(error as Error).message}\n`));
    process.exit(1);
  }
}
