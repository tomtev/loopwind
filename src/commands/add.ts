import chalk from 'chalk';
import ora from 'ora';
import { fetchTemplate, installTemplate, detectTemplateSource, installDefaultTemplate } from '../lib/installer.js';
import { isTemplateInstalled } from '../lib/utils.js';
import { DEFAULT_REGISTRY } from '../lib/constants.js';
import { cliVersion, compareVersions } from '../lib/version-check.js';

/** A template can need a newer renderer than the installed CLI (new fonts, classes or helpers) */
async function warnIfCliTooOld(templateName: string, minCliVersion?: string) {
  if (!minCliVersion) return;
  const current = await cliVersion();
  if (compareVersions(current, minCliVersion) >= 0) return;
  console.log(chalk.yellow(`\n${templateName} needs loopwind ${minCliVersion} or newer to render as intended; you have ${current}.`));
  console.log(chalk.yellow(`Update: ${chalk.cyan('curl -fsSL https://loopwind.dev/install.sh | bash')}`));
}
import { getResolvedPaths } from '../lib/config.js';

interface AddOptions {
  registry?: string;
}

export async function addCommand(
  templateSource: string,
  options: AddOptions
): Promise<void> {
  // Check for default templates (bundled with CLI)
  if (templateSource === 'image' || templateSource === 'video') {
    console.log(chalk.blue(`\nInstalling default ${templateSource} template\n`));

    const spinner = ora('Installing template...').start();

    try {
      // Check if already installed
      const installed = await isTemplateInstalled(templateSource);
      if (installed) {
        spinner.warn(chalk.yellow(`Template ${templateSource} is already installed`));
        console.log(chalk.dim(`\nTo reinstall, delete the template folder and run this command again.\n`));
        return;
      }

      // Install default template
      await installDefaultTemplate(templateSource);

      spinner.succeed(chalk.green(`Successfully installed ${chalk.bold(templateSource)}`));

      const paths = await getResolvedPaths();
      const rootPath = paths.templates.replace(process.cwd() + '/', '');

      console.log(chalk.dim(`\nTemplate installed to: ${chalk.cyan(`${rootPath}/${templateSource}/`)}`));
      console.log(chalk.dim(`Customize the template files to fit your needs!`));
      console.log(chalk.dim(`\nTo render: ${chalk.cyan(`loopwind render ${templateSource} '{"title":"Hello"}'`)}\n`));
      return;
    } catch (error) {
      spinner.fail(chalk.red('Failed to install template'));
      console.error(chalk.red(`\nError: ${(error as Error).message}\n`));
      process.exit(1);
    }
  }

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
    await warnIfCliTooOld(templateName, templateData.minCliVersion);

    const paths = await getResolvedPaths();
    const rootPath = paths.templates.replace(process.cwd() + '/', '');

    console.log(chalk.dim(`\nTemplate installed to: ${chalk.cyan(`${rootPath}/${templateName}/`)}`));
    console.log(chalk.dim(`\nTo render: ${chalk.cyan(`loopwind render ${templateName}`)}\n`));
  } catch (error) {
    spinner.fail(chalk.red('Failed to install template'));
    console.error(chalk.red(`\nError: ${(error as Error).message}\n`));
    process.exit(1);
  }
}
