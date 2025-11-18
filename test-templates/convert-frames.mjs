import sharp from 'sharp';
import fs from 'fs/promises';

async function convert() {
  // Convert centered-spin SVG frames to PNG
  for (let i = 0; i < 10; i++) {
    const svg = await fs.readFile(`output/centered-frame-${i}.svg`);
    await sharp(svg)
      .png()
      .toFile(`output/centered-frame-${i}.png`);
    console.log(`Converted frame ${i}`);
  }
}

convert().catch(console.error);
