import { renderToSVG, renderToPNG, renderToJPEG, renderToWebP } from '../lib/renderer.js';
import type { TemplateProps } from '../types/template.js';
import type { TemplateDefinition } from './template.js';
import { templateToMeta } from './template.js';
import { renderVideo as renderVideoInternal } from '../lib/video-renderer.js';
import React from 'react';
import fs from 'fs/promises';
import path from 'path';
import os from 'os';

export { defineTemplate } from './template.js';
export type { TemplateDefinition } from './template.js';

/**
 * Render options for image generation
 */
export interface RenderImageOptions {
  format?: 'png' | 'jpeg' | 'jpg' | 'webp' | 'svg';
  quality?: number; // JPEG/WEBP quality (1-100)
}

/**
 * Render options for video generation
 */
export interface RenderVideoOptions {
  quality?: number; // H.264 quality (0-51, lower = better)
  onProgress?: (frame: number, total: number, phase?: 'svg' | 'encode') => void;
}

/**
 * Render an image from a template definition
 *
 * @example
 * ```typescript
 * const template = defineTemplate({
 *   name: 'og-image',
 *   size: { width: 1200, height: 630 },
 *   render: ({ tw, title }) => <div style={tw('flex')}>{title}</div>
 * });
 *
 * const png = await renderImage(template, { title: 'Hello World' });
 * // Returns Buffer containing PNG data
 * ```
 */
export async function renderImage<TProps = any>(
  template: TemplateDefinition<TProps>,
  props: TProps,
  options: RenderImageOptions = {}
): Promise<Buffer> {
  const { format = 'png', quality = 92 } = options;
  const meta = templateToMeta(template);

  if (meta.type === 'video') {
    throw new Error('Cannot render video template as image. Use renderVideo() instead.');
  }

  // Save template to temp file so we can use the existing renderer
  const tempDir = await fs.mkdtemp(path.join(os.tmpdir(), 'loopwind-sdk-'));
  const templatePath = path.join(tempDir, 'template.tsx');
  const metaPath = path.join(tempDir, 'meta.json');

  try {
    // Write template component to file
    const templateContent = `import React from 'react';
export default ${template.render.toString()};`;
    await fs.writeFile(templatePath, templateContent);

    // Write meta.json
    await fs.writeFile(metaPath, JSON.stringify(meta, null, 2));

    // Use existing renderer - pass temp dir as template name
    if (format === 'svg') {
      const svg = await renderToSVG(tempDir, props as any);
      return Buffer.from(svg);
    } else if (format === 'jpeg' || format === 'jpg') {
      const buffer = await renderToJPEG(tempDir, props as any, { quality });
      return buffer;
    } else if (format === 'webp') {
      const buffer = await renderToWebP(tempDir, props as any);
      // Note: renderToWebP doesn't take quality param, uses fixed 90
      return buffer;
    } else {
      // PNG
      const buffer = await renderToPNG(tempDir, props as any);
      return buffer;
    }
  } finally {
    // Cleanup temp files
    await fs.rm(tempDir, { recursive: true, force: true });
  }
}

/**
 * Render a video from a template definition
 *
 * @example
 * ```typescript
 * const template = defineTemplate({
 *   name: 'intro-video',
 *   type: 'video',
 *   size: { width: 1920, height: 1080 },
 *   video: { fps: 30, duration: 3 },
 *   render: ({ tw, progress, title }) => (
 *     <div style={tw('flex items-center justify-center w-full h-full bg-black')}>
 *       <h1 style={{ ...tw('text-8xl font-bold text-white'), opacity: progress }}>
 *         {title}
 *       </h1>
 *     </div>
 *   )
 * });
 *
 * const mp4 = await renderVideo(template, { title: 'Hello' });
 * // Returns Buffer containing MP4 data
 * ```
 */
export async function renderVideo<TProps = any>(
  template: TemplateDefinition<TProps>,
  props: TProps,
  options: RenderVideoOptions = {}
): Promise<Buffer> {
  const meta = templateToMeta(template);

  if (meta.type !== 'video') {
    throw new Error('Cannot render image template as video. Use renderImage() instead.');
  }

  if (!meta.video) {
    throw new Error('Template is missing video metadata (fps, duration)');
  }

  // Save template to temp file so we can use the existing renderer
  const tempDir = await fs.mkdtemp(path.join(os.tmpdir(), 'loopwind-sdk-'));
  const templatePath = path.join(tempDir, 'template.tsx');
  const metaPath = path.join(tempDir, 'meta.json');
  const outputPath = path.join(tempDir, 'output.mp4');

  try {
    // Write template component to file
    const templateContent = `import React from 'react';
export default ${template.render.toString()};`;
    await fs.writeFile(templatePath, templateContent);

    // Write meta.json
    await fs.writeFile(metaPath, JSON.stringify(meta, null, 2));

    // Use existing video renderer
    await renderVideoInternal(tempDir, props as any, outputPath, options);

    // Read the generated MP4
    const buffer = await fs.readFile(outputPath);
    return buffer;
  } finally {
    // Cleanup temp files
    await fs.rm(tempDir, { recursive: true, force: true });
  }
}
