import chalk from 'chalk';
import gradient from 'gradient-string';
import { checkForUpdates, displayUpdateNotification } from '../lib/version-check.js';
import { configExists } from '../lib/config.js';

export async function defaultCommand(): Promise<void> {
  console.log();

  // Check for updates asynchronously (non-blocking)
  const updateCheck = checkForUpdates();

  // Brand colours: the logo gradient, and its violet for commands
  const purpleIndigo = gradient(['#a855f7', '#6366f1', '#8b5cf6']);
  const brand = chalk.hex('#8b5cf6');

  // Show title with gradient
  console.log(purpleIndigo('loopwind') + chalk.dim(' - Template-based image & video generation'));
  console.log(chalk.dim('For templates: https://loopwind.dev/templates'));
  console.log();

  // Check if project is initialized
  const isInitialized = await configExists();

  if (!isInitialized) {
    // Show quick start for new projects
    console.log(chalk.yellow('⚠ Project not initialized'));
    console.log();
    console.log(chalk.dim('Quick start:'));
    console.log(chalk.dim('  1. Initialize configuration:'));
    console.log(brand('     loopwind init'));
    console.log();
    console.log(chalk.dim('  2. Install a template:'));
    console.log(brand('     loopwind add banner-hero'));
    console.log();
    console.log(chalk.dim('  3. Render an image:'));
    console.log(brand('     loopwind render banner-hero --props \'{"title":"Hello"}\''));
    console.log();
  } else {
    // Show project status
    console.log(chalk.green('✓ Project initialized'));
    console.log();
  }

  // Always show available commands
  console.log(chalk.dim('Commands:'));
  const commands: [string, string][] = [
    ['loopwind init', 'Create loopwind/ (config, templates/, out/)'],
    ['loopwind add <template>', 'Install a template'],
    ['loopwind render <template>', 'Render an image or video'],
    ['loopwind list', 'List installed templates'],
    ['loopwind canvas', 'All templates on a canvas in the terminal (kitty graphics)'],
    ['loopwind validate', 'Validate template metadata'],
  ];
  const width = Math.max(...commands.map(([c]) => c.length)) + 4;
  for (const [cmd, desc] of commands) {
    console.log(brand(`  ${cmd.padEnd(width)}`) + chalk.dim(desc));
  }
  console.log();
  console.log(chalk.dim('Examples:'));
  console.log(chalk.dim('  loopwind add banner-hero'));
  console.log(chalk.dim('  loopwind render banner-hero --props \'{"title":"Hello World"}\''));
  console.log();
  console.log(chalk.dim('Learn more: https://github.com/tomtev/loopwind'));
  console.log();

  // Display update notification if available
  const updateResult = await updateCheck;
  if (updateResult) {
    displayUpdateNotification(updateResult);
  }
}
