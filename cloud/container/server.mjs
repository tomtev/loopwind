// Tiny HTTP server: write the posted loopwind project to a temp dir,
// run `loopwind render`, return the file. No state between requests.
import http from 'node:http';
import { spawn } from 'node:child_process';
import fs from 'node:fs/promises';
import os from 'node:os';
import path from 'node:path';
import { createRequire } from 'node:module';
import { fileURLToPath } from 'node:url';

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

// Running renders by job id, so they can be cancelled; finished outputs wait here until fetched.
const running = new Map();
const results = new Map();

// At most this many renders at once per container (each video render peaks around 1.3 GB);
// the rest wait their turn here instead of running out of memory together.
const MAX_PARALLEL = Number(process.env.LOOPWIND_MAX_PARALLEL) || 2;
// The Worker allows a few jobs per team; anything past this is refused rather than queued.
const MAX_WAITING = 6;
let active = 0;
const waiting = [];
async function slot(isGone) {
  while (active >= MAX_PARALLEL) await new Promise((r) => waiting.push(r));
  if (isGone()) { waiting.shift()?.(); return null; }
  active++;
  return () => { active--; waiting.shift()?.(); };
}

/** Run a render once a slot is free; null when the caller went away while it waited. */
async function run(args, cwd, opts = {}) {
  const release = await slot(opts.isGone ?? (() => false));
  if (!release) return null;
  try { return await runNow(args, cwd, opts); } finally { release(); }
}

// A CLI process that has already loaded (warm.mjs) waits for the next render, so a render skips
// the CLI's ~0.5s start. It runs one render and exits; the next spare starts at once.
const WARM = path.join(path.dirname(fileURLToPath(import.meta.url)), 'warm.mjs');
const startWarm = () => {
  const child = spawn(process.execPath, [WARM], { env: { ...process.env, FORCE_COLOR: '0', CI: '1' } });
  child.on('error', () => {});
  return child;
};
let spare = startWarm();
function takeWarm() {
  let child = spare;
  if (child.exitCode !== null || child.signalCode !== null) child = startWarm(); // the spare died: use a fresh one
  spare = startWarm();
  return child;
}

function runNow(args, cwd, { jobId, onProgress, isGone } = {}) {
  return new Promise((resolve) => {
    const started = Date.now(); // render time is billed: count from here, not from the wait for a slot
    const child = takeWarm();
    // Absolute paths only: the warm process loaded before it knew this cwd
    child.stdin.end(JSON.stringify({
      args,
      cwd,
      env: { LOOPWIND_DIR: path.join(cwd, 'loopwind'), LOOPWIND_PROGRESS: onProgress ? '1' : '0' },
    }) + '\n');
    if (jobId) running.set(jobId, child);
    const stopIfGone = setInterval(() => { if (isGone?.()) child.kill('SIGTERM'); }, 1000);
    let output = '';
    let pending = '';
    const keep = () => { if (output.length > 32000) output = output.slice(-16000); };
    child.stdout.on('data', (d) => { output += d; keep(); });
    child.stderr.on('data', (d) => {
      pending += d;
      const lines = pending.split('\n');
      pending = lines.pop();
      for (const line of lines) {
        if (line.startsWith('@@progress ')) {
          try { onProgress?.(JSON.parse(line.slice(11))); } catch {}
        } else output += line + '\n';
      }
      keep();
    });
    const timer = setTimeout(() => { child.kill('SIGKILL'); output += '\nRender timed out'; }, RENDER_TIMEOUT_MS);
    child.on('close', (code, signal) => {
      clearTimeout(timer);
      clearInterval(stopIfGone);
      if (jobId) running.delete(jobId);
      resolve({ code, cancelled: signal === 'SIGTERM', output: output.slice(-8000), renderMs: Date.now() - started });
    });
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
  const { files, template = 'video-template', props = {}, format = 'mp4', jobId, stream = false } = body;
  if (!FORMATS[format]) return json(res, 400, { error: `Unsupported format: ${format}` });
  if (waiting.length >= MAX_WAITING) return json(res, 503, { error: 'This render machine is busy. Try again in a minute.' });
  // A caller that went away (disconnect, cancelled job) stops its render: unbilled work never runs on.
  let gone = false;
  res.on('close', () => {
    if (res.writableEnded) return;
    gone = true;
    if (jobId) running.get(jobId)?.kill('SIGTERM');
  });
  res.on('error', () => {}); // writes after the caller left must not crash the server
  const isGone = () => gone;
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
    const args = ['render', template, JSON.stringify(props), '--format', format, '--out', outFile];
    if (format === 'mp4') args.push('--ffmpeg'); // ffmpeg is installed in the image
    const summary = (output) => output.split('\n').filter((l) => /encoder|SVG \+ RGBA|ms$/i.test(l)).join(' | ').slice(0, 500);

    if (stream) {
      // NDJSON: {"type":"progress",…} lines while rendering, then {"type":"done"|"error"|"cancelled",…}.
      // The output is then fetched with GET /result/<jobId>.
      res.writeHead(200, { 'content-type': 'application/x-ndjson' });
      const send = (event) => res.write(JSON.stringify(event) + '\n');
      send({ type: 'progress', stage: 'Starting' });
      // Template code writes to stderr too: only stage/done/total are taken from a progress line.
      const onProgress = (p) => send({ type: 'progress', stage: String(p?.stage ?? ''), done: p?.done, total: p?.total });
      const ran = await run(args, work, { jobId, onProgress, isGone });
      if (!ran) return res.end();
      const { code, cancelled, output, renderMs } = ran;
      let data;
      try { data = await fs.readFile(outFile); } catch { data = null; }
      // renderMs on every outcome: failed, timed-out and cancelled renders are billed for the time they ran.
      if (cancelled) send({ type: 'cancelled', renderMs });
      else if (code !== 0 || !data) send({ type: 'error', error: code === null ? 'Render timed out after 5 minutes' : 'Render failed', exitCode: code, log: output, renderMs });
      else {
        results.set(jobId, data);
        setTimeout(() => results.delete(jobId), 5 * 60 * 1000).unref();
        send({ type: 'done', renderMs, bytes: data.length, log: summary(output) });
      }
      return res.end();
    }

    const ran = await run(args, work, { jobId, isGone });
    if (!ran) return;
    const { code, output, renderMs } = ran;

    let data;
    try { data = await fs.readFile(outFile); } catch { data = null; }
    if (code !== 0 || !data) return json(res, 422, { error: 'Render failed', exitCode: code, log: output, renderMs });

    res.writeHead(200, {
      'content-type': FORMATS[format],
      'content-length': data.length,
      'x-render-ms': String(renderMs),
      // Which encoder ran and how long frames took, from the CLI log (for cost tuning).
      'x-render-log': encodeURIComponent(summary(output)),
    });
    res.end(data);
  } catch (e) {
    json(res, 500, { error: e.message });
  } finally {
    fs.rm(work, { recursive: true, force: true }).catch(() => {});
  }
}

const server = http.createServer((req, res) => {
  if (req.method === 'GET' && req.url === '/health') {
    return json(res, 200, { ok: true, node: process.version, cli: CLI });
  }
  if (req.method === 'POST' && req.url === '/render') return handleRender(req, res);
  const m = req.url.match(/^\/(result|cancel)\/([\w-]+)$/);
  if (m && m[1] === 'result' && req.method === 'GET') {
    const data = results.get(m[2]);
    if (!data) return json(res, 404, { error: 'No result' });
    results.delete(m[2]);
    res.writeHead(200, { 'content-length': data.length });
    return res.end(data);
  }
  if (m && m[1] === 'cancel' && req.method === 'POST') {
    const child = running.get(m[2]);
    child?.kill('SIGTERM');
    return json(res, 200, { cancelled: !!child });
  }
  json(res, 404, { error: 'Not found' });
}).listen(PORT, () => console.log(`loopwind render container on :${PORT}`));

// The platform stops an idle container with SIGTERM (sleepAfter). Node running as PID 1 ignores
// SIGTERM unless it handles it, so without this the container never stops: it kept running (and
// billing) and held one of the max_instances slots, so other teams' containers couldn't start.
function shutdown(signal) {
  console.log(`${signal}: stopping ${running.size} render(s) and exiting`);
  for (const child of running.values()) child.kill('SIGTERM');
  spare.kill('SIGTERM');
  server.close();
  setTimeout(() => process.exit(0), running.size ? 2000 : 0).unref();
}
process.on('SIGTERM', () => shutdown('SIGTERM'));
process.on('SIGINT', () => shutdown('SIGINT'));
