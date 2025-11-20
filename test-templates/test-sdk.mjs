import { defineTemplate, renderImage, renderVideo } from '../dist/sdk/index.js';
import fs from 'fs/promises';
import React from 'react';

// Helper to create inline template modules for testing
function createTemplateModule(meta, render) {
  return { meta, default: render };
}

// Test 1: Static image template
const staticTemplateModule = createTemplateModule(
  {
    name: 'sdk-static',
    type: 'image',
    size: { width: 1200, height: 630 },
    props: {
      title: 'string',
      subtitle: 'string',
    },
  },
  ({ tw, title, subtitle }) => (
    React.createElement('div', { style: tw('flex flex-col w-full h-full bg-gradient-to-br from-green-600 to-teal-700 p-12 justify-center items-center') },
      React.createElement('h1', { style: tw('text-6xl font-bold text-white mb-4') }, title),
      React.createElement('p', { style: tw('text-2xl text-white/80') }, subtitle),
      React.createElement('p', { style: tw('text-white/60 mt-8') }, 'Rendered via SDK')
    )
  )
);
const staticTemplate = defineTemplate(staticTemplateModule);

// Test 2: Animated video template
const animatedTemplateModule = createTemplateModule(
  {
    name: 'sdk-animated',
    type: 'video',
    size: { width: 1920, height: 1080 },
    video: { fps: 30, duration: 2 },
    props: {
      title: 'string',
    },
  },
  ({ tw, title }) => (
    React.createElement('div', { style: tw('flex flex-col items-center justify-center w-full h-full bg-gray-900') },
      React.createElement('div', { style: tw('w-20 h-20 rounded-full bg-gradient-to-br from-pink-500 to-orange-500 mb-8 ease-out enter-bounce-in/0/300') }),
      React.createElement('h1', { style: tw('text-7xl font-bold text-white ease-out enter-fade-in-up/200/600') }, title),
      React.createElement('p', { style: tw('text-2xl text-white/60 mt-4 ease-out enter-fade-in/500/900') }, 'SDK Video Test')
    )
  )
);
const animatedTemplate = defineTemplate(animatedTemplateModule);

// Test 3: QR code template
const qrTemplateModule = createTemplateModule(
  {
    name: 'sdk-qr',
    type: 'image',
    size: { width: 800, height: 800 },
    props: {
      url: 'string',
    },
  },
  ({ tw, qr, url }) => (
    React.createElement('div', { style: tw('flex flex-col items-center justify-center w-full h-full bg-white p-8') },
      React.createElement('h2', { style: tw('text-3xl font-bold text-gray-900 mb-6') }, 'SDK QR Test'),
      React.createElement('img', {
        src: qr(url, { width: 400, margin: 2 }),
        style: tw('w-80 h-80')
      }),
      React.createElement('p', { style: tw('text-gray-600 mt-6') }, url)
    )
  )
);
const qrTemplate = defineTemplate(qrTemplateModule);

async function runTests() {
  console.log('Testing loopwind SDK...\n');

  // Test 1: Static image
  console.log('1. Rendering static image...');
  try {
    const imageBuffer = await renderImage(staticTemplate, {
      title: 'Hello SDK',
      subtitle: 'Programmatic rendering works!'
    }, { format: 'png' });
    await fs.writeFile('output/sdk-static.png', imageBuffer);
    console.log(`   ✔ sdk-static.png (${(imageBuffer.length / 1024).toFixed(1)}KB)\n`);
  } catch (err) {
    console.log(`   ✖ Failed: ${err.message}\n`);
  }

  // Test 2: Animated video
  console.log('2. Rendering animated video...');
  try {
    const videoBuffer = await renderVideo(animatedTemplate, {
      title: 'SDK Animation'
    }, { format: 'mp4' });
    await fs.writeFile('output/sdk-animated.mp4', videoBuffer);
    console.log(`   ✔ sdk-animated.mp4 (${(videoBuffer.length / 1024).toFixed(1)}KB)\n`);
  } catch (err) {
    console.log(`   ✖ Failed: ${err.message}\n`);
  }

  // Test 3: QR code
  console.log('3. Rendering QR code...');
  try {
    const qrBuffer = await renderImage(qrTemplate, {
      url: 'https://loopwind.dev'
    }, { format: 'png' });
    await fs.writeFile('output/sdk-qr.png', qrBuffer);
    console.log(`   ✔ sdk-qr.png (${(qrBuffer.length / 1024).toFixed(1)}KB)\n`);
  } catch (err) {
    console.log(`   ✖ Failed: ${err.message}\n`);
  }

  // Test 4: Different formats
  console.log('4. Testing different formats (JPEG, WebP)...');
  try {
    const jpegBuffer = await renderImage(staticTemplate, {
      title: 'JPEG Test',
      subtitle: 'Quality 85'
    }, { format: 'jpeg', quality: 85 });
    await fs.writeFile('output/sdk-static.jpg', jpegBuffer);

    const webpBuffer = await renderImage(staticTemplate, {
      title: 'WebP Test',
      subtitle: 'Modern format'
    }, { format: 'webp' });
    await fs.writeFile('output/sdk-static.webp', webpBuffer);

    console.log(`   ✔ sdk-static.jpg (${(jpegBuffer.length / 1024).toFixed(1)}KB)`);
    console.log(`   ✔ sdk-static.webp (${(webpBuffer.length / 1024).toFixed(1)}KB)\n`);
  } catch (err) {
    console.log(`   ✖ Failed: ${err.message}\n`);
  }

  console.log('SDK tests complete!');
}

runTests().catch(console.error);
