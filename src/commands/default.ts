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
  console.log(purpleIndigo('dsgn') + chalk.dim(' - Template-based image & video generation'));
  console.log(chalk.dim('For templates: https://dsgncli.com/templates'));
  console.log();

  // Check if project is initialized
  const configPath = path.join(CWD, 'dsgn.json');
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
    console.log(chalk.cyan('     dsgn init'));
    console.log();
    console.log(chalk.dim('  2. Install a template:'));
    console.log(chalk.cyan('     dsgn add banner-hero'));
    console.log();
    console.log(chalk.dim('  3. Render an image:'));
    console.log(chalk.cyan('     dsgn render banner-hero --props \'{"title":"Hello"}\''));
    console.log();
  } else {
    // Show project status
    console.log(chalk.green('✓ Project initialized'));
    console.log();
  }

  // Always show available commands
  console.log(chalk.dim('Commands:'));
  console.log(chalk.cyan('  dsgn init') + chalk.dim('                Initialize dsgn.json config'));
  console.log(chalk.cyan('  dsgn add <template>') + chalk.dim('      Install a template'));
  console.log(chalk.cyan('  dsgn render <template>') + chalk.dim('    Render an image or video'));
  console.log(chalk.cyan('  dsgn list') + chalk.dim('                List installed templates'));
  console.log(chalk.cyan('  dsgn validate') + chalk.dim('             Validate template metadata'));
  console.log(chalk.cyan('  dsgn preview <template>') + chalk.dim('   Preview with live reload'));
  console.log();
  console.log(chalk.dim('Examples:'));
  console.log(chalk.dim('  dsgn add banner-hero'));
  console.log(chalk.dim('  dsgn preview banner-hero --props \'{"title":"Hello"}\''));
  console.log(chalk.dim('  dsgn render banner-hero --props \'{"title":"Hello World"}\''));
  console.log();
  console.log(chalk.dim('Learn more: https://github.com/tomtev/dsgn'));
  console.log();

  // Display update notification if available
  const updateResult = await updateCheck;
  if (updateResult) {
    displayUpdateNotification(updateResult);
  }
}
