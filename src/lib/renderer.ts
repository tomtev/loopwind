import satori from 'satori';
import { Resvg } from '@resvg/resvg-wasm';
import fs from 'fs/promises';
import path from 'path';
import os from 'os';
import crypto from 'crypto';
import { pathToFileURL, fileURLToPath } from 'url';
import { build } from 'esbuild';
import sharp from 'sharp';
import React from 'react';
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
import { ensureResvgWasm } from './resvg-init.js';
import type { TemplateProps } from '../types/template.js';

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
 * Emoji cache to avoid re-fetching the same emojis for each frame
 * Key: emoji codepoint, Value: data URI
 */
const emojiCache = new Map<string, string>();

/**
 * Emoji loading promises to prevent stampede during parallel rendering
 * Key: emoji codepoint, Value: loading promise
 */
const emojiLoadingPromises = new Map<string, Promise<string>>();

/**
 * Clear all caches to force re-loading templates and fonts from disk
 * Useful for development/preview mode when templates change
 */
// Morph layout boxes, measured once per scene snapshot and reused across frames
const morphBoxCache = new Map<string, Map<string, MorphBox>>();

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

  // Create a temporary output file in OS temp directory
  // Use hash of template path to create unique but consistent filename
  const pathHash = crypto.createHash('md5').update(templatePath).digest('hex').slice(0, 8);
  const baseName = path.basename(templatePath, '.tsx');
  const tmpDir = path.join(os.tmpdir(), 'loopwind');
  const tmpFile = path.join(tmpDir, `${baseName}-${pathHash}-${Date.now()}.mjs`);

  try {
    // Ensure tmp directory exists
    await fs.mkdir(tmpDir, { recursive: true });

    // Transpile TSX to JS using esbuild
    await build({
      entryPoints: [templatePath],
      bundle: false, // Don't bundle - just transpile
      format: 'esm',
      outfile: tmpFile,
      jsx: 'automatic', // Use automatic JSX runtime
      jsxImportSource: 'react',
      platform: 'node',
      target: 'node18',
    });

    // Read the transpiled file and inject React at runtime
    let code = await fs.readFile(tmpFile, 'utf-8');

    // Replace react imports with dynamically resolved imports
    const reactPath = await import.meta.resolve('react');
    const jsxRuntimePath = await import.meta.resolve('react/jsx-runtime');

    code = code.replace(/from\s+["']react["']/g, `from "${reactPath}"`);
    code = code.replace(/from\s+["']react\/jsx-runtime["']/g, `from "${jsxRuntimePath}"`);

    // If React.createElement is used but React is not imported, inject it
    // Check for actual React import statement, not just "from" which may appear in class names
    const hasReactImport = /import\s+.*\s+from\s+["']react["']/.test(code) ||
                           /import\s+.*\s+from\s+["']file:\/\/.*react/.test(code);
    if (code.includes('React.createElement') && !hasReactImport) {
      code = `import * as React from "${reactPath}";\n` + code;
    }

    // Write back the modified code
    await fs.writeFile(tmpFile, code);

    // Import the transpiled file
    const fileUrl = pathToFileURL(tmpFile).href;
    const module = await import(fileUrl + '?t=' + Date.now()); // Cache busting

    const result = { module, templatePath };

    // Cache the result for reuse (especially important for video rendering)
    templateCache.set(cacheKey, result);

    // Don't clean up - we need the transpiled files for the cache
    // They'll be cleaned up when the process exits or can be manually removed from .tmp directories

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
 * Render a template to SVG using Satori
 */
export async function renderToSVG(
  templateName: string,
  props: TemplateProps = {},
  options: { debug?: boolean; config?: any; sharedCache?: { qr: Map<string, string>; image: Map<string, string> }; embedFont?: boolean } = {}
): Promise<string> {
  // Load template and config
  const { module: template, templatePath: currentTemplatePath } = await loadTemplate(templateName);
  const meta = await loadTemplateMeta(templateName);
  const loopwindConfig = options.config || await loadConfig();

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
  const qrHelper = (text: string, options?: any) => {
    // Check cache first - use just text as key since options are presentation-only
    // The QR code data is the same regardless of styling options
    if (qrCache.has(text)) {
      return qrCache.get(text)!;
    }

    // For synchronous use, we need to pre-generate
    // Templates should call qr() with predictable values from props
    throw new Error(
      `QR code not pre-generated for: "${text}". ` +
      `QR codes must be generated from prop values. ` +
      `Make sure to pass the URL/text as a prop.`
    );
  };

  // Pre-generate QR codes for all string props that look like they might be URLs or text to encode
  // This way templates can use qr(url) synchronously
  const qrPromises: Promise<void>[] = [];
  for (const [key, value] of Object.entries(props)) {
    if (typeof value === 'string' && value.length > 0) {
      // Pre-generate QR code for this prop - use text as key
      const promise = qr(value).then(dataUri => {
        qrCache.set(value, dataUri);
      });
      qrPromises.push(promise);
    }
  }

  // Wait for all QR codes to be generated
  await Promise.all(qrPromises);

  // Pre-generate images for caching
  // Use shared cache if provided (for video rendering), otherwise create new cache
  const imageCache = options.sharedCache?.image || new Map<string, string>();
  const requestedLocalImages = new Set<string>(); // Local file paths
  const requestedPropImages = new Set<string>(); // Prop keys used with image()
  const templateDir = path.dirname(currentTemplatePath);

  // Image helper - supports both prop keys and relative file paths
  const imageHelper = (keyOrPath: string) => {
    // Check if it's a file path (contains image extension)
    const isFilePath = /\.(jpg|jpeg|png|gif|webp|svg)$/i.test(keyOrPath);

    if (isFilePath) {
      // Resolve relative to template directory
      const resolvedPath = path.isAbsolute(keyOrPath)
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

  Component({
    ...props,
    tw: firstPassTw,
    // Render every scene once so image/template dependencies are collected
    scenes: (list: any[]) =>
      Array.isArray(list)
        ? list.map((scene, index) =>
            scene.render({ tw: firstPassTw, frame: 0, progress: 0, durationMs: scene.duration, index, count: () => null, video: requestVideo, pointer: () => null, split: () => null })
          )
        : null,
    qr: () => '',
    video: requestVideo,
    pointer: () => null,
    split: () => null,
    count: () => null,
    counter: () => null,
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

  // Load all requested images in parallel
  const imageLoadPromises: Promise<void>[] = [];

  // Load local images (file paths)
  if (requestedLocalImages.size > 0) {
    for (const imagePath of requestedLocalImages) {
      const promise = (async () => {
        try {
          const dataUri = await image(imagePath);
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
            const dataUri = await image(propValue);
            imageCache.set(propValue, dataUri);
          } catch (err) {
            console.warn(`Failed to load image for prop "${propKey}":`, (err as Error).message);
          }
        })();
        imageLoadPromises.push(promise);
      }
    }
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

  // Scenes: scene-relative tw/frame/progress with transitions between scenes.
  // Morphing needs real layout boxes, which only Satori knows: scenes() asks for them with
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

  // Render child component
  let childElement = Component(fullProps);

  // Measure morph snapshots that aren't cached yet, then render again with their boxes
  if (morphRequests.length > 0) {
    for (const request of morphRequests.splice(0)) {
      const boxes = new Map<string, MorphBox>();
      await satori(request.element, {
        ...satoriOptions(fonts, finalWidth, finalHeight, false),
        onNodeDetected: (node: any) => {
          const name = morphNameOf(node?.props?.style);
          if (name && !boxes.has(name)) {
            boxes.set(name, { left: node.left, top: node.top, width: node.width, height: node.height });
          }
        },
      } as any);
      if (morphBoxCache.size > 500) morphBoxCache.clear();
      morphBoxCache.set(request.cacheKey, boxes);
    }
    childElement = Component(fullProps);
  }

  // Wrap with layout if specified
  let finalElement;
  if (layoutModule) {
    const LayoutComponent = layoutModule.module.default;
    if (!LayoutComponent) {
      throw new Error(`Layout ${meta.layout} does not export a default component`);
    }
    // Layout receives same helpers plus children prop
    const layoutProps = {
      ...fullProps,
      children: childElement,
    };
    finalElement = LayoutComponent(layoutProps);
  } else {
    finalElement = childElement;
  }

  // Render to SVG using Satori at the base size
  // Scale will be applied during PNG conversion
  if (options.debug) {
    console.log('[DEBUG] Satori debug mode enabled - bounding boxes will be shown');
  }
  const svg = await satori(finalElement, satoriOptions(fonts, finalWidth, finalHeight, options.debug || false, options.embedFont ?? true) as any);

  return svg;
}

/** Satori options shared by the main render and morph measurement passes */
function satoriOptions(fonts: any[], width: number, height: number, debug: boolean, embedFont = true) {
  return {
    width,
    height,
    fonts,
    graphemeImages: {},
    embedFont,
    debug,
    // Disable pixel grid rounding for consistent rendering
    pointScaleFactor: 0,
    // Load Twemoji for emoji support (with caching for video performance)
    loadAdditionalAsset: async (code: string, segment: string) => {
      if (code === 'emoji') {
        // Convert emoji to Twemoji codepoint
        const codePoint = segment
          .codePointAt(0)!
          .toString(16)
          .toLowerCase();

        // Check cache first
        const cached = emojiCache.get(codePoint);
        if (cached) {
          return cached;
        }

        // Check if already loading (prevent stampede)
        const existingPromise = emojiLoadingPromises.get(codePoint);
        if (existingPromise) {
          return existingPromise;
        }

        // Fetch Twemoji SVG from CDN
        const loadPromise = (async () => {
          const url = `https://cdnjs.cloudflare.com/ajax/libs/twemoji/14.0.2/svg/${codePoint}.svg`;

          try {
            const response = await fetch(url);
            if (response.ok) {
              const svgText = await response.text();
              const dataUri = `data:image/svg+xml;base64,${Buffer.from(svgText).toString('base64')}`;
              emojiCache.set(codePoint, dataUri);
              return dataUri;
            }
          } catch (error) {
            // Silently fail for unsupported emojis
          }
          return '';
        })();

        emojiLoadingPromises.set(codePoint, loadPromise);
        const result = await loadPromise;
        emojiLoadingPromises.delete(codePoint);
        return result;
      }
      return '';
    },
  };
}

/**
 * Render a template to PNG
 */
export async function renderToPNG(
  templateName: string,
  props: TemplateProps = {},
  options: { scale?: number; debug?: boolean; config?: any } = {}
): Promise<Buffer> {
  // Ensure WASM is initialized for resvg
  await ensureResvgWasm();

  const svg = await renderToSVG(templateName, props, { debug: options.debug, config: options.config });
  const meta = await loadTemplateMeta(templateName);

  // Get final size (use layout's size if present, or template's size)
  let finalWidth = meta.size?.width;
  if (meta.layout) {
    const { templatePath } = await loadTemplate(templateName);
    const layoutMeta = await loadTemplateMeta(meta.layout, templatePath);
    finalWidth = layoutMeta.size.width;
  }

  // Get scale for high-resolution rendering
  // For video frames, use 1x scale (faster, compression reduces quality anyway)
  // For images, use 2x scale for sharp text
  const scale = options.scale ?? meta.size?.scale ?? 2;

  // Convert SVG to PNG using Resvg with scale multiplier
  // This renders the SVG at a higher resolution for sharper output
  const resvg = new Resvg(svg, {
    fitTo: {
      mode: 'width',
      value: Math.round(finalWidth * scale),
    },
  });

  const pngData = resvg.render();
  const pngBuffer = Buffer.from(pngData.asPng());

  return pngBuffer;
}

/**
 * Render a template to JPEG (faster for video frames)
 */
export async function renderToJPEG(
  templateName: string,
  props: TemplateProps = {},
  options: { scale?: number; quality?: number; debug?: boolean; config?: any } = {}
): Promise<Buffer> {
  // Ensure WASM is initialized for resvg
  await ensureResvgWasm();

  const svg = await renderToSVG(templateName, props, { debug: options.debug, config: options.config });
  const meta = await loadTemplateMeta(templateName);

  // Get final size (use layout's size if present, or template's size)
  let finalWidth = meta.size?.width;
  if (meta.layout) {
    const { templatePath } = await loadTemplate(templateName);
    const layoutMeta = await loadTemplateMeta(meta.layout, templatePath);
    finalWidth = layoutMeta.size.width;
  }

  const scale = options.scale ?? meta.size?.scale ?? 1; // Default 1x for JPEG (video use)
  const quality = options.quality ?? 85; // JPEG quality (85 is good balance)

  // Convert SVG to PNG using Resvg first
  const resvg = new Resvg(svg, {
    fitTo: {
      mode: 'width',
      value: Math.round(finalWidth * scale),
    },
  });

  const pngData = resvg.render();
  const pngBuffer = Buffer.from(pngData.asPng());

  // Convert PNG to JPEG using Sharp (faster encoding, smaller files)
  const jpegBuffer = await sharp(pngBuffer)
    .jpeg({ quality })
    .toBuffer();

  return jpegBuffer;
}

/**
 * Render a template to WebP
 */
export async function renderToWebP(
  templateName: string,
  props: TemplateProps = {},
  options: { config?: any } = {}
): Promise<Buffer> {
  // First render to PNG
  const pngBuffer = await renderToPNG(templateName, props, { config: options.config });

  // Convert PNG to WebP using sharp
  const webpBuffer = await sharp(pngBuffer)
    .webp({ quality: 90 }) // High quality WebP
    .toBuffer();

  return webpBuffer;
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
 *         { "path": "fonts/Inter-Regular.woff", "weight": 400 },
 *         { "path": "fonts/Inter-Bold.woff", "weight": 700 }
 *       ]
 *     }
 *   }
 * }
 */
async function loadTemplateFonts(_templateName: string, _meta: any, config?: any): Promise<any[]> {
  // Load fonts from provided config or loopwind.json
  const loopwindConfig = config || await loadConfig();
  if (loopwindConfig.fonts) {
    const loopwindFonts = await loadFontsFromConfig(loopwindConfig);
    if (loopwindFonts.length > 0) {
      return loopwindFonts;
    }
  }

  // Fall back to default fonts
  return await loadDefaultFonts();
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
              // Fetch from URL
              const response = await fetch(fileDef.path);
              if (!response.ok) {
                throw new Error(`HTTP ${response.status}: ${response.statusText}`);
              }
              fontData = await response.arrayBuffer();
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
 * Load default fonts for Satori
 * Uses bundled Inter fonts (no network required)
 */
async function loadDefaultFonts(): Promise<any[]> {
  const cacheKey = 'default-fonts';

  // Return cached fonts if available
  if (fontCache.has(cacheKey)) {
    return fontCache.get(cacheKey)!;
  }

  try {
    // Load bundled Inter fonts from the package
    const fontsDir = path.join(__dirname, '..', 'assets', 'fonts');

    const fonts = [];

    // Load Inter Regular
    try {
      const regularPath = path.join(fontsDir, 'Inter-Regular.woff');
      const regularData = await fs.readFile(regularPath);
      fonts.push({
        name: 'Inter',
        data: regularData,
        weight: 400,
        style: 'normal',
      });
    } catch {
      // Fallback to fetching from CDN if local file not found
      const response = await fetch('https://cdn.jsdelivr.net/npm/@fontsource/inter@5.0.18/files/inter-latin-400-normal.woff2');
      if (response.ok) {
        fonts.push({
          name: 'Inter',
          data: await response.arrayBuffer(),
          weight: 400,
          style: 'normal',
        });
      }
    }

    // Load Inter Bold
    try {
      const boldPath = path.join(fontsDir, 'Inter-Bold.woff');
      const boldData = await fs.readFile(boldPath);
      fonts.push({
        name: 'Inter',
        data: boldData,
        weight: 700,
        style: 'normal',
      });
    } catch {
      // Fallback to fetching from CDN if local file not found
      const response = await fetch('https://cdn.jsdelivr.net/npm/@fontsource/inter@5.0.18/files/inter-latin-700-normal.woff2');
      if (response.ok) {
        fonts.push({
          name: 'Inter',
          data: await response.arrayBuffer(),
          weight: 700,
          style: 'normal',
        });
      }
    }

    if (fonts.length === 0) {
      throw new Error('No fonts could be loaded');
    }

    // Cache the fonts
    fontCache.set(cacheKey, fonts);

    return fonts;
  } catch (error) {
    throw new Error(`Failed to load fonts: ${(error as Error).message}`);
  }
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
