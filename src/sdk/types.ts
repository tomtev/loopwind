/**
 * Loopwind SDK types
 *
 * Environment-agnostic type definitions for the rendering SDK.
 * Works in browsers, Cloudflare Workers, and Node.js.
 */

import type { CSSProperties } from 'react';

// Re-export shared types
export type { DesignConfig } from '../types/config.js';
export type { TemplateMeta, TemplateType, TemplateProps } from '../types/template.js';

/**
 * A font definition for Satori rendering
 */
export interface SdkFont {
  name: string;
  data: ArrayBuffer;
  weight?: 100 | 200 | 300 | 400 | 500 | 600 | 700 | 800 | 900;
  style?: 'normal' | 'italic';
}

/**
 * A template component — the default export from a template file
 */
export type TemplateComponent = (props: Record<string, any>) => any;

/**
 * Options for rendering a template to SVG
 */
export interface RenderToSvgOptions {
  /** Template component (the default export from a template file) */
  component: TemplateComponent;
  /** Template props (user-provided values like title, description, etc.) */
  props?: Record<string, any>;
  /** Canvas width in pixels */
  width: number;
  /** Canvas height in pixels */
  height: number;
  /** Fonts to use for rendering */
  fonts: SdkFont[];
  /** Design config (colors, tokens, etc.) — defaults to shadcn zinc theme */
  config?: import('../types/config.js').DesignConfig;
  /** Enable Satori debug mode (shows bounding boxes) */
  debug?: boolean;
  /** Whether to embed fonts in the SVG (default: true) */
  embedFont?: boolean;
  /** Animation context for video templates */
  animation?: {
    frame?: number;
    progress?: number;
    totalFrames?: number;
    durationMs?: number;
  };
  /** Custom emoji loader — receives code point, returns SVG data URI */
  loadEmoji?: (codePoint: string) => Promise<string>;
  /** Embeddable templates for the template() helper */
  templates?: Record<string, {
    component: TemplateComponent;
    meta: {
      size: { width: number; height: number };
      video?: { fps: number; duration: number };
    };
  }>;
  /** Custom QR code generator — if not provided, uses the `qrcode` npm package */
  qrGenerator?: (text: string, options?: any) => Promise<string>;
  /** Custom image loader — receives a URL, returns a data URI.
   *  Defaults to fetching via fetch() and converting to base64. */
  imageLoader?: (url: string) => Promise<string>;
}

/**
 * Options for rendering a template to PNG
 */
export interface RenderToPngOptions extends RenderToSvgOptions {
  /** Scale multiplier for high-resolution output (default: 2) */
  scale?: number;
  /** Pre-initialized resvg WASM module, or an ArrayBuffer of the WASM binary.
   *  If not provided, you must call initResvgWasm() before rendering. */
  resvgWasm?: ArrayBuffer | WebAssembly.Module;
}

/**
 * Result of a PNG render
 */
export interface PngResult {
  /** PNG data as Uint8Array */
  data: Uint8Array;
  /** Image width in pixels (after scaling) */
  width: number;
  /** Image height in pixels (after scaling) */
  height: number;
}
