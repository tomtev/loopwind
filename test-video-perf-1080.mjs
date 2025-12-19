import { renderVideo, initWasm, defineTemplate } from './dist/sdk/workers/index.js';
import React from 'react';

// More complex video template at 1080p
const template = defineTemplate({
  name: 'perf-test-1080',
  type: 'video',
  size: { width: 1920, height: 1080 }, // 1080p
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
  const wasmStart = Date.now();
  await initWasm();
  console.log('WASM init: ' + (Date.now() - wasmStart) + 'ms\n');

  console.log('=== Video Render Performance Test (1080p, Complex) ===');
  console.log('Resolution: 1920x1080 (1080p)');
  console.log('Duration: 5 seconds');
  console.log('FPS: 30');
  console.log('Total frames: 150\n');

  const start = Date.now();

  const mp4 = await renderVideo(template, {}, {
    onProgress: (frame, total) => {
      if (frame % 30 === 0 || frame === total) {
        const now = Date.now();
        const elapsed = now - start;
        const fps = frame / (elapsed / 1000);
        console.log('Frame ' + frame + '/' + total + ' - ' + elapsed + 'ms elapsed - ' + fps.toFixed(1) + ' frames/sec');
      }
    }
  });

  const totalTime = Date.now() - start;
  console.log('\n=== Results ===');
  console.log('Total time: ' + totalTime + 'ms (' + (totalTime/1000).toFixed(2) + 's)');
  console.log('Frames: 150');
  console.log('Avg per frame: ' + (totalTime/150).toFixed(1) + 'ms');
  console.log('Real-time ratio: ' + (totalTime/5000).toFixed(2) + 'x');
  console.log('Output size: ' + (mp4.length / 1024).toFixed(0) + 'KB');
}

runTest().catch(console.error);
