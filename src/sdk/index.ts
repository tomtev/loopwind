/**
 * Loopwind SDK
 *
 * Environment-agnostic rendering SDK for Loopwind templates.
 * Works in browsers, Cloudflare Workers, and Node.js.
 *
 * @example Browser / Playground (SVG only)
 * ```ts
 * import { renderToSvg, loadDefaultFonts } from 'loopwind/sdk';
 *
 * const fonts = await loadDefaultFonts();
 * const svg = await renderToSvg({
 *   component: MyTemplate,
 *   props: { title: 'Hello' },
 *   width: 1200,
 *   height: 630,
 *   fonts,
 * });
 * ```
 *
 * @example Cloudflare Worker (PNG via API)
 * ```ts
 * import { renderToPng, initResvgWasm, loadDefaultFonts } from 'loopwind/sdk';
 * import resvgWasm from '@aspect-build/resvg-wasm/index_bg.wasm';
 *
 * await initResvgWasm(resvgWasm);
 * const fonts = await loadDefaultFonts();
 *
 * const { data } = await renderToPng({
 *   component: MyTemplate,
 *   props: { title: 'Hello' },
 *   width: 1200,
 *   height: 630,
 *   fonts,
 *   scale: 2,
 * });
 *
 * return new Response(data, { headers: { 'Content-Type': 'image/png' } });
 * ```
 */

// Core rendering
export { renderToSvg, renderToPng, initResvgWasm, initSatori, transformClassNames } from './render.js';

// Font utilities
export { loadDefaultFonts, loadFont, loadFonts } from './fonts.js';

// Helpers (QR, images, template embedding)
export {
  generateQr,
  fetchImageAsDataUri,
  prepareAssets,
  createTemplateHelper,
} from './helpers.js';
export type { QrOptions, EmbeddableTemplate } from './helpers.js';

// Tailwind (re-export for direct use)
export { tw } from '../lib/tailwind.js';

// Validation
export {
  validateTemplateCode,
  validatePropsJson,
  enhanceRenderError,
} from './validate.js';
export type { ValidationError, ValidationResult } from './validate.js';

// Design config defaults
export { DEFAULT_CONFIG } from '../types/config.js';

// Types
export type {
  RenderToSvgOptions,
  RenderToPngOptions,
  PngResult,
  SdkFont,
  TemplateComponent,
  DesignConfig,
  TemplateMeta,
  TemplateType,
  TemplateProps,
} from './types.js';
