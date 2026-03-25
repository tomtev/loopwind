/**
 * Loopwind SDK Test Worker
 *
 * Tests the SDK in a real Cloudflare Worker environment.
 * Each route tests a different SDK feature.
 *
 * Routes:
 *   GET /                     — test index with links
 *   GET /test/svg-basic       — basic SVG render with className
 *   GET /test/svg-image       — SVG render with external image
 *   GET /test/svg-qr          — SVG render with QR code
 *   GET /test/svg-template    — SVG render with embedded template
 *   GET /test/svg-animation   — SVG render with animation context
 *   GET /test/svg-config      — SVG render with custom design config
 *   GET /test/png             — PNG render via resvg WASM
 *   GET /test/all             — run all tests, return JSON results
 */

import React from 'react';
// @ts-ignore - wrangler handles .wasm imports
import yogaWasm from '../node_modules/yoga-wasm-web/dist/yoga.wasm';

// Import satori standalone FIRST (before SDK, to avoid bundling default satori)
import satoriFn, { init as initSatoriStandalone } from 'satori/standalone';

// Import SDK parts individually to avoid pulling in default satori
import { tw } from 'loopwind/sdk';
import { DEFAULT_CONFIG } from 'loopwind/sdk';
import type { SdkFont, DesignConfig } from 'loopwind/sdk';

// We'll use SDK's rendering logic directly but with our own satori init
import {
  renderToSvg,
  renderToPng,
  initResvgWasm,
  initSatori,
  loadDefaultFonts,
} from 'loopwind/sdk';

// ─── Test templates ────────────────────────────────────────────────

function BasicTemplate({ title, description }: { title: string; description?: string }) {
  return (
    <div className="w-full h-full flex flex-col justify-center items-center bg-background p-16">
      <div className="bg-card border rounded-xl p-12 flex flex-col max-w-4xl">
        <h1 className="text-7xl font-bold text-foreground mb-4">{title}</h1>
        {description && (
          <p className="text-3xl text-muted-foreground">{description}</p>
        )}
      </div>
    </div>
  );
}

function ImageTemplate({ title, logo, image }: any) {
  return (
    <div className="w-full h-full flex flex-col justify-center items-center bg-background p-16">
      <div className="flex items-center gap-8 mb-8">
        <img src={image('logo')} width={80} height={80} style={{ borderRadius: 16 }} />
        <h1 className="text-6xl font-bold text-foreground">{title}</h1>
      </div>
    </div>
  );
}

function QrTemplate({ title, url, qr }: any) {
  return (
    <div className="w-full h-full flex flex-col justify-center items-center bg-background p-16">
      <h1 className="text-5xl font-bold text-foreground mb-8">{title}</h1>
      <img src={qr(url)} width={200} height={200} />
      <p className="text-xl text-muted-foreground mt-4">{url}</p>
    </div>
  );
}

function Badge({ label }: { label: string }) {
  return (
    <div className="bg-primary text-primary-foreground px-6 py-3 rounded-full text-2xl font-bold">
      {label}
    </div>
  );
}

function EmbedTemplate({ title, template }: any) {
  return (
    <div className="w-full h-full flex flex-col justify-center items-center bg-background gap-8">
      <h1 className="text-6xl font-bold text-foreground">{title}</h1>
      {template('badge', { label: 'Worker SDK v1' })}
    </div>
  );
}

function AnimationTemplate({ title, progress }: any) {
  const x = Math.round(progress * 1000);
  return (
    <div className="w-full h-full flex flex-col justify-center items-center bg-background p-16">
      <h1 className="text-5xl font-bold text-foreground mb-8">{title}</h1>
      <div style={{ display: 'flex', position: 'relative', width: 1000, height: 40, backgroundColor: '#e4e4e7', borderRadius: 20 }}>
        <div style={{ position: 'absolute', left: 0, top: 0, width: x, height: 40, backgroundColor: '#18181b', borderRadius: 20 }} />
      </div>
      <p className="text-2xl text-muted-foreground mt-4">{Math.round(progress * 100)}%</p>
    </div>
  );
}

function ConfigTemplate({ title, config }: any) {
  return (
    <div className="w-full h-full flex flex-col justify-center items-center bg-background p-16">
      <h1 className="text-6xl font-bold text-foreground mb-4">{title}</h1>
      <div className="bg-primary text-primary-foreground px-8 py-4 rounded-xl text-3xl font-bold">
        Custom Theme
      </div>
    </div>
  );
}

// ─── Test runner ───────────────────────────────────────────────────

interface TestResult {
  name: string;
  passed: boolean;
  durationMs: number;
  error?: string;
  details?: Record<string, any>;
}

let fontsCache: SdkFont[] | null = null;
let resvgReady = false;
let satoriReady = false;

async function ensureSatori(): Promise<void> {
  if (!satoriReady) {
    // In Workers, init satori/standalone with yoga WASM
    // then pass the initialized function to the SDK
    await initSatoriStandalone(yogaWasm);
    initSatori(satoriFn);
    satoriReady = true;
  }
}

async function getFonts(): Promise<SdkFont[]> {
  if (!fontsCache) {
    fontsCache = await loadDefaultFonts();
  }
  return fontsCache;
}

async function runTest(name: string, fn: () => Promise<Record<string, any>>): Promise<TestResult> {
  const start = Date.now();
  try {
    const details = await fn();
    return { name, passed: true, durationMs: Date.now() - start, details };
  } catch (e: any) {
    return { name, passed: false, durationMs: Date.now() - start, error: e.message || String(e) };
  }
}

// ─── Individual test functions ─────────────────────────────────────

async function testSvgBasic(): Promise<{ svg: string; details: Record<string, any> }> {
  const fonts = await getFonts();
  const svg = await renderToSvg({
    component: BasicTemplate,
    props: { title: 'Hello Worker', description: 'Rendered in Cloudflare Workers' },
    width: 1200,
    height: 630,
    fonts,
  });

  if (!svg.startsWith('<svg')) throw new Error('SVG output does not start with <svg');
  if (!svg.includes('viewBox="0 0 1200 630"')) throw new Error('Missing viewBox');
  if (svg.length < 100) throw new Error('SVG too short: ' + svg.length);

  return { svg, details: { svgLength: svg.length } };
}

async function testSvgImage(): Promise<{ svg: string; details: Record<string, any> }> {
  const fonts = await getFonts();
  const svg = await renderToSvg({
    component: ImageTemplate,
    props: {
      title: 'With Image',
      logo: 'https://avatars.githubusercontent.com/u/1?s=80&v=4',
    },
    width: 1200,
    height: 630,
    fonts,
  });

  if (!svg.includes('data:image')) throw new Error('SVG does not contain embedded image data URI');

  return { svg, details: { svgLength: svg.length, hasImage: true } };
}

async function testSvgQr(): Promise<{ svg: string; details: Record<string, any> }> {
  const fonts = await getFonts();
  const svg = await renderToSvg({
    component: QrTemplate,
    props: { title: 'QR Code Test', url: 'https://loopwind.dev' },
    width: 1200,
    height: 630,
    fonts,
  });

  if (!svg.includes('data:image')) throw new Error('SVG does not contain QR code data URI');

  return { svg, details: { svgLength: svg.length, hasQr: true } };
}

async function testSvgTemplate(): Promise<{ svg: string; details: Record<string, any> }> {
  const fonts = await getFonts();
  const svg = await renderToSvg({
    component: EmbedTemplate,
    props: { title: 'Embedded Template' },
    width: 1200,
    height: 630,
    fonts,
    templates: {
      badge: {
        component: Badge,
        meta: { size: { width: 300, height: 60 } },
      },
    },
  });

  if (svg.length < 100) throw new Error('SVG too short');

  return { svg, details: { svgLength: svg.length } };
}

async function testSvgAnimation(): Promise<{ svg: string; details: Record<string, any> }> {
  const fonts = await getFonts();
  const svg = await renderToSvg({
    component: AnimationTemplate,
    props: { title: 'Animation Frame' },
    width: 1200,
    height: 630,
    fonts,
    animation: { frame: 15, progress: 0.5, totalFrames: 30, durationMs: 1000 },
  });

  if (svg.length < 100) throw new Error('SVG too short');

  return { svg, details: { svgLength: svg.length } };
}

async function testSvgConfig(): Promise<{ svg: string; details: Record<string, any> }> {
  const fonts = await getFonts();
  const customConfig: DesignConfig = {
    colors: {
      primary: '#6366f1',
      'primary-foreground': '#ffffff',
      background: '#0f172a',
      foreground: '#f8fafc',
      'muted-foreground': '#94a3b8',
      card: '#1e293b',
      border: '#334155',
    },
  };

  const svg = await renderToSvg({
    component: ConfigTemplate,
    props: { title: 'Custom Theme' },
    width: 1200,
    height: 630,
    fonts,
    config: customConfig,
  });

  // Check that custom colors are applied
  if (!svg.includes('#0f172a') && !svg.includes('rgb(15, 23, 42)'))
    throw new Error('Custom background color not found in SVG');

  return { svg, details: { svgLength: svg.length, hasCustomColors: true } };
}

async function testPng(): Promise<{ png: Uint8Array; details: Record<string, any> }> {
  const fonts = await getFonts();

  if (!resvgReady) {
    // In Workers, we init from the npm package URL
    await initResvgWasm(
      'https://cdn.jsdelivr.net/npm/@aspect-build/resvg-wasm@0.1.0/resvg_wasm_bg.wasm'
    );
    resvgReady = true;
  }

  const result = await renderToPng({
    component: BasicTemplate,
    props: { title: 'PNG Test', description: 'Rendered as PNG in Workers' },
    width: 1200,
    height: 630,
    fonts,
    scale: 1, // 1x for speed
  });

  // PNG magic bytes: 137 80 78 71
  if (result.data[0] !== 137 || result.data[1] !== 80)
    throw new Error('Invalid PNG magic bytes');
  if (result.data.length < 1000)
    throw new Error('PNG too small: ' + result.data.length);

  return { png: result.data, details: { pngSize: result.data.length, width: result.width, height: result.height } };
}

// ─── Request handler ───────────────────────────────────────────────

export default {
  async fetch(request: Request): Promise<Response> {
    try {
    const url = new URL(request.url);
    const path = url.pathname;

    // Initialize Satori with Yoga WASM (required in Workers)
    await ensureSatori();

    // Index page
    if (path === '/') {
      return new Response(
        `<!DOCTYPE html>
<html><head><title>Loopwind SDK Test Worker</title>
<style>body{font-family:system-ui;max-width:600px;margin:40px auto;padding:0 20px}
a{display:block;margin:8px 0;color:#6366f1}h1{margin-bottom:4px}p{color:#666;margin-top:0}</style>
</head><body>
<h1>Loopwind SDK Test Worker</h1>
<p>Testing the SDK in a Cloudflare Worker environment</p>
<hr>
<h2>Individual Tests (return SVG/PNG)</h2>
<a href="/test/svg-basic">SVG Basic — className, card layout</a>
<a href="/test/svg-image">SVG Image — external image via fetch</a>
<a href="/test/svg-qr">SVG QR — QR code generation</a>
<a href="/test/svg-template">SVG Template — embedded template</a>
<a href="/test/svg-animation">SVG Animation — animation context</a>
<a href="/test/svg-config">SVG Config — custom design config</a>
<a href="/test/png">PNG — resvg WASM render</a>
<hr>
<h2>Run All Tests</h2>
<a href="/test/all">Run all tests — returns JSON results</a>
</body></html>`,
        { headers: { 'Content-Type': 'text/html' } }
      );
    }

    // Individual SVG tests — return the rendered SVG
    if (path === '/test/svg-basic') {
      const { svg } = await testSvgBasic();
      return new Response(svg, { headers: { 'Content-Type': 'image/svg+xml' } });
    }
    if (path === '/test/svg-image') {
      const { svg } = await testSvgImage();
      return new Response(svg, { headers: { 'Content-Type': 'image/svg+xml' } });
    }
    if (path === '/test/svg-qr') {
      const { svg } = await testSvgQr();
      return new Response(svg, { headers: { 'Content-Type': 'image/svg+xml' } });
    }
    if (path === '/test/svg-template') {
      const { svg } = await testSvgTemplate();
      return new Response(svg, { headers: { 'Content-Type': 'image/svg+xml' } });
    }
    if (path === '/test/svg-animation') {
      const { svg } = await testSvgAnimation();
      return new Response(svg, { headers: { 'Content-Type': 'image/svg+xml' } });
    }
    if (path === '/test/svg-config') {
      const { svg } = await testSvgConfig();
      return new Response(svg, { headers: { 'Content-Type': 'image/svg+xml' } });
    }
    if (path === '/test/png') {
      const { png } = await testPng();
      return new Response(png, { headers: { 'Content-Type': 'image/png' } });
    }

    // Run all tests
    if (path === '/test/all') {
      const results: TestResult[] = [];

      results.push(await runTest('svg-basic', async () => (await testSvgBasic()).details));
      results.push(await runTest('svg-image', async () => (await testSvgImage()).details));
      results.push(await runTest('svg-qr', async () => (await testSvgQr()).details));
      results.push(await runTest('svg-template', async () => (await testSvgTemplate()).details));
      results.push(await runTest('svg-animation', async () => (await testSvgAnimation()).details));
      results.push(await runTest('svg-config', async () => (await testSvgConfig()).details));
      results.push(await runTest('png', async () => (await testPng()).details));

      const passed = results.filter(r => r.passed).length;
      const failed = results.filter(r => !r.passed).length;
      const totalMs = results.reduce((sum, r) => sum + r.durationMs, 0);

      return Response.json({
        summary: { total: results.length, passed, failed, totalMs },
        results,
      }, { status: failed > 0 ? 500 : 200 });
    }

    return new Response('Not found', { status: 404 });

    } catch (e: any) {
      return Response.json(
        { error: e.message, stack: e.stack },
        { status: 500, headers: { 'Content-Type': 'application/json' } }
      );
    }
  },
};
