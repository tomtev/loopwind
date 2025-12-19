/**
 * Simple test script to verify the workers SDK works
 * Run with: node test-sdk.mjs
 */
import { defineTemplate, renderSVG, renderImage, initWasm } from 'loopwind/sdk/workers';
import React from 'react';

// Define a simple test template
const testTemplate = defineTemplate({
  name: 'test-og-image',
  size: { width: 1200, height: 630 },
  render: ({ tw, title, subtitle }) => {
    return React.createElement(
      'div',
      {
        style: tw('flex flex-col items-center justify-center w-full h-full bg-gradient-to-br from-blue-500 to-purple-600 p-12'),
      },
      React.createElement(
        'h1',
        { style: tw('text-7xl font-bold text-white text-center') },
        title
      ),
      subtitle && React.createElement(
        'p',
        { style: tw('text-3xl text-white mt-6') },
        subtitle
      )
    );
  },
});

async function main() {
  console.log('Testing loopwind workers SDK...\n');

  // Test 1: Template definition
  console.log('1. Template defined successfully:', testTemplate.name);
  console.log('   Size:', testTemplate.size);

  // Test 2: SVG rendering (no WASM needed for satori in Node.js)
  console.log('\n2. Testing SVG rendering...');
  try {
    const svg = await renderSVG(testTemplate, {
      title: 'Hello World!',
      subtitle: 'Testing the SDK'
    });
    console.log('   SVG rendered successfully!');
    console.log('   SVG length:', svg.length, 'bytes');
    console.log('   SVG starts with:', svg.substring(0, 100));
  } catch (err) {
    console.error('   SVG rendering failed:', err.message);
  }

  // Test 3: PNG rendering (requires WASM)
  console.log('\n3. Testing PNG rendering...');
  try {
    await initWasm();
    const png = await renderImage(testTemplate, {
      title: 'Hello PNG!',
      subtitle: 'WASM is working'
    }, { format: 'png', scale: 1 });
    console.log('   PNG rendered successfully!');
    console.log('   PNG size:', png.length, 'bytes');

    // Save PNG to file
    const fs = await import('fs/promises');
    await fs.writeFile('test-output.png', png);
    console.log('   Saved to test-output.png');
  } catch (err) {
    console.error('   PNG rendering failed:', err.message);
  }

  console.log('\nTests complete!');
}

main().catch(console.error);
