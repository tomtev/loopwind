/**
 * Whoami command - show current user and organization
 */

import chalk from 'chalk';
import { isAuthenticated, loadCredentials } from '../lib/auth.js';
import { API_BASE_URL } from '../lib/api.js';

export async function whoamiCommand(): Promise<void> {
  if (!(await isAuthenticated())) {
    console.log(chalk.yellow('\nNot logged in.'));
    console.log(chalk.dim('Run `loopwind login` to authenticate.\n'));
    return;
  }

  const creds = await loadCredentials();
  if (!creds) {
    console.log(chalk.red('\nCredentials corrupted. Please run `loopwind login` again.\n'));
    return;
  }

  console.log();
  console.log(chalk.white('Organization:'), chalk.cyan(creds.organization.name));
  console.log(chalk.white('Slug:        '), chalk.cyan(creds.organization.slug));

  if (creds.expiresAt) {
    const expiry = new Date(creds.expiresAt);
    const now = new Date();
    const daysLeft = Math.ceil((expiry.getTime() - now.getTime()) / (1000 * 60 * 60 * 24));
    console.log(chalk.white('Session:     '), chalk.dim(`expires in ${daysLeft} day${daysLeft !== 1 ? 's' : ''}`));
  }

  console.log(chalk.white('API:         '), chalk.dim(API_BASE_URL));
  console.log();
}
