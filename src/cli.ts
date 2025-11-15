#!/usr/bin/env node

import { Command } from 'commander';
import { addCommand } from './commands/add.js';
import { listCommand } from './commands/list.js';
import { renderCommand } from './commands/render.js';
import { validateCommand } from './commands/validate.js';
import { initCommand } from './commands/init.js';
import { defaultCommand } from './commands/default.js';

const program = new Command();

program
  .name('dsgn')
  .description('A template-based CLI tool for generating images and videos using Tailwind CSS + Satori')
  .version('0.1.0')
  .action(defaultCommand);

// design add <template>
program
  .command('add <template>')
  .description('Install a template from the registry')
  .option('-r, --registry <url>', 'Custom registry URL', 'https://design.unpeel.dev/r')
  .action(addCommand);

// design list
program
  .command('list')
  .description('List all installed templates')
  .action(listCommand);

// design render <template>
program
  .command('render <template>')
  .description('Render a template to an image or video')
  .option('-p, --props <file>', 'Props file (JSON)')
  .option('-o, --out <file>', 'Output file path')
  .option('--video', 'Render as video instead of image')
  .option('--format <format>', 'Output format (png, svg, webp)', 'png')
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

program.parse();
