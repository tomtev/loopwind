import { renderToSVG } from '../dist/lib/renderer.js';
import fs from 'fs/promises';

async function compare() {
  console.log('=== MINIMAL-SPIN (works) ===\n');

  for (let frame = 0; frame < 3; frame++) {
    const progress = frame / 89;
    const svg = await renderToSVG('minimal-spin', { frame, progress });
    await fs.writeFile(`output/compare-minimal-${frame}.svg`, svg);

    // Extract the transform from the blue square
    const match = svg.match(/fill="#3b82f6"[^>]*transform="([^"]+)"/);
    console.log(`Frame ${frame}: ${match ? match[1] : 'no transform'}`);
  }

  console.log('\n=== CENTERED-SPIN (jitters) ===\n');

  for (let frame = 0; frame < 3; frame++) {
    const progress = frame / 89;
    const svg = await renderToSVG('centered-spin', { frame, progress });
    await fs.writeFile(`output/compare-centered-${frame}.svg`, svg);

    // Extract the transform from the blue square
    const match = svg.match(/fill="#3b82f6"[^>]*transform="([^"]+)"/);
    console.log(`Frame ${frame}: ${match ? match[1] : 'no transform'}`);
  }
}

compare().catch(console.error);
