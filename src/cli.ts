#!/usr/bin/env node

import { Command } from 'commander';
import { addCommand } from './commands/add.js';
import { listCommand } from './commands/list.js';
import { renderCommand } from './commands/render.js';
import { validateCommand } from './commands/validate.js';
import { initCommand } from './commands/init.js';
import { defaultCommand } from './commands/default.js';
// Platform commands (commented out for now)
// import { loginCommand } from './commands/login.js';
// import { logoutCommand } from './commands/logout.js';
// import { whoamiCommand } from './commands/whoami.js';
// import { publishCommand } from './commands/publish.js';
// import { templatesCommand } from './commands/templates.js';
// import { unpublishCommand } from './commands/unpublish.js';
import { readFileSync } from 'fs';
import { fileURLToPath } from 'url';
import { dirname, join } from 'path';

const __filename = fileURLToPath(import.meta.url);
const __dirname = dirname(__filename);
const packageJson = JSON.parse(readFileSync(join(__dirname, '../package.json'), 'utf-8'));

const program = new Command();

program
  .name('loopwind')
  .description('A template-based CLI tool for generating images and videos using Tailwind CSS + Satori')
  .version(packageJson.version)
  .action(defaultCommand);

// design add <template>
program
  .command('add <template>')
  .description('Install a template from the registry')
  .option('-r, --registry <url>', 'Custom registry URL', 'https://loopwind.dev/r')
  .action(addCommand);

// design list
program
  .command('list')
  .description('List all installed templates')
  .action(listCommand);

// design render <template> [props]
program
  .command('render <template> [props]')
  .description('Render a template file to an image or video')
  .option('-p, --props <file>', 'Props file (JSON) - deprecated, use positional argument instead')
  .option('-o, --out <file>', 'Output file path')
  .option('--format <format>', 'Output format (png, svg, webp, jpg, jpeg)', 'png')
  .option('--frames-only', 'Render video frames only (no encoding)')
  .option('--crf <number>', 'Video quality (0-51, lower = better quality)', '23')
  .option('--ffmpeg', 'Use FFmpeg for faster encoding (requires FFmpeg installed)')
  .option('--debug', 'Enable Satori debug mode (shows element bounding boxes)')
  .addHelpText('after', `
Examples:
  Render a file directly:
    $ loopwind render banner.tsx '{"title":"Hello World"}'
    $ loopwind render ./my-video/video.tsx props.json --out video.mp4

  Render from .loopwind/:
    $ loopwind render banner-hero '{"title":"Hello World"}'
    $ loopwind render banner-hero props.json --format webp --out banner.webp

  Video options:
    $ loopwind render video.tsx '{"title":"Test"}' --crf 20      # Higher quality
    $ loopwind render video.tsx props.json --ffmpeg              # 2x faster (needs FFmpeg)
    $ loopwind render video.tsx props.json --frames-only         # Just export frames
`)
  .action(renderCommand);

// design validate
program
  .command('validate [template]')
  .description('Validate template metadata')
  .action(validateCommand);

// design init
program
  .command('init')
  .description('Initialize a loopwind.json config file')
  .action(initCommand);

// Platform commands (commented out for now)
/*
// loopwind login
program
  .command('login')
  .description('Authenticate with Loopwind Platform')
  .action(loginCommand);

// loopwind logout
program
  .command('logout')
  .description('Log out from Loopwind Platform')
  .action(logoutCommand);

// loopwind whoami
program
  .command('whoami')
  .description('Show current user and organization')
  .action(whoamiCommand);

// loopwind publish [template]
program
  .command('publish [template]')
  .description('Publish a template to Loopwind Platform')
  .option('-n, --name <name>', 'Override template name')
  .option('-o, --org <org>', 'Organization to publish to (slug or name)')
  .addHelpText('after', `
Examples:
  Publish current directory:
    $ loopwind publish

  Publish a specific template:
    $ loopwind publish banner-hero
    $ loopwind publish ./my-template/template.tsx

  Publish with custom name:
    $ loopwind publish banner-hero --name my-banner

  Publish to a specific organization:
    $ loopwind publish banner-hero --org my-company
`)
  .action(publishCommand);

// loopwind templates
program
  .command('templates')
  .description('List published templates')
  .action(templatesCommand);

// loopwind unpublish <name>
program
  .command('unpublish <name>')
  .description('Remove a template from Loopwind Platform')
  .action(unpublishCommand);
*/

program.parse();
