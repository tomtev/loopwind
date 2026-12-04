// Homepage category cards (website/src/components/GalleryGrid.astro): a scrolling wall of each
// category's templates, rendered with the gallery-marquee template in the light brand from the
// gallery's small previews. Run after the gallery previews and thumbs are up to date:
//   node --experimental-strip-types scripts/render-home-marquees.mjs
import fs from 'node:fs'; import os from 'node:os'; import path from 'node:path'; import { execFileSync } from 'node:child_process';
const ROOT = path.join(path.dirname(new URL(import.meta.url).pathname), '..');
const WEB = path.join(ROOT, 'website');
process.chdir(WEB);
const OUT = fs.mkdtempSync(path.join(os.tmpdir(), 'loopwind-marquee-'));
fs.copyFileSync('src/data/templates.ts', `${OUT}/tpl.ts`);
const { templates, brandPath } = await import(`${OUT}/tpl.ts`);
const probe = (f) => {
  const [w, h, fr, n] = execFileSync('ffprobe', ['-v', 'error', '-select_streams', 'v', '-count_packets', '-show_entries', 'stream=width,height,r_frame_rate,nb_read_packets', '-of', 'csv=p=0', f]).toString().trim().split(',');
  const [a, b] = fr.split('/').map(Number);
  return { w: +w, h: +h, d: Math.round((+n * b / a) * 1000) / 1000 };
};
let seed = 7; const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
const shuffle = (a) => a.map((x) => [rnd(), x]).sort((p, q) => p[0] - q[0]).map((p) => p[1]);
const ROW_H = 231, TARGET = 2300;
const pick = (pool) => {
  const rows = [[], [], []]; const widths = [0, 0, 0];
  for (const t of shuffle(pool)) {
    const thumb = brandPath(t, `/thumbs/${t.name}.mp4`, 'light');
    const f = `public${thumb}`;
    if (!fs.existsSync(f)) continue;
    const p = probe(f);
    if (p.w / p.h > 2.6) continue; // very wide banners read poorly in a row
    const i = widths.indexOf(Math.min(...widths));
    if (widths[i] >= TARGET) break;
    rows[i].push({ src: `../../../public${thumb}`, ...p });
    widths[i] += Math.round(ROW_H * p.w / p.h) + 14;
  }
  return { rows, widths };
};
const vids = templates.filter((t) => t.type === 'video');
const sets = {
  ecommerce: vids.filter((t) => t.category === 'ecommerce'),
  saas: vids.filter((t) => t.category === 'saas'),
  app: vids.filter((t) => t.category === 'app'),
  social: vids.filter((t) => t.category === 'social'),
  scenes: vids.filter((t) => t.category === 'scenes'),
  all: vids,
};
for (const [k, pool] of Object.entries(sets)) {
  const { rows, widths } = pick(pool);
  // Gaps in the website's background colour, so the tiles read as separate cards on the page
  const siteBg = JSON.parse(fs.readFileSync('loopwind/loopwind.json', 'utf8')).colors.background;
  fs.writeFileSync(`${OUT}/marquee-${k}.json`, JSON.stringify({ gap: siteBg, rows }));
  console.log(k, rows.map((r) => r.length).join('/'), widths.join('/'));
}

fs.mkdirSync('public/marquees', { recursive: true });
for (const k of Object.keys(sets)) {
  const raw = `${OUT}/mq-${k}.mp4`;
  execFileSync('node', [path.join(ROOT, 'dist/cli.js'), 'render', 'gallery-marquee', `${OUT}/marquee-${k}.json`, '--dir', 'loopwind-light', '--out', raw], { stdio: 'inherit' });
  execFileSync('ffmpeg', ['-loglevel', 'error', '-y', '-i', raw, '-an', '-vf', 'scale=960:-2', '-c:v', 'libx264', '-preset', 'slow', '-crf', '27', '-pix_fmt', 'yuv420p', '-movflags', '+faststart', `public/marquees/${k}.mp4`]);
  execFileSync('ffmpeg', ['-loglevel', 'error', '-y', '-ss', '2', '-i', `public/marquees/${k}.mp4`, '-frames:v', '1', '-q:v', '4', `public/marquees/${k}.jpg`]);
  console.log('rendered', k);
}
