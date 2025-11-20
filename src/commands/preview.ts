import { Command } from 'commander';
import chalk from 'chalk';
import express from 'express';
import { watch } from 'chokidar';
import { renderToSVG, renderToPNG } from '../lib/renderer.js';
import { loadConfig } from '../lib/config.js';
import { validateTemplateForRendering } from '../lib/template-validator.js';
import { getTemplatePathAsync, loadTemplateMeta } from '../lib/utils.js';
import { startVideoPreview } from '../lib/video-preview.js';
import path from 'path';
import { fileURLToPath } from 'url';
import fs from 'fs/promises';
import net from 'net';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

/**
 * Check if a port is available
 */
async function isPortAvailable(port: number): Promise<boolean> {
  return new Promise((resolve) => {
    const server = net.createServer();
    server.once('error', () => resolve(false));
    server.once('listening', () => {
      server.close();
      resolve(true);
    });
    server.listen(port);
  });
}

/**
 * Find an available port starting from the given port
 */
async function findAvailablePort(startPort: number, maxAttempts = 10): Promise<number> {
  for (let i = 0; i < maxAttempts; i++) {
    const port = startPort + i;
    if (await isPortAvailable(port)) {
      return port;
    }
  }
  throw new Error(`Could not find an available port after ${maxAttempts} attempts (tried ${startPort}-${startPort + maxAttempts - 1})`);
}

interface PreviewOptions {
  port?: number;
  format?: 'svg' | 'png';
  open?: boolean;
  debug?: boolean;
}

export const previewCommand = new Command('preview')
  .description('Preview a template with hot module replacement')
  .argument('<template>', 'Template name to preview')
  .argument('[props]', 'Template props as JSON string or path to JSON file')
  .option('-p, --port <port>', 'Port to run the preview server on', '3000')
  .option('-f, --format <format>', 'Output format (svg or png)', 'png')
  .option('--no-open', 'Don\'t automatically open the browser')
  .option('--debug', 'Enable Satori debug mode (shows element bounding boxes)')
  .addHelpText('after', `
Examples:
  $ loopwind preview banner-hero
  $ loopwind preview banner-hero '{"title":"Hello World"}'
  $ loopwind preview banner-hero props.json
  $ loopwind preview banner-hero '{"title":"Test"}' --format svg
  $ loopwind preview banner-hero --port 8080 --no-open
`)
  .action(async (templateName: string, propsArg: string | undefined, options: PreviewOptions) => {
    try {
      console.log(chalk.blue('\n🎨 Starting preview server...\n'));

      // Get template path
      const templatePath = await getTemplatePathAsync(templateName);

      // Validate template exists
      try {
        await fs.access(templatePath);
      } catch {
        console.error(chalk.red(`✖ Template "${templateName}" not found`));
        if (templateName.endsWith('.tsx')) {
          console.log(chalk.dim(`  Make sure the file exists at: ${templatePath}`));
        } else {
          console.log(chalk.dim(`  Run ${chalk.cyan('loopwind list')} to see available templates`));
        }
        process.exit(1);
      }

      // Parse props
      let props: Record<string, any> = {};
      if (propsArg) {
        if (propsArg.startsWith('{')) {
          try {
            props = JSON.parse(propsArg);
          } catch (error) {
            console.error(chalk.red('✖ Invalid JSON props'));
            process.exit(1);
          }
        } else {
          try {
            const propsContent = await fs.readFile(propsArg, 'utf-8');
            props = JSON.parse(propsContent);
          } catch (error) {
            console.error(chalk.red(`✖ Could not read props file: ${propsArg}`));
            process.exit(1);
          }
        }
      }

      // Load template meta to check if it's a video
      const meta = await loadTemplateMeta(templateName);
      const requestedPort = typeof options.port === 'string' ? parseInt(options.port) : (options.port || 3000);

      // Find an available port
      const port = await findAvailablePort(requestedPort);
      if (port !== requestedPort) {
        console.log(chalk.yellow(`⚠ Port ${requestedPort} is in use, using ${port} instead\n`));
      }

      // Check if this is a video template
      if (meta.type === 'video' || meta.video) {
        console.log(chalk.magenta('🎬 Detected video template, starting video preview...\n'));

        const { server, cleanup } = await startVideoPreview({
          templateName,
          templatePath,
          props,
          meta,
          port,
          open: options.open !== false,
          debug: options.debug
        });

        console.log(chalk.green('✓ Video preview server started\n'));
        console.log(chalk.cyan('  Local: ') + chalk.underline(`http://localhost:${port}`));
        console.log(chalk.dim(`\n  Duration: ${meta.video.duration}s @ ${meta.video.fps}fps`));
        console.log(chalk.dim('  Press Ctrl+C to stop\n'));

        // Handle cleanup
        const handleExit = async () => {
          console.log(chalk.yellow('\n\n👋 Shutting down video preview...'));
          await cleanup();
          process.exit(0);
        };

        process.on('SIGINT', handleExit);
        process.on('SIGTERM', handleExit);

        return;
      }

      // Create Express app for image preview
      const app = express();
      const format = options.format || 'png';

      // Store the latest render
      let latestRender: string | Buffer = '';
      let lastError: string | null = null;
      let clients: Set<any> = new Set();

      // Function to render template
      const renderTemplate = async () => {
        try {
          lastError = null;

          // Load and validate metadata
          const { loadTemplateMeta } = await import('../lib/utils.js');
          const meta = await loadTemplateMeta(templateName);

          // Validate dimensions
          if (!meta.size || !meta.size.width || !meta.size.height) {
            throw new Error('Template metadata is missing size.width or size.height');
          }

          if (meta.size.width <= 0 || meta.size.height <= 0) {
            throw new Error(`Invalid template dimensions: ${meta.size.width}x${meta.size.height}`);
          }

          if (format === 'svg') {
            latestRender = await renderToSVG(templateName, props, { debug: options.debug });
          } else {
            // First render to SVG to validate it
            const svg = await renderToSVG(templateName, props, { debug: options.debug });

            // Validate SVG contains valid dimensions
            if (!svg.includes('width=') || !svg.includes('height=')) {
              throw new Error('Generated SVG is missing width or height attributes');
            }

            // Convert to PNG (this is where resvg can crash)
            const { renderToPNG } = await import('../lib/renderer.js');
            latestRender = await renderToPNG(templateName, props, { debug: options.debug });
          }

          console.log(chalk.green('✓ Template rendered'));

          // Notify all connected clients to refresh
          clients.forEach(res => {
            res.write('data: reload\n\n');
          });
        } catch (error: any) {
          lastError = error.message || String(error);
          console.error(chalk.red('✖ Render error:'), lastError);

          // Provide helpful suggestions
          if (lastError && (lastError.includes('display: flex') || lastError.includes('Satori'))) {
            console.log(chalk.yellow('\n  💡 Common fixes:'));
            console.log(chalk.dim('     • Add tw("flex") to containers with multiple children'));
            console.log(chalk.dim('     • Ensure all props match the template requirements'));
            console.log(chalk.dim('     • Try --format svg to see the raw SVG output\n'));
          } else if (lastError && lastError.includes('dimensions')) {
            console.log(chalk.yellow('\n  💡 Check your template metadata for valid size.width and size.height\n'));
          }
        }
      };

      // Initial render
      console.log(chalk.dim('Performing initial render...'));
      await renderTemplate();

      // Show helpful tip if using PNG format
      if (format === 'png') {
        console.log(chalk.dim('\n💡 Tip: If the preview crashes, try:'));
        console.log(chalk.dim(`   ${chalk.cyan(`loopwind preview ${templateName} --format svg`)}`));
        console.log(chalk.dim('   This helps identify template issues without PNG conversion.\n'));
      }

      // Serve the preview page
      app.get('/', (req, res) => {
        const html = `
<!DOCTYPE html>
<html>
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <title>Preview: ${templateName}</title>
  <style>
    * {
      margin: 0;
      padding: 0;
      box-sizing: border-box;
    }
    body {
      background: #0a0a0a;
      color: #ffffff;
      font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif;
      min-height: 100vh;
      display: flex;
      flex-direction: column;
    }
    .header {
      background: #18181b;
      border-bottom: 1px solid #27272a;
      padding: 1rem 2rem;
      display: flex;
      justify-content: space-between;
      align-items: center;
    }
    .header h1 {
      font-size: 1.25rem;
      font-weight: 600;
    }
    .badge {
      background: #3b82f6;
      color: white;
      padding: 0.25rem 0.75rem;
      border-radius: 0.375rem;
      font-size: 0.875rem;
      font-weight: 500;
    }
    .container {
      flex: 1;
      display: flex;
      align-items: center;
      justify-content: center;
      padding: 2rem;
      overflow: auto;
    }
    .image-wrapper {
      max-width: 100%;
      max-height: 100%;
      box-shadow: 0 20px 25px -5px rgba(0, 0, 0, 0.5);
      border-radius: 0.5rem;
      overflow: hidden;
    }
    img {
      display: block;
      max-width: 100%;
      height: auto;
    }
    .error {
      background: #7f1d1d;
      border: 1px solid #991b1b;
      color: #fecaca;
      padding: 1rem 1.5rem;
      border-radius: 0.5rem;
      font-family: 'Courier New', monospace;
      white-space: pre-wrap;
      max-width: 800px;
    }
  </style>
</head>
<body>
  <div class="header">
    <h1>loopwind preview: ${templateName}</h1>
    <span class="badge">${format.toUpperCase()}</span>
  </div>
  <div class="container" id="container">
    ${lastError ? `<div class="error">${lastError}</div>` : `
      <div class="image-wrapper">
        <img src="/render.${format}?t=${Date.now()}" alt="Template preview" />
      </div>
    `}
  </div>
  <script>
    const eventSource = new EventSource('/events');
    eventSource.onmessage = (event) => {
      if (event.data === 'reload') {
        // Always reload the whole page to ensure metadata changes (like size) are reflected
        window.location.reload();
      }
    };
  </script>
</body>
</html>
        `;
        res.send(html);
      });

      // Serve the rendered image/svg
      app.get(`/render.${format}`, (req, res) => {
        if (lastError) {
          res.status(500).send(lastError);
          return;
        }

        if (format === 'svg') {
          res.setHeader('Content-Type', 'image/svg+xml');
          res.send(latestRender);
        } else {
          res.setHeader('Content-Type', 'image/png');
          res.send(latestRender);
        }
      });

      // Server-sent events for HMR
      app.get('/events', (req, res) => {
        res.setHeader('Content-Type', 'text/event-stream');
        res.setHeader('Cache-Control', 'no-cache');
        res.setHeader('Connection', 'keep-alive');
        res.flushHeaders();

        clients.add(res);

        req.on('close', () => {
          clients.delete(res);
        });
      });

      // Start server
      const server = app.listen(port, () => {
        console.log(chalk.green('✓ Preview server started\n'));
        console.log(chalk.cyan('  Local: ') + chalk.underline(`http://localhost:${port}`));
        console.log(chalk.dim('\n  Press Ctrl+C to stop\n'));

        // Open browser if requested
        if (options.open !== false) {
          import('open').then(({ default: open }) => {
            open(`http://localhost:${port}`);
          }).catch(() => {
            // Silently fail if open package is not available
          });
        }
      });

      // Watch for changes in the template directory
      const templateDir = path.dirname(templatePath);
      const watcher = watch(templateDir, {
        persistent: true,
        ignoreInitial: true,
      });

      watcher.on('change', async (filePath) => {
        console.log(chalk.blue(`\n📝 ${path.basename(filePath)} changed`));
        await renderTemplate();
      });

      // Handle cleanup
      const cleanup = () => {
        console.log(chalk.yellow('\n\n👋 Shutting down preview server...'));
        watcher.close();
        server.close();
        process.exit(0);
      };

      process.on('SIGINT', cleanup);
      process.on('SIGTERM', cleanup);

    } catch (error: any) {
      console.error(chalk.red('✖ Error:'), error.message);
      process.exit(1);
    }
  });
