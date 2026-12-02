import chalk from 'chalk';
import ora from 'ora';
import gradient from 'gradient-string';
import path from 'path';
import fs from 'fs/promises';
import { isTemplateInstalled, parseProps, loadTemplateMeta } from '../lib/utils.js';
import { render } from '../lib/renderer.js';
import { renderVideo, renderVideoFrames, renderVideoToGif } from '../lib/video-renderer.js';
import { CWD, getOutputDir } from '../lib/constants.js';
import { validateTemplateForRendering, enhanceSatoriError } from '../lib/template-validator.js';
import { checkForUpdates } from '../lib/version-check.js';

interface RenderOptions {
  props?: string;
  out?: string;
  format?: 'png' | 'svg' | 'webp' | 'jpg' | 'jpeg' | 'mp4' | 'gif' | 'pptx' | 'pdf';
  framesOnly?: boolean;
  crf?: number;
  ffmpeg?: boolean;
  debug?: boolean;
}

export async function renderCommand(
  templateName: string,
  propsArg: string | undefined,
  options: RenderOptions
): Promise<void> {
  // Start version check early (non-blocking)
  const updateCheck = checkForUpdates();

  // Without --out, renders go to <loopwind>/out/<file>
  const defaultOut = async (fileName: string): Promise<string> => {
    const outDir = getOutputDir();
    await fs.mkdir(outDir, { recursive: true });
    return path.relative(CWD, path.join(outDir, fileName)) || fileName;
  };

  // Helper to show update notification at the end
  const showUpdateNotification = async () => {
    const result = await updateCheck;
    if (result?.isOutdated) {
      console.log(chalk.dim(`Update available: ${result.currentVersion} → ${chalk.green(result.latestVersion)}`));
      console.log(chalk.dim(`Run: ${chalk.cyan('curl -fsSL https://loopwind.dev/install.sh | bash')}\n`));
    }
  };

  const purpleIndigo = gradient(['#a855f7', '#6366f1', '#8b5cf6']);

  console.log('\n' + purpleIndigo(`Rendering template: ${templateName}`) + '\n');

  const spinner = ora({
    text: 'Checking template...',
    color: 'magenta'
  }).start();

  try {
    // Check if template exists
    const installed = await isTemplateInstalled(templateName);
    if (!installed) {
      spinner.fail(chalk.red(`Template not found: ${templateName}`));
      if (templateName.endsWith('.tsx')) {
        console.log(chalk.dim(`\nMake sure the file exists at the specified path.`));
        console.log(chalk.dim(`Example: loopwind render ./my-template.tsx '{"title":"Hello"}'\n`));
      } else {
        console.log(chalk.dim(`\nEither provide a .tsx file path or install from registry:`));
        console.log(chalk.dim(`  ${chalk.cyan(`loopwind render ./template.tsx '{...}'`)} (file path)`));
        console.log(chalk.dim(`  ${chalk.cyan(`loopwind add ${templateName}`)} (install to your templates dir)\n`));
      }
      process.exit(1);
    }

    // Load template metadata to check type
    spinner.text = 'Loading template...';
    const meta = await loadTemplateMeta(templateName);
    const templateType = meta.type || 'image';

    // Guard: --format pptx on non-presentation template
    if (options.format === 'pptx' && templateType !== 'presentation') {
      spinner.fail(chalk.red(`--format pptx is only supported for presentation templates`));
      console.log(chalk.dim(`\nTemplate "${templateName}" is type "${templateType}".`));
      console.log(chalk.dim(`To create a presentation, set meta.type = "presentation" and define meta.presentation.slides.\n`));
      process.exit(1);
    }

    // Handle presentation templates
    if (templateType === 'presentation') {
      const { renderPptx } = await import('../lib/pptx-renderer.js');

      // Parse props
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

      const baseName = path.basename(templateName, '.tsx');
      const outputPath = options.out || await defaultOut(`${baseName}.pptx`);

      spinner.text = 'Rendering presentation slides...';
      const slideCount = meta.presentation?.slides?.length ?? 0;

      await renderPptx(templateName, props, outputPath, {
        onProgress: (slide, total, phase) => {
          if (phase === 'render') {
            spinner.text = `Rendering slide ${slide}/${total}...`;
          } else {
            spinner.text = `Assembling PPTX (${total} slides)...`;
          }
        },
      });

      spinner.succeed(chalk.green(`Successfully rendered PPTX to ${chalk.bold(outputPath)}`));
      console.log(chalk.dim(`\nTemplate: ${templateName}`));
      console.log(chalk.dim(`Slides: ${slideCount}`));
      console.log(chalk.dim(`Output: ${path.resolve(outputPath)}\n`));

      await showUpdateNotification();
      return;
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

    // Get base name for output file (strip path and .tsx extension if present)
    const baseName = path.basename(templateName, '.tsx');

    // Handle video templates
    if (templateType === 'video') {
      // Determine video format (mp4 or gif)
      const videoFormat = options.format === 'gif' ? 'gif' : 'mp4';
      const defaultFileName = `${baseName}.${videoFormat}`;
      let outputPath = options.out || await defaultOut(defaultFileName);

      // Auto-correct extension if user provided wrong format
      const validVideoExts = ['.mp4', '.gif'];
      const currentExt = path.extname(outputPath).toLowerCase();
      if (options.out && !validVideoExts.includes(currentExt)) {
        outputPath = outputPath.replace(/\.[^.]+$/, `.${videoFormat}`);
        spinner.warn(chalk.yellow(`Video templates must output to .mp4 or .gif (changed ${currentExt} → .${videoFormat})`));
        spinner.start();
      } else if (options.out && currentExt === '.gif') {
        // If user specified .gif extension, use gif format
        // videoFormat is already set based on options.format
      }

      // Frames-only mode
      if (options.framesOnly) {
        const framesDir = options.out || await defaultOut(`${baseName}-frames`);
        spinner.text = 'Rendering video frames...';

        let lastUpdate = Date.now();
        const { totalFrames, fps } = await renderVideoFrames(templateName, props, framesDir, {
          format: options.format === 'svg' ? 'svg' : 'png',
          onProgress: (frame, total, phase) => {
            // Update spinner every 100ms to avoid too many updates
            if (Date.now() - lastUpdate > 100) {
              if (phase === 'svg') {
                spinner.text = `Generating SVGs: ${frame}/${total} (${Math.round((frame / total) * 100)}%)`;
              } else if (phase === 'convert') {
                spinner.text = `Converting to PNG: ${frame}/${total} (${Math.round((frame / total) * 100)}%)`;
              } else {
                spinner.text = `Rendering frames: ${frame}/${total} (${Math.round((frame / total) * 100)}%)`;
              }
              lastUpdate = Date.now();
            }
          },
        });

        spinner.succeed(chalk.green(`Successfully rendered ${totalFrames} frames to ${chalk.bold(framesDir)}`));
        console.log(chalk.dim(`\nTemplate: ${templateName}`));
        console.log(chalk.dim(`Frames: ${totalFrames} at ${fps}fps`));
        console.log(chalk.dim(`Format: ${options.format === 'svg' ? 'SVG' : 'PNG'}`));
        console.log(chalk.dim(`Output: ${path.resolve(framesDir)}`));
        console.log(chalk.dim(`\nTo encode to video with ffmpeg:`));
        console.log(chalk.cyan(`  ffmpeg -framerate ${fps} -i ${framesDir}/frame-%04d.${options.format === 'svg' ? 'svg' : 'png'} -c:v libx264 -pix_fmt yuv420p output.mp4`));
        console.log();
        return;
      }

      // Render video (no ffmpeg required - uses WASM encoder!)
      spinner.text = `Rendering ${videoFormat.toUpperCase()}...`;
      let lastUpdate = Date.now();

      if (videoFormat === 'gif') {
        await renderVideoToGif(templateName, props, outputPath, {
          onFrameProgress: (frame, total, phase) => {
            if (Date.now() - lastUpdate > 100) {
              if (phase === 'svg') {
                spinner.text = `Generating SVGs: ${frame}/${total} (${Math.round((frame / total) * 100)}%)`;
              } else if (phase === 'encode') {
                spinner.text = `Encoding GIF: ${frame}/${total} (${Math.round((frame / total) * 100)}%)`;
              }
              lastUpdate = Date.now();
            }
          },
          debug: options.debug,
        });
      } else {
        await renderVideo(templateName, props, outputPath, {
          quality: options.crf ? parseInt(String(options.crf), 10) : undefined,
          fast: options.ffmpeg,
          onFrameProgress: (frame, total, phase) => {
            if (Date.now() - lastUpdate > 100) {
              if (phase === 'svg') {
                spinner.text = `Generating SVGs: ${frame}/${total} (${Math.round((frame / total) * 100)}%)`;
              } else if (phase === 'encode') {
                spinner.text = `Encoding video: ${frame}/${total} (${Math.round((frame / total) * 100)}%)`;
              }
              lastUpdate = Date.now();
            }
          },
          debug: options.debug,
        });
      }

      spinner.succeed(chalk.green(`Successfully rendered ${videoFormat.toUpperCase()} to ${chalk.bold(outputPath)}`));

      console.log(chalk.dim(`\nTemplate: ${templateName}`));
      console.log(chalk.dim(`Format: ${videoFormat.toUpperCase()}`));
      console.log(chalk.dim(`Output: ${path.resolve(outputPath)}\n`));

      await showUpdateNotification();
      return;
    }

    // Handle PDF format for image templates
    if (options.format === 'pdf') {
      const { renderPdf } = await import('../lib/pdf-renderer.js');

      const outputPath = options.out || await defaultOut(`${baseName}.pdf`);

      spinner.text = 'Rendering to PDF...';
      await renderPdf(templateName, props, outputPath);

      spinner.succeed(chalk.green(`Successfully rendered PDF to ${chalk.bold(outputPath)}`));
      console.log(chalk.dim(`\nTemplate: ${templateName}`));
      console.log(chalk.dim(`Format: PDF`));
      console.log(chalk.dim(`Output: ${path.resolve(outputPath)}\n`));

      await showUpdateNotification();
      return;
    }

    // Handle image templates
    // Filter out video formats for image templates
    const imageFormat = (options.format === 'mp4' || options.format === 'gif' || options.format === 'pptx')
      ? 'png'
      : (options.format || 'png');
    const defaultFileName = `${baseName}.${imageFormat}`;
    const outputPath = options.out || await defaultOut(defaultFileName);

    // Render
    spinner.text = `Rendering to ${imageFormat.toUpperCase()}...`;
    await render({
      templateName,
      props,
      outputPath,
      format: imageFormat,
      debug: options.debug,
    });

    spinner.succeed(chalk.green(`Successfully rendered to ${chalk.bold(outputPath)}`));

    console.log(chalk.dim(`\nTemplate: ${templateName}`));
    console.log(chalk.dim(`Format: ${imageFormat.toUpperCase()}`));
    console.log(chalk.dim(`Output: ${path.resolve(outputPath)}\n`));

    await showUpdateNotification();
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
