/**
 * Cloudflare Workers SDK for loopwind
 *
 * Pure JavaScript/WASM implementation for edge runtimes.
 * - @resvg/resvg-wasm for SVG-to-PNG conversion
 * - h264-mp4-encoder for video encoding
 *
 * All rendering (image and video) works in Cloudflare Workers!
 *
 * @example
 * ```typescript
 * import { renderImage, renderSVG, renderVideo, defineTemplate, initWasm } from 'loopwind/sdk/workers';
 * import React from 'react';
 *
 * // Image template
 * const imageTemplate = defineTemplate({
 *   name: 'og-image',
 *   size: { width: 1200, height: 630 },
 *   render: ({ tw, title }) => React.createElement(
 *     'div',
 *     { style: tw('flex items-center justify-center w-full h-full bg-blue-500') },
 *     React.createElement('h1', { style: tw('text-6xl font-bold text-white') }, title)
 *   )
 * });
 *
 * // SVG (no WASM needed)
 * const svg = await renderSVG(imageTemplate, { title: 'Hello World' });
 *
 * // PNG (requires WASM)
 * await initWasm();
 * const png = await renderImage(imageTemplate, { title: 'Hello World' });
 *
 * // Video template
 * const videoTemplate = defineTemplate({
 *   name: 'intro',
 *   type: 'video',
 *   size: { width: 1920, height: 1080 },
 *   video: { fps: 30, duration: 2 },
 *   render: ({ tw, progress }) => React.createElement(
 *     'div',
 *     { style: tw('flex items-center justify-center w-full h-full bg-gradient-to-r from-blue-500 to-purple-500') },
 *     React.createElement('div', { style: { opacity: progress } }, 'Fade In')
 *   )
 * });
 *
 * // MP4 (requires WASM)
 * const mp4 = await renderVideo(videoTemplate, {});
 * ```
 */

import { Resvg, initWasm as initResvgWasm } from '@resvg/resvg-wasm';
import HME from 'h264-mp4-encoder';
import {
  renderTemplateToSVG,
  defineTemplate as defineTemplateCore,
  type TemplateConfig,
  type FontConfig,
  type StyleConfig,
  type RenderOptions,
} from '../../lib/render-core.js';

// Re-export core types and functions
export { defineTemplate } from '../../lib/render-core.js';
export type { TemplateConfig, FontConfig, StyleConfig };

// Re-export from template module for backwards compatibility
export { defineTemplateFromSchema, defineTemplateFromSource } from '../template.js';
export type { TemplateDefinition } from '../template.js';

/**
 * Render options for workers
 */
export interface WorkerRenderOptions {
  format?: 'png' | 'svg';
  fonts?: FontConfig[];
  config?: StyleConfig;
  scale?: number;
}

// WASM state
let wasmInitialized = false;

/**
 * Initialize WASM (required for PNG rendering)
 */
export async function initWasm(resvgWasm?: ArrayBuffer): Promise<void> {
  if (wasmInitialized) return;

  if (resvgWasm) {
    await initResvgWasm(resvgWasm);
  } else {
    const wasmUrl = 'https://unpkg.com/@resvg/resvg-wasm@2.6.2/index_bg.wasm';
    const response = await fetch(wasmUrl);
    const wasm = await response.arrayBuffer();
    await initResvgWasm(wasm);
  }

  wasmInitialized = true;
}

/**
 * Check if WASM is initialized
 */
export function isWasmInitialized(): boolean {
  return wasmInitialized;
}

// Font cache
let defaultFontsCache: FontConfig[] | null = null;

async function getDefaultFonts(): Promise<FontConfig[]> {
  if (defaultFontsCache) return defaultFontsCache;

  const fonts: FontConfig[] = [];

  try {
    const [regularRes, boldRes] = await Promise.all([
      fetch('https://cdn.jsdelivr.net/npm/@fontsource/inter@5.0.18/files/inter-latin-400-normal.woff'),
      fetch('https://cdn.jsdelivr.net/npm/@fontsource/inter@5.0.18/files/inter-latin-700-normal.woff'),
    ]);

    if (regularRes.ok) {
      fonts.push({
        name: 'Inter',
        data: await regularRes.arrayBuffer(),
        weight: 400,
        style: 'normal',
      });
    }

    if (boldRes.ok) {
      fonts.push({
        name: 'Inter',
        data: await boldRes.arrayBuffer(),
        weight: 700,
        style: 'normal',
      });
    }
  } catch (e) {
    console.warn('Failed to load default fonts:', e);
  }

  defaultFontsCache = fonts;
  return fonts;
}

/**
 * Render to SVG string
 */
export async function renderSVG<TProps = any>(
  template: TemplateConfig<TProps>,
  props: TProps,
  options: WorkerRenderOptions = {}
): Promise<string> {
  const fonts = options.fonts || await getDefaultFonts();

  return renderTemplateToSVG(template, props, {
    fonts,
    config: options.config,
  });
}

/**
 * Render to PNG (requires initWasm() first)
 */
export async function renderImage<TProps = any>(
  template: TemplateConfig<TProps>,
  props: TProps,
  options: WorkerRenderOptions = {}
): Promise<Uint8Array> {
  const { format = 'png', scale = 2 } = options;

  if (!wasmInitialized) {
    throw new Error('WASM not initialized. Call initWasm() before rendering.');
  }

  if (template.type === 'video') {
    throw new Error('Cannot render video template as image.');
  }

  const svg = await renderSVG(template, props, options);

  if (format === 'svg') {
    return new TextEncoder().encode(svg);
  }

  const resvg = new Resvg(svg, {
    fitTo: {
      mode: 'width',
      value: Math.round(template.size.width * scale),
    },
  });

  return resvg.render().asPng();
}

/**
 * Load a font from URL (helper for custom fonts)
 *
 * @example
 * ```typescript
 * const fonts = await Promise.all([
 *   loadFont('https://example.com/my-font-400.woff', 'MyFont', 400),
 *   loadFont('https://example.com/my-font-700.woff', 'MyFont', 700),
 * ]);
 *
 * const png = await renderImage(template, props, { fonts });
 * ```
 */
export async function loadFont(
  url: string,
  name: string,
  weight: number = 400,
  style: 'normal' | 'italic' = 'normal'
): Promise<FontConfig> {
  const response = await fetch(url);
  if (!response.ok) {
    throw new Error(`Failed to load font from ${url}: ${response.statusText}`);
  }
  return {
    name,
    data: await response.arrayBuffer(),
    weight,
    style,
  };
}

/**
 * Fetch an image and convert to data URI
 */
export async function fetchImage(url: string): Promise<string> {
  try {
    const response = await fetch(url);
    if (!response.ok) throw new Error(`Failed to fetch: ${response.statusText}`);

    const arrayBuffer = await response.arrayBuffer();
    const base64 = btoa(String.fromCharCode(...new Uint8Array(arrayBuffer)));
    const contentType = response.headers.get('content-type') || 'image/png';

    return `data:${contentType.split(';')[0]};base64,${base64}`;
  } catch (error) {
    console.error('Image loading failed:', error);
    return 'data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNk+M9QDwADhgGAWjR9awAAAABJRU5ErkJggg==';
  }
}

/**
 * Video render options for workers
 */
export interface VideoRenderOptions {
  fonts?: FontConfig[];
  config?: StyleConfig;
  quality?: number;
  onProgress?: (frame: number, total: number) => void;
}

/**
 * Render a video template to MP4 (requires initWasm() first)
 *
 * Uses h264-mp4-encoder (WASM) for encoding - works in Cloudflare Workers.
 *
 * @example
 * ```typescript
 * await initWasm();
 *
 * const template = defineTemplate({
 *   name: 'video',
 *   type: 'video',
 *   size: { width: 1920, height: 1080 },
 *   video: { fps: 30, duration: 2 },
 *   render: ({ tw, progress }) => React.createElement(
 *     'div',
 *     { style: tw('flex items-center justify-center w-full h-full bg-blue-500') },
 *     React.createElement('div', {
 *       style: { opacity: progress, ...tw('text-6xl font-bold text-white') }
 *     }, 'Fade In')
 *   )
 * });
 *
 * const mp4 = await renderVideo(template, {});
 * return new Response(mp4, { headers: { 'Content-Type': 'video/mp4' } });
 * ```
 */
export async function renderVideo<TProps = any>(
  template: TemplateConfig<TProps>,
  props: TProps,
  options: VideoRenderOptions = {}
): Promise<Uint8Array> {
  if (!wasmInitialized) {
    throw new Error('WASM not initialized. Call initWasm() before rendering video.');
  }

  if (template.type !== 'video') {
    throw new Error('Template must have type: "video" to render as video.');
  }

  if (!template.video) {
    throw new Error('Template must have video config (fps, duration).');
  }

  const { fps, duration } = template.video;
  const { width, height } = template.size;
  const { quality = 23, onProgress } = options;
  const totalFrames = Math.floor(fps * duration);

  const fonts = options.fonts || await getDefaultFonts();

  // Generate all frames as RGBA
  const rgbaFrames: Uint8Array[] = new Array(totalFrames);

  for (let frame = 0; frame < totalFrames; frame++) {
    const progress = frame / (totalFrames - 1);
    const frameProps = { ...props, frame, progress } as TProps;

    // Render SVG
    const svg = await renderTemplateToSVG(template, frameProps, {
      fonts,
      config: options.config,
    });

    // Convert SVG to RGBA using resvg
    const resvg = new Resvg(svg, {
      fitTo: { mode: 'width', value: width },
    });
    const rendered = resvg.render();
    rgbaFrames[frame] = rendered.pixels;

    if (onProgress) {
      onProgress(frame + 1, totalFrames);
    }
  }

  // Encode to H.264 MP4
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
  }

  encoder.finalize();
  const output = encoder.FS.readFile(encoder.outputFilename);
  encoder.delete();

  return output;
}
