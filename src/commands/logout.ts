/**
 * Logout command - clear stored credentials
 */

import chalk from 'chalk';
import { clearCredentials, isAuthenticated, loadCredentials } from '../lib/auth.js';

export async function logoutCommand(): Promise<void> {
  if (!(await isAuthenticated())) {
    console.log(chalk.yellow('\nNot currently logged in.\n'));
    return;
  }

  const creds = await loadCredentials();
  await clearCredentials();

  console.log(chalk.green(`\nLogged out from ${chalk.bold(creds?.organization.name)}\n`));
}
