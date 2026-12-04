// Re-render every gallery preview (website/public/templates) and its poster (public/posters).
// Every template renders in the dark brand (website/loopwind/loopwind.json) and the light brand
// (website/loopwind-light/loopwind.json, same templates). The category's default brand (defaultBrand in
// templates.ts) goes to mediaSrc; the other to /templates/<brand>/, posters to /posters/<brand>/.
// BRANDS=default or BRANDS=alt renders only one of them.
// Then run scripts/build-gallery-thumbs.sh for the gallery's small versions.
//
//   node --experimental-strip-types scripts/render-gallery.mjs
//   ONLY=names.txt node --experimental-strip-types scripts/render-gallery.mjs   # just these names
//   CATEGORY=ecommerce node --experimental-strip-types scripts/render-gallery.mjs
import { execFileSync, execFile } from 'node:child_process';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';

const ROOT = path.join(path.dirname(new URL(import.meta.url).pathname), '..');
const S = fs.mkdtempSync(path.join(os.tmpdir(), 'loopwind-gallery-'));
const WEB = path.join(ROOT, 'website');
const CLI = path.join(ROOT, 'dist/cli.js');
fs.copyFileSync(path.join(WEB, 'src/data/templates.ts'), `${S}/tpl.ts`);
const { templates: all, defaultBrand, brandPath } = await import(`${S}/tpl.ts?${Date.now()}`);
const only = process.env.ONLY ? new Set(fs.readFileSync(process.env.ONLY, 'utf8').split(/\s+/).filter(Boolean)) : null;
const templates = all.filter((t) => (!only || only.has(t.name)) && (!process.env.CATEGORY || t.category === process.env.CATEGORY));
const DIR = { dark: 'loopwind', light: 'loopwind-light' };
const other = (b) => (b === 'dark' ? 'light' : 'dark');
const which = process.env.BRANDS || 'both';
const variants = templates.flatMap((t) => [
  ...(which !== 'alt' ? [{ t, brand: defaultBrand(t) }] : []),
  ...(which !== 'default' ? [{ t, brand: other(defaultBrand(t)) }] : []),
]);

const dims = (f) => {
  try { return execFileSync('ffprobe', ['-v', 'error', '-select_streams', 'v', '-show_entries', 'stream=width,height', '-of', 'csv=p=0', f]).toString().trim(); } catch { return 'none'; }
};
const run = (args) => new Promise((res) => execFile('node', [CLI, ...args], { cwd: WEB, maxBuffer: 1 << 26 }, (err, out, errOut) => res(err ? (errOut || out || String(err)).split('\n').filter((l) => /rror|✖/.test(l)).slice(0, 2).join(' ') || 'failed' : null)));

const jobs = variants.map(({ t, brand }) => async () => {
  const out = path.join(WEB, 'public', brandPath(t, t.mediaSrc, brand));
  fs.mkdirSync(path.dirname(out), { recursive: true });
  const before = dims(out);
  const pf = `${S}/props-${t.name}.json`;
  fs.writeFileSync(pf, JSON.stringify(t.props || {}));
  const err = await run(['render', t.name, pf, '--dir', DIR[brand], '--out', out]);
  const after = dims(out);
  return `${err ? 'FAIL' : before === after || before === 'none' ? 'ok  ' : 'SIZE'} ${t.name} ${brand} ${before}${before === after ? '' : ' → ' + after}${err ? ' ' + err : ''}`;
});
// The site's own share image: loopwind-og at 2x
if (!only && !process.env.CATEGORY) jobs.push(async () => {
  const out = path.join(WEB, 'public/og-image.png');
  const before = dims(out);
  const err = await run(['render', 'loopwind-og', '--dir', 'loopwind', '--out', out]);
  return `${err ? 'FAIL' : 'ok  '} loopwind-og ${before} → ${dims(out)} ${err || ''}`;
});

const results = [];
let i = 0;
const N = Math.max(2, Math.floor(os.cpus().length / 3));
await Promise.all(Array.from({ length: N }, async () => { while (i < jobs.length) { const j = jobs[i++]; const r = await j(); results.push(r); console.log(r); } }));

// Posters: a frame from the middle of each video, at most 1080px wide
for (const { t, brand } of variants.filter((v) => v.t.type === 'video')) {
  const v = path.join(WEB, 'public', brandPath(t, t.mediaSrc, brand));
  if (!fs.existsSync(v)) continue;
  const p = path.join(WEB, 'public', brandPath(t, `/posters/${t.name}.jpg`, brand));
  fs.mkdirSync(path.dirname(p), { recursive: true });
  const d = parseFloat(execFileSync('ffprobe', ['-v', 'error', '-show_entries', 'format=duration', '-of', 'csv=p=0', v]).toString());
  execFileSync('ffmpeg', ['-loglevel', 'error', '-y', '-ss', String(d * 0.5), '-i', v, '-frames:v', '1', '-q:v', '3', '-vf', "scale='min(iw,1080)':-2", p]);
}
console.log('DONE', results.filter((r) => !r.startsWith('ok')).length, 'not ok');
