/**
 * Loopwind SDK — Font loading utilities
 *
 * Environment-agnostic font loading via fetch().
 * Works in browsers, Cloudflare Workers, and Node.js 18+.
 */

import type { SdkFont } from './types.js';

/** Cache loaded fonts to avoid re-fetching */
const fontCache = new Map<string, SdkFont[]>();

/**
 * Load the default Inter fonts from jsDelivr CDN.
 * Returns Inter Regular (400) and Inter Bold (700).
 * Uses WOFF format for Satori compatibility.
 */
export async function loadDefaultFonts(): Promise<SdkFont[]> {
  const cacheKey = 'default-inter';
  if (fontCache.has(cacheKey)) {
    return fontCache.get(cacheKey)!;
  }

  const [regular, bold] = await Promise.all([
    fetch('https://cdn.jsdelivr.net/npm/@fontsource/inter@5.0.18/files/inter-latin-400-normal.woff')
      .then(r => r.arrayBuffer()),
    fetch('https://cdn.jsdelivr.net/npm/@fontsource/inter@5.0.18/files/inter-latin-700-normal.woff')
      .then(r => r.arrayBuffer()),
  ]);

  const fonts: SdkFont[] = [
    { name: 'Inter', data: regular, weight: 400, style: 'normal' },
    { name: 'Inter', data: bold, weight: 700, style: 'normal' },
  ];

  fontCache.set(cacheKey, fonts);
  return fonts;
}

/**
 * Load a font from a URL.
 */
export async function loadFont(
  url: string,
  options: { name: string; weight?: SdkFont['weight']; style?: SdkFont['style'] }
): Promise<SdkFont> {
  const data = await fetch(url).then(r => r.arrayBuffer());
  return {
    name: options.name,
    data,
    weight: options.weight ?? 400,
    style: options.style ?? 'normal',
  };
}

/**
 * Load multiple fonts from URLs.
 */
export async function loadFonts(
  definitions: Array<{
    url: string;
    name: string;
    weight?: SdkFont['weight'];
    style?: SdkFont['style'];
  }>
): Promise<SdkFont[]> {
  return Promise.all(definitions.map(def => loadFont(def.url, def)));
}
