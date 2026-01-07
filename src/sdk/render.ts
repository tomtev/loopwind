/**
 * Loopwind SDK - Render Functions
 */

import satori from 'satori';
import { Resvg } from '@resvg/resvg-wasm';
import sharp from 'sharp';
import React from 'react';
import { tw as twConverter } from '../lib/tailwind.js';
import { qr, image } from '../lib/helpers.js';
import { ensureResvgWasm } from '../lib/resvg-init.js';
import {
  RenderError,
  ValidationError,
  TimeoutError,
} from './errors.js';
import type {
  Template,
  TemplateProps,
  RenderOptions,
  RenderResult,
  RendererConfig,
  RenderFunction,
  FontConfig,
  BaseTemplateProps,
  FrameInfo,
  OutputFormat,
} from './types.js';

// Default fonts (loaded lazily)
let defaultFonts: FontConfig[] | null = null;

/**
 * Load default Inter fonts from bundled assets or CDN
 * Satori requires TTF/OTF/WOFF format (not WOFF2)
 */
async function loadDefaultFonts(): Promise<FontConfig[]> {
  if (defaultFonts) return defaultFonts;

  const fonts: FontConfig[] = [];

  try {
    // First try to load bundled fonts from package (WOFF format)
    const path = await import('path');
    const fs = await import('fs/promises');
    const { fileURLToPath } = await import('url');

    const __filename = fileURLToPath(import.meta.url);
    const __dirname = path.dirname(__filename);
    const fontsDir = path.join(__dirname, '..', 'assets', 'fonts');

    try {
      const regularPath = path.join(fontsDir, 'Inter-Regular.woff');
      const boldPath = path.join(fontsDir, 'Inter-Bold.woff');

      const [regular, bold] = await Promise.all([
        fs.readFile(regularPath),
        fs.readFile(boldPath),
      ]);

      fonts.push(
        { name: 'Inter', data: regular, weight: 400, style: 'normal' },
        { name: 'Inter', data: bold, weight: 700, style: 'normal' }
      );
    } catch {
      // Bundled fonts not found, fetch from CDN (using WOFF, not WOFF2)
      const [regular, bold] = await Promise.all([
        fetch('https://cdn.jsdelivr.net/npm/@fontsource/inter@5.0.18/files/inter-latin-400-normal.woff')
          .then(r => {
            if (!r.ok) throw new Error(`HTTP ${r.status}`);
            return r.arrayBuffer();
          }),
        fetch('https://cdn.jsdelivr.net/npm/@fontsource/inter@5.0.18/files/inter-latin-700-normal.woff')
          .then(r => {
            if (!r.ok) throw new Error(`HTTP ${r.status}`);
            return r.arrayBuffer();
          }),
      ]);

      fonts.push(
        { name: 'Inter', data: regular, weight: 400, style: 'normal' },
        { name: 'Inter', data: bold, weight: 700, style: 'normal' }
      );
    }
  } catch (error) {
    throw new Error(`Failed to load default fonts: ${(error as Error).message}. Please provide custom fonts.`);
  }

  if (fonts.length === 0) {
    throw new Error('No fonts could be loaded. Please provide custom fonts.');
  }

  defaultFonts = fonts;
  return fonts;
}

/**
 * Convert FontConfig array to Satori font format
 */
function toSatoriFonts(fonts: FontConfig[]) {
  return fonts.map(f => ({
    name: f.name,
    data: f.data,
    weight: f.weight || 400,
    style: f.style || 'normal',
  }));
}

/**
 * Validate render options
 */
function validateOptions<P extends TemplateProps>(options: RenderOptions<P>): void {
  const { width, height, format, fps, duration, quality, crf, scale } = options;

  if (width !== undefined && (width < 1 || width > 16384)) {
    throw new ValidationError('Width must be between 1 and 16384', 'width', '1-16384', width);
  }

  if (height !== undefined && (height < 1 || height > 16384)) {
    throw new ValidationError('Height must be between 1 and 16384', 'height', '1-16384', height);
  }

  if (format !== undefined) {
    const validFormats: OutputFormat[] = ['png', 'svg', 'jpg', 'jpeg', 'webp', 'mp4', 'gif'];
    if (!validFormats.includes(format)) {
      throw new ValidationError(`Invalid format: ${format}`, 'format', validFormats.join(', '), format);
    }
  }

  if (fps !== undefined && (fps < 1 || fps > 120)) {
    throw new ValidationError('FPS must be between 1 and 120', 'fps', '1-120', fps);
  }

  if (duration !== undefined && (duration < 0.1 || duration > 300)) {
    throw new ValidationError('Duration must be between 0.1 and 300 seconds', 'duration', '0.1-300', duration);
  }

  if (quality !== undefined && (quality < 1 || quality > 100)) {
    throw new ValidationError('Quality must be between 1 and 100', 'quality', '1-100', quality);
  }

  if (crf !== undefined && (crf < 0 || crf > 51)) {
    throw new ValidationError('CRF must be between 0 and 51', 'crf', '0-51', crf);
  }

  if (scale !== undefined && (scale < 0.1 || scale > 10)) {
    throw new ValidationError('Scale must be between 0.1 and 10', 'scale', '0.1-10', scale);
  }
}

/**
 * Check if format is a video format
 */
function isVideoFormat(format: OutputFormat): format is 'mp4' | 'gif' {
  return format === 'mp4' || format === 'gif';
}

/**
 * Render a single frame to SVG
 */
async function renderFrameToSVG<P extends TemplateProps>(
  template: Template<P>,
  props: P,
  width: number,
  height: number,
  fonts: FontConfig[],
  frameInfo?: FrameInfo,
  config?: RendererConfig,
  debug?: boolean
): Promise<string> {
  // Create helpers
  const twFn = (classes: string) => twConverter(classes, null, config || {}, {
    progress: frameInfo?.progress ?? 0,
    frame: frameInfo?.index ?? 0,
    totalFrames: frameInfo?.total,
    durationMs: frameInfo?.duration ? frameInfo.duration * 1000 : undefined,
  });

  // Pre-generate QR codes and images from props
  const qrCache = new Map<string, string>();
  const imageCache = new Map<string, string>();

  // Pre-generate QR codes for string props
  const qrPromises: Promise<void>[] = [];
  for (const value of Object.values(props)) {
    if (typeof value === 'string' && value.length > 0) {
      const promise = qr(value)
        .then(dataUri => { qrCache.set(value, dataUri); })
        .catch(() => { /* ignore errors */ });
      qrPromises.push(promise);
    }
  }
  await Promise.all(qrPromises);

  // Pre-load images from props
  const imagePromises: Promise<void>[] = [];
  for (const value of Object.values(props)) {
    if (typeof value === 'string' && (
      value.startsWith('http://') ||
      value.startsWith('https://') ||
      /\.(jpg|jpeg|png|gif|webp|svg)$/i.test(value)
    )) {
      const promise = image(value)
        .then(dataUri => { imageCache.set(value, dataUri); })
        .catch(() => { /* ignore errors */ });
      imagePromises.push(promise);
    }
  }
  await Promise.all(imagePromises);

  // Helper functions
  const qrHelper = (text: string) => qrCache.get(text) || '';
  const imageHelper = (pathOrUrl: string) => imageCache.get(pathOrUrl) || pathOrUrl;

  // Build full props
  const fullProps: P & BaseTemplateProps = {
    ...props,
    tw: twFn,
    qr: qrHelper,
    image: imageHelper,
    ...(frameInfo && { frame: frameInfo }),
  };

  // Render template to JSX
  let element: React.ReactElement;
  try {
    element = template(fullProps);
  } catch (error) {
    throw new RenderError(
      `Template execution failed: ${(error as Error).message}`,
      'jsx',
      error as Error
    );
  }

  // Render to SVG using Satori
  try {
    const svg = await satori(element, {
      width,
      height,
      fonts: toSatoriFonts(fonts),
      debug: debug || false,
    });
    return svg;
  } catch (error) {
    throw new RenderError(
      `SVG generation failed: ${(error as Error).message}`,
      'svg',
      error as Error
    );
  }
}

/**
 * Convert SVG to PNG using resvg
 */
async function svgToPng(svg: string, width: number, scale: number): Promise<Buffer> {
  await ensureResvgWasm();

  try {
    const resvg = new Resvg(svg, {
      fitTo: {
        mode: 'width',
        value: Math.round(width * scale),
      },
    });

    const pngData = resvg.render();
    return Buffer.from(pngData.asPng());
  } catch (error) {
    throw new RenderError(
      `PNG rasterization failed: ${(error as Error).message}`,
      'rasterize',
      error as Error
    );
  }
}

/**
 * Convert PNG to other image formats using sharp
 */
async function convertFormat(
  pngBuffer: Buffer,
  format: 'jpg' | 'jpeg' | 'webp',
  quality: number
): Promise<Buffer> {
  try {
    let pipeline = sharp(pngBuffer);

    switch (format) {
      case 'jpg':
      case 'jpeg':
        pipeline = pipeline.jpeg({ quality });
        break;
      case 'webp':
        pipeline = pipeline.webp({ quality });
        break;
    }

    return pipeline.toBuffer();
  } catch (error) {
    throw new RenderError(
      `Format conversion failed: ${(error as Error).message}`,
      'encode',
      error as Error
    );
  }
}

/**
 * Render a template to image
 */
async function renderImage<P extends TemplateProps>(
  template: Template<P>,
  options: RenderOptions<P>,
  config?: RendererConfig
): Promise<RenderResult> {
  const {
    props,
    width = config?.defaults?.width || 1200,
    height = config?.defaults?.height || 630,
    format = 'png',
    quality = 90,
    scale = 2,
    fonts: customFonts,
    debug = false,
  } = options;

  // Load fonts
  const fonts = customFonts || await loadDefaultFonts();

  // Render to SVG
  const svg = await renderFrameToSVG(template, props, width, height, fonts, undefined, config, debug);

  // Return SVG if requested
  if (format === 'svg') {
    return Buffer.from(svg, 'utf-8');
  }

  // Convert to PNG
  const png = await svgToPng(svg, width, scale);

  // Return PNG if requested
  if (format === 'png') {
    return png;
  }

  // Convert to other formats
  return convertFormat(png, format as 'jpg' | 'jpeg' | 'webp', quality);
}

/**
 * Render a template to video
 */
async function renderVideo<P extends TemplateProps>(
  template: Template<P>,
  options: RenderOptions<P>,
  config?: RendererConfig
): Promise<RenderResult> {
  const {
    props,
    width = config?.defaults?.width || 1920,
    height = config?.defaults?.height || 1080,
    format = 'mp4',
    fps = 30,
    duration = 5,
    crf = 23,
    fonts: customFonts,
  } = options;

  // Load fonts
  const fonts = customFonts || await loadDefaultFonts();

  // Calculate total frames
  const totalFrames = Math.floor(fps * duration);
  const frames: Buffer[] = [];

  // Render each frame
  for (let i = 0; i < totalFrames; i++) {
    const progress = i / (totalFrames - 1);
    const time = i / fps;

    const frameInfo: FrameInfo = {
      index: i,
      total: totalFrames,
      progress,
      time,
      fps,
      duration,
    };

    const svg = await renderFrameToSVG(template, props, width, height, fonts, frameInfo, config);
    const png = await svgToPng(svg, width, 1); // Scale 1 for video
    frames.push(png);
  }

  // Encode video using h264-mp4-encoder
  if (format === 'mp4') {
    const { default: HME } = await import('h264-mp4-encoder');
    const encoder = await HME.createH264MP4Encoder();

    encoder.width = width;
    encoder.height = height;
    encoder.frameRate = fps;
    encoder.quantizationParameter = crf;

    encoder.initialize();

    // Add frames
    for (const frame of frames) {
      const { data } = await sharp(frame).raw().toBuffer({ resolveWithObject: true });
      encoder.addFrameRgba(new Uint8Array(data));
    }

    encoder.finalize();

    const mp4 = encoder.FS.readFile(encoder.outputFilename);
    encoder.delete();

    return Buffer.from(mp4);
  }

  // Encode GIF using gifenc
  if (format === 'gif') {
    const { GIFEncoder, quantize, applyPalette } = await import('gifenc');

    const gif = GIFEncoder();
    const frameDelay = Math.round(1000 / fps);

    for (const frame of frames) {
      const { data, info } = await sharp(frame)
        .raw()
        .toBuffer({ resolveWithObject: true });

      const rgba = new Uint8Array(data);
      const palette = quantize(rgba, 256);
      const indexed = applyPalette(rgba, palette);

      gif.writeFrame(indexed, info.width, info.height, {
        palette,
        delay: frameDelay,
      });
    }

    gif.finish();

    return Buffer.from(gif.bytes());
  }

  throw new ValidationError(`Unsupported video format: ${format}`, 'format', 'mp4, gif', format);
}

/**
 * Main render function
 *
 * @example
 * ```typescript
 * import { render } from 'loopwind';
 *
 * const OGImage = ({ title, tw }) => (
 *   <div style={tw("w-full h-full bg-blue-500 flex items-center justify-center")}>
 *     <h1 style={tw("text-white text-6xl")}>{title}</h1>
 *   </div>
 * );
 *
 * const png = await render(OGImage, {
 *   props: { title: 'Hello World' },
 *   width: 1200,
 *   height: 630,
 *   format: 'png',
 * });
 * ```
 */
export async function render<P extends TemplateProps>(
  template: Template<P>,
  options: RenderOptions<P>
): Promise<RenderResult> {
  // Validate options
  validateOptions(options);

  const format = options.format || 'png';

  // Handle timeout
  if (options.timeout) {
    const startTime = Date.now();
    const timeoutPromise = new Promise<never>((_, reject) => {
      setTimeout(() => {
        const elapsed = Date.now() - startTime;
        reject(new TimeoutError(
          `Render timed out after ${options.timeout}ms`,
          options.timeout!,
          elapsed
        ));
      }, options.timeout);
    });

    const renderPromise = isVideoFormat(format)
      ? renderVideo(template, options)
      : renderImage(template, options);

    return Promise.race([renderPromise, timeoutPromise]);
  }

  // No timeout
  if (isVideoFormat(format)) {
    return renderVideo(template, options);
  }

  return renderImage(template, options);
}

/**
 * Create a reusable renderer with preset configuration
 *
 * @example
 * ```typescript
 * import { createRenderer } from 'loopwind';
 *
 * const render = createRenderer({
 *   fonts: [
 *     { name: 'Inter', data: interFont, weight: 400 },
 *   ],
 *   colors: {
 *     primary: '#3b82f6',
 *   },
 *   defaults: {
 *     width: 1200,
 *     height: 630,
 *   },
 * });
 *
 * // Now render without repeating config
 * const png = await render(OGImage, { props: { title: 'Hello' }, format: 'png' });
 * ```
 */
export function createRenderer(config: RendererConfig): RenderFunction {
  // Pre-process fonts if provided as FontConfig[]
  const fonts = Array.isArray(config.fonts) ? config.fonts : undefined;

  return async function <P extends TemplateProps>(
    templateOrName: Template<P> | string,
    options: RenderOptions<P>
  ): Promise<RenderResult> {
    // Resolve template by name if string
    let template: Template<P>;
    if (typeof templateOrName === 'string') {
      if (!config.templates || !config.templates[templateOrName]) {
        throw new ValidationError(
          `Template "${templateOrName}" not found in registry`,
          'template',
          Object.keys(config.templates || {}).join(', ') || 'no templates registered',
          templateOrName
        );
      }
      template = config.templates[templateOrName] as Template<P>;
    } else {
      template = templateOrName;
    }

    // Merge options with defaults
    const mergedOptions: RenderOptions<P> = {
      ...options,
      width: options.width ?? config.defaults?.width,
      height: options.height ?? config.defaults?.height,
      format: options.format ?? config.defaults?.format,
      fonts: options.fonts ?? fonts,
    };

    // Validate
    validateOptions(mergedOptions);

    const format = mergedOptions.format || 'png';

    // Handle timeout
    if (mergedOptions.timeout) {
      const startTime = Date.now();
      const timeoutPromise = new Promise<never>((_, reject) => {
        setTimeout(() => {
          const elapsed = Date.now() - startTime;
          reject(new TimeoutError(
            `Render timed out after ${mergedOptions.timeout}ms`,
            mergedOptions.timeout!,
            elapsed
          ));
        }, mergedOptions.timeout);
      });

      const renderPromise = isVideoFormat(format)
        ? renderVideo(template, mergedOptions, config)
        : renderImage(template, mergedOptions, config);

      return Promise.race([renderPromise, timeoutPromise]);
    }

    // No timeout
    if (isVideoFormat(format)) {
      return renderVideo(template, mergedOptions, config);
    }

    return renderImage(template, mergedOptions, config);
  };
}
