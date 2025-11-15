import chalk from 'chalk';
import ora from 'ora';
import { configExists, createSampleConfig, createConfigFromDetected, createAgentsDoc, loadConfig } from '../lib/config.js';
import { detectAllConfigs } from '../lib/tailwind-detector.js';
import { ensureDsgnDir } from '../lib/utils.js';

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
    spinner.start('Creating dsgn.json...');

    if (detected.jsColors || detected.shadcn.hasShadcn) {
      // Create config based on detected settings
      await createConfigFromDetected(detected);
      spinner.succeed(chalk.green('Created dsgn.json from existing Tailwind config'));
    } else {
      // Use default shadcn config
      await createSampleConfig();
      spinner.succeed(chalk.green('Created dsgn.json with shadcn defaults'));
    }

    console.log();
    console.log(chalk.dim('Configuration summary:'));
    console.log(chalk.dim('  • Templates will use colors from your existing config'));
    console.log(chalk.dim('  • Customize design tokens in dsgn.json'));
    console.log(chalk.dim('  • Run: dsgn render <template> to generate images\n'));

    // Create dsgn-for-agents.md file
    spinner.start('Creating dsgn-for-agents.md documentation...');
    await ensureDsgnDir();
    await createAgentsDoc();
    const config = await loadConfig();
    const rootDir = config.paths?.root || '_dsgn';
    spinner.succeed(chalk.green(`Created ${rootDir}/dsgn-for-agents.md`));

    console.log(chalk.dim(`\n  • Agent documentation available at ${rootDir}/dsgn-for-agents.md\n`));

  } catch (error) {
    spinner.fail(chalk.red('Failed to create config'));
    console.error(chalk.red(`\nError: ${(error as Error).message}\n`));
    process.exit(1);
  }
}
