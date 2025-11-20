import { defineTemplate, renderVideo } from './dist/sdk/index.js';
import fs from 'fs/promises';
import React from 'react';

const { createElement: h } = React;

function createTemplateModule(meta, render) {
  return { meta, default: render };
}

// Spring variants with enter animations to show the bounce better
const springVariantsTemplate = createTemplateModule(
  {
    name: 'spring-variants',
    description: 'Different spring configurations with varying bounce',
    type: 'video',
    size: { width: 600, height: 400 },
    video: { fps: 60, duration: 3 },
  },
  ({ tw }) =>
    h('div', { style: tw('flex items-center justify-center gap-6 w-full h-full bg-gradient-to-br from-indigo-900 to-purple-900 px-6') },
      h('div', { style: tw('flex flex-col items-center gap-3') },
        h('div', { style: tw('w-24 h-24 rounded-full bg-gradient-to-br from-blue-400 to-cyan-500 shadow-2xl opacity-0 enter-ease-spring/1/100/10 enter-fade-in/0/1500 enter--translate-y-32/0/1500') }),
        h('div', { style: tw('text-white text-xs font-bold opacity-0 enter-fade-in/0/800') }, 'Gentle'),
        h('div', { style: tw('text-white/50 text-[10px] opacity-0 enter-fade-in/0/800') }, '1/100/10')
      ),
      h('div', { style: tw('flex flex-col items-center gap-3') },
        h('div', { style: tw('w-24 h-24 rounded-full bg-gradient-to-br from-pink-400 to-rose-500 shadow-2xl opacity-0 enter-ease-spring/1/170/8 enter-fade-in/0/1500 enter--translate-y-32/0/1500') }),
        h('div', { style: tw('text-white text-xs font-bold opacity-0 enter-fade-in/200/800') }, 'Bouncy'),
        h('div', { style: tw('text-white/50 text-[10px] opacity-0 enter-fade-in/200/800') }, '1/170/8')
      ),
      h('div', { style: tw('flex flex-col items-center gap-3') },
        h('div', { style: tw('w-24 h-24 rounded-full bg-gradient-to-br from-emerald-400 to-green-500 shadow-2xl opacity-0 enter-ease-spring/1/200/15 enter-fade-in/0/1500 enter--translate-y-32/0/1500') }),
        h('div', { style: tw('text-white text-xs font-bold opacity-0 enter-fade-in/400/800') }, 'Snappy'),
        h('div', { style: tw('text-white/50 text-[10px] opacity-0 enter-fade-in/400/800') }, '1/200/15')
      )
    )
);

async function render() {
  console.log('Rendering spring-variants with enter animations...\n');

  const template = defineTemplate(springVariantsTemplate);
  const outputPath = 'output/example-spring-variants.mp4';

  try {
    const buffer = await renderVideo(template, {}, { quality: 20 });
    await fs.writeFile(outputPath, buffer);
    console.log(`✔ example-spring-variants.mp4 (${(buffer.length / 1024).toFixed(1)}KB)\n`);
    console.log('✅ Now you can see the spring differences!');
    console.log('   - Gentle: smooth drop with slight overshoot bounce');
    console.log('   - Bouncy: exaggerated drop with lots of bounce');
    console.log('   - Snappy: fast drop with minimal/no bounce');
  } catch (err) {
    console.log(`✖ Failed: ${err.message}\n`);
    console.error(err);
  }
}

render().catch(console.error);
