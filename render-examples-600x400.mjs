import { defineTemplate, renderVideo } from './dist/sdk/index.js';
import fs from 'fs/promises';
import React from 'react';

const { createElement: h } = React;

function createTemplateModule(meta, render) {
  return { meta, default: render };
}

const templates = [
  // 1. Bouncing ball with spring
  createTemplateModule(
    {
      name: 'bouncing-ball',
      description: 'Bouncing ball with spring easing animation',
      type: 'video',
      size: { width: 600, height: 400 },
      video: { fps: 60, duration: 4 },
    },
    ({ tw }) =>
      h('div', { style: tw('flex items-center justify-center w-full h-full bg-gradient-to-br from-blue-900 to-purple-900') },
        h('div', { style: tw('w-48 h-48 rounded-full bg-gradient-to-br from-yellow-400 to-orange-500 shadow-2xl spring loop-translate-y-16/1000') })
      )
  ),

  // 2. Linear easing
  createTemplateModule(
    {
      name: 'easing-linear',
      description: 'Bouncing ball with linear easing (constant speed)',
      type: 'video',
      size: { width: 600, height: 400 },
      video: { fps: 60, duration: 4 },
    },
    ({ tw }) =>
      h('div', { style: tw('flex flex-col items-center justify-center gap-6 w-full h-full bg-gradient-to-br from-slate-900 to-slate-800') },
        h('div', { style: tw('w-32 h-32 rounded-full bg-gradient-to-br from-cyan-400 to-blue-500 shadow-2xl linear loop-translate-y-12/1000') }),
        h('div', { style: tw('text-white text-2xl font-bold') }, 'Linear Easing'),
        h('div', { style: tw('text-white/60 text-sm text-center max-w-md px-4') }, 'Constant speed')
      )
  ),

  // 3. Ease-in
  createTemplateModule(
    {
      name: 'easing-ease-in',
      description: 'Bouncing ball with ease-in (accelerating)',
      type: 'video',
      size: { width: 600, height: 400 },
      video: { fps: 60, duration: 4 },
    },
    ({ tw }) =>
      h('div', { style: tw('flex flex-col items-center justify-center gap-6 w-full h-full bg-gradient-to-br from-emerald-900 to-teal-800') },
        h('div', { style: tw('w-32 h-32 rounded-full bg-gradient-to-br from-emerald-400 to-green-500 shadow-2xl ease-in loop-translate-y-12/1000') }),
        h('div', { style: tw('text-white text-2xl font-bold') }, 'Ease In'),
        h('div', { style: tw('text-white/60 text-sm text-center max-w-md px-4') }, 'Slow start, fast end')
      )
  ),

  // 4. Ease-out
  createTemplateModule(
    {
      name: 'easing-ease-out',
      description: 'Bouncing ball with ease-out (decelerating)',
      type: 'video',
      size: { width: 600, height: 400 },
      video: { fps: 60, duration: 4 },
    },
    ({ tw }) =>
      h('div', { style: tw('flex flex-col items-center justify-center gap-6 w-full h-full bg-gradient-to-br from-rose-900 to-pink-800') },
        h('div', { style: tw('w-32 h-32 rounded-full bg-gradient-to-br from-rose-400 to-pink-500 shadow-2xl ease-out loop-translate-y-12/1000') }),
        h('div', { style: tw('text-white text-2xl font-bold') }, 'Ease Out'),
        h('div', { style: tw('text-white/60 text-sm text-center max-w-md px-4') }, 'Fast start, slow end')
      )
  ),

  // 5. Easing comparison (3 balls)
  createTemplateModule(
    {
      name: 'easing-comparison',
      description: 'Three balls with different easings side-by-side',
      type: 'video',
      size: { width: 600, height: 400 },
      video: { fps: 60, duration: 4 },
    },
    ({ tw }) =>
      h('div', { style: tw('flex items-center justify-center gap-8 w-full h-full bg-gradient-to-br from-slate-900 to-gray-900 px-8') },
        h('div', { style: tw('flex flex-col items-center gap-4') },
          h('div', { style: tw('w-24 h-24 rounded-full bg-gradient-to-br from-cyan-400 to-blue-500 shadow-2xl linear loop-translate-y-10/800') }),
          h('div', { style: tw('text-white text-sm font-bold') }, 'Linear'),
          h('div', { style: tw('text-white/50 text-xs') }, '800ms')
        ),
        h('div', { style: tw('flex flex-col items-center gap-4') },
          h('div', { style: tw('w-24 h-24 rounded-full bg-gradient-to-br from-pink-400 to-rose-500 shadow-2xl ease-out loop-translate-y-10/1000') }),
          h('div', { style: tw('text-white text-sm font-bold') }, 'Ease Out'),
          h('div', { style: tw('text-white/50 text-xs') }, '1000ms')
        ),
        h('div', { style: tw('flex flex-col items-center gap-4') },
          h('div', { style: tw('w-24 h-24 rounded-full bg-gradient-to-br from-yellow-400 to-orange-500 shadow-2xl spring loop-translate-y-10/1200') }),
          h('div', { style: tw('text-white text-sm font-bold') }, 'Spring'),
          h('div', { style: tw('text-white/50 text-xs') }, '1200ms')
        )
      )
  ),

  // 6. Spring variants
  createTemplateModule(
    {
      name: 'spring-variants',
      description: 'Different spring configurations with varying bounce',
      type: 'video',
      size: { width: 600, height: 400 },
      video: { fps: 60, duration: 4 },
    },
    ({ tw }) =>
      h('div', { style: tw('flex items-center justify-center gap-6 w-full h-full bg-gradient-to-br from-indigo-900 to-purple-900 px-6') },
        h('div', { style: tw('flex flex-col items-center gap-3') },
          h('div', { style: tw('w-24 h-24 rounded-full bg-gradient-to-br from-blue-400 to-cyan-500 shadow-2xl spring/1/100/10 loop-translate-y-10/1000') }),
          h('div', { style: tw('text-white text-xs font-bold') }, 'Gentle'),
          h('div', { style: tw('text-white/50 text-[10px]') }, '1/100/10')
        ),
        h('div', { style: tw('flex flex-col items-center gap-3') },
          h('div', { style: tw('w-24 h-24 rounded-full bg-gradient-to-br from-pink-400 to-rose-500 shadow-2xl spring/1/170/8 loop-translate-y-10/1000') }),
          h('div', { style: tw('text-white text-xs font-bold') }, 'Bouncy'),
          h('div', { style: tw('text-white/50 text-[10px]') }, '1/170/8')
        ),
        h('div', { style: tw('flex flex-col items-center gap-3') },
          h('div', { style: tw('w-24 h-24 rounded-full bg-gradient-to-br from-emerald-400 to-green-500 shadow-2xl spring/1/200/15 loop-translate-y-10/1000') }),
          h('div', { style: tw('text-white text-xs font-bold') }, 'Snappy'),
          h('div', { style: tw('text-white/50 text-[10px]') }, '1/200/15')
        )
      )
  ),
];

async function renderAll() {
  console.log('Rendering all examples at 600x400...\n');

  for (let i = 0; i < templates.length; i++) {
    const templateModule = templates[i];
    const template = defineTemplate(templateModule);
    const outputName = `example-${templateModule.meta.name}.mp4`;
    const outputPath = `output/${outputName}`;

    console.log(`📹 Rendering ${outputName}...`);

    try {
      const buffer = await renderVideo(template, {}, { quality: 20 });
      await fs.writeFile(outputPath, buffer);
      console.log(`   ✔ ${outputName} (${(buffer.length / 1024).toFixed(1)}KB)\n`);
    } catch (err) {
      console.log(`   ✖ Failed: ${err.message}\n`);
      console.error(err);
    }
  }

  console.log('✅ All examples rendered at 600x400!');
}

renderAll().catch(console.error);
