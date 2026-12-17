// Run after npm run build. The landing pages and renders use the same sample data.
import { readFileSync, mkdirSync } from 'node:fs';
import { execFileSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';
process.chdir(fileURLToPath(new URL('../', import.meta.url)));
const campaigns = JSON.parse(readFileSync('website/src/data/ad-campaigns.json', 'utf8'));
mkdirSync('website/public/use-cases', { recursive: true });
for (const [slug, campaign] of Object.entries(campaigns)) {
  for (const [productIndex, product] of campaign.products.entries()) {
    if (process.env.ONLY && !process.env.ONLY.split(",").includes(`${slug}-${productIndex}`)) continue;
    for (const [locale, { headlines, ...props }] of Object.entries(product.languages)) {
      for (const [i, headline] of headlines.entries()) {
        const file = `website/public/use-cases/${slug}-${productIndex}-${locale}-${i}`;
        execFileSync(process.execPath, ['dist/cli.js', 'render', campaign.template,
          JSON.stringify({ ...props, headline, photo: product.photo }), '--dir', 'website/loopwind-light', '--out', file + '.mp4'], { stdio: 'inherit' });
        execFileSync('ffmpeg', ['-loglevel', 'error', '-y', '-ss', '2.4', '-i', file + '.mp4', '-frames:v', '1', '-q:v', '2', file + '.jpg']);
      }
    }
  }
}
