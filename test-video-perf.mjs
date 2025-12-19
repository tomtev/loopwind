import { renderVideo, initWasm, defineTemplate } from './dist/sdk/workers/index.js';
import React from 'react';

// Simple video template
const template = defineTemplate({
  name: 'perf-test',
  type: 'video',
  size: { width: 1280, height: 720 }, // 720p
  video: { fps: 30, duration: 5 },
  render: ({ tw, progress }) => React.createElement(
    'div',
    { style: tw('flex items-center justify-center w-full h-full bg-blue-600') },
    React.createElement('div', {
      style: {
        ...tw('text-8xl font-bold text-white'),
        opacity: progress
      }
    }, 'TEST')
  )
});

async function runTest() {
  console.log('Initializing WASM...');
  const wasmStart = Date.now();
  await initWasm();
  console.log('WASM init: ' + (Date.now() - wasmStart) + 'ms\n');

  console.log('=== Video Render Performance Test ===');
  console.log('Resolution: 1280x720 (720p)');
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
