import { renderSVG, initWasm, defineTemplate } from './dist/sdk/workers/index.js';
import { Resvg } from '@resvg/resvg-wasm';
import HME from 'h264-mp4-encoder';
import React from 'react';

// Test 1080p limits
const template = defineTemplate({
  name: 'worker-test-1080',
  type: 'video',
  size: { width: 1920, height: 1080 },
  video: { fps: 30, duration: 10 },
  render: ({ tw, progress, frame }) => React.createElement(
    'div',
    { style: tw('flex flex-col items-center justify-center w-full h-full bg-gradient-to-br from-indigo-900 via-purple-900 to-pink-800') },
    React.createElement('h1', {
      style: tw('text-9xl font-black text-white ease-out-cubic enter-bounce-in-up/0/800')
    }, 'LOOPWIND'),
    React.createElement('p', {
      style: tw('text-3xl text-white/80 mt-6 ease-out enter-fade-in-up/400/600')
    }, 'Worker Test'),
    React.createElement('div', { style: tw('flex gap-6 mt-12') },
      React.createElement('div', {
        style: tw('px-6 py-3 bg-white/10 rounded-full text-white text-lg ease-out enter-fade-in-up/900/400')
      }, 'Feature 1'),
      React.createElement('div', {
        style: tw('px-6 py-3 bg-white/10 rounded-full text-white text-lg ease-out enter-fade-in-up/1050/400')
      }, 'Feature 2'),
      React.createElement('div', {
        style: tw('px-6 py-3 bg-white/10 rounded-full text-white text-lg ease-out enter-fade-in-up/1200/400')
      }, 'Feature 3')
    )
  )
});

async function runTests() {
  console.log('=== 1080p Worker Limits Test ===\n');
  await initWasm();

  const configs = [
    { width: 1920, height: 1080, fps: 24, duration: 5, name: '1080p/24fps/5s' },
    { width: 1920, height: 1080, fps: 24, duration: 10, name: '1080p/24fps/10s' },
    { width: 1920, height: 1080, fps: 30, duration: 5, name: '1080p/30fps/5s' },
  ];

  for (const config of configs) {
    const { width, height, fps, duration, name } = config;
    const totalFrames = fps * duration;

    console.log(`\nTesting ${name} (${totalFrames} frames)...`);
    const start = Date.now();

    // SVG generation
    const svgStart = Date.now();
    const svgs = [];
    for (let i = 0; i < totalFrames; i++) {
      const progress = i / (totalFrames - 1);
      const svg = await renderSVG(template, { progress, frame: i });
      svgs.push(svg);
    }
    const svgTime = Date.now() - svgStart;

    // RGBA conversion
    const rgbaStart = Date.now();
    const rgbaFrames = [];
    for (let i = 0; i < totalFrames; i++) {
      const resvg = new Resvg(svgs[i], { fitTo: { mode: 'width', value: width } });
      const rendered = resvg.render();
      rgbaFrames.push(rendered.pixels);
    }
    const rgbaTime = Date.now() - rgbaStart;

    // H.264 encoding
    const encodeStart = Date.now();
    const encoder = await HME.createH264MP4Encoder();
    encoder.width = width;
    encoder.height = height;
    encoder.frameRate = fps;
    encoder.quantizationParameter = 23;
    encoder.speed = 10;
    encoder.groupOfPictures = fps;
    encoder.initialize();

    for (const frame of rgbaFrames) {
      encoder.addFrameRgba(frame);
    }
    encoder.finalize();
    const output = encoder.FS.readFile(encoder.outputFilename);
    encoder.delete();
    const encodeTime = Date.now() - encodeStart;

    const totalTime = Date.now() - start;
    const realTimeRatio = totalTime / (duration * 1000);
    const workerViable = totalTime < 30000;

    console.log(`  Total: ${totalTime}ms (${realTimeRatio.toFixed(2)}x real-time)`);
    console.log(`  SVG: ${svgTime}ms, RGBA: ${rgbaTime}ms, H.264: ${encodeTime}ms`);
    console.log(`  RGBA/frame: ${(rgbaTime/totalFrames).toFixed(0)}ms`);
    console.log(`  Worker viable (<30s): ${workerViable ? 'YES ✓' : 'NO ✗'}`);
    console.log(`  Output size: ${(output.length / 1024).toFixed(0)}KB`);
  }
}

runTests().catch(console.error);
