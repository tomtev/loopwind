import chalk from 'chalk';
import ora from 'ora';
import readline from 'readline';
import { configExists, createSampleConfig, createConfigFromDetected, createAgentsDoc, loadConfig } from '../lib/config.js';
import { detectAllConfigs } from '../lib/tailwind-detector.js';
import { ensureLoopwindDir } from '../lib/utils.js';
import { detectAndOfferAgent, installAgentSilently } from './agent.js';

async function askQuestion(question: string): Promise<boolean> {
  const rl = readline.createInterface({
    input: process.stdin,
    output: process.stdout,
  });

  return new Promise((resolve) => {
    rl.question(question, (answer) => {
      rl.close();
      const normalized = answer.toLowerCase().trim();
      resolve(normalized === 'y' || normalized === 'yes' || normalized === '');
    });
  });
}

export async function initCommand(): Promise<void> {
  console.log(chalk.blue('\nInitializing loopwind config...\n'));

  const spinner = ora('Checking for existing config...').start();

  try {
    const exists = await configExists();

    if (exists) {
      spinner.warn(chalk.yellow('.loopwind/loopwind.json already exists'));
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
    spinner.start('Creating .loopwind/loopwind.json...');

    if (detected.jsColors || detected.shadcn.hasShadcn) {
      // Create config based on detected settings
      await createConfigFromDetected(detected);
      spinner.succeed(chalk.green('Created .loopwind/loopwind.json from existing Tailwind config'));
    } else {
      // Use default shadcn config
      await createSampleConfig();
      spinner.succeed(chalk.green('Created .loopwind/loopwind.json with shadcn defaults'));
    }

    console.log();
    console.log(chalk.dim('Configuration summary:'));
    console.log(chalk.dim('  • Templates will use colors from your existing config'));
    console.log(chalk.dim('  • Customize design tokens in .loopwind/loopwind.json'));
    console.log(chalk.dim('  • Run: loopwind render <template> to generate images\n'));

    // Copy AGENTS.md file
    spinner.start('Creating agent documentation...');
    await ensureLoopwindDir();
    await createAgentsDoc();
    const config = await loadConfig();
    const rootDir = config.paths?.root || '.loopwind';
    spinner.succeed(chalk.green(`Created ${rootDir}/AGENTS.md`));

    console.log(chalk.dim(`\n  • Agent documentation available at ${rootDir}/AGENTS.md`));

    // Check for Claude Code and offer to install sub-agent
    const shouldOfferAgent = await detectAndOfferAgent();
    if (shouldOfferAgent) {
      console.log();
      const installAgent = await askQuestion(chalk.cyan('Claude Code detected. Install loopwind sub-agent? [Y/n] '));
      if (installAgent) {
        spinner.start('Installing Claude Code sub-agent...');
        await installAgentSilently();
        spinner.succeed(chalk.green('Installed .claude/agents/loopwind.md'));
        console.log(chalk.dim('  • Claude Code will now have loopwind expertise'));
      }
    }

    console.log();

  } catch (error) {
    spinner.fail(chalk.red('Failed to create config'));
    console.error(chalk.red(`\nError: ${(error as Error).message}\n`));
    process.exit(1);
  }
}
