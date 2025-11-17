import { renderToSVG, renderToPNG, renderToJPEG } from './renderer.js';
import { loadTemplateMeta } from './utils.js';
import fs from 'fs/promises';
import path from 'path';
import { spawn } from 'child_process';
import type { TemplateProps } from '../types/template.js';

/**
 * Check if ffmpeg is installed
 */
export async function checkFFmpegInstalled(): Promise<boolean> {
  return new Promise((resolve) => {
    const ffmpeg = spawn('ffmpeg', ['-version']);
    ffmpeg.on('error', () => resolve(false));
    ffmpeg.on('close', (code) => resolve(code === 0));
  });
}

/**
 * Render video frames to a directory
 */
export async function renderVideoFrames(
  templateName: string,
  props: TemplateProps,
  outputDir: string,
  options: {
    format?: 'png' | 'svg' | 'jpeg' | 'jpg';
    onProgress?: (frame: number, total: number, phase?: 'svg' | 'convert') => void;
    batchSize?: number;
  } = {}
): Promise<{ totalFrames: number; fps: number; width: number; height: number }> {
  // Default to PNG for video frames (better compression for flat colors/text)
  // JPEG is available as an option but doesn't provide speed benefits
  const { format = 'png', onProgress, batchSize = 40 } = options;

  // Load template metadata
  const meta = await loadTemplateMeta(templateName);

  if (meta.type !== 'video') {
    throw new Error(`Template "${templateName}" is not a video template (type: ${meta.type || 'image'})`);
  }

  if (!meta.video) {
    throw new Error(`Template "${templateName}" is missing video metadata`);
  }

  const { fps, duration } = meta.video;
  const totalFrames = Math.floor(fps * duration);

  // Ensure output directory exists
  await fs.mkdir(outputDir, { recursive: true });

  // Two-phase rendering for better performance:
  // Phase 1: Generate all SVGs (super fast - just string operations)
  // Phase 2: Convert SVGs to PNG/JPEG in batches (parallelized rasterization)

  if (format === 'svg') {
    // For SVG output, just render directly (no conversion needed)
    const svgPromises = [];
    for (let frame = 0; frame < totalFrames; frame++) {
      const progress = frame / (totalFrames - 1);
      const frameProps = { ...props, frame, progress };
      const framePath = path.join(outputDir, `frame-${String(frame).padStart(4, '0')}.svg`);

      svgPromises.push(
        renderToSVG(templateName, frameProps).then(svg => fs.writeFile(framePath, svg))
      );
    }
    await Promise.all(svgPromises);

    if (onProgress) {
      onProgress(totalFrames, totalFrames);
    }
  } else {
    // For PNG/JPEG: First generate all SVGs, then convert in batches
    const svgs: string[] = new Array(totalFrames);

    // Generate all SVGs in parallel (very fast - just React rendering to strings)
    if (onProgress) {
      onProgress(0, totalFrames, 'svg');
    }

    const svgPromises = [];
    for (let frame = 0; frame < totalFrames; frame++) {
      const progress = frame / (totalFrames - 1);
      const frameProps = { ...props, frame, progress };

      svgPromises.push(
        renderToSVG(templateName, frameProps).then(svg => {
          svgs[frame] = svg;
        })
      );
    }
    await Promise.all(svgPromises);

    if (onProgress) {
      onProgress(totalFrames, totalFrames, 'svg');
    }

    // Convert SVGs to PNG/JPEG in batches
    let completedFrames = 0;
    for (let batchStart = 0; batchStart < totalFrames; batchStart += batchSize) {
      const batchEnd = Math.min(batchStart + batchSize, totalFrames);
      const convertPromises = [];

      for (let frame = batchStart; frame < batchEnd; frame++) {
        const framePath = path.join(
          outputDir,
          `frame-${String(frame).padStart(4, '0')}.${format}`
        );

        const convertPromise = (async () => {
          const svg = svgs[frame];

          if (format === 'jpeg' || format === 'jpg') {
            // Convert SVG string directly to JPEG
            const { Resvg } = await import('@resvg/resvg-js');
            const resvg = new Resvg(svg, {
              fitTo: { mode: 'width', value: meta.size.width },
            });
            const pngData = resvg.render();
            const pngBuffer = pngData.asPng();

            const sharp = (await import('sharp')).default;
            const jpegBuffer = await sharp(pngBuffer).jpeg({ quality: 85 }).toBuffer();
            await fs.writeFile(framePath, jpegBuffer);
          } else {
            // Convert SVG string directly to PNG
            const { Resvg } = await import('@resvg/resvg-js');
            const resvg = new Resvg(svg, {
              fitTo: { mode: 'width', value: meta.size.width },
            });
            const pngData = resvg.render();
            const pngBuffer = pngData.asPng();
            await fs.writeFile(framePath, pngBuffer);
          }
        })();

        convertPromises.push(convertPromise);
      }

      await Promise.all(convertPromises);

      completedFrames += convertPromises.length;
      if (onProgress) {
        onProgress(completedFrames, totalFrames, 'convert');
      }
    }
  }

  return {
    totalFrames,
    fps,
    width: meta.size.width,
    height: meta.size.height,
  };
}

/**
 * Convert frames directory to video using ffmpeg
 */
export async function framesToVideo(
  framesDir: string,
  outputPath: string,
  options: {
    fps: number;
    format?: 'png' | 'svg' | 'jpeg' | 'jpg';
    preset?: 'ultrafast' | 'fast' | 'medium' | 'slow';
    crf?: number;
    onProgress?: (percent: number) => void;
  }
): Promise<void> {
  const { fps, format = 'png', preset = 'fast', crf = 23, onProgress } = options;

  return new Promise((resolve, reject) => {
    const args = [
      '-y', // Overwrite output
      '-framerate', String(fps),
      '-i', path.join(framesDir, `frame-%04d.${format}`),
      '-c:v', 'libx264',
      '-preset', preset,
      '-crf', String(crf),
      '-pix_fmt', 'yuv420p',
      outputPath,
    ];

    const ffmpeg = spawn('ffmpeg', args);

    let stderr = '';

    ffmpeg.stderr.on('data', (data) => {
      stderr += data.toString();

      // Parse progress from ffmpeg output
      const match = stderr.match(/frame=\s*(\d+)/);
      if (match && onProgress) {
        const currentFrame = parseInt(match[1], 10);
        // We don't know total frames here, so can't calculate exact percent
        // This is just a progress indicator
        onProgress(currentFrame);
      }
    });

    ffmpeg.on('error', (err) => {
      reject(new Error(`Failed to spawn ffmpeg: ${err.message}`));
    });

    ffmpeg.on('close', (code) => {
      if (code === 0) {
        resolve();
      } else {
        reject(new Error(`ffmpeg exited with code ${code}\n${stderr}`));
      }
    });
  });
}

/**
 * Render a video template to MP4
 */
export async function renderVideo(
  templateName: string,
  props: TemplateProps,
  outputPath: string,
  options: {
    framesDir?: string;
    keepFrames?: boolean;
    preset?: 'ultrafast' | 'fast' | 'medium' | 'slow';
    crf?: number;
    onFrameProgress?: (frame: number, total: number, phase?: 'svg' | 'convert') => void;
    onEncodeProgress?: (percent: number) => void;
  } = {}
): Promise<void> {
  const {
    framesDir: customFramesDir,
    keepFrames = false,
    preset = 'fast',
    crf = 23,
    onFrameProgress,
    onEncodeProgress,
  } = options;

  // Check ffmpeg availability
  const hasFFmpeg = await checkFFmpegInstalled();
  if (!hasFFmpeg) {
    throw new Error(
      'Video rendering requires FFmpeg. Install it:\n' +
      '  macOS:   brew install ffmpeg\n' +
      '  Ubuntu:  apt-get install ffmpeg\n' +
      '  Windows: choco install ffmpeg\n\n' +
      'Or render frames only with: --frames-only'
    );
  }

  // Use custom frames dir or create temp dir
  const framesDir = customFramesDir || path.join(
    path.dirname(outputPath),
    `.frames-${Date.now()}`
  );

  try {
    // Step 1: Render frames (PNG provides best compression for most content)
    const { fps } = await renderVideoFrames(templateName, props, framesDir, {
      format: 'png',
      onProgress: onFrameProgress,
    });

    // Step 2: Encode video
    await framesToVideo(framesDir, outputPath, {
      fps,
      format: 'png',
      preset,
      crf,
      onProgress: onEncodeProgress,
    });

    // Clean up temp frames unless keepFrames is true
    if (!keepFrames && !customFramesDir) {
      await fs.rm(framesDir, { recursive: true, force: true });
    }
  } catch (error) {
    // Clean up on error unless keepFrames is true
    if (!keepFrames && !customFramesDir) {
      await fs.rm(framesDir, { recursive: true, force: true }).catch(() => {});
    }
    throw error;
  }
}
