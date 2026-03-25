/**
 * Loopwind SDK — Environment-agnostic helpers
 *
 * QR code generation, image loading, and template embedding.
 * Works in browsers, Cloudflare Workers, and Node.js.
 * No fs, path, sharp, or other Node-specific imports.
 */

import React from 'react';
import type { TemplateComponent } from './types.js';

// ─── Base64 encoding ───────────────────────────────────────────────

/**
 * Encode a binary buffer to base64 — works in all environments.
 * Uses btoa in browsers/Workers, Buffer in Node.
 */
function toBase64(data: ArrayBuffer | Uint8Array): string {
  const bytes = data instanceof Uint8Array ? data : new Uint8Array(data);
  // btoa works in browsers and Cloudflare Workers
  if (typeof btoa === 'function') {
    let binary = '';
    for (let i = 0; i < bytes.length; i++) {
      binary += String.fromCharCode(bytes[i]);
    }
    return btoa(binary);
  }
  // Fallback for Node.js
  return Buffer.from(bytes).toString('base64');
}

// ─── MIME type detection ───────────────────────────────────────────

function getMimeType(urlOrPath: string): string {
  const ext = urlOrPath.split(/[?#]/)[0].split('.').pop()?.toLowerCase() || '';
  switch (ext) {
    case 'jpg': case 'jpeg': return 'image/jpeg';
    case 'png': return 'image/png';
    case 'gif': return 'image/gif';
    case 'webp': return 'image/webp';
    case 'svg': return 'image/svg+xml';
    case 'avif': return 'image/avif';
    default: return 'image/png';
  }
}

// ─── QR Code ───────────────────────────────────────────────────────

export interface QrOptions {
  width?: number;
  margin?: number;
  errorCorrectionLevel?: 'L' | 'M' | 'Q' | 'H';
  color?: { dark?: string; light?: string };
}

/** 1x1 transparent PNG placeholder */
const PLACEHOLDER =
  'data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNk+M9QDwADhgGAWjR9awAAAABJRU5ErkJggg==';

/**
 * Generate a QR code data URI.
 * Uses the `qrcode` package if available, otherwise falls back to
 * a user-provided generator or throws.
 */
export async function generateQr(
  text: string,
  options?: QrOptions,
  generator?: (text: string, options?: QrOptions) => Promise<string>
): Promise<string> {
  if (generator) {
    return generator(text, options);
  }

  try {
    // Dynamic import — works if qrcode is installed
    const QRCode = (await import('qrcode')).default;
    const dataUrl = await QRCode.toDataURL(text, {
      width: options?.width || 200,
      margin: options?.margin || 1,
      errorCorrectionLevel: options?.errorCorrectionLevel || 'M',
      color: {
        dark: options?.color?.dark || '#000000',
        light: options?.color?.light || '#FFFFFF',
      },
    });
    return dataUrl;
  } catch {
    throw new Error(
      'QR code generation requires the "qrcode" package. ' +
      'Install it with `npm install qrcode`, or pass a custom generator.'
    );
  }
}

// ─── Image loading ─────────────────────────────────────────────────

/**
 * Fetch an image from a URL and return it as a data URI.
 * No Sharp dependency — just fetches and converts to base64.
 */
export async function fetchImageAsDataUri(url: string): Promise<string> {
  const response = await fetch(url);
  if (!response.ok) {
    throw new Error(`Failed to fetch image: ${response.status} ${response.statusText}`);
  }

  const contentType = response.headers.get('content-type') || getMimeType(url);
  const buffer = await response.arrayBuffer();
  const base64 = toBase64(buffer);
  return `data:${contentType};base64,${base64}`;
}

// ─── Two-pass rendering helpers ────────────────────────────────────

/**
 * Pre-generate all QR codes and images needed by a template.
 *
 * This implements the same two-pass pattern as the CLI renderer:
 * 1. First pass: render the component with stub helpers to collect
 *    which images and QR codes are requested
 * 2. Load all collected assets in parallel
 * 3. Return cached helpers for the real render pass
 */
export async function prepareAssets(
  Component: TemplateComponent,
  props: Record<string, any>,
  fullProps: Record<string, any>,
  options?: {
    qrGenerator?: (text: string, opts?: QrOptions) => Promise<string>;
    imageLoader?: (url: string) => Promise<string>;
  }
): Promise<{
  qrHelper: (text: string, options?: QrOptions) => string;
  imageHelper: (urlOrKey: string) => string;
}> {
  const qrCache = new Map<string, string>();
  const imageCache = new Map<string, string>();
  const requestedImages = new Set<string>();

  const imageLoader = options?.imageLoader || fetchImageAsDataUri;

  // ── First pass: stub helpers that collect requests ──

  const stubImageHelper = (urlOrKey: string) => {
    // Check if it's a direct URL
    if (urlOrKey.startsWith('http://') || urlOrKey.startsWith('https://') || urlOrKey.startsWith('data:')) {
      if (!imageCache.has(urlOrKey)) {
        requestedImages.add(urlOrKey);
      }
      return imageCache.get(urlOrKey) || PLACEHOLDER;
    }

    // It's a prop key — resolve the value
    const propValue = props[urlOrKey];
    if (propValue && typeof propValue === 'string') {
      if (!imageCache.has(propValue)) {
        requestedImages.add(propValue);
      }
      return imageCache.get(propValue) || PLACEHOLDER;
    }

    return PLACEHOLDER;
  };

  // Run first pass to collect dependencies
  try {
    Component({
      ...fullProps,
      qr: () => '',
      image: stubImageHelper,
    });
  } catch {
    // Template may throw during stub pass — that's OK
  }

  // ── Pre-generate all assets in parallel ──

  const loadPromises: Promise<void>[] = [];

  // Pre-generate QR codes for all string props
  for (const value of Object.values(props)) {
    if (typeof value === 'string' && value.length > 0) {
      const text = value;
      loadPromises.push(
        generateQr(text, undefined, options?.qrGenerator)
          .then(dataUri => { qrCache.set(text, dataUri); })
          .catch(() => { /* skip failed QR codes */ })
      );
    }
  }

  // Load all requested images
  for (const url of requestedImages) {
    if (url.startsWith('http://') || url.startsWith('https://')) {
      loadPromises.push(
        imageLoader(url)
          .then(dataUri => { imageCache.set(url, dataUri); })
          .catch(() => { /* skip failed images */ })
      );
    }
  }

  await Promise.all(loadPromises);

  // ── Return cached helpers for the real render ──

  const qrHelper = (text: string, _options?: QrOptions) => {
    if (qrCache.has(text)) return qrCache.get(text)!;
    // If not pre-generated, return placeholder
    return PLACEHOLDER;
  };

  const imageHelper = (urlOrKey: string) => {
    // Direct URL or data URI
    if (urlOrKey.startsWith('http://') || urlOrKey.startsWith('https://') || urlOrKey.startsWith('data:')) {
      return imageCache.get(urlOrKey) || PLACEHOLDER;
    }

    // Prop key lookup
    const propValue = props[urlOrKey];
    if (propValue && typeof propValue === 'string') {
      return imageCache.get(propValue) || PLACEHOLDER;
    }

    return PLACEHOLDER;
  };

  return { qrHelper, imageHelper };
}

// ─── Template embedding ────────────────────────────────────────────

/**
 * A registered template for embedding via the template() helper.
 */
export interface EmbeddableTemplate {
  component: TemplateComponent;
  meta: {
    size: { width: number; height: number };
    video?: { fps: number; duration: number };
  };
}

/**
 * Create a template embedding helper.
 *
 * @param templates - Map of template name → component + meta
 * @param buildProps - Function that builds full props for an embedded template
 *                     (should inject tw, path, textPath, config, etc.)
 */
export function createTemplateHelper(
  templates: Map<string, EmbeddableTemplate>,
  buildProps: (
    template: EmbeddableTemplate,
    templateProps: Record<string, any>
  ) => Record<string, any>
): (name: string, templateProps?: Record<string, any>) => any {
  return (name: string, templateProps?: Record<string, any>) => {
    const tmpl = templates.get(name);
    if (!tmpl) {
      console.warn(`Template "${name}" not registered. Available: ${Array.from(templates.keys()).join(', ')}`);
      return React.createElement('div', { style: { display: 'flex' } });
    }

    const fullProps = buildProps(tmpl, templateProps || {});
    const element = tmpl.component(fullProps);

    return React.createElement(
      'div',
      { style: { width: tmpl.meta.size.width, height: tmpl.meta.size.height, display: 'flex' } },
      element
    );
  };
}
