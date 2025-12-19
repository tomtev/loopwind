import { renderSVG, initWasm, defineTemplate } from './dist/sdk/workers/index.js';
import { Resvg } from '@resvg/resvg-wasm';
import HME from 'h264-mp4-encoder';
import React from 'react';

// Same complex template
const template = defineTemplate({
  name: 'perf-test-1080',
  type: 'video',
  size: { width: 1920, height: 1080 },
  video: { fps: 30, duration: 5 },
  render: ({ tw, progress, frame }) => React.createElement(
    'div',
    { style: tw('flex flex-col items-center justify-center w-full h-full bg-gradient-to-br from-indigo-900 via-purple-900 to-pink-800') },
    React.createElement('h1', {
      style: tw('text-9xl font-black text-white ease-out-cubic enter-bounce-in-up/0/800')
    }, 'LOOPWIND'),
    React.createElement('p', {
      style: tw('text-3xl text-white/80 mt-6 ease-out enter-fade-in-up/400/600')
    }, 'Performance Test'),
    React.createElement('div', { style: tw('flex gap-6 mt-12') },
      React.createElement('div', {
        style: tw('px-6 py-3 bg-white/10 rounded-full text-white text-lg ease-out enter-fade-in-up/900/400')
      }, 'Box 1'),
      React.createElement('div', {
        style: tw('px-6 py-3 bg-white/10 rounded-full text-white text-lg ease-out enter-fade-in-up/1050/400')
      }, 'Box 2'),
      React.createElement('div', {
        style: tw('px-6 py-3 bg-white/10 rounded-full text-white text-lg ease-out enter-fade-in-up/1200/400')
      }, 'Box 3')
    )
  )
});

async function runTest() {
  console.log('Initializing WASM...');
  await initWasm();

  const totalFrames = 150;
  const width = 1920;
  const height = 1080;

  // Phase 1: SVG generation
  console.log('\n=== Phase 1: SVG Generation ===');
  const svgStart = Date.now();
  const svgs = [];
  for (let i = 0; i < totalFrames; i++) {
    const progress = i / (totalFrames - 1);
    const svg = await renderSVG(template, { progress, frame: i });
    svgs.push(svg);
  }
  const svgTime = Date.now() - svgStart;
  console.log('SVG generation: ' + svgTime + 'ms (' + (svgTime/totalFrames).toFixed(1) + 'ms/frame)');

  // Phase 2: RGBA conversion (resvg)
  console.log('\n=== Phase 2: RGBA Conversion (resvg) ===');
  const rgbaStart = Date.now();
  const rgbaFrames = [];
  for (let i = 0; i < totalFrames; i++) {
    const resvg = new Resvg(svgs[i], { fitTo: { mode: 'width', value: width } });
    const rendered = resvg.render();
    rgbaFrames.push(rendered.pixels);
  }
  const rgbaTime = Date.now() - rgbaStart;
  console.log('RGBA conversion: ' + rgbaTime + 'ms (' + (rgbaTime/totalFrames).toFixed(1) + 'ms/frame)');

  // Phase 3: H.264 encoding
  console.log('\n=== Phase 3: H.264 Encoding ===');
  const encodeStart = Date.now();
  const encoder = await HME.createH264MP4Encoder();
  encoder.width = width;
  encoder.height = height;
  encoder.frameRate = 30;
  encoder.quantizationParameter = 23;
  encoder.speed = 10;
  encoder.groupOfPictures = 30;
  encoder.initialize();

  for (let i = 0; i < rgbaFrames.length; i++) {
    encoder.addFrameRgba(rgbaFrames[i]);
  }
  encoder.finalize();
  const output = encoder.FS.readFile(encoder.outputFilename);
  encoder.delete();
  const encodeTime = Date.now() - encodeStart;
  console.log('H.264 encoding: ' + encodeTime + 'ms (' + (encodeTime/totalFrames).toFixed(1) + 'ms/frame)');

  // Summary
  const totalTime = svgTime + rgbaTime + encodeTime;
  console.log('\n=== SUMMARY ===');
  console.log('SVG generation:  ' + svgTime + 'ms (' + ((svgTime/totalTime)*100).toFixed(0) + '%)');
  console.log('RGBA conversion: ' + rgbaTime + 'ms (' + ((rgbaTime/totalTime)*100).toFixed(0) + '%)');
  console.log('H.264 encoding:  ' + encodeTime + 'ms (' + ((encodeTime/totalTime)*100).toFixed(0) + '%)');
  console.log('TOTAL:           ' + totalTime + 'ms');
  console.log('Real-time ratio: ' + (totalTime/5000).toFixed(2) + 'x');
}

runTest().catch(console.error);
