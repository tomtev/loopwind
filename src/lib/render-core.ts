/**
 * Core rendering logic shared between Node.js and Workers environments
 *
 * This module provides pure JavaScript rendering using Satori.
 * The SVG-to-PNG conversion is handled by the caller (resvg-js or resvg-wasm).
 */

import satori from 'satori';
import React from 'react';
import { tw } from './tailwind.js';
import type { TemplateProps } from '../types/template.js';

/**
 * Font configuration
 */
export interface FontConfig {
  name: string;
  data: ArrayBuffer;
  weight?: number;
  style?: 'normal' | 'italic';
}

/**
 * Style config for templates
 */
export interface StyleConfig {
  colors?: Record<string, string>;
  fonts?: Record<string, string[]>;
}

/**
 * Template definition
 */
export interface TemplateConfig<TProps = any> {
  name: string;
  type?: 'image' | 'video';
  size: { width: number; height: number };
  video?: { fps: number; duration: number };
  config?: StyleConfig;
  render: (props: TProps & TemplateProps) => React.ReactElement;
}

/**
 * Render options
 */
export interface RenderOptions {
  fonts: FontConfig[];
  config?: StyleConfig;
  frame?: number;
  progress?: number;
  totalFrames?: number;
  durationMs?: number;
}

/**
 * Render a template to SVG string
 *
 * This is the core rendering function used by both Node.js and Workers.
 */
export async function renderTemplateToSVG<TProps>(
  template: TemplateConfig<TProps>,
  props: TProps,
  options: RenderOptions
): Promise<string> {
  const { fonts, config, frame = 0, progress = 0, totalFrames, durationMs } = options;

  // Create tw helper with config
  const twHelper = (classes: string) => tw(classes, null, config || template.config || null, {
    frame,
    progress,
    totalFrames,
    durationMs,
  });

  // Create placeholder helpers (callers should provide pre-fetched data)
  const imageHelper = (url: string) => {
    console.warn('image() helper called synchronously. Pre-fetch images for best results.');
    return 'data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNk+M9QDwADhgGAWjR9awAAAABJRU5ErkJggg==';
  };

  const qrHelper = (text: string) => {
    console.warn('qr() helper called synchronously. Pre-generate QR codes for best results.');
    return 'data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNk+M9QDwADhgGAWjR9awAAAABJRU5ErkJggg==';
  };

  // Build full props
  const fullProps: TProps & TemplateProps = {
    ...props,
    frame,
    progress,
    tw: twHelper,
    qr: qrHelper,
    image: imageHelper,
    config: config || template.config || {},
  };

  // Render to SVG using Satori
  const svg = await satori(template.render(fullProps), {
    width: template.size.width,
    height: template.size.height,
    fonts: fonts.map(f => ({
      name: f.name,
      data: f.data,
      weight: (f.weight || 400) as 100 | 200 | 300 | 400 | 500 | 600 | 700 | 800 | 900,
      style: f.style || 'normal',
    })),
    embedFont: true,
  });

  return svg;
}

/**
 * Define a template (helper function)
 */
export function defineTemplate<TProps = any>(
  config: TemplateConfig<TProps>
): TemplateConfig<TProps> {
  return {
    ...config,
    type: config.type || 'image',
  };
}
