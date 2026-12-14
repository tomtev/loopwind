import fs from 'fs/promises';
import { existsSync } from 'fs';
import { normalizeConfigColors } from './color.js';
import path from 'path';
import os from 'os';
import crypto from 'crypto';
import { pathToFileURL, fileURLToPath } from 'url';
import { build } from 'esbuild';
import React, { type CSSProperties } from 'react';
import { createScenes, morphNameOf, type MorphBox } from './scenes.js';
import { createHash } from 'crypto';
import { getTemplatePath, getTemplatePathAsync, loadTemplateMeta } from './utils.js';
import { loadConfig } from './config.js';
import { tw } from './tailwind.js';
import { qr, image } from './helpers.js';
import { followLine, followQuadratic, followCubic, followCircle, followEllipse, followArc } from './path-helpers.js';
import * as textHelpers from './text-helpers.js';
import { count as countHelper, counter as counterHelper } from './counter.js';
import { pointer as pointerHelper } from './pointer.js';
import { split as splitHelper } from './split.js';
import { decodeVideo, frameAt, getDecodedVideo, videoCacheKey, type VideoOptions } from './video-frames.js';
import { fontSignature, measureMorphs, prepareElement, renderElement, renderElementSvg, type PreparedElement, type RasterFormat } from './takumi.js';
import { FIT_KEY, fitKey, fitRequest, fitStyle, measureFit, measureFitBoxes, type FitBox, type FitOptions, type FitRequest, type FitResult } from './fit.js';
import type { TemplateProps } from '../types/template.js';
import { LIMITS, fetchLimited } from './fetch-limited.js';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

/**
 * Template cache to avoid re-transpiling the same template
 * Key: template path, Value: loaded module and path
 */
const templateCache = new Map<string, { module: any; templatePath: string }>();

/**
 * Loading promises to prevent cache stampede during parallel video frame rendering
 * Key: cache key, Value: loading promise
 */
const loadingPromises = new Map<string, Promise<{ module: any; templatePath: string }>>();

/**
 * Clear all caches to force re-loading templates and fonts from disk
 * Useful for development/preview mode when templates change
 */
// Morph layout boxes, measured once per scene snapshot and reused across frames
const morphBoxCache = new Map<string, Map<string, MorphBox>>();
// fit() sizes, by text + box + style + fonts: measured once per process, so video frames reuse them
const fitCache = new Map<string, FitResult>();
const fitWarned = new Set<string>();
// Available boxes for fit() texts without an explicit width/height, by template + props + text
const fitBoxCache = new Map<string, FitBox>();

export function clearTemplateCache(): void {
  templateCache.clear();
  loadingPromises.clear();
  fontCache.clear();
}

/**
 * Load a template module dynamically
 * Transpiles TSX to JS on-the-fly using esbuild
 * @param templateName - Template name or relative path
 * @param relativeTo - Optional path to resolve relative paths against
 * @returns The loaded template module and its resolved path
 */
export async function loadTemplate(
  templateName: string,
  relativeTo?: string
): Promise<{ module: any; templatePath: string }> {
  // Check cache first
  const cacheKey = relativeTo ? `${templateName}::${relativeTo}` : templateName;
  if (templateCache.has(cacheKey)) {
    return templateCache.get(cacheKey)!;
  }

  // Check if already loading (prevents cache stampede during parallel video rendering)
  if (loadingPromises.has(cacheKey)) {
    return loadingPromises.get(cacheKey)!;
  }

  // Create loading promise
  const loadingPromise = (async () => {
  const templatePath = await getTemplatePathAsync(templateName, relativeTo);

  // Compiled templates live in the OS temp dir, named by a hash of the source (and the React they
  // resolve to): an unchanged template is compiled once and later renders, even in new processes,
  // import it straight away instead of starting esbuild. Same content, same file, so nothing piles up.
  const baseName = path.basename(templatePath, path.extname(templatePath));
  const tmpDir = path.join(os.tmpdir(), 'loopwind');

  try {
    const source = await fs.readFile(templatePath);
    const reactPath = await import.meta.resolve('react');
    const jsxRuntimePath = await import.meta.resolve('react/jsx-runtime');
    const hash = crypto.createHash('sha256')
      .update(`v1\0${reactPath}\0${jsxRuntimePath}\0`)
      .update(source)
      .digest('hex')
      .slice(0, 16);
    const outFile = path.join(tmpDir, `${baseName}-${hash}.mjs`);

    if (!existsSync(outFile)) {
      await fs.mkdir(tmpDir, { recursive: true });
      // Written under a unique name, then renamed: renders running at once never read a half-written file
      const partFile = `${outFile}.${process.pid}.${Date.now()}.part.mjs`;

      // Transpile TSX to JS using esbuild
      await build({
        entryPoints: [templatePath],
        bundle: false, // Don't bundle - just transpile
        format: 'esm',
        outfile: partFile,
        jsx: 'automatic', // Use automatic JSX runtime
        jsxImportSource: 'react',
        platform: 'node',
        target: 'node18',
      });

      // Read the transpiled file and inject React at runtime
      let code = await fs.readFile(partFile, 'utf-8');

      // Replace react imports with dynamically resolved imports
      code = code.replace(/from\s+["']react["']/g, `from "${reactPath}"`);
      code = code.replace(/from\s+["']react\/jsx-runtime["']/g, `from "${jsxRuntimePath}"`);

      // If React.createElement is used but React is not imported, inject it
      // Check for actual React import statement, not just "from" which may appear in class names
      const hasReactImport = /import\s+.*\s+from\s+["']react["']/.test(code) ||
                             /import\s+.*\s+from\s+["']file:\/\/.*react/.test(code);
      if (code.includes('React.createElement') && !hasReactImport) {
        code = `import * as React from "${reactPath}";\n` + code;
      }

      await fs.writeFile(partFile, code);
      await fs.rename(partFile, outFile);
    }

    // Import the compiled file (a changed template has a new hash, so a new URL)
    const module = await import(pathToFileURL(outFile).href);

    const result = { module, templatePath };

    // Cache the result for reuse (especially important for video rendering)
    templateCache.set(cacheKey, result);


    return result;
  } catch (error) {
    throw error;
  }
  })();

  // Store the loading promise
  loadingPromises.set(cacheKey, loadingPromise);

  try {
    const result = await loadingPromise;
    return result;
  } finally {
    // Clean up loading promise after completion
    loadingPromises.delete(cacheKey);
  }
}

/**
 * Load and render a template
 */
type FrameOptions = { debug?: boolean; config?: any; sharedCache?: { qr: Map<string, string>; image: Map<string, string> } };

/** A template's element for one frame, with its fonts and canvas size (engine-independent) */
interface BuiltFrame {
  element: any;
  fonts: any[];
  width: number;
  height: number;
  meta: any;
}

/**
 * Render a template to SVG
 */
export async function renderToSVG(templateName: string, props: TemplateProps = {}, options: FrameOptions = {}): Promise<string> {
  const f = await buildFrame(templateName, props, options);
  return renderElementSvg(f.element, f.fonts, { width: f.width, height: f.height });
}

/**
 * Render a template to a raster image (PNG, JPEG, WebP) or raw RGBA pixels with Takumi
 */
export async function renderToRaster(
  templateName: string,
  props: TemplateProps = {},
  options: FrameOptions & { format: RasterFormat; scale?: number; quality?: number }
): Promise<Buffer> {
  const f = await buildFrame(templateName, props, options);
  return renderElement(f.element, f.fonts, {
    width: f.width,
    height: f.height,
    format: options.format,
    scale: options.scale ?? 1,
    quality: options.quality,
    debug: options.debug,
  });
}

/** Build a frame without drawing it: frames with equal keys draw the same pixels (see prepareElement) */
export async function prepareRaster(
  templateName: string,
  props: TemplateProps = {},
  options: FrameOptions & { format: RasterFormat; scale?: number; quality?: number }
): Promise<PreparedElement> {
  const f = await buildFrame(templateName, props, options);
  return prepareElement(f.element, f.fonts, {
    width: f.width,
    height: f.height,
    format: options.format,
    scale: options.scale ?? 1,
    quality: options.quality,
    debug: options.debug,
  });
}

async function buildFrame(templateName: string, props: TemplateProps, options: FrameOptions): Promise<BuiltFrame> {
  // Load template and config
  const { module: template, templatePath: currentTemplatePath } = await loadTemplate(templateName);
  const meta = await loadTemplateMeta(templateName);
  // Colours become hex once (oklch/hsl/bare shadcn channels), for tw() opacity modifiers and config.colors in templates
  const loopwindConfig = normalizeConfigColors(options.config || await loadConfig());

  // Load layout template if specified
  let layoutModule: { module: any; templatePath: string } | null = null;
  let layoutMeta: any = null;
  if (meta.layout) {
    layoutModule = await loadTemplate(meta.layout, currentTemplatePath);
    layoutMeta = await loadTemplateMeta(meta.layout, currentTemplatePath);
  }

  // Use layout's size if layout exists, otherwise use template's size
  const finalWidth = layoutMeta?.size?.width ?? meta.size?.width;
  const finalHeight = layoutMeta?.size?.height ?? meta.size?.height;

  if (!finalWidth || !finalHeight) {
    throw new Error('Invalid width or height specified. Templates using a layout must have the layout define the size.');
  }

  // Get the component
  const Component = template.default;

  if (!Component) {
    throw new Error(`Template ${templateName} does not export a default component`);
  }

  // Pre-generate QR codes for caching
  // This allows templates to use qr() synchronously
  // Use shared cache if provided (for video rendering), otherwise create new cache
  const qrCache = options.sharedCache?.qr || new Map<string, string>();
  // qr(text, options): the first pass records every call; the codes are generated (with their
  // options) before the real render, which then reads them synchronously. Colour options take hex
  // values or loopwind.json colour names.
  const requestedQr = new Map<string, { text: string; options?: any }>();
  const qrOptions = (o?: any) => {
    if (!o || typeof o !== 'object') return undefined;
    const colors = (loopwindConfig as any)?.colors || {};
    const resolve = (c?: string) => (typeof c === 'string' && typeof colors[c] === 'string' ? colors[c] : c);
    const color = o.color && typeof o.color === 'object' ? { dark: resolve(o.color.dark), light: resolve(o.color.light) } : undefined;
    return { ...o, ...(color ? { color } : {}) };
  };
  const qrKey = (text: string, o?: any) => (o ? `${text}\u0000${JSON.stringify(o)}` : text);
  const qrRequest = (text: unknown, o?: any) => {
    if (typeof text === 'string' && text.length > 0) {
      const resolved = qrOptions(o);
      const key = qrKey(text, resolved);
      if (!qrCache.has(key)) requestedQr.set(key, { text, options: resolved });
    }
    return 'data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNk+M9QDwADhgGAWjR9awAAAABJRU5ErkJggg==';
  };
  const qrHelper = (text: string, o?: any) => {
    const key = qrKey(String(text ?? ''), qrOptions(o));
    if (qrCache.has(key)) return qrCache.get(key)!;
    throw new Error(`QR code not generated for "${text}". Pass qr() a string.`);
  };

  // Pre-generate images for caching
  // Use shared cache if provided (for video rendering), otherwise create new cache
  const imageCache = options.sharedCache?.image || new Map<string, string>();
  const requestedLocalImages = new Set<string>(); // Local file paths
  const requestedPropImages = new Set<string>(); // Prop keys used with image()
  const templateDir = path.dirname(currentTemplatePath);

  // Image helper - supports both prop keys and relative file paths
  const imageHelper = (keyOrPath: string) => {
    // A URL, or a file path (has an image extension); anything else is a prop key
    const isUrl = /^(https?:\/\/|data:)/i.test(keyOrPath);
    const isFilePath = isUrl || /\.(jpg|jpeg|png|gif|webp|svg)(\?.*)?$/i.test(keyOrPath);

    if (isFilePath) {
      // URLs are fetched as they are; files resolve relative to the template directory
      const resolvedPath = isUrl || path.isAbsolute(keyOrPath)
        ? keyOrPath
        : path.resolve(templateDir, keyOrPath);

      if (!imageCache.has(resolvedPath)) {
        // Mark as requested for pre-generation
        requestedLocalImages.add(resolvedPath);
        // Return placeholder (will be replaced in second pass)
        return 'data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNk+M9QDwADhgGAWjR9awAAAABJRU5ErkJggg==';
      }
      return imageCache.get(resolvedPath)!;
    } else {
      // It's a prop key - look up the value in props
      const propValue = props[keyOrPath];
      if (!propValue) {
        return 'data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNk+M9QDwADhgGAWjR9awAAAABJRU5ErkJggg==';
      }
      if (!imageCache.has(propValue)) {
        // Mark prop key as requested for pre-generation
        requestedPropImages.add(keyOrPath);
        // Return placeholder (will be replaced in second pass)
        return 'data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNk+M9QDwADhgGAWjR9awAAAABJRU5ErkJggg==';
      }
      return imageCache.get(propValue)!;
    }
  };

  // Video helper - embeds the frame of a video file that matches the current time (needs ffmpeg)
  const requestedVideos = new Map<string, { source: string; width: number }>();
  const videoFps = meta.video?.fps || 30;
  const resolveVideo = (keyOrPath: string, opts: VideoOptions = {}) => {
    const isUrl = /^https?:\/\//i.test(keyOrPath);
    const isFile = /\.(mp4|mov|webm|m4v|mkv|gif|avi)$/i.test(keyOrPath);
    let source: string | undefined;
    if (isUrl) source = keyOrPath;
    else if (isFile) source = path.isAbsolute(keyOrPath) ? keyOrPath : path.resolve(templateDir, keyOrPath);
    else {
      const value = props[keyOrPath];
      if (typeof value === 'string' && value) source = /^https?:\/\//i.test(value) || path.isAbsolute(value) ? value : path.resolve(value);
    }
    if (!source) return undefined;
    const width = Math.round(opts.width ?? finalWidth);
    return { source, width, key: videoCacheKey(source, videoFps, width) };
  };
  const BLANK = 'data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNk+M9QDwADhgGAWjR9awAAAABJRU5ErkJggg==';
  const requestVideo = (keyOrPath: string, opts: VideoOptions = {}) => {
    const resolved = resolveVideo(keyOrPath, opts);
    if (resolved && !getDecodedVideo(resolved.key)) requestedVideos.set(resolved.key, resolved);
    return BLANK;
  };
  const makeVideoHelper = (currentFrame: number) => (keyOrPath: string, opts: VideoOptions = {}) => {
    const resolved = resolveVideo(keyOrPath, opts);
    if (!resolved) return BLANK;
    const decodedVideo = getDecodedVideo(resolved.key);
    if (!decodedVideo) return BLANK;
    const ms = opts.at ?? ((opts.frame ?? currentFrame) / videoFps) * 1000;
    return frameAt(decodedVideo, ms, opts);
  };

  // Template composition helper - loads templates on-demand with two-pass rendering
  const templateComponentCache = new Map<string, { Component: any; meta: any; templatePath: string }>();
  // Map of template name -> parent template path (for relative resolution)
  const requestedTemplates = new Map<string, string>();

  // Create a template helper factory that knows its context
  const createTemplateHelper = (contextPath: string) => {
    return (name: string, templateProps?: Record<string, any>) => {
      // If template not loaded yet, mark it as requested with its context
      if (!templateComponentCache.has(name)) {
        requestedTemplates.set(name, contextPath);
        // Return a placeholder that will be replaced in second pass
        return React.createElement('div', {
          style: { display: 'flex' },
          'data-template-placeholder': name
        });
      }

      const cached = templateComponentCache.get(name)!;

      // Build full props for the embedded template (include helpers)
      // Create a new template helper with the embedded template's path as context
      const embeddedFrame = templateProps?.frame ?? props.frame ?? 0;
      const embeddedProgress = templateProps?.progress ?? props.progress ?? 0;
      
      // Calculate animation context for embedded template
      const embeddedTotalFrames = cached.meta.video ? Math.floor(cached.meta.video.fps * cached.meta.video.duration) : undefined;
      const embeddedDurationMs = cached.meta.video ? cached.meta.video.duration * 1000 : undefined;
      
      const embeddedTw = (classes: string) => tw(classes, null, loopwindConfig, { progress: embeddedProgress, frame: embeddedFrame, totalFrames: embeddedTotalFrames, durationMs: embeddedDurationMs });
      const embeddedPath = {
        followLine,
        followQuadratic,
        followCubic,
        followCircle,
        followEllipse,
        followArc,
      };

      const embeddedFullProps = {
        ...(templateProps || {}),
        tw: embeddedTw,
        qr: qrHelper,
        image: imageHelper,
        template: createTemplateHelper(cached.templatePath), // Allow nested templates with proper context
        count: (to: number, opts: any = {}) => countHelper(to, cached.meta.video?.fps || 30, embeddedFrame || 0, opts),
        counter: counterHelper,
        fit: (text: unknown, opts: FitOptions = {}) => makeFit(cached.meta.size.width, embeddedTw)(text, opts),
        config: loopwindConfig,
        path: embeddedPath,
        textPath: {
          onPath: (text: string, pathFollower: (t: number) => any, options = {}) =>
            textHelpers.onPath(text, pathFollower, options, embeddedTw),
          onCircle: (text: string, cx: number, cy: number, radius: number, offset: number, options = {}) =>
            textHelpers.onCircle(text, cx, cy, radius, offset, embeddedPath, options, embeddedTw),
          onQuadratic: (text: string, p0: any, p1: any, p2: any, options = {}) =>
            textHelpers.onQuadratic(text, p0, p1, p2, embeddedPath, options, embeddedTw),
          onCubic: (text: string, p0: any, p1: any, p2: any, p3: any, options = {}) =>
            textHelpers.onCubic(text, p0, p1, p2, p3, embeddedPath, options, embeddedTw),
          onArc: (text: string, cx: number, cy: number, radius: number, startAngle: number, endAngle: number, options = {}) =>
            textHelpers.onArc(text, cx, cy, radius, startAngle, endAngle, embeddedPath, options, embeddedTw),
        },
      };

      // Return JSX wrapped in a sized container (using template's own meta size)
      return React.createElement(
        'div',
        { style: { width: cached.meta.size.width, height: cached.meta.size.height, display: 'flex' } },
        cached.Component(embeddedFullProps)
      );
    };
  };

  // Create the root template helper with the current template's path as context
  const templateHelper = createTemplateHelper(currentTemplatePath);

  // First pass: render to collect template and image dependencies
  const firstPassPath = {
    followLine,
    followQuadratic,
    followCubic,
    followCircle,
    followEllipse,
    followArc,
  };
  const firstPassTw = () => ({});

  // Sub-components (<ProductCard/>) only run when the element tree is rendered, so walk the tree and
  // call them too: image() and template() calls inside them get collected. Output is thrown away, and
  // a component that fails with the first pass's stub helpers is skipped.
  const expandComponents = (node: any, depth = 0): void => {
    if (!node || typeof node !== 'object' || depth > 200) return;
    if (Array.isArray(node)) {
      for (const child of node) expandComponents(child, depth + 1);
      return;
    }
    if (!React.isValidElement(node)) return;
    const el = node as React.ReactElement<any>;
    if (typeof el.type === 'function' && !(el.type as any).prototype?.isReactComponent) {
      let out: any;
      try {
        out = (el.type as any)(el.props ?? {});
      } catch {
        return;
      }
      expandComponents(out, depth + 1);
      return;
    }
    expandComponents(el.props?.children, depth + 1);
  };
  const firstPassScenes: any[] = [];

  const firstPassTree = Component({
    ...props,
    tw: firstPassTw,
    // Render every scene once so image/template dependencies are collected
    scenes: (list: any[]) =>
      Array.isArray(list)
        ? list.map((scene, index) =>
            firstPassScenes[firstPassScenes.push(null) - 1] = scene.render({ tw: firstPassTw, frame: 0, progress: 0, durationMs: scene.duration, index, count: () => null, video: requestVideo, pointer: () => null, split: () => null, fit: () => ({}) })
          )
        : null,
    qr: qrRequest,
    video: requestVideo,
    pointer: () => null,
    split: () => null,
    count: () => null,
    counter: () => null,
    fit: () => ({}),
    image: imageHelper,
    template: templateHelper,
    config: loopwindConfig,
    path: firstPassPath,
    textPath: {
      onPath: (text: string, pathFollower: (t: number) => any, options = {}) =>
        textHelpers.onPath(text, pathFollower, options, firstPassTw),
      onCircle: (text: string, cx: number, cy: number, radius: number, offset: number, options = {}) =>
        textHelpers.onCircle(text, cx, cy, radius, offset, firstPassPath, options, firstPassTw),
      onQuadratic: (text: string, p0: any, p1: any, p2: any, options = {}) =>
        textHelpers.onQuadratic(text, p0, p1, p2, firstPassPath, options, firstPassTw),
      onCubic: (text: string, p0: any, p1: any, p2: any, p3: any, options = {}) =>
        textHelpers.onCubic(text, p0, p1, p2, p3, firstPassPath, options, firstPassTw),
      onArc: (text: string, cx: number, cy: number, radius: number, startAngle: number, endAngle: number, options = {}) =>
        textHelpers.onArc(text, cx, cy, radius, startAngle, endAngle, firstPassPath, options, firstPassTw),
    },
  });
  expandComponents(firstPassTree);
  expandComponents(firstPassScenes);

  // Videos draw each image on every frame: photos bigger than 1.5× the canvas (room for zooms) are
  // scaled down once at load. Stills render once, so they keep the full image.
  const shrinkTo = meta.type === 'video' ? Math.ceil(Math.max(finalWidth, finalHeight) * 1.5) : undefined;

  // Load all requested images in parallel
  const imageLoadPromises: Promise<void>[] = [];

  // Load local images (file paths)
  if (requestedLocalImages.size > 0) {
    for (const imagePath of requestedLocalImages) {
      const promise = (async () => {
        try {
          const dataUri = await image(imagePath, undefined, shrinkTo);
          imageCache.set(imagePath, dataUri);
        } catch (err) {
          console.warn(`Failed to load image ${imagePath}:`, (err as Error).message);
        }
      })();
      imageLoadPromises.push(promise);
    }
  }

  // Load prop-based images (URLs or paths passed as prop values)
  if (requestedPropImages.size > 0) {
    for (const propKey of requestedPropImages) {
      const propValue = props[propKey];
      if (propValue && typeof propValue === 'string') {
        const promise = (async () => {
          try {
            const dataUri = await image(propValue, undefined, shrinkTo);
            imageCache.set(propValue, dataUri);
          } catch (err) {
            console.warn(`Failed to load image for prop "${propKey}":`, (err as Error).message);
          }
        })();
        imageLoadPromises.push(promise);
      }
    }
  }

  // Generate the QR codes the first pass asked for
  for (const [key, { text, options: o }] of requestedQr) {
    imageLoadPromises.push(qr(text, o).then((uri) => void qrCache.set(key, uri)));
  }

  await Promise.all(imageLoadPromises);

  // Decode requested videos (once per process; frames are shared across all video frames)
  if (requestedVideos.size > 0) {
    await Promise.all(Array.from(requestedVideos.values()).map((v) => decodeVideo(v.source, videoFps, v.width)));
  }

  // Load all requested templates in parallel
  if (requestedTemplates.size > 0) {
    const loadPromises = Array.from(requestedTemplates.entries()).map(async ([templateName, parentTemplatePath]) => {
      const { module: embeddedTemplate, templatePath: embeddedTemplatePath } = await loadTemplate(
        templateName,
        parentTemplatePath
      );
      const embeddedMeta = await loadTemplateMeta(templateName, parentTemplatePath);
      const EmbeddedComponent = embeddedTemplate.default;

      if (!EmbeddedComponent) {
        throw new Error(`Template ${templateName} does not export a default component`);
      }

      templateComponentCache.set(templateName, {
        Component: EmbeddedComponent,
        meta: embeddedMeta,
        templatePath: embeddedTemplatePath,
      });
    });

    await Promise.all(loadPromises);
  }

  // Add frame, progress, config, tw, qr, image, and template utilities
  const frame = props.frame ?? 0;
  const progress = props.progress ?? 0;

  // Calculate animation context for video templates
  const totalFrames = meta.video ? Math.floor(meta.video.fps * meta.video.duration) : undefined;
  const durationMs = meta.video ? meta.video.duration * 1000 : undefined;

  const mainTw = (classes: string) => tw(classes, null, loopwindConfig, { progress, frame, totalFrames, durationMs });
  const mainPath = {
    followLine,
    followQuadratic,
    followCubic,
    followCircle,
    followEllipse,
    followArc,
  };

  // fit(): the largest font size that fits a box. Unknown texts are recorded here, drawn at max,
  // measured after the first render, and the template is rendered again with the sizes.
  const fitRequests = new Map<string, FitRequest>();
  const fitBoxRequests = new Set<string>();
  // The same text with the same options can appear more than once: number the occurrences per render
  const fitSeen = new Map<string, number>();
  let fontSig = '';
  let fitScope = '';
  const makeFit = (canvasWidth: number, styleTw: (classes: string) => CSSProperties) =>
    (text: unknown, opts: FitOptions = {}): CSSProperties => {
      opts = opts ?? {};
      let req = fitRequest(text, opts, opts.className ? styleTw(opts.className) : {}, canvasWidth);
      // No width or height: fit the space the text's parent gives it (measured below)
      if (opts.width === undefined || opts.height === undefined) {
        if (!fitScope) {
          const { frame: _f, progress: _p, ...stableProps } = props;
          fitScope = createHash('sha1').update(`${currentTemplatePath}|${finalWidth}x${finalHeight}|${JSON.stringify(stableProps)}`).digest('hex');
        }
        const base = `${fitScope}|${fitKey(req, fontSig)}`;
        const n = fitSeen.get(base) ?? 0;
        fitSeen.set(base, n + 1);
        const boxKey = `${base}#${n}`;
        const box = fitBoxCache.get(boxKey);
        if (!box) {
          fitBoxRequests.add(boxKey);
          return { ...fitStyle(req, req.min), [FIT_KEY]: boxKey } as CSSProperties;
        }
        req = {
          ...req,
          width: opts.width !== undefined ? req.width : box.width >= 1 ? box.width : canvasWidth,
          height: opts.height !== undefined ? req.height : box.height,
        };
      }
      const key = fitKey(req, fontSig);
      const hit = fitCache.get(key);
      if (hit) return fitStyle(req, hit.size);
      fitRequests.set(key, req);
      return fitStyle(req, req.max);
    };

  // Scenes: scene-relative tw/frame/progress with transitions between scenes.
  // Morphing needs real layout boxes, which only the layout engine knows: scenes() asks for them with
  // getBoxes(); missing ones are measured below and the template is rendered again.
  const fps = meta.video?.fps ?? 30;
  const morphRequests: { cacheKey: string; element: any; names: Map<object, string> }[] = [];
  let morphScope = '';
  const scenes = createScenes({
    getBoxes: (key, element, names) => {
      if (!morphScope) {
        const { frame: _f, progress: _p, ...stableProps } = props;
        morphScope = createHash('sha1')
          .update(`${currentTemplatePath}|${finalWidth}x${finalHeight}|${JSON.stringify(stableProps)}`)
          .digest('hex');
      }
      const cacheKey = `${morphScope}|${key}`;
      const cached = morphBoxCache.get(cacheKey);
      if (cached) return cached;
      morphRequests.push({ cacheKey, element, names });
      return undefined;
    },
    timeMs: meta.video ? (frame / fps) * 1000 : 0,
    fps,
    width: finalWidth,
    height: finalHeight,
    makeTw: (ctx) => (classes: string) => tw(classes, null, loopwindConfig, ctx),
    count: (to: number, opts: any = {}) => countHelper(to, fps, frame, opts),
    video: (keyOrPath: string, opts: any = {}) => makeVideoHelper(frame)(keyOrPath, opts),
    pointer: (stops: any[], opts: any = {}) => pointerHelper(stops, ((opts.frame ?? frame) / fps) * 1000, opts),
    split: (text: string, opts: any = {}) => splitHelper(text, ((opts.frame ?? frame) / fps) * 1000, opts),
    makeFit: (sceneTw) => makeFit(finalWidth, sceneTw),
  });

  const fullProps = {
    ...props,
    frame,
    progress,
    scenes, // Split a video into scenes with transitions
    config: loopwindConfig, // Pass the design config to the template
    tw: mainTw, // Tailwind class converter with animation context
    qr: qrHelper, // QR code generator (cached)
    image: imageHelper, // Image loader (cached)
    template: templateHelper, // Template embedder (cached)
    video: makeVideoHelper(frame), // Video embedder: frame of a video at the current time (needs ffmpeg)
    // Text splitter: stagger-animate characters, words or lines
    split: (text: string, opts: any = {}) => splitHelper(text, (((opts.frame ?? frame) as number) / (meta.video?.fps || 30)) * 1000, opts),
    // Animated pointer: moves between stops, presses and ripples on click
    pointer: (stops: any[], opts: any = {}) => pointerHelper(stops, (((opts.frame ?? frame) as number) / (meta.video?.fps || 30)) * 1000, opts),
    // Smooth number counters (odometer roll, crossfade, motion blur, smooth width)
    count: (to: number, opts: any = {}) => countHelper(to, fps, frame, opts),
    counter: counterHelper,
    // Largest font size that fits a box, measured with the real fonts
    fit: makeFit(finalWidth, mainTw),
    // Path following helpers for animations
    path: mainPath,
    // Text on path helpers
    textPath: {
      onPath: (text: string, pathFollower: (t: number) => any, options = {}) =>
        textHelpers.onPath(text, pathFollower, options, mainTw),
      onCircle: (text: string, cx: number, cy: number, radius: number, offset: number, options = {}) =>
        textHelpers.onCircle(text, cx, cy, radius, offset, mainPath, options, mainTw),
      onQuadratic: (text: string, p0: any, p1: any, p2: any, options = {}) =>
        textHelpers.onQuadratic(text, p0, p1, p2, mainPath, options, mainTw),
      onCubic: (text: string, p0: any, p1: any, p2: any, p3: any, options = {}) =>
        textHelpers.onCubic(text, p0, p1, p2, p3, mainPath, options, mainTw),
      onArc: (text: string, cx: number, cy: number, radius: number, startAngle: number, endAngle: number, options = {}) =>
        textHelpers.onArc(text, cx, cy, radius, startAngle, endAngle, mainPath, options, mainTw),
    },
  };

  // Load fonts (template-specific or default)
  const fonts = await loadTemplateFonts(templateName, meta, loopwindConfig);

  fontSig = fontSignature(fonts);

  // Render the template (and its layout, which gets the same helpers plus children)
  const LayoutComponent = layoutModule ? layoutModule.module.default : null;
  if (layoutModule && !LayoutComponent) {
    throw new Error(`Layout ${meta.layout} does not export a default component`);
  }
  let childElement: any;
  let finalElement: any;
  // Components defined inside a template (<Tile />) are called here, while the template renders, so the
  // fit() and morph calls inside them are seen before measuring rather than when the frame is drawn.
  const expand = (node: any): any => {
    if (Array.isArray(node)) return node.map(expand);
    if (!React.isValidElement(node)) return node;
    const el = node as React.ReactElement<any>;
    if (typeof el.type === 'function' && !(el.type as any).prototype?.isReactComponent) return expand((el.type as any)(el.props));
    const children = el.props?.children;
    return children === undefined ? el : React.cloneElement(el, { children: expand(children) });
  };
  const renderAll = () => {
    fitSeen.clear();
    childElement = expand(Component(fullProps));
    finalElement = LayoutComponent ? expand(LayoutComponent({ ...fullProps, children: childElement })) : childElement;
  };
  renderAll();

  // fit() without width/height: measure the space each text's parent gives it, then render again
  if (fitBoxRequests.size > 0) {
    const boxes = await measureFitBoxes(finalElement, fonts, finalWidth, finalHeight);
    if (fitBoxCache.size > 2000) fitBoxCache.clear();
    for (const key of fitBoxRequests) fitBoxCache.set(key, boxes.get(key) ?? { width: 0 });
    fitBoxRequests.clear();
    fitRequests.clear();
    morphRequests.length = 0;
    renderAll();
  }

  // fit(): measure texts that aren't cached yet, then render again with their sizes. Morph boxes from
  // that first render were laid out at placeholder sizes, so they're dropped and asked for again.
  if (fitRequests.size > 0) {
    const pending = [...fitRequests.entries()];
    fitRequests.clear();
    await Promise.all(
      pending.map(async ([key, req]) => {
        const result = await measureFit(req, fonts);
        if (fitCache.size > 2000) fitCache.clear();
        fitCache.set(key, result);
        if (!result.fits && !fitWarned.has(key)) {
          fitWarned.add(key);
          const shown = req.text.length > 40 ? req.text.slice(0, 40) + '…' : req.text;
          console.warn(
            `fit(): "${shown}" doesn't fit ${req.width}px${req.height ? ` × ${req.height}px` : ''} in ${req.lines} line${req.lines === 1 ? '' : 's'} even at min ${req.min}px; drawn at ${req.min}px. Allow more lines, a lower min or a wider box.`
          );
        }
      })
    );
    morphRequests.length = 0;
    renderAll();
  }

  // Measure morph snapshots that aren't cached yet, then render again with their boxes
  if (morphRequests.length > 0) {
    for (const request of morphRequests.splice(0)) {
      const boxes = await measureMorphs(request.element, fonts, finalWidth, finalHeight);
      if (morphBoxCache.size > 500) morphBoxCache.clear();
      morphBoxCache.set(request.cacheKey, boxes);
    }
    renderAll();
  }

  return { element: finalElement, fonts, width: finalWidth, height: finalHeight, meta };
}

/** Output scale for a template: meta.size.scale (layout's if it has one), else `fallback` */
async function templateScale(templateName: string, fallback: number): Promise<number> {
  const meta = await loadTemplateMeta(templateName);
  if (meta.layout) {
    const { templatePath } = await loadTemplate(templateName);
    const layoutMeta = await loadTemplateMeta(meta.layout, templatePath);
    return layoutMeta.size?.scale ?? meta.size?.scale ?? fallback;
  }
  return meta.size?.scale ?? fallback;
}

/**
 * Render a template to PNG (2x by default for sharp text)
 */
export async function renderToPNG(
  templateName: string,
  props: TemplateProps = {},
  options: { scale?: number; debug?: boolean; config?: any } = {}
): Promise<Buffer> {
  const scale = options.scale ?? await templateScale(templateName, 2);
  return renderToRaster(templateName, props, { format: 'png', scale, debug: options.debug, config: options.config });
}

/**
 * Render a template to JPEG
 */
export async function renderToJPEG(
  templateName: string,
  props: TemplateProps = {},
  options: { scale?: number; quality?: number; debug?: boolean; config?: any } = {}
): Promise<Buffer> {
  const scale = options.scale ?? await templateScale(templateName, 1);
  return renderToRaster(templateName, props, { format: 'jpeg', scale, quality: options.quality ?? 85, debug: options.debug, config: options.config });
}

/**
 * Render a template to WebP
 */
export async function renderToWebP(
  templateName: string,
  props: TemplateProps = {},
  options: { scale?: number; quality?: number; config?: any } = {}
): Promise<Buffer> {
  const scale = options.scale ?? await templateScale(templateName, 2);
  return renderToRaster(templateName, props, { format: 'webp', scale, quality: options.quality ?? 90, config: options.config });
}

/**
 * Save rendered output to file
 */
export async function saveToFile(
  data: Buffer | string,
  outputPath: string
): Promise<void> {
  await fs.writeFile(outputPath, data);
}

/**
 * Load fonts for rendering
 * Priority: 1) loopwind.json fonts 2) default Noto Sans
 *
 * Fonts must be configured in loopwind.json using the fonts key.
 * Example:
 * {
 *   "fonts": {
 *     "sans": {
 *       "family": ["Inter", "system-ui", "sans-serif"],
 *       "files": [
 *         { "path": "fonts/Inter-Regular.woff2", "weight": 400 },
 *         { "path": "fonts/Inter-Bold.woff2", "weight": 700 }
 *       ]
 *     }
 *   }
 * }
 */
async function loadTemplateFonts(_templateName: string, _meta: any, config?: any): Promise<any[]> {
  // Load fonts from provided config or loopwind.json
  const loopwindConfig = config || await loadConfig();
  // The project's fonts first, then the bundled ones: they draw anything the project's fonts don't
  // have (arrows, symbols, other scripts) and give font-mono a real monospace font
  const defaults = await loadDefaultFonts();
  if (loopwindConfig.fonts) {
    const loopwindFonts = await loadFontsFromConfig(loopwindConfig);
    if (loopwindFonts.length > 0) return [...loopwindFonts, ...defaults];
  }
  return defaults;
}

/**
 * Font cache to avoid re-downloading/re-reading fonts
 */
const fontCache = new Map<string, any[]>();

/**
 * Load fonts from loopwind.json config
 */
async function loadFontsFromConfig(config: any): Promise<any[]> {
  const cacheKey = `config-fonts:${JSON.stringify(config.fonts)}`;

  // Return cached fonts if available
  if (fontCache.has(cacheKey)) {
    return fontCache.get(cacheKey)!;
  }

  const fonts = [];

  // Iterate through font families (sans, serif, mono, etc.)
  for (const [key, value] of Object.entries(config.fonts || {})) {
    if (!value) continue;

    // Check if it's the new object format with files
    if (typeof value === 'object' && !Array.isArray(value)) {
      const fontDef = value as { family: string[]; files?: Array<{ path: string; weight?: number; style?: string }> };

      if (fontDef.files && fontDef.files.length > 0) {
        const fontName = fontDef.family[0]; // Use first font in family as the name

        for (const fileDef of fontDef.files) {
          try {
            let fontData: Buffer | ArrayBuffer;

            // Check if path is a URL
            if (fileDef.path.startsWith('http://') || fileDef.path.startsWith('https://')) {
              // Fetch from URL (at most 20 MB, 15 s)
              fontData = await fetchLimited(fileDef.path, LIMITS.file);
            } else {
              // Resolve path relative to CWD (where loopwind.json is)
              const fontPath = path.resolve(fileDef.path);
              fontData = await fs.readFile(fontPath);
            }

            fonts.push({
              name: fontName,
              data: fontData,
              weight: fileDef.weight || 400,
              style: fileDef.style || 'normal',
            });
          } catch (error) {
            console.warn(`Warning: Failed to load font ${fontName} from ${fileDef.path}: ${(error as Error).message}`);
          }
        }
      }
    }
  }

  // Cache the fonts
  if (fonts.length > 0) {
    fontCache.set(cacheKey, fonts);
  }

  return fonts;
}

/**
 * Bundled fonts (src/assets/fonts, SIL Open Font License): Inter in six weights, with its arrows,
 * symbols, Greek and Cyrillic, and Geist Mono for code (the generic "monospace" family is
 * pointed at it in takumi.ts).
 */
export const BUNDLED_FONTS: { file: string; name: string; weight: number }[] = [
  { file: 'Inter-Regular.woff2', name: 'Inter', weight: 400 },
  { file: 'Inter-Medium.woff2', name: 'Inter', weight: 500 },
  { file: 'Inter-SemiBold.woff2', name: 'Inter', weight: 600 },
  { file: 'Inter-Bold.woff2', name: 'Inter', weight: 700 },
  { file: 'Inter-ExtraBold.woff2', name: 'Inter', weight: 800 },
  { file: 'Inter-Black.woff2', name: 'Inter', weight: 900 },
  { file: 'GeistMono-Regular.woff2', name: 'Geist Mono', weight: 400 },
  { file: 'GeistMono-Bold.woff2', name: 'Geist Mono', weight: 700 },
];

/**
 * Load the bundled fonts (no network required)
 */
export async function loadDefaultFonts(): Promise<any[]> {
  const cacheKey = 'default-fonts';
  if (fontCache.has(cacheKey)) return fontCache.get(cacheKey)!;
  const fontsDir = path.join(__dirname, '..', 'assets', 'fonts');
  const files = new Map<string, Buffer>();
  const fonts = [];
  for (const f of BUNDLED_FONTS) {
    try {
      if (!files.has(f.file)) files.set(f.file, await fs.readFile(path.join(fontsDir, f.file)));
      fonts.push({ name: f.name, data: files.get(f.file)!, weight: f.weight, style: 'normal' });
    } catch {
      // A missing bundled font only loses that weight/family
    }
  }
  if (fonts.length === 0) throw new Error(`Failed to load fonts: none found in ${fontsDir}`);
  fontCache.set(cacheKey, fonts);
  return fonts;
}

/**
 * Render options interface
 */
export interface RenderOptions {
  templateName: string;
  props?: TemplateProps;
  outputPath?: string;
  format?: 'png' | 'svg' | 'webp' | 'jpg' | 'jpeg';
  debug?: boolean;
}

/**
 * Main render function
 */
export async function render(options: RenderOptions): Promise<Buffer | string> {
  const { templateName, props = {}, format = 'png', debug = false } = options;

  if (format === 'svg') {
    const svg = await renderToSVG(templateName, props, { debug });
    if (options.outputPath) {
      await saveToFile(svg, options.outputPath);
    }
    return svg;
  } else if (format === 'png') {
    const png = await renderToPNG(templateName, props, { debug });
    if (options.outputPath) {
      await saveToFile(png, options.outputPath);
    }
    return png;
  } else if (format === 'webp') {
    const webp = await renderToWebP(templateName, props);
    if (options.outputPath) {
      await saveToFile(webp, options.outputPath);
    }
    return webp;
  } else if (format === 'jpg' || format === 'jpeg') {
    const jpeg = await renderToJPEG(templateName, props, { debug });
    if (options.outputPath) {
      await saveToFile(jpeg, options.outputPath);
    }
    return jpeg;
  }

  throw new Error(`Unsupported format: ${format}`);
}
