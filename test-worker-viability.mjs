import { renderSVG, initWasm, defineTemplate } from './dist/sdk/workers/index.js';
import { Resvg } from '@resvg/resvg-wasm';
import HME from 'h264-mp4-encoder';
import React from 'react';

// Typical real-world template
const template = defineTemplate({
  name: 'worker-test',
  type: 'video',
  size: { width: 1280, height: 720 },
  video: { fps: 30, duration: 10 }, // 10 second clip
  render: ({ tw, progress, frame }) => React.createElement(
    'div',
    { style: tw('flex flex-col items-center justify-center w-full h-full bg-gradient-to-br from-indigo-900 via-purple-900 to-pink-800') },
    React.createElement('h1', {
      style: tw('text-7xl font-black text-white ease-out-cubic enter-bounce-in-up/0/800')
    }, 'LOOPWIND'),
    React.createElement('p', {
      style: tw('text-2xl text-white/80 mt-4 ease-out enter-fade-in-up/400/600')
    }, 'Worker Viability Test'),
    React.createElement('div', { style: tw('flex gap-4 mt-8') },
      React.createElement('div', {
        style: tw('px-4 py-2 bg-white/10 rounded-full text-white ease-out enter-fade-in-up/900/400')
      }, 'Feature 1'),
      React.createElement('div', {
        style: tw('px-4 py-2 bg-white/10 rounded-full text-white ease-out enter-fade-in-up/1050/400')
      }, 'Feature 2'),
      React.createElement('div', {
        style: tw('px-4 py-2 bg-white/10 rounded-full text-white ease-out enter-fade-in-up/1200/400')
      }, 'Feature 3')
    )
  )
});

async function runTests() {
  console.log('=== Worker Viability Tests ===\n');
  console.log('Testing various configurations to find what works in Workers');
  console.log('Cloudflare Workers limits: 30s CPU time (paid), 128MB memory\n');

  await initWasm();

  const configs = [
    { width: 640, height: 360, fps: 24, duration: 5, name: '360p/24fps/5s' },
    { width: 640, height: 360, fps: 24, duration: 10, name: '360p/24fps/10s' },
    { width: 854, height: 480, fps: 24, duration: 5, name: '480p/24fps/5s' },
    { width: 854, height: 480, fps: 24, duration: 10, name: '480p/24fps/10s' },
    { width: 1280, height: 720, fps: 24, duration: 5, name: '720p/24fps/5s' },
    { width: 1280, height: 720, fps: 24, duration: 10, name: '720p/24fps/10s' },
    { width: 1280, height: 720, fps: 30, duration: 5, name: '720p/30fps/5s' },
    { width: 1280, height: 720, fps: 30, duration: 10, name: '720p/30fps/10s' },
  ];

  const results = [];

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

    results.push({
      name,
      totalTime,
      svgTime,
      rgbaTime,
      encodeTime,
      realTimeRatio,
      workerViable,
      outputSize: output.length
    });

    console.log(`  Total: ${totalTime}ms (${realTimeRatio.toFixed(2)}x real-time)`);
    console.log(`  SVG: ${svgTime}ms, RGBA: ${rgbaTime}ms, H.264: ${encodeTime}ms`);
    console.log(`  Worker viable: ${workerViable ? 'YES ✓' : 'NO ✗'}`);
  }

  console.log('\n\n=== SUMMARY ===\n');
  console.log('Config              | Total    | RGBA/frame | Ratio  | Worker OK');
  console.log('--------------------|----------|------------|--------|----------');
  for (const r of results) {
    const frames = parseInt(r.name.split('/')[1]) * parseInt(r.name.split('/')[2].replace('s', ''));
    const rgbaPerFrame = (r.rgbaTime / frames).toFixed(0);
    console.log(
      `${r.name.padEnd(19)} | ${(r.totalTime + 'ms').padEnd(8)} | ${(rgbaPerFrame + 'ms').padEnd(10)} | ${r.realTimeRatio.toFixed(2)}x   | ${r.workerViable ? 'YES ✓' : 'NO ✗'}`
    );
  }

  console.log('\n=== CONCLUSIONS ===');
  const viableConfigs = results.filter(r => r.workerViable);
  if (viableConfigs.length > 0) {
    console.log('Worker-viable configurations (< 30s):');
    viableConfigs.forEach(r => console.log(`  - ${r.name}: ${r.totalTime}ms`));
  }
}

runTests().catch(console.error);
