// Render worker for loopwind canvas. Stays running and renders frames on request, so the canvas
// pays the CLI start (modules, fonts) once instead of per frame.
//
// argv: <dist dir> <loopwind dir>
// stdin, one JSON job per line:
//   { "id": 1, "cmd": "meta",   "template": "x" }
//   { "id": 2, "cmd": "frame",  "template": "x", "frame": 12, "width": 120, "props": {} } → raw RGBA, `width` px wide
//     Required props missing from `props` get example values (the ones `loopwind list` shows).
//   { "id": 3, "cmd": "reload" }                                              → forget compiled templates
// stdout, one JSON reply per line: { "id", "ok": true, ... } or { "id", "ok": false, "error" }
import path from 'node:path';
import readline from 'node:readline';
import { pathToFileURL } from 'node:url';

const [, , distDir, loopwindDir] = process.argv;
// stdout carries replies only: anything a template or the renderer prints goes to stderr instead
const reply = process.stdout.write.bind(process.stdout);
process.stdout.write = process.stderr.write.bind(process.stderr);
console.log = console.info = console.warn = (...a) => process.stderr.write(a.join(' ') + '\n');
process.env.LOOPWIND_DIR = path.resolve(loopwindDir);
const load = (rel) => import(pathToFileURL(path.join(distDir, rel)).href);
const renderer = await load('lib/renderer.js');
const utils = await load('lib/utils.js');
const takumi = await load('lib/takumi.js');
const propSpec = await load('lib/prop-spec.js');
try { await takumi.getRenderer(await renderer.loadDefaultFonts()); } catch {}

const send = (msg) => reply(JSON.stringify(msg) + '\n');

/** The given props, plus an example value for each required prop they leave out */
function withExamples(spec = {}, given = {}) {
  const props = { ...given };
  for (const [name, p] of Object.entries(spec)) {
    if (props[name] === undefined && propSpec.isRequired(p)) props[name] = propSpec.exampleValue(name, p);
  }
  return props;
}

async function meta(template) {
  const m = await utils.loadTemplateMeta(template);
  const video = m.type === 'video' && m.video ? m.video : null;
  return {
    type: video ? 'video' : (m.type || 'image'),
    width: m.size?.width ?? 1200,
    height: m.size?.height ?? 630,
    fps: video?.fps ?? 0,
    frames: video ? Math.max(1, Math.floor(video.fps * video.duration)) : 1,
  };
}

async function frame(job) {
  const m = await meta(job.template);
  const spec = (await utils.loadTemplateMeta(job.template)).props;
  const scale = Math.max(0.02, job.width / m.width);
  const props = withExamples(spec, job.props);
  if (m.type === 'video') Object.assign(props, { frame: job.frame, progress: job.frame / m.frames });
  const buf = await renderer.renderToRaster(job.template, props, { format: 'raw', scale });
  const w = Math.round(m.width * scale);
  const h = Math.floor(buf.length / 4 / w);
  return { width: w, height: h, rgba: buf.toString('base64') };
}

const rl = readline.createInterface({ input: process.stdin });
for await (const line of rl) {
  if (!line.trim()) continue;
  let job;
  try { job = JSON.parse(line); } catch { continue; }
  try {
    if (job.cmd === 'meta') send({ id: job.id, ok: true, ...(await meta(job.template)) });
    else if (job.cmd === 'frame') send({ id: job.id, ok: true, ...(await frame(job)) });
    else if (job.cmd === 'reload') { renderer.clearTemplateCache(); send({ id: job.id, ok: true }); }
    else send({ id: job.id, ok: false, error: `unknown cmd ${job.cmd}` });
  } catch (e) {
    send({ id: job.id, ok: false, error: String(e?.message || e).split('\n')[0] });
  }
}
