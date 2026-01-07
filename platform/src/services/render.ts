/**
 * Render service - uses workers-og for Cloudflare Workers
 * workers-og handles WASM loading correctly for Workers
 */

import { ImageResponse } from 'workers-og';

export interface RenderOptions {
  width?: number;
  height?: number;
  format?: 'png' | 'jpg' | 'webp' | 'svg';
  quality?: number;
  scale?: number;
}

/**
 * Render template to PNG using workers-og
 * Returns a Response that can be used directly
 */
export function renderToImageResponse(
  props: Record<string, unknown>,
  options: RenderOptions = {}
): Response {
  const width = options.width || 1200;
  const height = options.height || 630;

  const title = String(props.title || 'Loopwind');
  const subtitle = props.subtitle ? String(props.subtitle) : undefined;
  const fontSize = Math.min(72, Math.max(36, Math.floor(1200 / title.length)));

  const html = `
    <div style="display: flex; flex-direction: column; align-items: center; justify-content: center; height: 100%; width: 100%; background: linear-gradient(135deg, #3b82f6 0%, #8b5cf6 100%); color: white; font-family: Inter, system-ui, sans-serif; padding: 48px;">
      <div style="display: flex; font-size: ${fontSize}px; font-weight: 700; text-align: center; line-height: 1.2;">
        ${escapeHtml(title)}
      </div>
      ${subtitle ? `<div style="display: flex; font-size: 28px; margin-top: 24px; opacity: 0.9; text-align: center;">${escapeHtml(subtitle)}</div>` : ''}
    </div>
  `;

  return new ImageResponse(html, { width, height });
}

/**
 * Render template to image buffer
 */
export async function renderToImage(
  props: Record<string, unknown>,
  options: RenderOptions = {}
): Promise<Uint8Array> {
  const response = renderToImageResponse(props, options);
  const buffer = await response.arrayBuffer();
  return new Uint8Array(buffer);
}

/**
 * Render template to SVG (native SVG generation, no WASM)
 */
export async function renderToSvg(
  props: Record<string, unknown>,
  options: RenderOptions = {}
): Promise<string> {
  const width = options.width || 1200;
  const height = options.height || 630;

  const title = String(props.title || 'Loopwind');
  const subtitle = props.subtitle ? String(props.subtitle) : undefined;
  const fontSize = Math.min(72, Math.max(36, Math.floor(1200 / title.length)));

  return `<svg xmlns="http://www.w3.org/2000/svg" width="${width}" height="${height}" viewBox="0 0 ${width} ${height}">
  <defs>
    <linearGradient id="bg" x1="0%" y1="0%" x2="100%" y2="100%">
      <stop offset="0%" style="stop-color:#3b82f6"/>
      <stop offset="100%" style="stop-color:#8b5cf6"/>
    </linearGradient>
  </defs>
  <rect width="100%" height="100%" fill="url(#bg)"/>
  <text x="50%" y="${subtitle ? '45%' : '50%'}" text-anchor="middle" dominant-baseline="middle" fill="white" font-family="Inter, system-ui, sans-serif" font-size="${fontSize}" font-weight="700">${escapeHtml(title)}</text>
  ${subtitle ? `<text x="50%" y="60%" text-anchor="middle" dominant-baseline="middle" fill="white" fill-opacity="0.9" font-family="Inter, system-ui, sans-serif" font-size="28">${escapeHtml(subtitle)}</text>` : ''}
</svg>`;
}

function escapeHtml(str: string): string {
  return str
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}
