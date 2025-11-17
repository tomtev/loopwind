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
    onProgress?: (frame: number, total: number) => void;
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

  // Render frames in parallel batches for much faster rendering
  let completedFrames = 0;

  for (let batchStart = 0; batchStart < totalFrames; batchStart += batchSize) {
    const batchEnd = Math.min(batchStart + batchSize, totalFrames);
    const batchPromises = [];

    for (let frame = batchStart; frame < batchEnd; frame++) {
      const progress = frame / (totalFrames - 1);

      const frameProps = {
        ...props,
        frame,
        progress,
      };

      const framePath = path.join(
        outputDir,
        `frame-${String(frame).padStart(4, '0')}.${format}`
      );

      // Create promise for this frame
      const framePromise = (async () => {
        if (format === 'svg') {
          const svg = await renderToSVG(templateName, frameProps);
          await fs.writeFile(framePath, svg);
        } else if (format === 'jpeg' || format === 'jpg') {
          // Use JPEG for fastest encoding (smaller files, faster writes)
          const jpeg = await renderToJPEG(templateName, frameProps, { scale: 1, quality: 85 });
          await fs.writeFile(framePath, jpeg);
        } else {
          // PNG fallback
          const png = await renderToPNG(templateName, frameProps, { scale: 1 });
          await fs.writeFile(framePath, png);
        }
      })();

      batchPromises.push(framePromise);
    }

    // Wait for all frames in this batch to complete
    await Promise.all(batchPromises);

    completedFrames += batchPromises.length;
    if (onProgress) {
      onProgress(completedFrames, totalFrames);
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
    onFrameProgress?: (frame: number, total: number) => void;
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
