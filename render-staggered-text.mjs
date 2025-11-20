import { defineTemplate, renderVideo } from './dist/sdk/index.js';
import fs from 'fs/promises';
import React from 'react';

const { createElement: h } = React;

function createTemplateModule(meta, render) {
  return { meta, default: render };
}

const staggeredTextTemplate = createTemplateModule(
  {
    name: 'staggered-text',
    description: 'Staggered text animation with spring easing',
    type: 'video',
    size: { width: 600, height: 400 },
    video: { fps: 60, duration: 3 },
  },
  ({ tw }) => {
    const text = 'loopwind';
    const letters = text.split('');
    const staggerDelay = 80; // ms between each letter

    return h('div', { style: tw('flex items-center justify-center w-full h-full bg-gradient-to-br from-violet-900 via-purple-900 to-fuchsia-900') },
      h('div', { style: tw('flex items-center justify-center gap-1') },
        ...letters.map((letter, i) =>
          h('span', {
            key: i,
            style: tw(`text-8xl font-black bg-clip-text text-transparent bg-gradient-to-br from-cyan-400 via-blue-400 to-purple-400 opacity-0 enter-ease-spring enter-fade-in/${i * staggerDelay}/600 enter--translate-y-12/${i * staggerDelay}/600`)
          }, letter)
        )
      )
    );
  }
);

async function render() {
  console.log('Rendering staggered-text animation...\n');

  const template = defineTemplate(staggeredTextTemplate);
  const outputPath = 'output/example-staggered-text.mp4';

  try {
    const buffer = await renderVideo(template, {}, { quality: 20 });
    await fs.writeFile(outputPath, buffer);
    console.log(`✔ example-staggered-text.mp4 (${(buffer.length / 1024).toFixed(1)}KB)\n`);
    console.log('✅ Staggered text animation complete!');
    console.log('   Each letter animates in with spring easing');
    console.log('   80ms delay between each letter');
  } catch (err) {
    console.log(`✖ Failed: ${err.message}\n`);
    console.error(err);
  }
}

render().catch(console.error);
