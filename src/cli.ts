#!/usr/bin/env node

import { Command } from 'commander';
import { addCommand } from './commands/add.js';
import { listCommand } from './commands/list.js';
import { renderCommand } from './commands/render.js';
import { validateCommand } from './commands/validate.js';
import { initCommand } from './commands/init.js';
import { defaultCommand } from './commands/default.js';
import { previewCommand } from './commands/preview.js';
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
  .description('Render a template to an image or video')
  .option('-p, --props <file>', 'Props file (JSON) - deprecated, use positional argument instead')
  .option('-o, --out <file>', 'Output file path')
  .option('--format <format>', 'Output format (png, svg, webp, jpg, jpeg)', 'png')
  .option('--frames-only', 'Render video frames only (no encoding)')
  .option('--crf <number>', 'Video quality (0-51, lower = better quality)', '23')
  .option('--ffmpeg', 'Use FFmpeg for faster encoding (requires FFmpeg installed)')
  .option('--debug', 'Enable Satori debug mode (shows element bounding boxes)')
  .addHelpText('after', `
Examples:
  Images:
    $ loopwind render banner-hero '{"title":"Hello World"}'
    $ loopwind render banner-hero props.json
    $ loopwind render banner-hero '{"title":"Test"}' --format svg
    $ loopwind render banner-hero props.json --format webp --out banner.webp

  Videos (serverless-compatible by default):
    $ loopwind render my-video '{"title":"Video Title"}'
    $ loopwind render my-video props.json --out video.mp4
    $ loopwind render my-video '{"title":"Test"}' --crf 20       # Higher quality
    $ loopwind render my-video props.json --ffmpeg               # 2x faster (needs FFmpeg)
    $ loopwind render my-video props.json --frames-only          # Just export frames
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

// design preview <template> [props]
program.addCommand(previewCommand);

program.parse();
