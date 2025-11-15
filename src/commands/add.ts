import chalk from 'chalk';
import ora from 'ora';
import { fetchTemplate, installTemplate, detectTemplateSource } from '../lib/installer.js';
import { isTemplateInstalled } from '../lib/utils.js';
import { DEFAULT_REGISTRY } from '../lib/constants.js';

interface AddOptions {
  registry?: string;
}

export async function addCommand(
  templateSource: string,
  options: AddOptions
): Promise<void> {
  const registryUrl = options.registry || DEFAULT_REGISTRY;
  const source = detectTemplateSource(templateSource);

  // Show appropriate message based on source type
  let sourceMessage = '';
  switch (source.type) {
    case 'registry':
      sourceMessage = `from registry: ${chalk.dim(registryUrl)}`;
      break;
    case 'url':
      sourceMessage = `from URL: ${chalk.dim(source.url)}`;
      break;
    case 'github':
      sourceMessage = `from GitHub: ${chalk.dim(source.repo)}`;
      break;
    case 'local':
      sourceMessage = `from local: ${chalk.dim(source.path)}`;
      break;
  }

  console.log(chalk.blue(`\nInstalling template ${sourceMessage}\n`));

  const spinner = ora('Fetching template...').start();

  try {
    // Fetch template data
    const templateData = await fetchTemplate(templateSource, registryUrl);
    const templateName = templateData.name;

    // Check if already installed
    const installed = await isTemplateInstalled(templateName);
    if (installed) {
      spinner.warn(chalk.yellow(`Template ${templateName} is already installed`));
      console.log(chalk.dim(`\nTo reinstall, delete the template folder and run this command again.\n`));
      return;
    }

    // Install template
    spinner.text = 'Installing template...';
    await installTemplate(templateData);

    spinner.succeed(chalk.green(`Successfully installed ${chalk.bold(templateName)}`));

    console.log(chalk.dim(`\nTemplate installed to: ${chalk.cyan(`dsgn/templates/${templateName}`)}`));
    console.log(chalk.dim(`\nTo render: ${chalk.cyan(`dsgn render ${templateName}`)}`));
    console.log(chalk.dim(`Output will be saved to: ${chalk.cyan('dsgn/outputs/')}\n`));
  } catch (error) {
    spinner.fail(chalk.red('Failed to install template'));
    console.error(chalk.red(`\nError: ${(error as Error).message}\n`));
    process.exit(1);
  }
}
