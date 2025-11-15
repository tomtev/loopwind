import chalk from 'chalk';
import boxen from 'boxen';
import { getInstalledTemplates, loadTemplateMeta } from '../lib/utils.js';

export async function listCommand(): Promise<void> {
  console.log(chalk.blue('\nInstalled Templates:\n'));

  try {
    const templates = await getInstalledTemplates();

    if (templates.length === 0) {
      console.log(chalk.dim('  No templates installed yet.'));
      console.log(chalk.dim(`  Install a template with: ${chalk.cyan('dsgn add <template>')}\n`));
      return;
    }

    for (const templateName of templates) {
      try {
        const meta = await loadTemplateMeta(templateName);

        const templateType = meta.type || 'image';
        const info = [
          chalk.bold(meta.name),
          chalk.dim(meta.description),
          '',
          chalk.dim(`Size: ${meta.size.width}x${meta.size.height}`),
          chalk.dim(`Type: ${templateType}`),
        ].join('\n');

        console.log(boxen(info, {
          padding: 1,
          margin: { bottom: 1 },
          borderStyle: 'round',
          borderColor: 'blue',
        }));
      } catch (error) {
        console.log(chalk.yellow(`  ${templateName} (metadata not found)`));
      }
    }

    console.log(chalk.dim(`Total: ${templates.length} template(s)\n`));
  } catch (error) {
    console.error(chalk.red(`\nError: ${(error as Error).message}\n`));
    process.exit(1);
  }
}
