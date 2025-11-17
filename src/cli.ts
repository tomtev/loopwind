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
  .name('dsgn')
  .description('A template-based CLI tool for generating images and videos using Tailwind CSS + Satori')
  .version(packageJson.version)
  .action(defaultCommand);

// design add <template>
program
  .command('add <template>')
  .description('Install a template from the registry')
  .option('-r, --registry <url>', 'Custom registry URL', 'https://dsgncli.com/r')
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
  .option('--keep-frames', 'Keep frame files after encoding video')
  .option('--preset <preset>', 'FFmpeg encoding preset (ultrafast, fast, medium, slow)', 'fast')
  .option('--crf <number>', 'FFmpeg quality (0-51, lower = better quality)', '23')
  .addHelpText('after', `
Examples:
  Images:
    $ dsgn render banner-hero '{"title":"Hello World"}'
    $ dsgn render banner-hero props.json
    $ dsgn render banner-hero '{"title":"Test"}' --format svg
    $ dsgn render banner-hero props.json --format webp --out banner.webp

  Videos (requires ffmpeg):
    $ dsgn render my-video '{"title":"Video Title"}'
    $ dsgn render my-video props.json --out video.mp4
    $ dsgn render my-video '{"title":"Test"}' --preset ultrafast
    $ dsgn render my-video props.json --frames-only   # Just export frames
    $ dsgn render my-video props.json --keep-frames   # Keep frames after encoding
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
  .description('Initialize a dsgn.json config file')
  .action(initCommand);

// design preview <template> [props]
program.addCommand(previewCommand);

program.parse();
