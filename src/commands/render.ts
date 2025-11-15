import chalk from 'chalk';
import ora from 'ora';
import path from 'path';
import { isTemplateInstalled, parseProps, ensureOutputDir, loadTemplateMeta } from '../lib/utils.js';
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

    // Load template metadata to check type
    spinner.text = 'Loading template...';
    const meta = await loadTemplateMeta(templateName);
    const templateType = meta.type || 'image';

    // Check for unsupported types
    if (templateType === 'presentation') {
      spinner.fail(chalk.yellow('Presentation rendering is not yet implemented'));
      console.log(chalk.dim(`\nPresentation rendering will be available in a future release.`));
      console.log(chalk.dim(`Presentations will export multi-page PDFs with React + Tailwind.\n`));
      process.exit(1);
    }

    if (templateType === 'website') {
      spinner.fail(chalk.yellow('Website rendering is not yet implemented'));
      console.log(chalk.dim(`\nWebsite rendering will be available in a future release.`));
      console.log(chalk.dim(`Websites will export static HTML/CSS from React + Tailwind.\n`));
      process.exit(1);
    }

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
    if (options.video || templateType === 'video') {
      spinner.fail(chalk.yellow('Video rendering is not yet implemented'));
      console.log(chalk.dim(`\nVideo rendering will be available in a future release.`));
      console.log(chalk.dim(`Videos will use Remotion to render React + Tailwind animations.\n`));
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
