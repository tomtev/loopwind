// Run after npm run build. The four fictional listings are reused at each stage of a sale.
import { execFileSync } from 'node:child_process';
import { mkdtempSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';

process.chdir(fileURLToPath(new URL('../website/', import.meta.url)));
const homes = [
  ['1600585154340-be6161a56a0c', '18 Oak Lane', '4 beds    /    3 baths    /    2,450 sq ft', '$895,000', '$865,000', 'Sat 10–12', 'Grove Realty', '#14382e', '#eef2da'],
  ['1564013799919-ab600027ffc6', '7 Palm Court', '5 beds    /    4 baths    /    3,800 sq ft', '$1,590,000', '$1,495,000', 'Sun 2–4 PM', 'Pacific Homes', '#fff3df', '#143450'],
  ['1449158743715-0a90ebb6d2d8', '24 Pine Ridge', '1 bed    /    1 bath    /    640 sq ft', '$315,000', '$298,000', 'Sat 1–3 PM', 'Forest & Field', '#522610', '#f9dbc1'],
  ['1600047509358-9dc75507daeb', '92 West Avenue', '3 beds    /    2 baths    /    2,100 sq ft', '$760,000', '$739,000', 'Sun 10–12', 'Form Estates', '#f0edec', '#252326'],
];

function render(id, props) {
  const video = `public/templates/${id}.mp4`;
  const poster = `public/posters/${id}.jpg`;
  const thumb = `public/thumbs/${id}`;
  execFileSync(process.execPath, ['../dist/cli.js', 'render', 'listing-spotlight', JSON.stringify(props), '-o', video], { stdio: 'inherit' });
  const ffmpeg = (...args) => execFileSync('ffmpeg', ['-loglevel', 'error', '-y', ...args]);
  ffmpeg('-ss', '3.6', '-i', video, '-frames:v', '1', '-q:v', '3', poster);
  ffmpeg('-i', video, '-vf', 'scale=480:600', '-crf', '26', '-movflags', '+faststart', thumb + '.mp4');
  ffmpeg('-i', poster, '-vf', 'scale=480:600', thumb + '.jpg');
}

const dir = mkdtempSync(join(tmpdir(), 'loopwind-listings-'));
try {
  for (const [i, [source, address, facts, price, reduced, time, brand, ink, paper]] of homes.entries()) {
    const photo = join(dir, i + '.jpg');
    execFileSync('curl', ['-fsSL', `https://images.unsplash.com/photo-${source}?w=1350&q=85`, '-o', photo]);
    const base = { photo, address, facts, brand, ink, paper };
    const inverse = { ...base, ink: paper, paper: ink };
    render('listing-' + i, { ...base, status: 'Just listed', headline: price, action: 'Book a viewing' });
    render('listing-' + (i + 4), { ...inverse, status: 'Open house', headline: time, action: 'Reserve a spot' });
    render('listing-' + (i + 8), { ...base, status: 'New price', headline: reduced, action: 'Request a tour' });
    render('listing-' + (i + 12), { ...inverse, status: 'Just sold', facts: 'Thank you to our buyers and sellers',
      headline: brand, brand: '', action: 'Explore more homes' });
  }
} finally {
  rmSync(dir, { recursive: true, force: true });
}
