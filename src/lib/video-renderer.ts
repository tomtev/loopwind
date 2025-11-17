import { renderToSVG, renderToPNG, renderToJPEG } from './renderer.js';
import { loadTemplateMeta } from './utils.js';
import fs from 'fs/promises';
import path from 'path';
import type { TemplateProps } from '../types/template.js';
import HME from 'h264-mp4-encoder';
import sharp from 'sharp';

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

  // Create encoder
  const encoder = await HME.createH264MP4Encoder();
  encoder.width = width;
  encoder.height = height;
  encoder.frameRate = fps;
  encoder.quantizationParameter = quality; // 0-51, lower = better quality (default: 33)
  encoder.initialize();

  // Convert each SVG to RGBA and encode
  for (let i = 0; i < svgs.length; i++) {
    // Convert SVG to RGBA using Sharp (much faster than Resvg!)
    const { data } = await sharp(Buffer.from(svgs[i]))
      .resize(width, height, { fit: 'fill' })
      .ensureAlpha()
      .raw()
      .toBuffer({ resolveWithObject: true });

    // Add frame to encoder
    encoder.addFrameRgba(data);

    if (onProgress) {
      onProgress(i + 1);
    }
  }

  // Finalize encoding
  encoder.finalize();

  // Write output file
  const uint8Array = encoder.FS.readFile(encoder.outputFilename);
  await fs.writeFile(outputPath, uint8Array);

  // Cleanup
  encoder.delete();
}

/**
 * Render a video template to MP4 using WASM encoder (works everywhere, no ffmpeg!)
 */
export async function renderVideo(
  templateName: string,
  props: TemplateProps,
  outputPath: string,
  options: {
    quality?: number;
    onFrameProgress?: (frame: number, total: number, phase?: 'svg' | 'encode') => void;
  } = {}
): Promise<void> {
  const { quality = 23, onFrameProgress } = options;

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

  // Phase 1: Generate all SVGs (very fast)
  if (onFrameProgress) {
    onFrameProgress(0, totalFrames, 'svg');
  }

  const svgs: string[] = new Array(totalFrames);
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

  if (onFrameProgress) {
    onFrameProgress(totalFrames, totalFrames, 'svg');
  }

  // Phase 2: Encode to MP4 using h264-mp4-encoder
  await encodeFramesToVideo(svgs, outputPath, {
    fps,
    width,
    height,
    quality,
    onProgress: (frame) => {
      if (onFrameProgress) {
        onFrameProgress(frame, totalFrames, 'encode');
      }
    },
  });
}
