import chalk from 'chalk';
import ora from 'ora';
import gradient from 'gradient-string';
import path from 'path';
import fs from 'fs/promises';
import { isTemplateInstalled, parseProps, loadTemplateMeta } from '../lib/utils.js';
import { render } from '../lib/renderer.js';
import { renderVideo, renderVideoFrames, renderVideoToGif } from '../lib/video-renderer.js';
import { CWD, getOutputDir } from '../lib/constants.js';
import { validateTemplateForRendering, enhanceRenderError } from '../lib/template-validator.js';
import { checkForUpdates } from '../lib/version-check.js';
import { spawn } from 'child_process';

interface RenderOptions {
  props?: string;
  out?: string;
  format?: 'png' | 'svg' | 'webp' | 'jpg' | 'jpeg' | 'mp4' | 'gif';
  framesOnly?: boolean;
  crf?: number;
  ffmpeg?: boolean;
  debug?: boolean;
  at?: string;
  sheet?: string | boolean;
  draft?: boolean;
  open?: boolean;
  cloud?: boolean;
}

/** Open a file with the system viewer (macOS open, Windows start, Linux xdg-open) */
function openFile(file: string) {
  const cmd = process.platform === 'darwin' ? 'open' : process.platform === 'win32' ? 'cmd' : 'xdg-open';
  const args = process.platform === 'win32' ? ['/c', 'start', '', file] : [file];
  try {
    spawn(cmd, args, { stdio: 'ignore', detached: true }).unref();
  } catch {
    // No viewer available: the path is printed anyway
  }
}

export async function renderCommand(
  templateName: string,
  propsArg: string | undefined,
  options: RenderOptions
): Promise<void> {
  // Start version check early (non-blocking)
  const updateCheck = checkForUpdates();

  const validFormats = ['png', 'svg', 'webp', 'jpg', 'jpeg', 'mp4', 'gif'];
  if (options.format && !validFormats.includes(options.format)) {
    console.error(chalk.red(`\nUnsupported format "${options.format}". Use one of: ${validFormats.join(', ')}\n`));
    process.exit(1);
  }

  // Without --out, renders go to <loopwind>/out/<file>
  const defaultOut = async (fileName: string): Promise<string> => {
    const outDir = getOutputDir();
    await fs.mkdir(outDir, { recursive: true });
    return path.relative(CWD, path.join(outDir, fileName)) || fileName;
  };
  // With --out, its folder may not exist yet (ffmpeg would exit at once and the render crash with EPIPE)
  const givenOut = async (file: string): Promise<string> => {
    await fs.mkdir(path.dirname(path.resolve(file)), { recursive: true });
    return file;
  };

  // Helper to show update notification at the end
  const showUpdateNotification = async () => {
    const result = await updateCheck;
    if (result?.isOutdated) {
      console.log(chalk.dim(`Update available: ${result.currentVersion} → ${chalk.green(result.latestVersion)}`));
      console.log(chalk.dim(`Run: ${chalk.cyan('curl -fsSL https://loopwind.dev/install.sh | bash')}\n`));
    }
  };

  if (options.cloud) {
    const { renderCloud, cloudAction } = await import('./cloud.js');
    await cloudAction(async () => renderCloud(templateName, await parseProps(propsArg || options.props), options))();
    await showUpdateNotification();
    return;
  }

  const purpleIndigo = gradient(['#a855f7', '#6366f1', '#8b5cf6']);

  console.log('\n' + purpleIndigo(`Rendering template: ${templateName}`) + '\n');

  const spinner = ora({
    text: 'Checking template...',
    color: 'magenta'
  }).start();

  // Machine-readable progress for the cloud renderer: "@@progress {"stage":…,"done":…,"total":…}" on stderr.
  if (process.env.LOOPWIND_PROGRESS === '1') {
    let last = 0;
    const descriptor = Object.getOwnPropertyDescriptor(Object.getPrototypeOf(spinner), 'text');
    Object.defineProperty(spinner, 'text', {
      configurable: true,
      get() { return descriptor?.get?.call(spinner); },
      set(value: string) {
        descriptor?.set?.call(spinner, value);
        const m = /^(.*?):\s*(\d+)\/(\d+)/.exec(value ?? '');
        const now = Date.now();
        if (m && now - last < 250 && m[2] !== m[3]) return;
        last = now;
        process.stderr.write(`@@progress ${JSON.stringify(m ? { stage: m[1].trim(), done: +m[2], total: +m[3] } : { stage: String(value).replace(/\.\.\.$/, '') })}\n`);
      },
    });
  }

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
      let outputPath = options.out ? await givenOut(options.out) : await defaultOut(defaultFileName);

      // Auto-correct extension if user provided wrong format
      const validVideoExts = ['.mp4', '.gif'];
      const currentExt = path.extname(outputPath).toLowerCase();
      // --at and --sheet write PNGs to --out as given, so only a real video render needs .mp4/.gif
      const previewOnly = options.at !== undefined || options.sheet !== undefined;
      if (options.out && !previewOnly && !validVideoExts.includes(currentExt)) {
        outputPath = outputPath.replace(/\.[^.]+$/, `.${videoFormat}`);
        spinner.warn(chalk.yellow(`Video templates must output to .mp4 or .gif (changed ${currentExt} → .${videoFormat})`));
        spinner.start();
      } else if (options.out && currentExt === '.gif') {
        // If user specified .gif extension, use gif format
        // videoFormat is already set based on options.format
      }

      // Previews: one frame (--at) and/or a contact sheet (--sheet), as PNGs instead of the video
      if (options.at !== undefined || options.sheet !== undefined) {
        const written: string[] = [];
        if (options.at !== undefined) {
          spinner.text = `Rendering the frame at ${options.at}...`;
          const out = options.out && options.sheet === undefined ? options.out : await defaultOut(`${baseName}-at-${String(options.at).replace(/[^\w.%-]/g, '')}.png`);
          const { renderStill } = await import('../lib/preview.js');
          const { frame, ms } = await renderStill(templateName, props, String(options.at), out);
          spinner.succeed(chalk.green(`Frame ${frame} (${(ms / 1000).toFixed(2)}s) → ${chalk.bold(out)}`));
          written.push(out);
          if (options.sheet !== undefined) spinner.start();
        }
        if (options.sheet !== undefined) {
          const count = options.sheet === true ? 12 : parseInt(String(options.sheet), 10) || 12;
          spinner.text = `Rendering a contact sheet of ${count} frames...`;
          const out = options.out && options.at === undefined ? options.out : await defaultOut(`${baseName}-sheet.png`);
          const { renderSheet } = await import('../lib/preview.js');
          const { frames, fps } = await renderSheet(templateName, props, count, out);
          spinner.succeed(chalk.green(`Contact sheet of ${frames.length} frames → ${chalk.bold(out)}`));
          console.log(chalk.dim(`Frames ${frames.join(', ')} at ${fps}fps`));
          written.push(out);
        }
        console.log(chalk.dim(`\nOutput: ${written.map((f) => path.resolve(f)).join('\n        ')}\n`));
        if (options.open) written.forEach(openFile);
        await showUpdateNotification();
        return;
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
                spinner.text = `Rendering frames: ${frame}/${total} (${Math.round((frame / total) * 100)}%)`;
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

      // Render video: FFmpeg encodes when installed, the built-in WASM encoder otherwise
      spinner.text = `Rendering ${videoFormat.toUpperCase()}...`;
      let lastUpdate = Date.now();

      if (videoFormat === 'gif') {
        await renderVideoToGif(templateName, props, outputPath, {
          onFrameProgress: (frame, total, phase) => {
            if (Date.now() - lastUpdate > 100) {
              if (phase === 'svg') {
                spinner.text = `Rendering frames: ${frame}/${total} (${Math.round((frame / total) * 100)}%)`;
              } else if (phase === 'encode') {
                spinner.text = `Encoding GIF: ${frame}/${total} (${Math.round((frame / total) * 100)}%)`;
              }
              lastUpdate = Date.now();
            }
          },
          debug: options.debug,
          draft: options.draft,
        });
      } else {
        await renderVideo(templateName, props, outputPath, {
          quality: options.crf ? parseInt(String(options.crf), 10) : undefined,
          fast: options.ffmpeg,
          onFrameProgress: (frame, total, phase) => {
            if (Date.now() - lastUpdate > 100) {
              if (phase === 'svg') {
                spinner.text = `Rendering frames: ${frame}/${total} (${Math.round((frame / total) * 100)}%)`;
              } else if (phase === 'encode') {
                spinner.text = `Encoding video: ${frame}/${total} (${Math.round((frame / total) * 100)}%)`;
              }
              lastUpdate = Date.now();
            }
          },
          debug: options.debug,
          draft: options.draft,
        });
      }

      spinner.succeed(chalk.green(`Successfully rendered ${videoFormat.toUpperCase()}${options.draft ? ' (draft: half size, half frame rate)' : ''} to ${chalk.bold(outputPath)}`));
      if (options.open) openFile(outputPath);

      console.log(chalk.dim(`\nTemplate: ${templateName}`));
      console.log(chalk.dim(`Format: ${videoFormat.toUpperCase()}`));
      console.log(chalk.dim(`Output: ${path.resolve(outputPath)}\n`));

      await showUpdateNotification();
      return;
    }

    // Handle image templates
    // Filter out video formats for image templates
    const imageFormat = (options.format === 'mp4' || options.format === 'gif')
      ? 'png'
      : (options.format || 'png');
    const defaultFileName = `${baseName}.${imageFormat}`;
    const outputPath = options.out ? await givenOut(options.out) : await defaultOut(defaultFileName);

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
    if (options.at !== undefined || options.sheet !== undefined || options.draft) {
      console.log(chalk.dim('(--at, --sheet and --draft are for video templates and were ignored)'));
    }
    if (options.open) openFile(outputPath);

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

    // Known render errors get a clearer message
    const enhanced = enhanceRenderError(err);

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
