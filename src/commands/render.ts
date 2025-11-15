import chalk from 'chalk';
import ora from 'ora';
import path from 'path';
import { isTemplateInstalled, parseProps, ensureOutputDir } from '../lib/utils.js';
import { render } from '../lib/renderer.js';
import { OUTPUT_DIR } from '../lib/constants.js';

interface RenderOptions {
  props?: string;
  out?: string;
  video?: boolean;
  format?: 'png' | 'svg' | 'webp';
}

export async function renderCommand(
  templateName: string,
  options: RenderOptions
): Promise<void> {
  console.log(chalk.blue(`\nRendering template: ${chalk.bold(templateName)}\n`));

  const spinner = ora('Checking template...').start();

  try {
    // Check if template is installed
    const installed = await isTemplateInstalled(templateName);
    if (!installed) {
      spinner.fail(chalk.red(`Template ${templateName} is not installed`));
      console.log(chalk.dim(`\nInstall it with: ${chalk.cyan(`dsgn add ${templateName}`)}\n`));
      process.exit(1);
    }

    // Ensure output directory exists
    await ensureOutputDir();

    // Parse props
    spinner.text = 'Loading props...';
    const props = await parseProps(options.props);

    // Determine output path (default to /dsgn folder)
    const format = options.format || 'png';
    const defaultFileName = `${templateName}-${Date.now()}.${format}`;
    const outputPath = options.out
      ? options.out
      : path.join(OUTPUT_DIR, defaultFileName);

    // Check if video rendering (future feature)
    if (options.video) {
      spinner.fail(chalk.yellow('Video rendering is not yet implemented'));
      console.log(chalk.dim(`\nVideo rendering will be available in a future release.\n`));
      process.exit(1);
    }

    // Render
    spinner.text = `Rendering to ${format.toUpperCase()}...`;
    await render({
      templateName,
      props,
      outputPath,
      format,
    });

    spinner.succeed(chalk.green(`Successfully rendered to ${chalk.bold(outputPath)}`));

    console.log(chalk.dim(`\nTemplate: ${templateName}`));
    console.log(chalk.dim(`Format: ${format.toUpperCase()}`));
    console.log(chalk.dim(`Output: ${path.resolve(outputPath)}\n`));
  } catch (error) {
    spinner.fail(chalk.red('Failed to render template'));
    console.error(chalk.red(`\nError: ${(error as Error).message}`));
    console.error(chalk.dim((error as Error).stack));
    console.log();
    process.exit(1);
  }
}
