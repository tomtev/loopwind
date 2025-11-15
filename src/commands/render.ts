import chalk from 'chalk';
import ora from 'ora';
import gradient from 'gradient-string';
import path from 'path';
import { isTemplateInstalled, parseProps, ensureOutputDir, loadTemplateMeta } from '../lib/utils.js';
import { render } from '../lib/renderer.js';
import { OUTPUT_DIR } from '../lib/constants.js';
import { validateTemplateForRendering, enhanceSatoriError } from '../lib/template-validator.js';
import { getResolvedPaths } from '../lib/config.js';

interface RenderOptions {
  props?: string;
  out?: string;
  video?: boolean;
  format?: 'png' | 'svg' | 'webp' | 'jpg' | 'jpeg';
}

export async function renderCommand(
  templateName: string,
  propsArg: string | undefined,
  options: RenderOptions
): Promise<void> {
  const purpleIndigo = gradient(['#a855f7', '#6366f1', '#8b5cf6']);

  console.log('\n' + purpleIndigo(`Rendering template: ${templateName}`) + '\n');

  const spinner = ora({
    text: 'Checking template...',
    color: 'magenta'
  }).start();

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

    // Parse props - prioritize positional argument over --props flag
    spinner.text = 'Loading props...';
    const propsInput = propsArg || options.props;
    const props = await parseProps(propsInput);

    // Validate template and props
    spinner.text = 'Validating template...';
    const validation = await validateTemplateForRendering(templateName, props);

    if (!validation.valid) {
      spinner.fail(chalk.red('Template validation failed'));
      console.log();

      for (const error of validation.errors) {
        console.log(chalk.red(`  ✗ ${error.field}: ${error.message}`));
        if (error.suggestion) {
          console.log(chalk.dim(`    → ${error.suggestion}`));
        }
        console.log();
      }

      console.log(chalk.yellow('Fix the errors above and try again.\n'));
      process.exit(1);
    }

    // Determine output path (default to outputs folder)
    const paths = await getResolvedPaths();
    const format = options.format || 'png';
    const defaultFileName = `${templateName}-${Date.now()}.${format}`;
    const outputPath = options.out
      ? options.out
      : path.join(paths.outputs, defaultFileName);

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

    const err = error as Error;

    // Check if it's a props parsing error (from parseProps function)
    if (err.message.includes('Failed to parse props') ||
        err.message.includes('Failed to parse JSON props') ||
        err.message.includes('Props file not found')) {
      // Props parsing errors already have helpful messages
      console.log();
      console.log(chalk.red(err.message));
      console.log();
      process.exit(1);
    }

    // Check if it's a Satori error and provide enhanced message
    const enhanced = enhanceSatoriError(err);

    console.log();
    console.log(chalk.red(`Error: ${enhanced.message}`));
    console.log();

    if (enhanced.suggestions.length > 0) {
      console.log(chalk.yellow('Suggestions:'));
      for (const suggestion of enhanced.suggestions) {
        console.log(chalk.dim(`  • ${suggestion}`));
      }
      console.log();
    }

    // Show original error for debugging
    if (process.env.DEBUG) {
      console.log(chalk.dim('Original error:'));
      console.error(chalk.dim(err.stack));
      console.log();
    } else {
      console.log(chalk.dim('Run with DEBUG=1 for full error stack trace\n'));
    }

    process.exit(1);
  }
}
