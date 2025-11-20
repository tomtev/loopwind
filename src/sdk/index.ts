import { renderToSVG, renderToPNG, renderToJPEG, renderToWebP } from '../lib/renderer.js';
import type { TemplateProps } from '../types/template.js';
import type { TemplateDefinition, StyleConfig } from './template.js';
import { templateToMeta } from './template.js';
import { renderVideo as renderVideoInternal } from '../lib/video-renderer.js';
import React from 'react';
import fs from 'fs/promises';
import path from 'path';
import os from 'os';

export { defineTemplate, defineTemplateFromSource, defineTemplateFromSchema } from './template.js';
export type { TemplateDefinition, StyleConfig, TemplateSchema, SchemaElement } from './template.js';
export { previewVideo, VideoPreview } from './preview.js';
export type { PreviewFrames, VideoPreviewProps } from './preview.js';

/**
 * Render options for image generation
 */
export interface RenderImageOptions {
  format?: 'png' | 'jpeg' | 'jpg' | 'webp' | 'svg';
  quality?: number; // JPEG/WEBP quality (1-100)
  config?: StyleConfig; // Optional style config (overrides template config)
}

/**
 * Render options for video generation
 */
export interface RenderVideoOptions {
  quality?: number; // H.264 quality (0-51, lower = better)
  onProgress?: (frame: number, total: number, phase?: 'svg' | 'encode') => void;
  config?: StyleConfig; // Optional style config (overrides template config)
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
  const { format = 'png', quality = 92, config } = options;
  const meta = templateToMeta(template);

  if (meta.type === 'video') {
    throw new Error('Cannot render video template as image. Use renderVideo() instead.');
  }

  // Save template to temp file so we can use the existing renderer
  const tempDir = await fs.mkdtemp(path.join(os.tmpdir(), 'loopwind-sdk-'));
  const templatePath = path.join(tempDir, 'template.tsx');

  try {
    // Write template component with embedded meta
    const templateContent = `import React from 'react';

const h = React.createElement;

export const meta = ${JSON.stringify(meta, null, 2)};

export default ${template.render.toString()};`;
    await fs.writeFile(templatePath, templateContent);

    // Merge configs: options.config overrides template.config (deep merge for colors/fonts)
    const mergedConfig = {
      ...template.config,
      ...config,
      colors: { ...template.config?.colors, ...config?.colors },
      fonts: { ...template.config?.fonts, ...config?.fonts },
    };

    // Use existing renderer and pass config directly (no filesystem writes!)
    // Pass absolute template path instead of template name
    if (format === 'svg') {
      const svg = await renderToSVG(templatePath, props as any, { config: mergedConfig });
      return Buffer.from(svg);
    } else if (format === 'jpeg' || format === 'jpg') {
      const buffer = await renderToJPEG(templatePath, props as any, { quality, config: mergedConfig });
      return buffer;
    } else if (format === 'webp') {
      const buffer = await renderToWebP(templatePath, props as any, { config: mergedConfig });
      // Note: renderToWebP doesn't take quality param, uses fixed 90
      return buffer;
    } else {
      // PNG
      const buffer = await renderToPNG(templatePath, props as any, { config: mergedConfig });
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
  const { config, ...renderOptions } = options;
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
  const outputPath = path.join(tempDir, 'output.mp4');

  try {
    // Write template component with embedded meta
    const templateContent = `import React from 'react';

const h = React.createElement;

export const meta = ${JSON.stringify(meta, null, 2)};

export default ${template.render.toString()};`;
    await fs.writeFile(templatePath, templateContent);

    // Merge configs: options.config overrides template.config (deep merge for colors/fonts)
    const mergedConfig = {
      ...template.config,
      ...config,
      colors: { ...template.config?.colors, ...config?.colors },
      fonts: { ...template.config?.fonts, ...config?.fonts },
    };

    // Use existing video renderer and pass config directly (no filesystem writes!)
    // Pass absolute template path instead of template name
    await renderVideoInternal(templatePath, props as any, outputPath, { ...renderOptions, config: mergedConfig });

    // Read the generated MP4
    const buffer = await fs.readFile(outputPath);
    return buffer;
  } finally {
    // Cleanup temp files
    await fs.rm(tempDir, { recursive: true, force: true });
  }
}
