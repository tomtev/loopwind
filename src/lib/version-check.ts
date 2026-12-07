import fs from 'fs/promises';
import os from 'os';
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

// GitHub allows 60 unauthenticated API calls an hour per IP: ask at most once a day.
const CHECK_EVERY_MS = 24 * 60 * 60 * 1000;
const cacheFile = () =>
  path.join(process.env.XDG_CONFIG_HOME || path.join(os.homedir(), '.config'), 'loopwind', 'update-check.json');

/**
 * Check if there's a newer version available on GitHub.
 * Runs alongside the render and never fails it. Skipped in CI and render servers (CI=1) or with
 * LOOPWIND_NO_UPDATE_CHECK=1; otherwise the answer is cached for a day.
 */
export async function checkForUpdates(): Promise<VersionCheckResult | null> {
  if (process.env.CI || process.env.LOOPWIND_NO_UPDATE_CHECK) return null;
  try {
    // Get current version from package.json
    const packageJsonPath = path.join(__dirname, '../../package.json');
    const packageJson = JSON.parse(await fs.readFile(packageJsonPath, 'utf-8'));
    const currentVersion = packageJson.version;

    let latestVersion: string | undefined;
    try {
      const cached = JSON.parse(await fs.readFile(cacheFile(), 'utf-8'));
      if (Date.now() - cached.checkedAt < CHECK_EVERY_MS && typeof cached.latestVersion === 'string') {
        latestVersion = cached.latestVersion;
      }
    } catch {
      // No cache yet
    }

    if (!latestVersion) {
      // Fetch latest version from GitHub releases (with timeout)
      const controller = new AbortController();
      const timeout = setTimeout(() => controller.abort(), 3000); // 3 second timeout

      const response = await fetch('https://api.github.com/repos/tomtev/loopwind/releases/latest', {
        signal: controller.signal,
        headers: { 'Accept': 'application/vnd.github.v3+json' },
      });
      clearTimeout(timeout);

      if (!response.ok) {
        return null; // Silently fail if GitHub API is down
      }

      const data = await response.json() as { tag_name: string };
      latestVersion = data.tag_name.replace(/^v/, '');
      await fs.mkdir(path.dirname(cacheFile()), { recursive: true }).catch(() => {});
      await fs.writeFile(cacheFile(), JSON.stringify({ checkedAt: Date.now(), latestVersion })).catch(() => {});
    }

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

  const updateCmd = 'curl -fsSL https://loopwind.dev/install.sh | bash';
  const versionLine = `  Update available! ${result.currentVersion} → ${result.latestVersion}`;
  const cmdLine = `  Run: ${updateCmd}`;
  const width = Math.max(versionLine.length, cmdLine.length) + 2;

  console.log();
  console.log(chalk.yellow('┌' + '─'.repeat(width) + '┐'));
  console.log(chalk.yellow('│') + ' '.repeat(width) + chalk.yellow('│'));
  console.log(
    chalk.yellow('│') +
    '  ' +
    chalk.bold('Update available! ') +
    chalk.dim(`${result.currentVersion}`) +
    ' → ' +
    chalk.green.bold(`${result.latestVersion}`) +
    ' '.repeat(width - versionLine.length) +
    chalk.yellow('│')
  );
  console.log(chalk.yellow('│') + ' '.repeat(width) + chalk.yellow('│'));
  console.log(
    chalk.yellow('│') +
    '  Run: ' +
    chalk.cyan.bold(updateCmd) +
    ' '.repeat(width - cmdLine.length) +
    chalk.yellow('│')
  );
  console.log(chalk.yellow('│') + ' '.repeat(width) + chalk.yellow('│'));
  console.log(chalk.yellow('└' + '─'.repeat(width) + '┘'));
  console.log();
}

/**
 * Simple semver comparison
 * Returns: -1 if v1 < v2, 0 if v1 === v2, 1 if v1 > v2
 */
export function compareVersions(v1: string, v2: string): number {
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

/** The installed CLI's version (package.json) */
export async function cliVersion(): Promise<string> {
  const packageJson = JSON.parse(await fs.readFile(path.join(__dirname, '../../package.json'), 'utf-8'));
  return packageJson.version;
}
