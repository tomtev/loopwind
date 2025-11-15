#!/usr/bin/env node

import { Command } from 'commander';
import { addCommand } from './commands/add.js';
import { listCommand } from './commands/list.js';
import { renderCommand } from './commands/render.js';
import { validateCommand } from './commands/validate.js';
import { initCommand } from './commands/init.js';
import { defaultCommand } from './commands/default.js';
import { previewCommand } from './commands/preview.js';

const program = new Command();

program
  .name('dsgn')
  .description('A template-based CLI tool for generating images and videos using Tailwind CSS + Satori')
  .version('0.2.0')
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
  .addHelpText('after', `
Examples:
  $ dsgn render banner-hero '{"title":"Hello World"}'
  $ dsgn render banner-hero props.json
  $ dsgn render banner-hero '{"title":"Test"}' --format svg
  $ dsgn render banner-hero '{"title":"Test"}' --out ./output.png
  $ dsgn render banner-hero props.json --format webp --out banner.webp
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
