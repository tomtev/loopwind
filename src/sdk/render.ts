/**
 * Loopwind SDK — Environment-agnostic rendering core
 *
 * Works in browsers, Cloudflare Workers, and Node.js.
 * No fs, path, esbuild, sharp, crypto, or os imports.
 */

import React from 'react';
import { tw } from '../lib/tailwind.js';
import { followLine, followQuadratic, followCubic, followCircle, followEllipse, followArc } from '../lib/path-helpers.js';
import * as textHelpers from '../lib/text-helpers.js';
import { DEFAULT_CONFIG } from '../types/config.js';
import type { DesignConfig } from '../types/config.js';
import type {
  RenderToSvgOptions,
  RenderToPngOptions,
  PngResult,
  SdkFont,
  TemplateComponent,
} from './types.js';
import { prepareAssets, createTemplateHelper } from './helpers.js';
import type { EmbeddableTemplate } from './helpers.js';

// ─── Satori initialization ────────────────────────────────────────
// Supports two modes:
// 1. Pass a satori render function directly via initSatori() — for Workers or custom setups
// 2. Auto-import satori (bundles Yoga WASM) — works in Node.js and browsers

let satoriRender: ((element: any, options: any) => Promise<string>) | null = null;

/**
 * Initialize the Satori rendering engine with a custom satori function.
 *
 * Use this when the default `import satori from 'satori'` doesn't work
 * in your environment (e.g., Cloudflare Workers where inline WASM is blocked).
 *
 * @param satoriFn - A pre-initialized satori render function
 *
 * @example Cloudflare Workers with satori/standalone
 * ```ts
 * import satori, { init } from 'satori/standalone';
 * import yogaWasm from './yoga.wasm';
 * await init(yogaWasm);
 * initSatori(satori);
 * ```
 *
 * @example Using @vercel/og or any wrapper
 * ```ts
 * initSatori(mySatoriRenderFn);
 * ```
 */
export function initSatori(satoriFn: (element: any, options: any) => Promise<string>): void {
  satoriRender = satoriFn;
}

function getSatoriRender(): (element: any, options: any) => Promise<string> {
  if (!satoriRender) {
    throw new Error(
      'Satori not initialized. Call initSatori() before rendering.\n\n' +
      'Node.js / Browser:\n' +
      '  import satori from "satori";\n' +
      '  initSatori(satori);\n\n' +
      'Cloudflare Workers:\n' +
      '  import satori, { init } from "satori/standalone";\n' +
      '  import yogaWasm from "yoga-wasm-web/dist/yoga.wasm";\n' +
      '  await init(yogaWasm);\n' +
      '  initSatori(satori);'
    );
  }
  return satoriRender;
}

/**
 * Recursively walk a React element tree and convert className props to inline styles.
 * If an element has both className and style, the explicit style takes precedence.
 */
export function transformClassNames(
  element: any,
  twFn: (classes: string) => React.CSSProperties
): any {
  if (!element || typeof element !== 'object') return element;

  if (Array.isArray(element)) {
    return element.map(child => transformClassNames(child, twFn));
  }

  if (!element.props) return element;

  const { className, style, children, ...restProps } = element.props;

  let newStyle = style;
  let propsChanged = false;

  if (typeof className === 'string' && className.trim()) {
    const twStyle = twFn(className);
    newStyle = style ? { ...twStyle, ...style } : twStyle;
    propsChanged = true;
  }

  let newChildren = children;
  if (children) {
    if (Array.isArray(children)) {
      newChildren = children.map(child => transformClassNames(child, twFn));
    } else if (typeof children === 'object' && children.props) {
      newChildren = transformClassNames(children, twFn);
    }
    if (newChildren !== children) propsChanged = true;
  }

  if (!propsChanged && newStyle === style) return element;

  const newProps: any = { ...restProps };
  if (newStyle) newProps.style = newStyle;
  if (newChildren !== undefined) newProps.children = newChildren;

  return React.cloneElement(
    element,
    newProps,
    ...(Array.isArray(newChildren) ? newChildren : newChildren !== undefined ? [newChildren] : [])
  );
}

/**
 * Default emoji loader — fetches Twemoji SVGs from CDN
 */
const emojiCache = new Map<string, string>();

async function defaultLoadEmoji(codePoint: string): Promise<string> {
  const cached = emojiCache.get(codePoint);
  if (cached) return cached;

  const url = `https://cdnjs.cloudflare.com/ajax/libs/twemoji/14.0.2/svg/${codePoint}.svg`;
  try {
    const response = await fetch(url);
    if (response.ok) {
      const svgText = await response.text();
      // Use btoa for browser/Worker compatibility instead of Buffer
      const dataUri = `data:image/svg+xml;base64,${btoa(svgText)}`;
      emojiCache.set(codePoint, dataUri);
      return dataUri;
    }
  } catch {
    // Silently fail for unsupported emojis
  }
  return '';
}

/**
 * Render a template component to SVG.
 *
 * This is the core rendering function. It:
 * 1. Builds template props (tw, path helpers, config, animation context)
 * 2. Renders the component to a React element tree
 * 3. Transforms className props to inline styles
 * 4. Passes the element tree to Satori for SVG generation
 */
export async function renderToSvg(options: RenderToSvgOptions): Promise<string> {
  const {
    component: Component,
    props = {},
    width,
    height,
    fonts,
    config,
    debug = false,
    embedFont = true,
    animation = {},
    loadEmoji = defaultLoadEmoji,
    templates,
    qrGenerator,
    imageLoader,
  } = options;

  const loopwindConfig: DesignConfig = { ...DEFAULT_CONFIG, ...config };
  const { frame = 0, progress = 0, totalFrames, durationMs } = animation;

  // Create the tw function with animation context
  const mainTw = (classes: string) =>
    tw(classes, null, loopwindConfig, { progress, frame, totalFrames, durationMs });

  // Path helpers
  const mainPath = {
    followLine,
    followQuadratic,
    followCubic,
    followCircle,
    followEllipse,
    followArc,
  };

  // Build the text path helpers
  const mainTextPath = {
    onPath: (text: string, pathFollower: (t: number) => any, opts = {}) =>
      textHelpers.onPath(text, pathFollower, opts, mainTw),
    onCircle: (text: string, cx: number, cy: number, radius: number, offset: number, opts = {}) =>
      textHelpers.onCircle(text, cx, cy, radius, offset, mainPath, opts, mainTw),
    onQuadratic: (text: string, p0: any, p1: any, p2: any, opts = {}) =>
      textHelpers.onQuadratic(text, p0, p1, p2, mainPath, opts, mainTw),
    onCubic: (text: string, p0: any, p1: any, p2: any, p3: any, opts = {}) =>
      textHelpers.onCubic(text, p0, p1, p2, p3, mainPath, opts, mainTw),
    onArc: (text: string, cx: number, cy: number, radius: number, startAngle: number, endAngle: number, opts = {}) =>
      textHelpers.onArc(text, cx, cy, radius, startAngle, endAngle, mainPath, opts, mainTw),
  };

  // Template embedding helper
  const templateMap = new Map<string, EmbeddableTemplate>();
  if (templates) {
    for (const [name, tmpl] of Object.entries(templates)) {
      templateMap.set(name, tmpl);
    }
  }

  const templateHelper = createTemplateHelper(
    templateMap,
    (tmpl, templateProps) => {
      const embeddedFrame = templateProps.frame ?? frame;
      const embeddedProgress = templateProps.progress ?? progress;
      const embeddedTotalFrames = tmpl.meta.video
        ? Math.floor(tmpl.meta.video.fps * tmpl.meta.video.duration)
        : undefined;
      const embeddedDurationMs = tmpl.meta.video
        ? tmpl.meta.video.duration * 1000
        : undefined;
      const embeddedTw = (classes: string) =>
        tw(classes, null, loopwindConfig, {
          progress: embeddedProgress,
          frame: embeddedFrame,
          totalFrames: embeddedTotalFrames,
          durationMs: embeddedDurationMs,
        });

      return {
        ...templateProps,
        frame: embeddedFrame,
        progress: embeddedProgress,
        config: loopwindConfig,
        tw: embeddedTw,
        path: mainPath,
        textPath: mainTextPath,
      };
    }
  );

  // Base props (without qr/image — those come from prepareAssets)
  const baseProps: Record<string, any> = {
    ...props,
    frame,
    progress,
    config: loopwindConfig,
    tw: mainTw,
    path: mainPath,
    textPath: mainTextPath,
    template: templateHelper,
  };

  // Two-pass rendering: collect image/QR dependencies, then render
  const { qrHelper, imageHelper } = await prepareAssets(
    Component,
    props,
    baseProps,
    { qrGenerator, imageLoader }
  );

  // Build full props with cached helpers
  const fullProps: Record<string, any> = {
    ...baseProps,
    qr: qrHelper,
    image: imageHelper,
  };

  // Render the component
  const element = Component(fullProps);

  // Transform className → inline styles
  const finalElement = transformClassNames(element, mainTw);

  // Render to SVG via Satori
  // Use the initialized satori renderer
  const satori = getSatoriRender();

  // Patch Number.prototype.toFixed during render to increase matrix precision.
  // Satori uses toFixed(2) for SVG matrix() transforms, which causes visible
  // stepping/jumping in rotation and transform animations between frames.
  // This temporarily overrides toFixed(2) → toFixed(6) for smooth animations.
  const origToFixed = Number.prototype.toFixed;
  Number.prototype.toFixed = function (digits: number) {
    if (digits === 2) return origToFixed.call(this, 6);
    return origToFixed.call(this, digits);
  };

  let svg: string;
  try {
    svg = await satori(finalElement, {
      width,
      height,
      fonts,
      graphemeImages: {},
      embedFont,
      debug,
      pointScaleFactor: 0,
      loadAdditionalAsset: async (code: string, segment: string) => {
        if (code === 'emoji') {
          const codePoint = segment.codePointAt(0)!.toString(16).toLowerCase();
          return loadEmoji(codePoint);
        }
        return '';
      },
    });
  } finally {
    Number.prototype.toFixed = origToFixed;
  }

  return svg;
}

// Track resvg initialization state
let resvgInitialized = false;

/**
 * Initialize the resvg WASM module.
 * Must be called once before using renderToPng().
 *
 * @param wasmSource - The WASM binary as ArrayBuffer, or a WebAssembly.Module,
 *                     or a URL/path to fetch the WASM from.
 */
export async function initResvgWasm(wasmSource: ArrayBuffer | WebAssembly.Module | string): Promise<void> {
  if (resvgInitialized) return;

  const { initWasm } = await import('@resvg/resvg-wasm');

  if (typeof wasmSource === 'string') {
    // Fetch from URL
    const response = await fetch(wasmSource);
    const buffer = await response.arrayBuffer();
    await initWasm(buffer as any);
  } else {
    await initWasm(wasmSource as any);
  }

  resvgInitialized = true;
}

/**
 * Render a template component to PNG.
 *
 * Requires resvg WASM to be initialized first via initResvgWasm(),
 * or pass the WASM source in options.resvgWasm.
 */
export async function renderToPng(options: RenderToPngOptions): Promise<PngResult> {
  const { scale = 2, resvgWasm, ...svgOptions } = options;

  // Auto-initialize resvg if WASM source is provided
  if (resvgWasm && !resvgInitialized) {
    await initResvgWasm(resvgWasm);
  }

  if (!resvgInitialized) {
    throw new Error(
      'resvg WASM not initialized. Call initResvgWasm() first, or pass resvgWasm in options.'
    );
  }

  const svg = await renderToSvg(svgOptions);
  const { Resvg } = await import('@resvg/resvg-wasm');

  const scaledWidth = Math.round(options.width * scale);

  const resvg = new Resvg(svg, {
    fitTo: {
      mode: 'width',
      value: scaledWidth,
    },
  });

  const pngData = resvg.render();
  const pngBuffer = pngData.asPng();

  return {
    data: new Uint8Array(pngBuffer),
    width: scaledWidth,
    height: Math.round(options.height * scale),
  };
}
