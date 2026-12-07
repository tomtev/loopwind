// A loopwind CLI process started before its render arrives. Starting the CLI (loading its modules,
// registering the bundled fonts with Takumi) takes ~0.5s on a 1 vCPU container; server.mjs keeps one
// of these ready, so a render doesn't wait for that. It reads one job from stdin, runs it as
// `loopwind <args>` and exits: still one process per render, so renders never share state.
//
// Job (one JSON line): { "args": ["render", …], "cwd": "/tmp/lw-…", "env": { "LOOPWIND_DIR": "…" } }
// Paths in args and env must be absolute: the CLI notes its working directory when it loads, before
// the job (and its cwd) arrives.
import path from 'node:path';
import { createRequire } from 'node:module';
import { pathToFileURL } from 'node:url';

const require = createRequire(import.meta.url);
const dist = path.join(path.dirname(require.resolve('loopwind/package.json')), 'dist');
const load = (rel) => import(pathToFileURL(path.join(dist, rel)).href);

const [, , renderer, takumi] = await Promise.all([
  load('commands/render.js'),
  load('lib/video-renderer.js'),
  load('lib/renderer.js'),
  load('lib/takumi.js'),
  import('commander'),
]);
// Projects without their own fonts render with exactly this font set.
try { await takumi.getRenderer(await renderer.loadDefaultFonts()); } catch {}

let line = '';
for await (const chunk of process.stdin) {
  line += chunk;
  if (line.includes('\n')) break;
}
if (!line.trim()) process.exit(0); // the server went away before giving us a job

const job = JSON.parse(line);
Object.assign(process.env, job.env || {});
process.chdir(job.cwd);
process.argv = [process.execPath, path.join(dist, 'cli.js'), ...job.args];
await load('cli.js');
