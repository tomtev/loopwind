import express from 'express';
import path from 'path';
import fs from 'fs/promises';
import { fileURLToPath } from 'url';
import { renderToSVG, clearTemplateCache } from './renderer.js';
import { loadConfig } from './config.js';
import chalk from 'chalk';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

interface VideoPreviewOptions {
  templateName: string;
  templatePath: string;
  props: Record<string, any>;
  meta: any;
  port: number;
  open: boolean;
  debug?: boolean;
}

export async function startVideoPreview(options: VideoPreviewOptions) {
  const { templateName, templatePath, props, meta, port, open, debug } = options;

  const app = express();
  const loopwindConfig = await loadConfig();
  const templateDir = path.dirname(templatePath);

  // Pre-render all frames as SVG
  console.log(chalk.dim('Pre-rendering video frames...'));

  const { fps, duration } = meta.video;
  const totalFrames = Math.floor(fps * duration);
  const frames: string[] = [];

  // Create shared caches to avoid re-fetching images/QR codes for each frame
  const sharedCache = {
    qr: new Map<string, string>(),
    image: new Map<string, string>()
  };

  const startTime = Date.now();

  // Render all frames in parallel (much faster than sequential)
  const framePromises = [];
  for (let frame = 0; frame < totalFrames; frame++) {
    const progress = frame / totalFrames;
    framePromises.push(
      renderToSVG(templateName, {
        ...props,
        frame,
        progress,
      }, { config: loopwindConfig, debug, sharedCache }).then(svg => {
        frames[frame] = svg;
      })
    );
  }

  // Show progress while rendering
  const progressInterval = setInterval(() => {
    const completed = frames.filter(f => f !== undefined).length;
    const percent = Math.round((completed / totalFrames) * 100);
    process.stdout.write(`\r${chalk.dim(`  Rendering frames... ${percent}% (${completed}/${totalFrames})`)}`);
  }, 100);

  await Promise.all(framePromises);
  clearInterval(progressInterval);

  const elapsed = ((Date.now() - startTime) / 1000).toFixed(1);
  console.log(`\n${chalk.green('✓')} ${chalk.dim(`Rendered ${totalFrames} frames in ${elapsed}s`)}\n`);

  // Serve individual frame as SVG
  app.get('/api/frame/:frameNumber', (req, res) => {
    const frameNum = parseInt(req.params.frameNumber);
    if (frameNum < 0 || frameNum >= frames.length) {
      res.status(404).send('Frame not found');
      return;
    }

    res.setHeader('Content-Type', 'image/svg+xml');
    res.setHeader('Cache-Control', 'no-cache');
    res.send(frames[frameNum]);
  });

  // Serve template directory for local assets
  app.use('/template', express.static(templateDir));

  // Regenerate frames endpoint (for HMR-like behavior)
  app.get('/api/regenerate', async (req, res) => {
    try {
      console.log(chalk.blue('\n📝 Regenerating frames...'));

      // Clear caches
      clearTemplateCache();
      frames.length = 0;

      // Create fresh shared caches for regeneration
      const regenerateCache = {
        qr: new Map<string, string>(),
        image: new Map<string, string>()
      };

      // Re-render all frames in parallel
      const startTime = Date.now();
      const framePromises = [];
      for (let frame = 0; frame < totalFrames; frame++) {
        const progress = frame / totalFrames;
        framePromises.push(
          renderToSVG(templateName, {
            ...props,
            frame,
            progress,
          }, { config: loopwindConfig, debug, sharedCache: regenerateCache }).then(svg => {
            frames[frame] = svg;
          })
        );
      }

      // Show progress while rendering
      const progressInterval = setInterval(() => {
        const completed = frames.filter(f => f !== undefined).length;
        const percent = Math.round((completed / totalFrames) * 100);
        process.stdout.write(`\r${chalk.dim(`  Rendering frames... ${percent}% (${completed}/${totalFrames})`)}`);
      }, 100);

      await Promise.all(framePromises);
      clearInterval(progressInterval);

      const elapsed = ((Date.now() - startTime) / 1000).toFixed(1);
      console.log(`\n${chalk.green('✓')} ${chalk.dim(`Regenerated ${totalFrames} frames in ${elapsed}s`)}\n`);

      res.json({ success: true, totalFrames });
    } catch (error: any) {
      console.error(chalk.red('✖ Regeneration error:'), error.message);
      res.status(500).json({ error: error.message });
    }
  });

  // Serve index.html for root
  app.get('/', (req, res) => {
    const html = `
<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <title>Video Preview: ${templateName}</title>
  <style>
    * {
      margin: 0;
      padding: 0;
      box-sizing: border-box;
    }
    body {
      overflow: hidden;
      font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif;
    }
    /* Custom range slider styling */
    input[type="range"] {
      -webkit-appearance: none;
      appearance: none;
      outline: none;
    }
    input[type="range"]::-webkit-slider-thumb {
      -webkit-appearance: none;
      appearance: none;
      width: 14px;
      height: 14px;
      border-radius: 50%;
      background: #7c3aed;
      cursor: pointer;
      margin-top: -4px;
    }
    input[type="range"]::-moz-range-thumb {
      width: 14px;
      height: 14px;
      border-radius: 50%;
      background: #7c3aed;
      cursor: pointer;
      border: none;
    }
    input[type="range"]::-webkit-slider-runnable-track {
      height: 6px;
      border-radius: 3px;
    }
    input[type="range"]::-moz-range-track {
      height: 6px;
      border-radius: 3px;
    }
  </style>
</head>
<body>
  <div id="root"></div>
  <script type="module">
    const meta = ${JSON.stringify(meta)};
    const totalFrames = ${totalFrames};

    // Mount the simplified video player
    const root = document.getElementById('root');

    let frame = 0;
    let isPlaying = true;
    let isLooping = true;
    let animationId = null;
    let lastTime = performance.now();

    const { fps, duration } = meta.video;
    const durationMs = duration * 1000;

    // Create UI
    root.innerHTML = \`
      <div style="display: flex; flex-direction: column; height: 100vh; background: #0a0a0a; color: #ffffff;">
        <!-- Header -->
        <div style="background: #18181b; border-bottom: 1px solid #27272a; padding: 1rem 2rem; display: flex; justify-content: space-between; align-items: center;">
          <h1 style="font-size: 1.25rem; font-weight: 600; margin: 0;">loopwind preview: ${templateName}</h1>
          <div style="display: flex; gap: 0.5rem; align-items: center;">
            <button id="regenerate-btn" style="background: #3b82f6; border: none; color: white; cursor: pointer; padding: 0.5rem 1rem; border-radius: 0.375rem; font-size: 0.875rem; font-weight: 500;">
              Regenerate
            </button>
            <span style="background: #7c3aed; color: white; padding: 0.25rem 0.75rem; border-radius: 0.375rem; font-size: 0.875rem; font-weight: 500;">VIDEO</span>
            <span style="background: #27272a; color: #a1a1aa; padding: 0.25rem 0.75rem; border-radius: 0.375rem; font-size: 0.75rem; font-family: monospace;">
              \${meta.size.width}×\${meta.size.height} @ \${fps}fps
            </span>
          </div>
        </div>

        <!-- Canvas -->
        <div id="canvas-container" style="flex: 1; display: flex; align-items: center; justify-content: center; padding: 2rem; overflow: hidden;">
          <div id="video-wrapper" style="box-shadow: 0 20px 25px -5px rgba(0, 0, 0, 0.5); border-radius: 0.5rem; overflow: hidden; border: 1px solid #3f3f46; max-width: 100%; max-height: 100%;">
            <img id="frame-img" style="display: block; width: 100%; height: 100%; object-fit: contain;" width="\${meta.size.width}" height="\${meta.size.height}" />
          </div>
        </div>

        <!-- Controls -->
        <div style="background: #18181b; border-top: 1px solid #27272a; padding: 1rem 2rem;">
          <div style="margin-bottom: 0.75rem;">
            <input type="range" id="scrubber" min="0" max="100" step="0.1" value="0" style="width: 100%; height: 6px; border-radius: 3px; cursor: pointer; background: linear-gradient(to right, #7c3aed 0%, #3f3f46 0%);" />
          </div>

          <div style="display: flex; align-items: center; justify-content: space-between;">
            <div style="display: flex; align-items: center; gap: 0.5rem;">
              <button id="restart-btn" style="background: transparent; border: none; color: #a1a1aa; cursor: pointer; padding: 0.5rem; font-size: 1rem;">⏮</button>
              <button id="step-back-btn" style="background: transparent; border: none; color: #a1a1aa; cursor: pointer; padding: 0.5rem; font-size: 1rem;">⏪</button>
              <button id="play-pause-btn" style="background: #7c3aed; border: none; color: white; cursor: pointer; padding: 0.75rem 1rem; border-radius: 0.375rem; font-size: 1rem; min-width: 3rem;">⏸</button>
              <button id="step-forward-btn" style="background: transparent; border: none; color: #a1a1aa; cursor: pointer; padding: 0.5rem; font-size: 1rem;">⏩</button>
              <button id="loop-btn" style="background: #3f3f46; border: 1px solid #3f3f46; color: #ffffff; cursor: pointer; padding: 0.5rem 0.75rem; border-radius: 0.375rem; font-size: 0.75rem; margin-left: 0.5rem;">🔁</button>
            </div>

            <div style="font-family: monospace; font-size: 0.875rem; color: #a1a1aa;">
              <span id="current-time" style="color: #ffffff;">0ms</span>
              /
              <span>\${Math.floor(durationMs)}ms</span>
              <span style="margin-left: 1rem; color: #71717a;">Frame <span id="current-frame">0</span> / \${totalFrames}</span>
            </div>
          </div>
        </div>
      </div>
    \`;

    // Get elements
    const frameImg = document.getElementById('frame-img');
    const scrubber = document.getElementById('scrubber');
    const playPauseBtn = document.getElementById('play-pause-btn');
    const restartBtn = document.getElementById('restart-btn');
    const stepBackBtn = document.getElementById('step-back-btn');
    const stepForwardBtn = document.getElementById('step-forward-btn');
    const loopBtn = document.getElementById('loop-btn');
    const regenerateBtn = document.getElementById('regenerate-btn');
    const currentTimeEl = document.getElementById('current-time');
    const currentFrameEl = document.getElementById('current-frame');

    // Update frame
    function updateFrame() {
      const frameNum = Math.floor(frame);
      frameImg.src = \`/api/frame/\${frameNum}?t=\${Date.now()}\`;

      const currentMs = (frame / totalFrames) * durationMs;
      const progress = (frame / totalFrames) * 100;

      currentTimeEl.textContent = \`\${Math.floor(currentMs)}ms\`;
      currentFrameEl.textContent = frameNum;
      scrubber.value = progress;
      scrubber.style.background = \`linear-gradient(to right, #7c3aed \${progress}%, #3f3f46 \${progress}%)\`;
    }

    // Animation loop
    function animate(time) {
      const delta = time - lastTime;
      lastTime = time;

      frame += (delta / 1000) * fps;

      if (frame >= totalFrames) {
        if (isLooping) {
          frame = frame % totalFrames;
        } else {
          frame = totalFrames - 1;
          isPlaying = false;
          playPauseBtn.textContent = '▶';
        }
      }

      updateFrame();

      if (isPlaying) {
        animationId = requestAnimationFrame(animate);
      }
    }

    // Start animation
    updateFrame();
    animationId = requestAnimationFrame(animate);

    // Controls
    scrubber.addEventListener('input', (e) => {
      const value = parseFloat(e.target.value);
      frame = (value / 100) * totalFrames;
      updateFrame();
    });

    playPauseBtn.addEventListener('click', () => {
      if (!isPlaying && frame >= totalFrames - 1) {
        frame = 0;
      }
      isPlaying = !isPlaying;
      playPauseBtn.textContent = isPlaying ? '⏸' : '▶';
      if (isPlaying) {
        lastTime = performance.now();
        animationId = requestAnimationFrame(animate);
      } else if (animationId) {
        cancelAnimationFrame(animationId);
      }
    });

    restartBtn.addEventListener('click', () => {
      frame = 0;
      isPlaying = true;
      playPauseBtn.textContent = '⏸';
      lastTime = performance.now();
      updateFrame();
      if (!animationId) {
        animationId = requestAnimationFrame(animate);
      }
    });

    stepBackBtn.addEventListener('click', () => {
      isPlaying = false;
      playPauseBtn.textContent = '▶';
      if (animationId) cancelAnimationFrame(animationId);
      frame = Math.max(0, frame - 1);
      updateFrame();
    });

    stepForwardBtn.addEventListener('click', () => {
      isPlaying = false;
      playPauseBtn.textContent = '▶';
      if (animationId) cancelAnimationFrame(animationId);
      frame = Math.min(totalFrames - 1, frame + 1);
      updateFrame();
    });

    loopBtn.addEventListener('click', () => {
      isLooping = !isLooping;
      loopBtn.style.background = isLooping ? '#3f3f46' : 'transparent';
      loopBtn.style.color = isLooping ? '#ffffff' : '#71717a';
    });

    regenerateBtn.addEventListener('click', async () => {
      regenerateBtn.disabled = true;
      regenerateBtn.textContent = 'Regenerating...';
      regenerateBtn.style.opacity = '0.5';

      try {
        const response = await fetch('/api/regenerate');
        if (response.ok) {
          // Reload the page to get fresh frames
          window.location.reload();
        } else {
          alert('Regeneration failed');
        }
      } catch (error) {
        alert('Regeneration failed: ' + error.message);
      }

      regenerateBtn.disabled = false;
      regenerateBtn.textContent = 'Regenerate';
      regenerateBtn.style.opacity = '1';
    });
  </script>
</body>
</html>
    `;

    res.status(200).set({ 'Content-Type': 'text/html' }).end(html);
  });

  // Start server
  const server = app.listen(port, () => {
    // Open browser if requested
    if (open) {
      import('open').then(({ default: openBrowser }) => {
        openBrowser(`http://localhost:${port}`);
      }).catch(() => {
        // Silently fail
      });
    }
  });

  // Cleanup function
  const cleanup = async () => {
    server.close();
  };

  return { server, cleanup };
}
