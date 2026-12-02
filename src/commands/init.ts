import chalk from 'chalk';
import ora from 'ora';
import path from 'path';
import { configExists, createSampleConfig, createConfigFromDetected, getConfigPath } from '../lib/config.js';
import { CWD, LOOPWIND_DIR_ENV } from '../lib/constants.js';
import { detectAllConfigs } from '../lib/tailwind-detector.js';

export async function initCommand(dir?: string): Promise<void> {
  // `loopwind init <dir>` picks the loopwind directory (same as --dir)
  if (dir) process.env[LOOPWIND_DIR_ENV] = dir;
  const configLabel = path.relative(CWD, getConfigPath()) || getConfigPath();

  console.log(chalk.blue('\nInitializing loopwind config...\n'));

  const spinner = ora('Checking for existing config...').start();

  try {
    const exists = await configExists();

    if (exists) {
      spinner.warn(chalk.yellow(`${configLabel} already exists`));
      console.log(chalk.dim('\nTo recreate, delete the file and run this command again.\n'));
      return;
    }

    // Detect existing configurations
    spinner.text = 'Detecting existing configurations...';
    const detected = await detectAllConfigs();

    // Show what was detected
    spinner.succeed(chalk.green('Configuration detected'));
    console.log();

    if (detected.tailwindConfig) {
      console.log(chalk.green(`  ✓ Tailwind CSS detected`));
      console.log(chalk.dim(`    Config: ${detected.tailwindConfig}`));
    }

    if (detected.shadcn.hasShadcn) {
      console.log(chalk.green('  ✓ shadcn/ui detected (components.json)'));
      if (detected.shadcn.baseColor) {
        console.log(chalk.dim(`    Base color: ${detected.shadcn.baseColor}`));
      }
      if (detected.shadcn.style) {
        console.log(chalk.dim(`    Style: ${detected.shadcn.style}`));
      }
    }

    if (detected.hasTailwindCss) {
      console.log(chalk.green('  ✓ Tailwind CSS file found'));
      console.log(chalk.dim(`    Will extract CSS variables if needed`));
    }

    if (!detected.shadcn.hasShadcn && !detected.tailwindConfig && !detected.hasTailwindCss) {
      console.log(chalk.yellow('  ℹ No Tailwind config detected - using shadcn/ui defaults'));
    }

    console.log();

    // Create config
    spinner.start(`Creating ${configLabel}...`);

    if (detected.jsColors || detected.shadcn.hasShadcn) {
      // Create config based on detected settings
      await createConfigFromDetected(detected);
      spinner.succeed(chalk.green(`Created ${configLabel} from existing Tailwind config`));
    } else {
      // Use default shadcn config
      await createSampleConfig();
      spinner.succeed(chalk.green(`Created ${configLabel} with shadcn defaults`));
    }

    console.log();
    console.log(chalk.dim('Configuration summary:'));
    console.log(chalk.dim('  • Templates will use colors from your existing config'));
    console.log(chalk.dim(`  • Customize design tokens in ${configLabel}`));
    console.log(chalk.dim(`  • Add templates as ${path.dirname(configLabel)}/templates/<name>/template.tsx`));
    console.log(chalk.dim(`  • Renders go to ${path.dirname(configLabel)}/out/ (override with --out)`));
    console.log(chalk.dim('  • Run: loopwind render <template> to generate images\n'));

  } catch (error) {
    spinner.fail(chalk.red('Failed to create config'));
    console.error(chalk.red(`\nError: ${(error as Error).message}\n`));
    process.exit(1);
  }
}
