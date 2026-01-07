/**
 * Login command - authenticate with Loopwind Platform
 */

import chalk from 'chalk';
import ora from 'ora';
import { isAuthenticated, loadCredentials } from '../lib/auth.js';
import {
  startDeviceFlow,
  pollForToken,
  fetchAndSaveUserInfo,
  APP_BASE_URL,
} from '../lib/api.js';

export async function loginCommand(): Promise<void> {
  // Check if already logged in
  if (await isAuthenticated()) {
    const creds = await loadCredentials();
    console.log(chalk.yellow(`\nAlready logged in as ${chalk.bold(creds?.organization.name)}`));
    console.log(chalk.dim('Run `loopwind logout` to sign out first.\n'));
    return;
  }

  console.log(chalk.blue('\nLogging in to Loopwind...\n'));

  const spinner = ora('Starting authentication...').start();

  try {
    // Start device code flow
    const deviceFlow = await startDeviceFlow();
    spinner.stop();

    // Show user code and URL
    console.log(chalk.white('Please visit:'));
    console.log(chalk.cyan.bold(`  ${deviceFlow.verification_uri_complete}`));
    console.log();
    console.log(chalk.white('Or go to:'));
    console.log(chalk.cyan(`  ${deviceFlow.verification_uri}`));
    console.log(chalk.white('And enter code:'));
    console.log(chalk.cyan.bold(`  ${deviceFlow.user_code}`));
    console.log();

    // Try to open browser
    try {
      const open = (await import('open')).default;
      await open(deviceFlow.verification_uri_complete);
      console.log(chalk.dim('Browser opened automatically.'));
    } catch {
      // Browser open failed, user will manually navigate
    }

    console.log();
    spinner.start('Waiting for authorization...');

    // Poll for token
    const tokenResponse = await pollForToken(
      deviceFlow.device_code,
      deviceFlow.interval * 1000
    );

    spinner.text = 'Fetching user info...';

    // Save credentials
    const credentials = await fetchAndSaveUserInfo(tokenResponse.access_token);

    spinner.succeed(chalk.green('Logged in successfully!'));
    console.log();
    console.log(chalk.dim(`Organization: ${chalk.white(credentials.organization.name)}`));
    console.log(chalk.dim(`Slug: ${chalk.white(credentials.organization.slug)}`));
    console.log();
    console.log(chalk.dim('You can now publish templates with `loopwind publish`\n'));

  } catch (error) {
    spinner.fail(chalk.red('Login failed'));
    console.error(chalk.red(`\nError: ${(error as Error).message}\n`));
    process.exit(1);
  }
}
