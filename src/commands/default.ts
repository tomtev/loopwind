import chalk from 'chalk';
import gradient from 'gradient-string';
import ora from 'ora';
import fs from 'fs/promises';
import path from 'path';
import { CWD } from '../lib/constants.js';
import { checkForUpdates, displayUpdateNotification } from '../lib/version-check.js';

export async function defaultCommand(): Promise<void> {
  console.log();

  // Check for updates asynchronously (non-blocking)
  const updateCheck = checkForUpdates();

  // Create purple to indigo gradient
  const purpleIndigo = gradient(['#a855f7', '#6366f1', '#8b5cf6']);

  // Show title with gradient
  console.log(purpleIndigo('loopwind') + chalk.dim(' - Template-based image & video generation'));
  console.log(chalk.dim('For templates: https://loopwind.dev/templates'));
  console.log();

  // Check if project is initialized
  const configPath = path.join(CWD, 'loopwind.json');
  let isInitialized = false;

  try {
    await fs.access(configPath);
    isInitialized = true;
  } catch {
    isInitialized = false;
  }

  if (!isInitialized) {
    // Show quick start for new projects
    console.log(chalk.yellow('⚠ Project not initialized'));
    console.log();
    console.log(chalk.dim('Quick start:'));
    console.log(chalk.dim('  1. Initialize configuration:'));
    console.log(chalk.cyan('     loopwind init'));
    console.log();
    console.log(chalk.dim('  2. Install a template:'));
    console.log(chalk.cyan('     loopwind add banner-hero'));
    console.log();
    console.log(chalk.dim('  3. Render an image:'));
    console.log(chalk.cyan('     loopwind render banner-hero --props \'{"title":"Hello"}\''));
    console.log();
  } else {
    // Show project status
    console.log(chalk.green('✓ Project initialized'));
    console.log();
  }

  // Always show available commands
  console.log(chalk.dim('Commands:'));
  console.log(chalk.cyan('  loopwind init') + chalk.dim('                Initialize loopwind.json config'));
  console.log(chalk.cyan('  loopwind add <template>') + chalk.dim('      Install a template'));
  console.log(chalk.cyan('  loopwind render <template>') + chalk.dim('    Render an image or video'));
  console.log(chalk.cyan('  loopwind list') + chalk.dim('                List installed templates'));
  console.log(chalk.cyan('  loopwind validate') + chalk.dim('             Validate template metadata'));
  console.log(chalk.cyan('  loopwind preview <template>') + chalk.dim('   Preview with live reload'));
  console.log();
  console.log(chalk.dim('Examples:'));
  console.log(chalk.dim('  loopwind add banner-hero'));
  console.log(chalk.dim('  loopwind preview banner-hero --props \'{"title":"Hello"}\''));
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
