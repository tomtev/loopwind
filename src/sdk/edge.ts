/**
 * Loopwind SDK - Edge Runtime Build
 *
 * Compatible with Cloudflare Workers, Vercel Edge Functions, and other edge runtimes.
 * Uses workers-og under the hood for WASM-compatible rendering.
 *
 * Limitations:
 * - PNG works (via workers-og)
 * - Video (mp4/gif) NOT supported (requires Node.js)
 * - Template system simplified for edge (HTML-based)
 *
 * @example
 * ```typescript
 * import { render, ImageResponse } from 'loopwind/edge';
 *
 * export default {
 *   async fetch(request: Request) {
 *     const url = new URL(request.url);
 *     const title = url.searchParams.get('title') || 'Hello';
 *
 *     // Option 1: Use ImageResponse directly (recommended)
 *     return new ImageResponse(
 *       `<div style="display: flex; width: 100%; height: 100%; background: blue; color: white; align-items: center; justify-content: center;">
 *         <h1 style="font-size: 60px;">${title}</h1>
 *       </div>`,
 *       { width: 1200, height: 630 }
 *     );
 *
 *     // Option 2: Use render for buffer output
 *     const png = await render({
 *       html: `<div>...</div>`,
 *       width: 1200,
 *       height: 630,
 *     });
 *     return new Response(png, {
 *       headers: { 'Content-Type': 'image/png' },
 *     });
 *   },
 * };
 * ```
 *
 * @packageDocumentation
 */

// Re-export workers-og for edge environments
export { ImageResponse } from 'workers-og';

import { ImageResponse } from 'workers-og';

export interface EdgeRenderOptions {
  /** HTML string to render */
  html: string;
  /** Output width in pixels */
  width?: number;
  /** Output height in pixels */
  height?: number;
}

/**
 * Render HTML to PNG buffer
 *
 * @example
 * ```typescript
 * const png = await render({
 *   html: '<div style="display: flex; background: blue; color: white;">Hello</div>',
 *   width: 1200,
 *   height: 630,
 * });
 * ```
 */
export async function render(options: EdgeRenderOptions): Promise<Uint8Array> {
  const { html, width = 1200, height = 630 } = options;

  const response = new ImageResponse(html, { width, height });
  const buffer = await response.arrayBuffer();

  return new Uint8Array(buffer);
}

/**
 * Create an HTML string from props using a simple template
 *
 * @example
 * ```typescript
 * const html = createHtml({
 *   title: 'Hello World',
 *   subtitle: 'Welcome to Loopwind',
 *   background: 'linear-gradient(135deg, #3b82f6 0%, #8b5cf6 100%)',
 * });
 * ```
 */
export function createHtml(props: {
  title?: string;
  subtitle?: string;
  background?: string;
  textColor?: string;
  fontSize?: number;
}): string {
  const {
    title = 'Loopwind',
    subtitle,
    background = 'linear-gradient(135deg, #3b82f6 0%, #8b5cf6 100%)',
    textColor = 'white',
    fontSize = 60,
  } = props;

  return `
    <div style="display: flex; flex-direction: column; align-items: center; justify-content: center; width: 100%; height: 100%; background: ${background}; color: ${textColor}; font-family: Inter, system-ui, sans-serif; padding: 48px;">
      <div style="display: flex; font-size: ${fontSize}px; font-weight: 700; text-align: center;">
        ${escapeHtml(title)}
      </div>
      ${subtitle ? `<div style="display: flex; font-size: 28px; margin-top: 24px; opacity: 0.9; text-align: center;">${escapeHtml(subtitle)}</div>` : ''}
    </div>
  `;
}

function escapeHtml(str: string): string {
  return str
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

// Re-export types for compatibility
export type {
  TemplateProps,
  RenderResult,
  FontConfig,
  OutputFormat,
} from './types.js';

export {
  LoopwindError,
  ValidationError,
  FontError,
  RenderError,
  TimeoutError,
  ImageFetchError,
} from './errors.js';
