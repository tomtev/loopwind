import { renderToSVG } from '../dist/lib/renderer.js';
import fs from 'fs/promises';

async function debug() {
  // Generate frames and diff
  console.log('Generating centered-spin frames:\n');

  for (let frame = 0; frame < 5; frame++) {
    const progress = frame / 89;
    const svg = await renderToSVG('centered-spin', { frame, progress });
    await fs.writeFile(`output/centered-frame-${frame}.svg`, svg);
    console.log(`Frame ${frame} saved`);
  }

  // Show the full SVG for frame 0 and 1
  console.log('\n--- Frame 0 ---');
  const svg0 = await fs.readFile('output/centered-frame-0.svg', 'utf-8');
  console.log(svg0);

  console.log('\n--- Frame 1 ---');
  const svg1 = await fs.readFile('output/centered-frame-1.svg', 'utf-8');
  console.log(svg1);
}

debug().catch(console.error);
