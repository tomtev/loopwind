import { renderToSVG, renderToPNG, renderToJPEG } from './renderer.js';
import { loadTemplateMeta } from './utils.js';
import fs from 'fs/promises';
import path from 'path';
import type { TemplateProps } from '../types/template.js';
import HME from 'h264-mp4-encoder';
import sharp from 'sharp';
import { spawn, execSync } from 'child_process';
import { Resvg } from '@resvg/resvg-wasm';
import { ensureResvgWasm } from './resvg-init.js';

/**
 * Check if FFmpeg is available on the system
 */
export function isFFmpegAvailable(): boolean {
  try {
    execSync('ffmpeg -version', { stdio: 'ignore' });
    return true;
  } catch {
    return false;
  }
}

/**
 * Encode RGBA frames to MP4 using FFmpeg (much faster than WASM)
 * Pipes raw RGBA data directly to FFmpeg - no temp files needed
 */
export async function encodeWithFFmpeg(
  rgbaFrames: Uint8Array[],
  outputPath: string,
  options: {
    fps: number;
    width: number;
    height: number;
    quality?: number;
    onProgress?: (frame: number) => void;
  }
): Promise<void> {
  const { fps, width, height, quality = 23, onProgress } = options;

  return new Promise((resolve, reject) => {
    const ffmpeg = spawn('ffmpeg', [
      '-y',
      '-f', 'rawvideo',
      '-pix_fmt', 'rgba',
      '-s', `${width}x${height}`,
      '-r', String(fps),
      '-i', 'pipe:0',
      '-c:v', 'libx264',
      '-preset', 'fast',
      '-crf', String(quality),
      '-pix_fmt', 'yuv420p',
      '-movflags', '+faststart',
      outputPath
    ], {
      stdio: ['pipe', 'pipe', 'pipe']
    });

    ffmpeg.stderr?.on('data', (data) => {
      const str = data.toString();
      const frameMatch = str.match(/frame=\s*(\d+)/);
      if (frameMatch && onProgress) {
        onProgress(parseInt(frameMatch[1], 10));
      }
    });

    ffmpeg.on('error', (err) => {
      reject(new Error(`FFmpeg error: ${err.message}`));
    });

    ffmpeg.on('close', (code) => {
      if (code === 0) {
        resolve();
      } else {
        reject(new Error(`FFmpeg exited with code ${code}`));
      }
    });

    (async () => {
      try {
        for (let i = 0; i < rgbaFrames.length; i++) {
          const canWrite = ffmpeg.stdin?.write(rgbaFrames[i]);
          if (!canWrite) {
            await new Promise(r => ffmpeg.stdin?.once('drain', r));
          }
        }
        ffmpeg.stdin?.end();
      } catch (err) {
        ffmpeg.kill();
        reject(err);
      }
    })();
  });
}

/**
 * Encode RGBA frames to MP4 using WASM encoder
 * Serverless-compatible: works in Cloudflare Workers, Vercel Functions, etc.
 */
async function encodeWithWasm(
  rgbaFrames: Uint8Array[],
  outputPath: string,
  options: {
    fps: number;
    width: number;
    height: number;
    quality?: number;
    onProgress?: (frame: number) => void;
  }
): Promise<void> {
  const { fps, width, height, quality = 23, onProgress } = options;

  const encoder = await HME.createH264MP4Encoder();
  encoder.width = width;
  encoder.height = height;
  encoder.frameRate = fps;
  encoder.quantizationParameter = quality;
  encoder.speed = 10;
  encoder.groupOfPictures = fps;
  encoder.initialize();

  for (let i = 0; i < rgbaFrames.length; i++) {
    encoder.addFrameRgba(rgbaFrames[i]);
    if (onProgress && i % 10 === 0) {
      onProgress(i);
    }
  }

  encoder.finalize();
  const uint8Array = encoder.FS.readFile(encoder.outputFilename);
  await fs.writeFile(outputPath, uint8Array);
  encoder.delete();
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
    config?: any;
  } = {}
): Promise<{ totalFrames: number; fps: number; width: number; height: number }> {
  // Default to PNG for video frames (better compression for flat colors/text)
  // JPEG is available as an option but doesn't provide speed benefits
  const { format = 'png', onProgress, batchSize = 40, config } = options;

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
        renderToSVG(templateName, frameProps, { config }).then(svg => fs.writeFile(framePath, svg))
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
        renderToSVG(templateName, frameProps, { config }).then(svg => {
          svgs[frame] = svg;
        })
      );
    }
    await Promise.all(svgPromises);

    if (onProgress) {
      onProgress(totalFrames, totalFrames, 'svg');
    }

    // Ensure WASM is initialized for resvg
    await ensureResvgWasm();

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
            const resvg = new Resvg(svg, {
              fitTo: { mode: 'width', value: meta.size.width },
            });
            const pngData = resvg.render();
            const pngBuffer = Buffer.from(pngData.asPng());

            const jpegBuffer = await sharp(pngBuffer).jpeg({ quality: 85 }).toBuffer();
            await fs.writeFile(framePath, jpegBuffer);
          } else {
            // Convert SVG string directly to PNG
            const resvg = new Resvg(svg, {
              fitTo: { mode: 'width', value: meta.size.width },
            });
            const pngData = resvg.render();
            const pngBuffer = Buffer.from(pngData.asPng());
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
 * Encode SVG frames to MP4 using h264-mp4-encoder (WASM, no ffmpeg required)
 */
export async function encodeFramesToVideo(
  svgs: string[],
  outputPath: string,
  options: {
    fps: number;
    width: number;
    height: number;
    quality?: number;
    onProgress?: (frame: number) => void;
  }
): Promise<void> {
  const { fps, width, height, quality = 23, onProgress } = options;

  // Step 1: Convert all SVGs to RGBA in parallel batches (memory efficient + fast!)
  const startConversion = Date.now();
  const batchSize = 30; // Process 30 frames at a time to balance speed/memory
  const rgbaFrames: Uint8Array[] = new Array(svgs.length);

  for (let batchStart = 0; batchStart < svgs.length; batchStart += batchSize) {
    const batchEnd = Math.min(batchStart + batchSize, svgs.length);
    const batchPromises = [];

    for (let i = batchStart; i < batchEnd; i++) {
      batchPromises.push(
        sharp(Buffer.from(svgs[i]))
          .resize(width, height, { fit: 'fill' })
          .ensureAlpha()
          .raw()
          .toBuffer({ resolveWithObject: true })
          .then(({ data }) => {
            rgbaFrames[i] = data;
          })
      );
    }

    await Promise.all(batchPromises);
  }
  console.log(`RGBA conversion: ${Date.now() - startConversion}ms`);

  // Step 2: Create encoder and add frames sequentially (must be in order)
  const startEncoding = Date.now();
  const encoder = await HME.createH264MP4Encoder();
  encoder.width = width;
  encoder.height = height;
  encoder.frameRate = fps;
  encoder.quantizationParameter = quality; // 0-51, lower = better quality (default: 33)
  encoder.speed = 10; // Speed preset 0-10 (10 = fastest, default: 0)
  encoder.groupOfPictures = fps; // GOP size = 1 second of frames
  encoder.initialize();

  // Add all RGBA frames to encoder (must be sequential)
  for (let i = 0; i < rgbaFrames.length; i++) {
    encoder.addFrameRgba(rgbaFrames[i]);

    if (onProgress) {
      onProgress(i + 1);
    }
  }
  console.log(`H.264 encoding: ${Date.now() - startEncoding}ms`);

  // Finalize encoding
  encoder.finalize();

  // Write output file
  const uint8Array = encoder.FS.readFile(encoder.outputFilename);
  await fs.writeFile(outputPath, uint8Array);

  // Cleanup
  encoder.delete();
}

/**
 * Render a video template to MP4
 * - Default: WASM encoder (serverless-compatible)
 * - Fast mode: FFmpeg encoder (requires FFmpeg installed)
 */
export async function renderVideo(
  templateName: string,
  props: TemplateProps,
  outputPath: string,
  options: {
    quality?: number;
    fast?: boolean; // Use FFmpeg for faster encoding (requires FFmpeg)
    onFrameProgress?: (frame: number, total: number, phase?: 'svg' | 'encode') => void;
    config?: any;
    debug?: boolean;
  } = {}
): Promise<void> {
  const { quality = 23, fast = false, onFrameProgress, config, debug } = options;

  // Check if fast mode requested and FFmpeg available
  const useFFmpeg = fast && isFFmpegAvailable();
  if (fast && !useFFmpeg) {
    console.log('Warning: --fast requires FFmpeg. Falling back to WASM encoder.');
  }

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
  const { width, height } = meta.size;

  // Create shared caches to avoid re-fetching images/QR codes for each frame
  const sharedCache = {
    qr: new Map<string, string>(),
    image: new Map<string, string>()
  };

  const startTotal = Date.now();

  // Memory-efficient streaming approach:
  // Process frames in batches, converting SVG→RGBA and freeing memory as we go
  const batchSize = 50; // Process 50 frames at a time
  const rgbaFrames: Uint8Array[] = new Array(totalFrames);

  for (let batchStart = 0; batchStart < totalFrames; batchStart += batchSize) {
    const batchEnd = Math.min(batchStart + batchSize, totalFrames);

    // Step 1: Generate SVGs for this batch
    const batchSvgs: string[] = new Array(batchEnd - batchStart);
    const svgPromises = [];
    for (let frame = batchStart; frame < batchEnd; frame++) {
      const progress = frame / (totalFrames - 1);
      const frameProps = { ...props, frame, progress };
      const localIndex = frame - batchStart;
      svgPromises.push(
        renderToSVG(templateName, frameProps, { config, debug, sharedCache }).then(svg => {
          batchSvgs[localIndex] = svg;
        })
      );
    }
    await Promise.all(svgPromises);

    // Step 2: Convert this batch to RGBA
    const rgbaPromises = [];
    for (let i = 0; i < batchSvgs.length; i++) {
      const globalIndex = batchStart + i;
      rgbaPromises.push(
        sharp(Buffer.from(batchSvgs[i]))
          .resize(width, height, { fit: 'fill' })
          .ensureAlpha()
          .raw()
          .toBuffer({ resolveWithObject: true })
          .then(({ data }) => {
            rgbaFrames[globalIndex] = data;
          })
      );
    }
    await Promise.all(rgbaPromises);

    // SVGs for this batch are now garbage-collectible
  }

  console.log(`SVG + RGBA: ${Date.now() - startTotal}ms`);

  // Step 3: Encode RGBA frames to H.264
  const startEncoding = Date.now();

  if (useFFmpeg) {
    console.log('Using FFmpeg encoder (fast mode)...');
    await encodeWithFFmpeg(rgbaFrames, outputPath, {
      fps,
      width,
      height,
      quality,
      onProgress: onFrameProgress ? (frame) => onFrameProgress(frame, totalFrames, 'encode') : undefined
    });
  } else {
    console.log('Using WASM encoder (serverless-compatible)...');
    await encodeWithWasm(rgbaFrames, outputPath, {
      fps,
      width,
      height,
      quality,
      onProgress: onFrameProgress ? (frame) => onFrameProgress(frame, totalFrames, 'encode') : undefined
    });
  }

  console.log(`H.264 encoding: ${Date.now() - startEncoding}ms`);
}

/**
 * Render a video template to GIF using gifenc (pure JS, no ffmpeg required)
 */
export async function renderVideoToGif(
  templateName: string,
  props: TemplateProps,
  outputPath: string,
  options: {
    onFrameProgress?: (frame: number, total: number, phase?: 'svg' | 'encode') => void;
    config?: any;
    debug?: boolean;
  } = {}
): Promise<void> {
  const { onFrameProgress, config, debug } = options;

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
  const { width, height } = meta.size;

  // Create shared caches to avoid re-fetching images/QR codes for each frame
  const sharedCache = {
    qr: new Map<string, string>(),
    image: new Map<string, string>()
  };

  const startTotal = Date.now();

  // Memory-efficient streaming approach:
  // Process frames in batches, converting SVG→RGBA and freeing memory as we go
  const batchSize = 50; // Process 50 frames at a time
  const rgbaBuffers: Uint8Array[] = new Array(totalFrames);

  for (let batchStart = 0; batchStart < totalFrames; batchStart += batchSize) {
    const batchEnd = Math.min(batchStart + batchSize, totalFrames);

    // Step 1: Generate SVGs for this batch
    const batchSvgs: string[] = new Array(batchEnd - batchStart);
    const svgPromises = [];
    for (let frame = batchStart; frame < batchEnd; frame++) {
      const progress = frame / (totalFrames - 1);
      const frameProps = { ...props, frame, progress };
      const localIndex = frame - batchStart;
      svgPromises.push(
        renderToSVG(templateName, frameProps, { config, debug, sharedCache }).then(svg => {
          batchSvgs[localIndex] = svg;
        })
      );
    }
    await Promise.all(svgPromises);

    // Step 2: Convert this batch to RGBA
    const rgbaPromises = [];
    for (let i = 0; i < batchSvgs.length; i++) {
      const globalIndex = batchStart + i;
      rgbaPromises.push(
        sharp(Buffer.from(batchSvgs[i]))
          .resize(width, height, { fit: 'fill' })
          .ensureAlpha()
          .raw()
          .toBuffer()
          .then((buffer) => {
            rgbaBuffers[globalIndex] = new Uint8Array(buffer);
          })
      );
    }
    await Promise.all(rgbaPromises);

    // SVGs for this batch are now garbage-collectible
  }

  console.log(`SVG + RGBA: ${Date.now() - startTotal}ms`);

  // Step 3: Create animated GIF using gifenc
  const startEncoding = Date.now();
  const gifenc = (await import('gifenc')).default;
  const { GIFEncoder, quantize, applyPalette } = gifenc;

  const gif = GIFEncoder();

  // Calculate delay in centiseconds (GIF uses 1/100th of a second)
  const delay = Math.round(100 / fps);

  // Add each frame to the GIF
  for (let i = 0; i < totalFrames; i++) {
    const rgba = rgbaBuffers[i];

    // Quantize the RGBA data to a 256-color palette
    const palette = quantize(rgba, 256);

    // Apply the palette to get indexed pixel data
    const index = applyPalette(rgba, palette);

    // Write frame to GIF
    gif.writeFrame(index, width, height, {
      palette,
      delay,
    });
  }

  // Finish and write to file
  gif.finish();
  const output = gif.bytes();
  await fs.writeFile(outputPath, output);

  console.log(`GIF encoding: ${Date.now() - startEncoding}ms`);
}
