import chalk from 'chalk';
import ora from 'ora';
import { configExists, createSampleConfig } from '../lib/config.js';

export async function initCommand(): Promise<void> {
  console.log(chalk.blue('\nInitializing dsgn config...\n'));

  const spinner = ora('Checking for existing config...').start();

  try {
    const exists = await configExists();

    if (exists) {
      spinner.warn(chalk.yellow('dsgn.json already exists'));
      console.log(chalk.dim('\nTo recreate, delete the file and run this command again.\n'));
      return;
    }

    spinner.text = 'Creating dsgn.json...';
    await createSampleConfig();

    spinner.succeed(chalk.green('Successfully created dsgn.json'));

    console.log(chalk.dim('\nYou can now customize your design tokens in dsgn.json'));
    console.log(chalk.dim('Templates will automatically use these colors and settings.\n'));
  } catch (error) {
    spinner.fail(chalk.red('Failed to create config'));
    console.error(chalk.red(`\nError: ${(error as Error).message}\n`));
    process.exit(1);
  }
}
