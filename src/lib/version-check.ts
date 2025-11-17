import fetch from 'node-fetch';
import fs from 'fs/promises';
import path from 'path';
import { fileURLToPath } from 'url';
import chalk from 'chalk';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

interface VersionCheckResult {
  currentVersion: string;
  latestVersion: string;
  isOutdated: boolean;
}

/**
 * Check if there's a newer version available on npm
 * This is done asynchronously and won't block the CLI
 */
export async function checkForUpdates(): Promise<VersionCheckResult | null> {
  try {
    // Get current version from package.json
    const packageJsonPath = path.join(__dirname, '../../package.json');
    const packageJson = JSON.parse(await fs.readFile(packageJsonPath, 'utf-8'));
    const currentVersion = packageJson.version;

    // Fetch latest version from npm registry (with timeout)
    const controller = new AbortController();
    const timeout = setTimeout(() => controller.abort(), 3000); // 3 second timeout

    const response = await fetch('https://registry.npmjs.org/dsgn/latest', {
      signal: controller.signal,
    });
    clearTimeout(timeout);

    if (!response.ok) {
      return null; // Silently fail if npm registry is down
    }

    const data = await response.json() as { version: string };
    const latestVersion = data.version;

    // Compare versions (simple semver comparison)
    const isOutdated = compareVersions(currentVersion, latestVersion) < 0;

    return {
      currentVersion,
      latestVersion,
      isOutdated,
    };
  } catch (error) {
    // Silently fail - don't interrupt the user's workflow
    return null;
  }
}

/**
 * Display update notification if a newer version is available
 */
export function displayUpdateNotification(result: VersionCheckResult): void {
  if (!result.isOutdated) {
    return;
  }

  console.log();
  console.log(chalk.yellow('┌' + '─'.repeat(60) + '┐'));
  console.log(chalk.yellow('│') + ' '.repeat(60) + chalk.yellow('│'));
  console.log(
    chalk.yellow('│') +
    '  ' +
    chalk.bold('Update available! ') +
    chalk.dim(`${result.currentVersion}`) +
    ' → ' +
    chalk.green.bold(`${result.latestVersion}`) +
    ' '.repeat(60 - 20 - result.currentVersion.length - result.latestVersion.length - 5) +
    chalk.yellow('│')
  );
  console.log(chalk.yellow('│') + ' '.repeat(60) + chalk.yellow('│'));
  console.log(
    chalk.yellow('│') +
    '  Run ' +
    chalk.cyan.bold('npm install -g dsgn@latest') +
    ' to update' +
    ' '.repeat(60 - 45) +
    chalk.yellow('│')
  );
  console.log(chalk.yellow('│') + ' '.repeat(60) + chalk.yellow('│'));
  console.log(chalk.yellow('└' + '─'.repeat(60) + '┘'));
  console.log();
}

/**
 * Simple semver comparison
 * Returns: -1 if v1 < v2, 0 if v1 === v2, 1 if v1 > v2
 */
function compareVersions(v1: string, v2: string): number {
  const parts1 = v1.split('.').map(Number);
  const parts2 = v2.split('.').map(Number);

  for (let i = 0; i < Math.max(parts1.length, parts2.length); i++) {
    const num1 = parts1[i] || 0;
    const num2 = parts2[i] || 0;

    if (num1 < num2) return -1;
    if (num1 > num2) return 1;
  }

  return 0;
}
