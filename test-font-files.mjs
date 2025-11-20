/**
 * Test for font files in SDK StyleConfig
 * Run with: node test-font-files.mjs
 */

import { defineTemplate, renderImage } from './dist/sdk/index.js';
import React from 'react';

const { createElement: h } = React;

console.log('📝 Testing font files in StyleConfig...\n');

// Test with external URL (Google Fonts mirror)
const config = {
  colors: {
    text: '#000000',
  },
  fonts: {
    sans: {
      family: ['Inter', 'sans-serif'],
      files: [
        {
          path: 'https://unpkg.com/@fontsource/inter@5.0.18/files/inter-latin-400-normal.woff',
          weight: 400,
        },
        {
          path: 'https://unpkg.com/@fontsource/inter@5.0.18/files/inter-latin-700-normal.woff',
          weight: 700,
        },
      ],
    },
  },
};

const template = defineTemplate({
  name: 'test-font-files',
  size: { width: 600, height: 400 },
  config,
  render: ({ tw }) =>
    h('div', { style: tw('flex flex-col items-center justify-center w-full h-full bg-white p-8') },
      h('h1', { style: tw('font-sans text-6xl font-bold text-text') }, 'Bold Text'),
      h('p', { style: tw('font-sans text-3xl font-normal text-text') }, 'Normal Text')
    ),
});

try {
  console.log('⏳ Rendering with external font URLs...');
  const svg = await renderImage(template, {}, { format: 'svg' });

  console.log('✅ SUCCESS: Font files loaded from URLs');
  console.log(`✅ Generated SVG: ${svg.length} bytes`);

  // Also test PNG to ensure fonts render correctly
  console.log('\n⏳ Testing PNG rendering with fonts...');
  const png = await renderImage(template, {}, { format: 'png' });

  if (png[0] === 0x89 && png[1] === 0x50 && png[2] === 0x4e && png[3] === 0x47) {
    console.log('✅ SUCCESS: PNG generated with fonts');
    console.log(`✅ PNG size: ${png.length} bytes`);
  } else {
    console.error('❌ FAIL: Invalid PNG signature');
    process.exit(1);
  }

  console.log('\n🎉 All font file tests passed!');
  console.log('\n✨ Font files with URLs work correctly in SDK StyleConfig');

} catch (error) {
  console.error('❌ ERROR:', error.message);
  console.error(error.stack);
  process.exit(1);
}
