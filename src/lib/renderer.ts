import satori from 'satori';
import { Resvg } from '@resvg/resvg-js';
import fs from 'fs/promises';
import path from 'path';
import { pathToFileURL } from 'url';
import { build } from 'esbuild';
import fetch from 'node-fetch';
import sharp from 'sharp';
import React from 'react';
import { getTemplatePath, getTemplatePathAsync, loadTemplateMeta } from './utils.js';
import { loadConfig } from './config.js';
import { tw } from './tailwind.js';
import { loadTailwindConfig } from './tailwind-config-loader.js';
import { qr } from './helpers.js';
import type { TemplateProps } from '../types/template.js';

/**
 * Load a template module dynamically
 * Transpiles TSX to JS on-the-fly using esbuild
 */
export async function loadTemplate(templateName: string): Promise<any> {
  const templatePath = await getTemplatePathAsync(templateName);

  // Create a temporary output file
  const tmpDir = path.join(path.dirname(templatePath), '.tmp');
  const tmpFile = path.join(tmpDir, `${templateName}.mjs`);

  try {
    // Ensure tmp directory exists
    await fs.mkdir(tmpDir, { recursive: true });

    // Transpile TSX to JS using esbuild
    await build({
      entryPoints: [templatePath],
      bundle: false, // Don't bundle dependencies
      format: 'esm',
      outfile: tmpFile,
      jsx: 'transform',
      jsxFactory: 'React.createElement',
      jsxFragment: 'React.Fragment',
      platform: 'node',
      target: 'node18',
    });

    // Import the transpiled file
    const fileUrl = pathToFileURL(tmpFile).href;
    const module = await import(fileUrl + '?t=' + Date.now()); // Cache busting

    // Clean up
    await fs.rm(tmpDir, { recursive: true, force: true });

    return module;
  } catch (error) {
    // Clean up on error
    await fs.rm(tmpDir, { recursive: true, force: true }).catch(() => {});
    throw error;
  }
}

/**
 * Render a template to SVG using Satori
 */
export async function renderToSVG(
  templateName: string,
  props: TemplateProps = {}
): Promise<string> {
  // Load template and config
  const template = await loadTemplate(templateName);
  const meta = await loadTemplateMeta(templateName);
  const dsgnConfig = await loadConfig();
  const tailwindConfig = await loadTailwindConfig();

  // Get the component
  const Component = template.default;

  if (!Component) {
    throw new Error(`Template ${templateName} does not export a default component`);
  }

  // Pre-generate QR codes for caching
  // This allows templates to use qr() synchronously
  const qrCache = new Map<string, string>();
  const qrHelper = (text: string, options?: any) => {
    // Check cache first
    const cacheKey = JSON.stringify({ text, options });
    if (qrCache.has(cacheKey)) {
      return qrCache.get(cacheKey)!;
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
      // Pre-generate QR code for this prop
      const promise = qr(value).then(dataUri => {
        qrCache.set(JSON.stringify({ text: value }), dataUri);
      });
      qrPromises.push(promise);
    }
  }

  // Wait for all QR codes to be generated
  await Promise.all(qrPromises);

  // Template composition helper - loads templates on-demand with two-pass rendering
  const templateComponentCache = new Map<string, { Component: any; meta: any }>();
  const requestedTemplates = new Set<string>();

  const templateHelper = (name: string, templateProps?: Record<string, any>) => {
    // If template not loaded yet, mark it as requested
    if (!templateComponentCache.has(name)) {
      requestedTemplates.add(name);
      // Return a placeholder that will be replaced in second pass
      return React.createElement('div', {
        style: { display: 'flex' },
        'data-template-placeholder': name
      });
    }

    const cached = templateComponentCache.get(name)!;

    // Build full props for the embedded template (include helpers)
    const embeddedFullProps = {
      ...(templateProps || {}),
      tw: (classes: string) => tw(classes, tailwindConfig, dsgnConfig),
      qr: qrHelper,
      template: templateHelper, // Allow nested templates
      config: dsgnConfig,
    };

    // Return JSX wrapped in a sized container (using template's own meta.json size)
    return React.createElement(
      'div',
      { style: { width: cached.meta.size.width, height: cached.meta.size.height, display: 'flex' } },
      cached.Component(embeddedFullProps)
    );
  };

  // First pass: render to collect template dependencies
  Component({ ...props, tw: () => ({}), qr: () => '', template: templateHelper, config: dsgnConfig });

  // Load all requested templates in parallel
  if (requestedTemplates.size > 0) {
    const loadPromises = Array.from(requestedTemplates).map(async (templateName) => {
      const embeddedTemplate = await loadTemplate(templateName);
      const embeddedMeta = await loadTemplateMeta(templateName);
      const EmbeddedComponent = embeddedTemplate.default;

      if (!EmbeddedComponent) {
        throw new Error(`Template ${templateName} does not export a default component`);
      }

      templateComponentCache.set(templateName, {
        Component: EmbeddedComponent,
        meta: embeddedMeta,
      });
    });

    await Promise.all(loadPromises);
  }

  // Add frame, progress, config, tw, qr, and template utilities
  const fullProps = {
    ...props,
    frame: props.frame ?? 0,
    progress: props.progress ?? 0,
    config: dsgnConfig, // Pass the design config to the template
    tw: (classes: string) => tw(classes, tailwindConfig, dsgnConfig), // Tailwind class converter with both configs
    qr: qrHelper, // QR code generator (cached)
    template: templateHelper, // Template embedder (cached)
  };

  // Load fonts (template-specific or default)
  const fonts = await loadTemplateFonts(templateName, meta);

  // Render to SVG using Satori at the base size
  // Scale will be applied during PNG conversion
  const svg = await satori(Component(fullProps), {
    width: meta.size.width,
    height: meta.size.height,
    fonts,
  });

  return svg;
}

/**
 * Render a template to PNG
 */
export async function renderToPNG(
  templateName: string,
  props: TemplateProps = {}
): Promise<Buffer> {
  const svg = await renderToSVG(templateName, props);
  const meta = await loadTemplateMeta(templateName);

  // Get scale for high-resolution rendering (default: 2 for sharp fonts)
  const scale = meta.size.scale ?? 2;

  // Convert SVG to PNG using Resvg with scale multiplier
  // This renders the SVG at a higher resolution for sharper output
  const resvg = new Resvg(svg, {
    fitTo: {
      mode: 'width',
      value: Math.round(meta.size.width * scale),
    },
  });

  const pngData = resvg.render();
  const pngBuffer = pngData.asPng();

  return pngBuffer;
}

/**
 * Render a template to WebP
 */
export async function renderToWebP(
  templateName: string,
  props: TemplateProps = {}
): Promise<Buffer> {
  // First render to PNG
  const pngBuffer = await renderToPNG(templateName, props);

  // Convert PNG to WebP using sharp
  const webpBuffer = await sharp(pngBuffer)
    .webp({ quality: 90 }) // High quality WebP
    .toBuffer();

  return webpBuffer;
}

/**
 * Render a template to JPEG
 */
export async function renderToJPEG(
  templateName: string,
  props: TemplateProps = {}
): Promise<Buffer> {
  // First render to PNG
  const pngBuffer = await renderToPNG(templateName, props);

  // Convert PNG to JPEG using sharp
  const jpegBuffer = await sharp(pngBuffer)
    .jpeg({ quality: 90 }) // High quality JPEG
    .toBuffer();

  return jpegBuffer;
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
 * Load fonts for a template
 * Uses template-specific fonts if available, otherwise falls back to default fonts
 */
async function loadTemplateFonts(templateName: string, meta: any): Promise<any[]> {
  // If template has custom fonts defined, load them
  if (meta.fonts && meta.fonts.length > 0) {
    try {
      return await loadCustomFonts(templateName, meta.fonts);
    } catch (error) {
      console.warn(`Warning: Failed to load custom fonts, falling back to defaults: ${(error as Error).message}`);
      return await loadDefaultFonts();
    }
  }

  // Fall back to default fonts
  return await loadDefaultFonts();
}

/**
 * Load custom fonts from template directory
 */
async function loadCustomFonts(templateName: string, fontMetadata: any[]): Promise<any[]> {
  const templatePath = await getTemplatePathAsync(templateName);
  const templateDir = path.dirname(templatePath);
  const fonts = [];

  for (const fontMeta of fontMetadata) {
    const fontPath = path.join(templateDir, fontMeta.path);

    try {
      const fontData = await fs.readFile(fontPath);

      fonts.push({
        name: fontMeta.name,
        data: fontData,
        weight: fontMeta.weight,
        style: fontMeta.style,
      });
    } catch (error) {
      throw new Error(`Failed to load font ${fontMeta.name} from ${fontMeta.path}: ${(error as Error).message}`);
    }
  }

  return fonts;
}

/**
 * Load default fonts for Satori
 * Fetches a basic font from jsdelivr CDN
 */
async function loadDefaultFonts(): Promise<any[]> {
  try {
    // Fetch Noto Sans from jsDelivr (reliable CDN)
    const fontUrl = 'https://cdn.jsdelivr.net/npm/@fontsource/noto-sans@5.0.18/files/noto-sans-latin-400-normal.woff';

    const response = await fetch(fontUrl);

    if (!response.ok) {
      throw new Error(`Font download failed: ${response.statusText}`);
    }

    const fontData = await response.arrayBuffer();

    return [
      {
        name: 'Noto Sans',
        data: fontData,
        weight: 400,
        style: 'normal',
      },
    ];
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
}

/**
 * Main render function
 */
export async function render(options: RenderOptions): Promise<Buffer | string> {
  const { templateName, props = {}, format = 'png' } = options;

  if (format === 'svg') {
    const svg = await renderToSVG(templateName, props);
    if (options.outputPath) {
      await saveToFile(svg, options.outputPath);
    }
    return svg;
  } else if (format === 'png') {
    const png = await renderToPNG(templateName, props);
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
    const jpeg = await renderToJPEG(templateName, props);
    if (options.outputPath) {
      await saveToFile(jpeg, options.outputPath);
    }
    return jpeg;
  }

  throw new Error(`Unsupported format: ${format}`);
}
