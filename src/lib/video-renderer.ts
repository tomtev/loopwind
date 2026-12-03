import { renderToSVG, renderToRaster } from './renderer.js';
import { loadTemplateMeta } from './utils.js';
import fs from 'fs/promises';
import path from 'path';
import type { TemplateProps } from '../types/template.js';
import HME from 'h264-mp4-encoder';
import { spawn, execSync } from 'child_process';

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
type Frames = Iterable<Uint8Array> | AsyncIterable<Uint8Array>;

export async function encodeWithFFmpeg(
  rgbaFrames: Frames,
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
        for await (const rgba of rgbaFrames) {
          const canWrite = ffmpeg.stdin?.write(rgba);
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
  rgbaFrames: Frames,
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

  let i = 0;
  for await (const rgba of rgbaFrames) {
    encoder.addFrameRgba(rgba);
    if (onProgress && i % 10 === 0) {
      onProgress(i);
    }
    i++;
  }

  encoder.finalize();
  const uint8Array = encoder.FS.readFile(encoder.outputFilename);
  await fs.writeFile(outputPath, uint8Array);
  encoder.delete();
}

/**
 * Render every frame of a video template to raw RGBA (width × height × 4 bytes each), in order.
 * Frames render a batch at a time in parallel (Takumi renders on native threads) and are handed
 * to the encoder as each batch finishes, so the whole video never sits in memory.
 */
async function* renderRgbaFrames(
  templateName: string,
  props: TemplateProps,
  totalFrames: number,
  options: { config?: any; debug?: boolean; sharedCache: { qr: Map<string, string>; image: Map<string, string> }; onFrame?: (done: number) => void }
): AsyncGenerator<Uint8Array> {
  const batchSize = 32;
  let done = 0;
  for (let start = 0; start < totalFrames; start += batchSize) {
    const end = Math.min(start + batchSize, totalFrames);
    const batch = await Promise.all(
      Array.from({ length: end - start }, async (_, k) => {
        const frame = start + k;
        const progress = totalFrames > 1 ? frame / (totalFrames - 1) : 0;
        const rgba = await renderToRaster(templateName, { ...props, frame, progress }, {
          format: 'raw',
          scale: 1,
          config: options.config,
          debug: options.debug,
          sharedCache: options.sharedCache,
        });
        options.onFrame?.(++done);
        return rgba;
      })
    );
    yield* batch;
  }
}

/** Encoder for MP4: ffmpeg when installed (fastest), else the bundled WASM encoder. LOOPWIND_ENCODER=wasm forces WASM. */
function useFFmpegEncoder(): boolean {
  if (process.env.LOOPWIND_ENCODER === 'wasm') return false;
  return isFFmpegAvailable();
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
    // PNG/JPEG: render each frame straight to the image format, a batch at a time
    const sharedCache = { qr: new Map<string, string>(), image: new Map<string, string>() };
    const ext = format === 'jpg' ? 'jpeg' : format;
    let completed = 0;
    for (let start = 0; start < totalFrames; start += batchSize) {
      const end = Math.min(start + batchSize, totalFrames);
      await Promise.all(
        Array.from({ length: end - start }, async (_, k) => {
          const frame = start + k;
          const progress = totalFrames > 1 ? frame / (totalFrames - 1) : 0;
          const data = await renderToRaster(templateName, { ...props, frame, progress }, {
            format: ext as 'png' | 'jpeg',
            scale: 1,
            quality: ext === 'jpeg' ? 85 : undefined,
            config,
            sharedCache,
          });
          await fs.writeFile(path.join(outputDir, `frame-${String(frame).padStart(4, '0')}.${format}`), data);
          onProgress?.(++completed, totalFrames, 'convert');
        })
      );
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

  const useFFmpeg = useFFmpegEncoder();
  void fast; // --ffmpeg is the default now when ffmpeg is installed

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

  // Render frames to raw RGBA and stream them into the encoder
  const rgbaFrames = renderRgbaFrames(templateName, props, totalFrames, {
    config,
    debug,
    sharedCache,
    onFrame: (done) => onFrameProgress?.(done, totalFrames, 'svg'),
  });
  const encodeOptions = { fps, width, height, quality };
  if (useFFmpeg) await encodeWithFFmpeg(rgbaFrames, outputPath, encodeOptions);
  else await encodeWithWasm(rgbaFrames, outputPath, encodeOptions);
  if (process.env.DEBUG) console.log(`Rendered and encoded ${totalFrames} frames in ${Date.now() - startTotal}ms (${useFFmpeg ? 'ffmpeg' : 'wasm'})`);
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

  const rgbaBuffers = renderRgbaFrames(templateName, props, totalFrames, {
    config,
    debug,
    sharedCache,
    onFrame: (done) => onFrameProgress?.(done, totalFrames, 'svg'),
  });

  // Encode as frames arrive (gifenc, pure JS)
  const gifenc = (await import('gifenc')).default;
  const { GIFEncoder, quantize, applyPalette } = gifenc;

  const gif = GIFEncoder();

  // Calculate delay in centiseconds (GIF uses 1/100th of a second)
  const delay = Math.round(100 / fps);

  // Add each frame to the GIF
  for await (const rgba of rgbaBuffers) {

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
  if (process.env.DEBUG) console.log(`GIF: ${totalFrames} frames in ${Date.now() - startTotal}ms`);
}
