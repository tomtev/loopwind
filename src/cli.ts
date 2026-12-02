#!/usr/bin/env node

import { Command } from 'commander';
import { addCommand } from './commands/add.js';
import { listCommand } from './commands/list.js';
import { renderCommand } from './commands/render.js';
import { validateCommand } from './commands/validate.js';
import { initCommand } from './commands/init.js';
import { defaultCommand } from './commands/default.js';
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
  .option('-d, --dir <path>', 'loopwind directory (default: ./loopwind)')
  .hook('preAction', (thisCommand) => {
    const dir = thisCommand.opts().dir;
    if (dir) process.env.LOOPWIND_DIR = dir;
  })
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
  .option('-o, --out <file>', 'Output file path (default: loopwind/out/<template>.<ext>)')
  .option('--format <format>', 'Output format: png, svg, webp, jpg (images) or mp4, gif (videos)', 'png')
  .option('--frames-only', 'Render video frames only (no encoding)')
  .option('--crf <number>', 'Video quality (0-51, lower = better quality)', '23')
  .option('--ffmpeg', 'Use FFmpeg for faster encoding (requires FFmpeg installed)')
  .option('--debug', 'Enable Satori debug mode (shows element bounding boxes)')
  .addHelpText('after', `
Examples:
  Render a file directly:
    $ loopwind render banner.tsx '{"title":"Hello World"}'
    $ loopwind render ./my-video/video.tsx props.json --out video.mp4

  Render from loopwind/templates/ (output goes to loopwind/out/):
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
  .command('init [dir]')
  .description('Create loopwind/ with loopwind.json, templates/ and out/ (or <dir>)')
  .action(initCommand);

program.parse();
