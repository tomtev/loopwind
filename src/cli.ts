#!/usr/bin/env node

import { Command, Option } from 'commander';
import { readFileSync } from 'fs';
import { fileURLToPath } from 'url';
import { dirname, join } from 'path';

const __filename = fileURLToPath(import.meta.url);
const __dirname = dirname(__filename);
const packageJson = JSON.parse(readFileSync(join(__dirname, '../package.json'), 'utf-8'));

// Each command's module loads only when that command runs: a render doesn't pay for the cloud,
// add or init code (startup counts on every render, and on a 1 vCPU render server it's ~0.5s).
const lazy = <M,>(load: () => Promise<M>, name: keyof M) =>
  async (...args: unknown[]) => ((await load())[name] as any)(...args);
const cloud = (name: string) =>
  async (...args: unknown[]) => {
    const m: any = await import('./commands/cloud.js');
    return m.cloudAction(m[name])(...args);
  };

const program = new Command();

program
  .name('loopwind')
  .description('A template-based CLI tool for generating images and videos from React + Tailwind CSS')
  .version(packageJson.version)
  .option('-d, --dir <path>', 'loopwind directory (default: ./loopwind)')
  .hook('preAction', (thisCommand) => {
    const dir = thisCommand.opts().dir;
    if (dir) process.env.LOOPWIND_DIR = dir;
  })
  .action(lazy(() => import('./commands/default.js'), 'defaultCommand'));

// design add <template>
program
  .command('add <template>')
  .description('Install a template from the registry')
  .option('-r, --registry <url>', 'Custom registry URL', 'https://loopwind.dev/r')
  .action(lazy(() => import('./commands/add.js'), 'addCommand'));

// design list
program
  .command('list')
  .description('List all installed templates')
  .action(lazy(() => import('./commands/list.js'), 'listCommand'));

// design render <template> [props]
program
  .command('render <template> [props]')
  .description('Render a template file to an image or video')
  .option('-p, --props <file>', 'Props file (JSON) - deprecated, use positional argument instead')
  .option('-o, --out <file>', 'Output file path (default: loopwind/out/<template>.<ext>)')
  .option('--format <format>', 'Output format: png, svg, webp, jpg (images) or mp4, gif (videos)', 'png')
  .option('--frames-only', 'Render video frames only (no encoding)')
  .option('--crf <number>', 'Video quality (0-51, lower = better quality)', '23')
  // FFmpeg is used automatically when installed; the flag is still accepted for old scripts
  .addOption(new Option('--ffmpeg').hideHelp())
  .option('--debug', 'Show element bounding boxes')
  .option('--at <time>', 'Video: render one frame to a PNG instead (1.2s, 1200ms or 50%)')
  .option('--sheet [count]', 'Video: render a contact sheet PNG of evenly spaced frames instead (default 12)')
  .option('--draft', 'Video: half frame rate and half size, for a quick timing check')
  .option('--open', 'Open the result when done')
  .option('--cloud', 'Render on loopwind Cloud (after loopwind login + link) and print a shareable link')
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
    $ loopwind render video.tsx props.json --frames-only         # Just export frames

  Check a video without playing it:
    $ loopwind render promo --sheet          # 12 frames in one PNG grid, with timestamps
    $ loopwind render promo --at 1.2s        # the frame at 1.2 seconds as a PNG
    $ loopwind render promo --draft --open   # quick half-size render, then open it

  On the cloud (after loopwind login and loopwind link):
    $ loopwind render promo --cloud          # renders your local files, prints a permanent link
`)
  .action(lazy(() => import('./commands/render.js'), 'renderCommand'));

// Cloud: sign in, link this folder to a team + project, sync templates
program
  .command('login')
  .description('Sign in to loopwind Cloud (opens the browser)')
  .action(cloud('loginCommand'));

program
  .command('logout')
  .description("Sign out and revoke this device's token")
  .action(cloud('logoutCommand'));

program
  .command('whoami')
  .description('Show who you are signed in as and the linked project')
  .action(cloud('whoamiCommand'));

program
  .command('link')
  .description('Link this loopwind folder to a team and project in the cloud')
  .option('--team <slug>', 'Team (skips the picker)')
  .option('--project <slug>', 'Project (created if it does not exist)')
  .option('-y, --yes', "Don't prompt: use --team/--project or the current link")
  .action(cloud('linkCommand'));

program
  .command('push')
  .description("Upload this folder's templates to the linked project")
  .option('-f, --force', "Replace the cloud's version even if it changed since your last pull")
  .action(cloud('pushCommand'));

program
  .command('pull')
  .description("Download the linked project's templates into this folder")
  .option('-f, --force', "Take the cloud's version of files you also changed")
  .action(cloud('pullCommand'));

// loopwind canvas
program
  .command('canvas')
  .description('All templates on a canvas in the terminal: drag, zoom, scrub videos, live reload')
  .option('--workers <n>', 'Render processes (default: half the CPUs, at most 4)')
  .action(lazy(() => import('./commands/canvas.js'), 'canvasCommand'));

// design validate
program
  .command('validate [template]')
  .description('Validate template metadata')
  .action(lazy(() => import('./commands/validate.js'), 'validateCommand'));

// design init
program
  .command('init [dir]')
  .description('Create loopwind/ with loopwind.json, templates/ and out/ (or <dir>)')
  .action(lazy(() => import('./commands/init.js'), 'initCommand'));

program.parse();
