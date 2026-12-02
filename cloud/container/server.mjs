// Tiny HTTP server: write the posted loopwind project to a temp dir,
// run `loopwind render`, return the file. No state between requests.
import http from 'node:http';
import { spawn } from 'node:child_process';
import fs from 'node:fs/promises';
import os from 'node:os';
import path from 'node:path';
import { createRequire } from 'node:module';

const require = createRequire(import.meta.url);
const CLI = path.join(path.dirname(require.resolve('loopwind/package.json')), 'dist', 'cli.js');
const DEFAULT_TEMPLATES = path.join(path.dirname(CLI), 'default-templates');

const PORT = Number(process.env.PORT || 8080);
const MAX_BODY = 20 * 1024 * 1024;
const RENDER_TIMEOUT_MS = 5 * 60 * 1000;
const FORMATS = { mp4: 'video/mp4', gif: 'image/gif', png: 'image/png', jpg: 'image/jpeg', webp: 'image/webp', svg: 'image/svg+xml' };

function readBody(req) {
  return new Promise((resolve, reject) => {
    const chunks = [];
    let size = 0;
    req.on('data', (c) => {
      size += c.length;
      if (size > MAX_BODY) { reject(new Error('Body too large')); req.destroy(); return; }
      chunks.push(c);
    });
    req.on('end', () => resolve(Buffer.concat(chunks)));
    req.on('error', reject);
  });
}

function json(res, status, body) {
  res.writeHead(status, { 'content-type': 'application/json' });
  res.end(JSON.stringify(body));
}

function run(args, cwd) {
  return new Promise((resolve) => {
    const child = spawn(process.execPath, [CLI, ...args], {
      cwd,
      env: { ...process.env, LOOPWIND_DIR: path.join(cwd, 'loopwind'), FORCE_COLOR: '0', CI: '1' },
    });
    let output = '';
    child.stdout.on('data', (d) => { output += d; });
    child.stderr.on('data', (d) => { output += d; });
    const timer = setTimeout(() => { child.kill('SIGKILL'); output += '\nRender timed out'; }, RENDER_TIMEOUT_MS);
    child.on('close', (code) => { clearTimeout(timer); resolve({ code, output: output.slice(-8000) }); });
  });
}

// Paths come from the client: keep them inside the project dir.
function safeJoin(root, rel) {
  const full = path.resolve(root, rel);
  if (!full.startsWith(root + path.sep)) throw new Error(`Invalid path: ${rel}`);
  return full;
}

async function handleRender(req, res) {
  let body;
  try {
    body = JSON.parse((await readBody(req)).toString('utf8'));
  } catch (e) {
    return json(res, 400, { error: e.message });
  }

  // files: { "templates/<name>/template.tsx": "<source>", "loopwind.json": "...", "templates/x/logo.png": "base64:..." }
  // Without files, the CLI's built-in starter templates are used ("video-template", "image-template").
  const { files, template = 'video-template', props = {}, format = 'mp4' } = body;
  if (!FORMATS[format]) return json(res, 400, { error: `Unsupported format: ${format}` });
  if (typeof template !== 'string' || !/^[\w.-]+$/.test(template)) return json(res, 400, { error: 'Invalid template name' });

  const work = await fs.mkdtemp(path.join(os.tmpdir(), 'lw-'));
  const projectDir = path.join(work, 'loopwind');
  try {
    if (files && typeof files === 'object') {
      for (const [rel, content] of Object.entries(files)) {
        const dest = safeJoin(projectDir, rel);
        await fs.mkdir(path.dirname(dest), { recursive: true });
        const data = typeof content === 'string' && content.startsWith('base64:')
          ? Buffer.from(content.slice(7), 'base64')
          : String(content);
        await fs.writeFile(dest, data);
      }
    } else {
      await fs.cp(DEFAULT_TEMPLATES, path.join(projectDir, 'templates'), { recursive: true });
    }
    await fs.mkdir(projectDir, { recursive: true });
    try { await fs.access(path.join(projectDir, 'loopwind.json')); }
    catch { await fs.writeFile(path.join(projectDir, 'loopwind.json'), '{}'); }

    const outFile = path.join(work, `out.${format}`);
    const started = Date.now();
    const args = ['render', template, JSON.stringify(props), '--format', format, '--out', outFile];
    if (format === 'mp4') args.push('--ffmpeg'); // ffmpeg is installed in the image
    const { code, output } = await run(args, work);
    const renderMs = Date.now() - started;

    let data;
    try { data = await fs.readFile(outFile); } catch { data = null; }
    if (code !== 0 || !data) return json(res, 422, { error: 'Render failed', exitCode: code, log: output });

    res.writeHead(200, {
      'content-type': FORMATS[format],
      'content-length': data.length,
      'x-render-ms': String(renderMs),
      // Which encoder ran and how long frames took, from the CLI log (for cost tuning).
      'x-render-log': encodeURIComponent(output.split('\n').filter((l) => /encoder|SVG \+ RGBA|ms$/i.test(l)).join(' | ').slice(0, 500)),
    });
    res.end(data);
  } catch (e) {
    json(res, 500, { error: e.message });
  } finally {
    fs.rm(work, { recursive: true, force: true }).catch(() => {});
  }
}

http.createServer((req, res) => {
  if (req.method === 'GET' && req.url === '/health') {
    return json(res, 200, { ok: true, node: process.version, cli: CLI });
  }
  if (req.method === 'POST' && req.url === '/render') return handleRender(req, res);
  json(res, 404, { error: 'Not found' });
}).listen(PORT, () => console.log(`loopwind render container on :${PORT}`));
