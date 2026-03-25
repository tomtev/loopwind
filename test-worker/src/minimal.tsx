// Test @cf-wasm/satori + Loopwind SDK in Cloudflare Workers
import cfSatori from '@cf-wasm/satori';
import React from 'react';
import {
  renderToSvg,
  initSatori,
  loadDefaultFonts,
} from 'loopwind/sdk';
import type { SdkFont, DesignConfig } from 'loopwind/sdk';

let ready = false;
let fontsCache: SdkFont[] | null = null;

async function ensureReady() {
  if (!ready) {
    // Pass the @cf-wasm/satori render function to the SDK
    initSatori(cfSatori);
    ready = true;
  }
}

async function getFonts(): Promise<SdkFont[]> {
  if (!fontsCache) {
    fontsCache = await loadDefaultFonts();
  }
  return fontsCache;
}

// ─── Templates ─────────────────────────────────────────────

function BasicTemplate({ title, description }: any) {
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

function ImageTemplate({ title, image }: any) {
  return (
    <div className="w-full h-full flex justify-center items-center bg-background p-16 gap-8">
      <img src={image('logo')} width={80} height={80} className="rounded-2xl" />
      <h1 className="text-6xl font-bold text-foreground">{title}</h1>
    </div>
  );
}

function QrTemplate({ title, url, qr }: any) {
  return (
    <div className="w-full h-full flex flex-col justify-center items-center bg-background p-16">
      <h1 className="text-5xl font-bold text-foreground mb-8">{title}</h1>
      <img src={qr(url)} width={200} height={200} />
    </div>
  );
}

function Badge({ label }: any) {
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
      {template('badge', { label: 'Worker SDK' })}
    </div>
  );
}

function VideoTemplate({ title, description, progress }: any) {
  return (
    <div className="w-full h-full flex flex-col justify-center items-center bg-background p-16">
      <div className="bg-card border rounded-xl p-12 flex flex-col max-w-4xl">
        <h1 className="text-7xl font-bold text-foreground mb-4 ease-out enter-fade-in-up/0/500">
          {title || 'Animated'}
        </h1>
        {description && (
          <p className="text-3xl text-muted-foreground ease-out enter-fade-in-up/300/500">
            {description}
          </p>
        )}
      </div>
    </div>
  );
}

function CountdownTemplate({ title, progress }: any) {
  const pct = Math.round((progress ?? 0) * 100);
  const barWidth = Math.round((progress ?? 0) * 1000);
  return (
    <div className="w-full h-full flex flex-col justify-center items-center bg-background p-16">
      <h1 className="text-6xl font-bold text-foreground mb-8 ease-out enter-fade-in-up/0/500">
        {title || 'Progress'}
      </h1>

      {/* Progress bar */}
      <div className="flex relative w-full h-6 bg-muted rounded-xl">
        <div className="absolute left-0 top-0 h-6 bg-foreground rounded-xl" style={{ width: barWidth }} />
      </div>
      <p className="text-3xl font-bold text-foreground mt-6 ease-out enter-fade-in/200/400">{pct}%</p>

      {/* Spinning indicator */}
      <div className="flex items-center justify-center mt-10 w-20 h-20 loop-spin/1000">
        <div className="w-16 h-2 bg-foreground rounded-full" />
      </div>
    </div>
  );
}

function CustomConfigTemplate({ title }: any) {
  return (
    <div className="w-full h-full flex flex-col justify-center items-center bg-background p-16">
      <h1 className="text-6xl font-bold text-foreground mb-4">{title}</h1>
      <div className="bg-primary text-primary-foreground px-8 py-4 rounded-xl text-3xl font-bold">
        Custom Theme
      </div>
    </div>
  );
}

// ─── Dynamic render templates ──────────────────────────────

/**
 * A more complete OG-image style template with dynamic props.
 * All props come from URL query params.
 */
function OgTemplate({ title, description, author, avatar, image, qr, url, badge }: any) {
  return (
    <div className="w-full h-full flex flex-col bg-background">
      {/* Header bar */}
      <div className="flex items-center px-16 pt-12 pb-6 gap-6">
        {avatar && (
          <img src={image('avatar')} width={56} height={56} className="rounded-full" />
        )}
        {author && (
          <p className="text-2xl font-bold text-foreground">{author}</p>
        )}
        {badge && (
          <div className="bg-primary text-primary-foreground px-4 py-1 rounded-full text-lg font-bold ml-auto">
            {badge}
          </div>
        )}
      </div>

      {/* Main content */}
      <div className="flex-1 flex flex-col justify-center px-16 pb-8">
        <h1 className="text-7xl font-bold text-foreground mb-4">{title || 'Untitled'}</h1>
        {description && (
          <p className="text-3xl text-muted-foreground">{description}</p>
        )}
      </div>

      {/* Footer */}
      <div className="flex items-center px-16 pb-12 gap-8">
        {url && (
          <div className="flex items-center gap-6">
            <img src={qr(url)} width={80} height={80} />
            <p className="text-xl text-muted-foreground">{url}</p>
          </div>
        )}
      </div>
    </div>
  );
}

// Template registry — maps template name to component + meta
interface TemplateDef {
  component: any;
  meta: {
    size: { width: number; height: number };
    video?: { fps: number; duration: number };
  };
}

const TEMPLATES: Record<string, TemplateDef> = {
  basic: { component: BasicTemplate, meta: { size: { width: 1200, height: 630 } } },
  image: { component: ImageTemplate, meta: { size: { width: 1200, height: 630 } } },
  qr: { component: QrTemplate, meta: { size: { width: 1200, height: 630 } } },
  og: { component: OgTemplate, meta: { size: { width: 1200, height: 630 } } },
  config: { component: CustomConfigTemplate, meta: { size: { width: 1200, height: 630 } } },
  video: { component: VideoTemplate, meta: { size: { width: 1200, height: 630 }, video: { fps: 60, duration: 3 } } },
  countdown: { component: CountdownTemplate, meta: { size: { width: 1200, height: 630 }, video: { fps: 60, duration: 3 } } },
};

// ─── Test runner ───────────────────────────────────────────

interface TestResult {
  name: string;
  passed: boolean;
  durationMs: number;
  error?: string;
  svgLength?: number;
}

async function runTest(name: string, fn: () => Promise<string>): Promise<TestResult> {
  const start = Date.now();
  try {
    const svg = await fn();
    return { name, passed: true, durationMs: Date.now() - start, svgLength: svg.length };
  } catch (e: any) {
    return { name, passed: false, durationMs: Date.now() - start, error: e.message };
  }
}

export default {
  async fetch(request: Request): Promise<Response> {
    try {
      const url = new URL(request.url);
      const path = url.pathname;

      await ensureReady();

      if (path === '/') {
        return new Response(`<!DOCTYPE html>
<html><head><title>Loopwind SDK Test</title>
<style>body{font-family:system-ui;max-width:600px;margin:40px auto;padding:0 20px}
a{display:block;margin:8px 0;color:#6366f1}</style></head><body>
<h1>Loopwind SDK — Worker Tests</h1>
<h2><a href="/playground">🎨 Open Playground</a></h2>
<h2>Dynamic Render</h2>
<p style="color:#666;font-size:14px">Pass any props as query params. Template via <code>?template=</code> (basic, og, image, qr, config).</p>
<a href="/render?template=basic&title=Hello%20World&description=Dynamic%20props%20from%20URL">Basic — title + description</a>
<a href="/render?template=og&title=Loopwind%20SDK&description=Render%20templates%20anywhere&author=Tommy%20Vedvik&avatar=https://avatars.githubusercontent.com/u/1?s=80&badge=v1.0&url=https://loopwind.dev">OG Image — full props</a>
<a href="/render?template=og&title=Ship%20Faster&description=From%20JSX%20to%20PNG%20in%20milliseconds&badge=NEW">OG Image — minimal</a>
<a href="/render?template=qr&title=Scan%20Me&url=https://loopwind.dev">QR Code</a>
<a href="/render?template=image&title=External%20Image&logo=https://avatars.githubusercontent.com/u/9919?s=200">Image</a>
<a href="/render?template=basic&title=Custom%20Size&w=800&h=400">Custom size (800x400)</a>

<h2>Video Preview</h2>
<p style="color:#666;font-size:14px">Animated playback — renders each frame via /render with progress param.</p>
<a href="/preview?template=video&title=Hello%20World&description=Animated%20entrance">Video — fade-in-up entrance</a>
<a href="/preview?template=countdown&title=Loading...">Countdown — progress bar + spinner</a>
<a href="/render?template=countdown&title=Halfway&progress=0.5">Single frame at 50% progress</a>
<a href="/render?template=video&title=Frozen&description=At%20frame%2015&frame=15">Single frame at frame 15</a>

<h2>Tests</h2>
<a href="/test/svg-basic">SVG Basic</a>
<a href="/test/svg-image">SVG + Image</a>
<a href="/test/svg-qr">SVG + QR</a>
<a href="/test/svg-template">SVG + Template Embed</a>
<a href="/test/svg-config">SVG + Custom Config</a>
<hr><a href="/test/all">Run All Tests (JSON)</a>
</body></html>`, { headers: { 'Content-Type': 'text/html' } });
      }

      const fonts = await getFonts();

      // ─── Dynamic render route ───
      // /render?template=og&title=Hello&description=World&w=1200&h=630
      // All query params except template/w/h/format are passed as props

      if (path === '/render') {
        const templateName = url.searchParams.get('template') || 'basic';
        const width = parseInt(url.searchParams.get('w') || '1200', 10);
        const height = parseInt(url.searchParams.get('h') || '630', 10);
        const format = url.searchParams.get('format') || 'svg';

        const tmpl = TEMPLATES[templateName];
        if (!tmpl) {
          return Response.json(
            { error: `Unknown template: "${templateName}". Available: ${Object.keys(TEMPLATES).join(', ')}` },
            { status: 400 }
          );
        }

        // Collect all other query params as props
        const reservedKeys = ['template', 'w', 'h', 'format', 'frame', 'progress', 'fps', 'duration'];
        const props: Record<string, string> = {};
        for (const [key, value] of url.searchParams.entries()) {
          if (!reservedKeys.includes(key)) {
            props[key] = value;
          }
        }

        // Animation context — from query params or template meta
        const videoMeta = tmpl.meta.video;
        const fps = parseInt(url.searchParams.get('fps') || '') || videoMeta?.fps || 30;
        const duration = parseFloat(url.searchParams.get('duration') || '') || videoMeta?.duration || 0;
        const totalFrames = duration > 0 ? Math.floor(fps * duration) : undefined;
        const durationMs = duration > 0 ? duration * 1000 : undefined;

        // Frame/progress from query params
        const frameParam = url.searchParams.get('frame');
        const progressParam = url.searchParams.get('progress');
        let frame = 0;
        let progress = 0;

        if (progressParam !== null) {
          progress = parseFloat(progressParam);
          frame = totalFrames ? Math.round(progress * totalFrames) : 0;
        } else if (frameParam !== null) {
          frame = parseInt(frameParam, 10);
          progress = totalFrames ? frame / totalFrames : 0;
        }

        const svg = await renderToSvg({
          component: tmpl.component,
          props,
          width,
          height,
          fonts,
          animation: { frame, progress, totalFrames, durationMs },
        });

        return new Response(svg, {
          headers: {
            'Content-Type': 'image/svg+xml',
            'Cache-Control': 'public, max-age=3600',
          },
        });
      }

      // ─── Animated video preview ───
      // /preview?template=video&title=Hello — renders an animated HTML page
      // that fetches frames from /render and plays them back

      if (path === '/preview') {
        const templateName = url.searchParams.get('template') || 'video';
        const tmpl = TEMPLATES[templateName];
        if (!tmpl) {
          return Response.json(
            { error: `Unknown template: "${templateName}". Available: ${Object.keys(TEMPLATES).join(', ')}` },
            { status: 400 }
          );
        }

        const w = url.searchParams.get('w') || '1200';
        const h = url.searchParams.get('h') || '630';
        const fps = tmpl.meta.video?.fps || 30;
        const duration = tmpl.meta.video?.duration || 3;
        const totalFrames = Math.floor(fps * duration);

        // Forward all non-reserved params to the render URL
        const propsParams = new URLSearchParams();
        for (const [key, value] of url.searchParams.entries()) {
          if (!['template', 'w', 'h'].includes(key)) {
            propsParams.set(key, value);
          }
        }
        const propsQuery = propsParams.toString();
        const baseRenderUrl = `/render?template=${templateName}&w=${w}&h=${h}${propsQuery ? '&' + propsQuery : ''}`;

        return new Response(`<!DOCTYPE html>
<html><head>
<title>Loopwind Video Preview — ${templateName}</title>
<style>
  * { margin: 0; padding: 0; box-sizing: border-box; }
  body { background: #111; color: #fff; font-family: system-ui; display: flex; flex-direction: column; align-items: center; padding: 20px; }
  #canvas { border: 1px solid #333; border-radius: 8px; overflow: hidden; width: ${w}px; height: ${h}px; position: relative; background: #fff; }
  #canvas img { position: absolute; top: 0; left: 0; width: 100%; height: 100%; display: none; }
  #canvas img.active { display: block; }
  #controls { display: flex; gap: 12px; align-items: center; margin-top: 16px; }
  button { background: #6366f1; color: #fff; border: none; padding: 8px 20px; border-radius: 6px; cursor: pointer; font-size: 14px; }
  button:hover { background: #4f46e5; }
  button:disabled { opacity: 0.5; cursor: not-allowed; }
  #info { color: #888; font-size: 13px; margin-top: 8px; }
  #scrubber { width: 400px; accent-color: #6366f1; }
  .label { color: #aaa; font-size: 13px; }
  #progress-bar { width: 400px; height: 4px; background: #333; border-radius: 2px; margin-top: 8px; }
  #progress-fill { height: 100%; background: #6366f1; border-radius: 2px; width: 0%; transition: width 0.1s; }
</style>
</head><body>
<div id="canvas"></div>
<div id="controls">
  <button id="playBtn" onclick="toggle()" disabled>Loading...</button>
  <input type="range" id="scrubber" min="0" max="${totalFrames - 1}" value="0" oninput="scrub(this.value)" />
  <span class="label" id="frameLabel">0 / ${totalFrames}</span>
</div>
<div id="progress-bar"><div id="progress-fill"></div></div>
<div id="info">${templateName} — ${fps}fps, ${duration}s, ${totalFrames} frames</div>

<script>
const totalFrames = ${totalFrames};
const fps = ${fps};
const baseUrl = '${baseRenderUrl}';
let currentFrame = 0;
let playing = false;
let rafId;

const canvas = document.getElementById('canvas');
const scrubber = document.getElementById('scrubber');
const label = document.getElementById('frameLabel');
const btn = document.getElementById('playBtn');
const progressFill = document.getElementById('progress-fill');

// Create all img elements upfront, set their src, hide them
const imgs = [];
let loadedCount = 0;

function onImgLoaded() {
  loadedCount++;
  progressFill.style.width = (loadedCount / totalFrames * 100) + '%';
  if (loadedCount === totalFrames) {
    btn.disabled = false;
    btn.textContent = '▶ Play';
    showFrame(0);
  }
}

for (let i = 0; i < totalFrames; i++) {
  const img = document.createElement('img');
  const p = i / totalFrames;
  // Encode SVG as data URI via blob URL for zero-flicker display
  const url = baseUrl + '&frame=' + i + '&progress=' + p.toFixed(6);
  img.onload = onImgLoaded;
  img.onerror = onImgLoaded; // count errors too so we don't get stuck
  img.src = url;
  imgs.push(img);
  canvas.appendChild(img);
}

let activeImg = null;

function showFrame(f) {
  if (activeImg) activeImg.classList.remove('active');
  imgs[f].classList.add('active');
  activeImg = imgs[f];
  label.textContent = f + ' / ' + totalFrames;
  scrubber.value = f;
}

let lastTime = 0;
const frameDuration = 1000 / fps;

function animate(timestamp) {
  if (!playing) return;
  if (timestamp - lastTime >= frameDuration) {
    lastTime = timestamp - ((timestamp - lastTime) % frameDuration);
    currentFrame = (currentFrame + 1) % totalFrames;
    showFrame(currentFrame);
  }
  rafId = requestAnimationFrame(animate);
}

function toggle() {
  if (loadedCount < totalFrames) return;
  if (playing) {
    cancelAnimationFrame(rafId);
    playing = false;
    btn.textContent = '▶ Play';
  } else {
    playing = true;
    btn.textContent = '⏸ Pause';
    lastTime = performance.now();
    rafId = requestAnimationFrame(animate);
  }
}

function scrub(val) {
  currentFrame = parseInt(val);
  showFrame(currentFrame);
}
</script>
</body></html>`, { headers: { 'Content-Type': 'text/html' } });
      }

      // ─── Individual SVG routes ───

      if (path === '/test/svg-basic') {
        const svg = await renderToSvg({
          component: BasicTemplate,
          props: { title: 'Hello Worker', description: 'Rendered on Cloudflare' },
          width: 1200, height: 630, fonts,
        });
        return new Response(svg, { headers: { 'Content-Type': 'image/svg+xml' } });
      }

      if (path === '/test/svg-image') {
        const svg = await renderToSvg({
          component: ImageTemplate,
          props: { title: 'With Image', logo: 'https://avatars.githubusercontent.com/u/1?s=80&v=4' },
          width: 1200, height: 630, fonts,
        });
        return new Response(svg, { headers: { 'Content-Type': 'image/svg+xml' } });
      }

      if (path === '/test/svg-qr') {
        const svg = await renderToSvg({
          component: QrTemplate,
          props: { title: 'QR Code', url: 'https://loopwind.dev' },
          width: 1200, height: 630, fonts,
        });
        return new Response(svg, { headers: { 'Content-Type': 'image/svg+xml' } });
      }

      if (path === '/test/svg-template') {
        const svg = await renderToSvg({
          component: EmbedTemplate,
          props: { title: 'Embedded Template' },
          width: 1200, height: 630, fonts,
          templates: {
            badge: { component: Badge, meta: { size: { width: 300, height: 60 } } },
          },
        });
        return new Response(svg, { headers: { 'Content-Type': 'image/svg+xml' } });
      }

      if (path === '/test/svg-config') {
        const svg = await renderToSvg({
          component: CustomConfigTemplate,
          props: { title: 'Indigo Theme' },
          width: 1200, height: 630, fonts,
          config: {
            colors: {
              primary: '#6366f1', 'primary-foreground': '#ffffff',
              background: '#0f172a', foreground: '#f8fafc',
              'muted-foreground': '#94a3b8', card: '#1e293b', border: '#334155',
            },
          },
        });
        return new Response(svg, { headers: { 'Content-Type': 'image/svg+xml' } });
      }

      // ─── Run all tests ───

      if (path === '/test/all') {
        const results: TestResult[] = [];

        results.push(await runTest('svg-basic', () => renderToSvg({
          component: BasicTemplate,
          props: { title: 'Hello Worker', description: 'Rendered on Cloudflare' },
          width: 1200, height: 630, fonts,
        })));

        results.push(await runTest('svg-image', () => renderToSvg({
          component: ImageTemplate,
          props: { title: 'With Image', logo: 'https://avatars.githubusercontent.com/u/1?s=80&v=4' },
          width: 1200, height: 630, fonts,
        })));

        results.push(await runTest('svg-qr', () => renderToSvg({
          component: QrTemplate,
          props: { title: 'QR Code', url: 'https://loopwind.dev' },
          width: 1200, height: 630, fonts,
        })));

        results.push(await runTest('svg-template', () => renderToSvg({
          component: EmbedTemplate,
          props: { title: 'Embedded Template' },
          width: 1200, height: 630, fonts,
          templates: {
            badge: { component: Badge, meta: { size: { width: 300, height: 60 } } },
          },
        })));

        results.push(await runTest('svg-config', () => renderToSvg({
          component: CustomConfigTemplate,
          props: { title: 'Indigo Theme' },
          width: 1200, height: 630, fonts,
          config: {
            colors: {
              primary: '#6366f1', 'primary-foreground': '#ffffff',
              background: '#0f172a', foreground: '#f8fafc',
              'muted-foreground': '#94a3b8', card: '#1e293b', border: '#334155',
            },
          },
        })));

        const passed = results.filter(r => r.passed).length;
        const failed = results.filter(r => !r.passed).length;
        const totalMs = results.reduce((s, r) => s + r.durationMs, 0);

        return Response.json({
          summary: { total: results.length, passed, failed, totalMs },
          results,
        }, { status: failed > 0 ? 500 : 200 });
      }

      // ─── Playground ───

      if (path === '/playground') {
        return new Response(`<!DOCTYPE html>
<html><head>
<title>Loopwind Playground</title>
<style>
  * { margin: 0; padding: 0; box-sizing: border-box; }
  body { background: #0a0a0b; color: #e4e4e7; font-family: system-ui, -apple-system, sans-serif; height: 100vh; display: flex; flex-direction: column; }
  header { display: flex; align-items: center; gap: 12px; padding: 8px 16px; border-bottom: 1px solid #27272a; background: #18181b; }
  header h1 { font-size: 14px; font-weight: 600; }
  header select, header input, header button { font-size: 13px; padding: 4px 8px; background: #27272a; color: #e4e4e7; border: 1px solid #3f3f46; border-radius: 4px; }
  header button { cursor: pointer; background: #6366f1; border-color: #6366f1; color: #fff; font-weight: 600; }
  header button:hover { background: #4f46e5; }
  header button.secondary { background: #27272a; border-color: #3f3f46; color: #e4e4e7; }
  header .spacer { flex: 1; }
  main { flex: 1; display: flex; overflow: hidden; }
  #editor-panel { width: 50%; display: flex; flex-direction: column; border-right: 1px solid #27272a; }
  #preview-panel { width: 50%; display: flex; flex-direction: column; background: #111; }
  .tab-bar { display: flex; border-bottom: 1px solid #27272a; background: #18181b; }
  .tab { padding: 6px 16px; font-size: 12px; cursor: pointer; border-bottom: 2px solid transparent; color: #71717a; }
  .tab.active { color: #e4e4e7; border-bottom-color: #6366f1; }
  textarea { flex: 1; width: 100%; background: #0a0a0b; color: #d4d4d8; border: none; padding: 12px; font-family: 'SF Mono', 'Fira Code', 'Consolas', monospace; font-size: 13px; line-height: 1.6; resize: none; tab-size: 2; }
  textarea:focus { outline: none; }
  #preview-area { flex: 1; display: flex; align-items: center; justify-content: center; overflow: auto; padding: 20px; }
  #preview-area img { max-width: 100%; border-radius: 4px; box-shadow: 0 4px 24px rgba(0,0,0,0.5); }
  #error-bar { padding: 8px 12px; background: #450a0a; color: #fca5a5; font-size: 12px; font-family: monospace; display: none; border-top: 1px solid #7f1d1d; max-height: 80px; overflow: auto; }
  #video-controls { display: none; padding: 8px 16px; border-top: 1px solid #27272a; background: #18181b; gap: 12px; align-items: center; font-size: 12px; }
  #video-controls.visible { display: flex; }
  #video-controls input[type=range] { flex: 1; accent-color: #6366f1; }
  #video-controls button { font-size: 12px; padding: 4px 12px; background: #6366f1; border: none; color: #fff; border-radius: 4px; cursor: pointer; }
  #status-bar { padding: 4px 12px; font-size: 11px; color: #52525b; border-top: 1px solid #27272a; background: #18181b; display: flex; gap: 16px; }
</style>
</head><body>

<header>
  <h1>Loopwind Playground</h1>
  <select id="examples" onchange="loadExample(this.value)">
    <option value="">— Load Example —</option>
    <option value="basic">Basic Image</option>
    <option value="og">OG Image</option>
    <option value="video">Video (entrance)</option>
    <option value="countdown">Video (spinner)</option>
  </select>
  <span class="spacer"></span>
  <label style="font-size:12px;color:#71717a">Size:</label>
  <input id="inp-w" type="number" value="1200" style="width:60px" />
  <span style="color:#52525b">×</span>
  <input id="inp-h" type="number" value="630" style="width:60px" />
  <button class="secondary" onclick="renderNow()">Render</button>
  <button id="play-btn" style="display:none" onclick="togglePlay()">▶ Play</button>
</header>

<main>
  <div id="editor-panel">
    <div class="tab-bar">
      <div class="tab active" data-tab="template" onclick="switchTab('template')">template.tsx</div>
      <div class="tab" data-tab="props" onclick="switchTab('props')">props.json</div>
      <div class="tab" data-tab="meta" onclick="switchTab('meta')">meta</div>
    </div>
    <textarea id="editor-template" spellcheck="false"></textarea>
    <textarea id="editor-props" spellcheck="false" style="display:none">{
  "title": "Hello World",
  "description": "Edit this template"
}</textarea>
    <textarea id="editor-meta" spellcheck="false" style="display:none">{
  "type": "image",
  "size": { "width": 1200, "height": 630 }
}</textarea>
  </div>
  <div id="preview-panel">
    <div id="preview-area"><img id="preview-img" /></div>
    <div id="video-controls">
      <button id="vc-play" onclick="togglePlay()">▶</button>
      <input type="range" id="vc-scrubber" min="0" max="0" value="0" oninput="scrubTo(this.value)" />
      <span id="vc-label">0/0</span>
      <span id="vc-status"></span>
    </div>
    <div id="error-bar"></div>
  </div>
</main>
<div id="status-bar">
  <span id="render-time"></span>
  <span id="svg-size"></span>
</div>

<script src="https://cdn.jsdelivr.net/npm/react@18.2.0/umd/react.production.min.js"></script>
<script type="module">
// ─── Examples ───
const EXAMPLES = {
  basic: {
    template: \`export default function Template({ title, description }) {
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
}\`,
    props: '{ "title": "Hello World", "description": "Built with Loopwind" }',
    meta: '{ "type": "image", "size": { "width": 1200, "height": 630 } }',
  },
  og: {
    template: \`export default function Template({ title, description, author, badge, url, image, qr }) {
  return (
    <div className="w-full h-full flex flex-col bg-background">
      <div className="flex items-center px-16 pt-12 pb-6 gap-6">
        {author && <p className="text-2xl font-bold text-foreground">{author}</p>}
        {badge && (
          <div className="bg-primary text-primary-foreground px-4 py-1 rounded-full text-lg font-bold ml-auto">
            {badge}
          </div>
        )}
      </div>
      <div className="flex-1 flex flex-col justify-center px-16 pb-8">
        <h1 className="text-7xl font-bold text-foreground mb-4">{title || 'Untitled'}</h1>
        {description && <p className="text-3xl text-muted-foreground">{description}</p>}
      </div>
      {url && (
        <div className="flex items-center px-16 pb-12 gap-6">
          <img src={qr(url)} width={80} height={80} />
          <p className="text-xl text-muted-foreground">{url}</p>
        </div>
      )}
    </div>
  );
}\`,
    props: '{ "title": "Loopwind SDK", "description": "Render templates anywhere", "author": "Tommy Vedvik", "badge": "v1.0", "url": "https://loopwind.dev" }',
    meta: '{ "type": "image", "size": { "width": 1200, "height": 630 } }',
  },
  video: {
    template: \`export default function Template({ title, description }) {
  return (
    <div className="w-full h-full flex flex-col justify-center items-center bg-background p-16">
      <div className="bg-card border rounded-xl p-12 flex flex-col max-w-4xl">
        <h1 className="text-7xl font-bold text-foreground mb-4 ease-out enter-fade-in-up/0/500">
          {title}
        </h1>
        {description && (
          <p className="text-3xl text-muted-foreground ease-out enter-fade-in-up/300/500">
            {description}
          </p>
        )}
      </div>
    </div>
  );
}\`,
    props: '{ "title": "Hello World", "description": "Animated entrance" }',
    meta: '{ "type": "video", "size": { "width": 1200, "height": 630 }, "video": { "fps": 60, "duration": 3 } }',
  },
  countdown: {
    template: \`export default function Template({ title, progress }) {
  const pct = Math.round((progress ?? 0) * 100);
  const barWidth = Math.round((progress ?? 0) * 1000);
  return (
    <div className="w-full h-full flex flex-col justify-center items-center bg-background p-16">
      <h1 className="text-6xl font-bold text-foreground mb-8 ease-out enter-fade-in-up/0/500">
        {title || 'Progress'}
      </h1>
      <div className="flex relative w-full h-6 bg-muted rounded-xl">
        <div className="absolute left-0 top-0 h-6 bg-foreground rounded-xl" style={{ width: barWidth }} />
      </div>
      <p className="text-3xl font-bold text-foreground mt-6 ease-out enter-fade-in/200/400">
        {pct}%
      </p>
      <div className="flex items-center justify-center mt-10 w-20 h-20 loop-spin/1000">
        <div className="w-16 h-2 bg-foreground rounded-full" />
      </div>
    </div>
  );
}\`,
    props: '{ "title": "Loading..." }',
    meta: '{ "type": "video", "size": { "width": 1200, "height": 630 }, "video": { "fps": 60, "duration": 3 } }',
  },
};

// ─── Load dependencies from CDN ───
let satoriFn = null;
let sucrase = null;
let fontsData = null;
let twFn = null;
const statusEl = document.getElementById('render-time');

async function initEngine() {
  statusEl.textContent = 'Loading satori...';

  // Load satori + sucrase from esm.sh (bundles all deps)
  const [satoriMod, sucraseMod] = await Promise.all([
    import('https://esm.sh/satori@0.18.3'),
    import('https://esm.sh/sucrase@3.35.0'),
  ]);
  satoriFn = satoriMod.default;
  sucrase = sucraseMod;

  // Load fonts (Inter woff for Satori compatibility)
  statusEl.textContent = 'Loading fonts...';
  const [regular, bold] = await Promise.all([
    fetch('https://cdn.jsdelivr.net/npm/@fontsource/inter@5.0.18/files/inter-latin-400-normal.woff').then(r => r.arrayBuffer()),
    fetch('https://cdn.jsdelivr.net/npm/@fontsource/inter@5.0.18/files/inter-latin-700-normal.woff').then(r => r.arrayBuffer()),
  ]);
  fontsData = [
    { name: 'Inter', data: regular, weight: 400, style: 'normal' },
    { name: 'Inter', data: bold, weight: 700, style: 'normal' },
  ];

  statusEl.textContent = 'Ready — Cmd+Enter to render';
}

// ─── Minimal tw() implementation for browser ───
// The full tw() is in the SDK but too large to inline.
// We use a simplified version + the server /render for accurate output.
// For the playground, we load it from the loopwind package via the SDK.
// Since we can't import it directly, we'll implement a basic subset.

// Actually, the tw() function is already bundled in the worker.
// For client-side, we POST to /render for the final image but use
// client-side satori for instant preview with a basic tw().

const DEFAULT_COLORS = {
  primary: '#18181b', 'primary-foreground': '#fafafa',
  secondary: '#f4f4f5', 'secondary-foreground': '#18181b',
  background: '#ffffff', foreground: '#09090b',
  muted: '#f4f4f5', 'muted-foreground': '#71717a',
  accent: '#f4f4f5', 'accent-foreground': '#18181b',
  destructive: '#ef4444', 'destructive-foreground': '#fafafa',
  border: '#e4e4e7', input: '#e4e4e7', ring: '#18181b',
  card: '#ffffff', 'card-foreground': '#09090b',
  popover: '#ffffff', 'popover-foreground': '#09090b',
};

// Basic Tailwind class → style mapper (subset for playground preview)
function basicTw(classes, _a, _b, animCtx) {
  const style = {};
  if (!classes) return style;

  for (const cls of classes.trim().split(/\\s+/)) {
    // Display
    if (cls === 'flex') { style.display = 'flex'; continue; }
    if (cls === 'hidden') { style.display = 'none'; continue; }

    // Flex direction
    if (cls === 'flex-col') { style.flexDirection = 'column'; continue; }
    if (cls === 'flex-row') { style.flexDirection = 'row'; continue; }
    if (cls === 'flex-1') { style.flex = 1; continue; }

    // Align/justify
    if (cls === 'items-center') { style.alignItems = 'center'; continue; }
    if (cls === 'items-start') { style.alignItems = 'flex-start'; continue; }
    if (cls === 'items-end') { style.alignItems = 'flex-end'; continue; }
    if (cls === 'justify-center') { style.justifyContent = 'center'; continue; }
    if (cls === 'justify-between') { style.justifyContent = 'space-between'; continue; }
    if (cls === 'justify-start') { style.justifyContent = 'flex-start'; continue; }
    if (cls === 'justify-end') { style.justifyContent = 'flex-end'; continue; }

    // Width/height
    if (cls === 'w-full') { style.width = '100%'; continue; }
    if (cls === 'h-full') { style.height = '100%'; continue; }
    const wMatch = cls.match(/^w-(\\d+)$/);
    if (wMatch) { style.width = parseInt(wMatch[1]) * 4; continue; }
    const hMatch = cls.match(/^h-(\\d+)$/);
    if (hMatch) { style.height = parseInt(hMatch[1]) * 4; continue; }

    // Position
    if (cls === 'relative') { style.position = 'relative'; continue; }
    if (cls === 'absolute') { style.position = 'absolute'; continue; }

    // Inset
    if (cls === 'left-0') { style.left = 0; continue; }
    if (cls === 'top-0') { style.top = 0; continue; }
    if (cls === 'right-0') { style.right = 0; continue; }
    if (cls === 'bottom-0') { style.bottom = 0; continue; }

    // Spacing
    const pMatch = cls.match(/^p-(\\d+)$/);
    if (pMatch) { style.padding = parseInt(pMatch[1]) * 4; continue; }
    const pxMatch = cls.match(/^px-(\\d+)$/);
    if (pxMatch) { const v = parseInt(pxMatch[1]) * 4; style.paddingLeft = v; style.paddingRight = v; continue; }
    const pyMatch = cls.match(/^py-(\\d+)$/);
    if (pyMatch) { const v = parseInt(pyMatch[1]) * 4; style.paddingTop = v; style.paddingBottom = v; continue; }
    const ptMatch = cls.match(/^pt-(\\d+)$/);
    if (ptMatch) { style.paddingTop = parseInt(ptMatch[1]) * 4; continue; }
    const pbMatch = cls.match(/^pb-(\\d+)$/);
    if (pbMatch) { style.paddingBottom = parseInt(pbMatch[1]) * 4; continue; }
    const mMatch = cls.match(/^m[tblrxy]?-(\\d+)$/);
    if (mMatch) {
      const v = parseInt(mMatch[1]) * 4;
      if (cls.startsWith('mt-')) style.marginTop = v;
      else if (cls.startsWith('mb-')) style.marginBottom = v;
      else if (cls.startsWith('ml-')) style.marginLeft = v;
      else if (cls.startsWith('mr-')) style.marginRight = v;
      else style.margin = v;
      continue;
    }
    if (cls === 'ml-auto') { style.marginLeft = 'auto'; continue; }
    const gapMatch = cls.match(/^gap-(\\d+)$/);
    if (gapMatch) { style.gap = parseInt(gapMatch[1]) * 4; continue; }

    // Max width
    if (cls === 'max-w-4xl') { style.maxWidth = 896; continue; }

    // Font
    const textMatch = cls.match(/^text-(\\d+)xl$/);
    if (textMatch) {
      const sizes = { 1: 20, 2: 24, 3: 30, 4: 36, 5: 48, 6: 60, 7: 72, 8: 96, 9: 128 };
      style.fontSize = sizes[parseInt(textMatch[1])] || 16;
      continue;
    }
    if (cls === 'text-lg') { style.fontSize = 18; continue; }
    if (cls === 'text-xl') { style.fontSize = 20; continue; }
    if (cls === 'font-bold') { style.fontWeight = 700; continue; }
    if (cls === 'font-semibold') { style.fontWeight = 600; continue; }

    // Border radius
    if (cls === 'rounded-xl') { style.borderRadius = 12; continue; }
    if (cls === 'rounded-2xl') { style.borderRadius = 16; continue; }
    if (cls === 'rounded-full') { style.borderRadius = 9999; continue; }

    // Border
    if (cls === 'border') { style.borderWidth = 1; style.borderColor = DEFAULT_COLORS.border; style.borderStyle = 'solid'; continue; }

    // Colors
    const bgMatch = cls.match(/^bg-(\\S+)$/);
    if (bgMatch && DEFAULT_COLORS[bgMatch[1]]) { style.backgroundColor = DEFAULT_COLORS[bgMatch[1]]; continue; }
    const textColMatch = cls.match(/^text-(\\S+)$/);
    if (textColMatch && DEFAULT_COLORS[textColMatch[1]]) { style.color = DEFAULT_COLORS[textColMatch[1]]; continue; }

    // Animation classes — simplified
    const enterMatch = cls.match(/^(?:ease-\\w+\\s+)?enter-(\\S+?)(?:\\/(\\d+)\\/(\\d+))?$/);
    const loopMatch = cls.match(/^loop-(\\w+)(?:\\/(\\d+))?$/);

    if (animCtx && loopMatch) {
      const [, type, dur] = loopMatch;
      const loopDur = parseInt(dur || '1000');
      const elapsed = (animCtx.progress || 0) * (animCtx.durationMs || 3000);
      const loopProgress = (elapsed % loopDur) / loopDur;
      if (type === 'spin') {
        style.transform = 'rotate(' + (loopProgress * 360) + 'deg)';
      }
      continue;
    }

    if (animCtx && enterMatch) {
      const [, type, startStr, durStr] = enterMatch;
      const startMs = parseInt(startStr || '0');
      const durMs = parseInt(durStr || '500');
      const elapsed = (animCtx.progress || 0) * (animCtx.durationMs || 3000);
      const t = Math.max(0, Math.min(1, (elapsed - startMs) / durMs));
      // Simple ease-out
      const eased = 1 - Math.pow(1 - t, 3);

      if (type === 'fade-in-up') {
        style.opacity = eased;
        style.transform = 'translateY(' + ((1 - eased) * 30) + 'px)';
      } else if (type === 'fade-in') {
        style.opacity = eased;
      }
      continue;
    }
    if (cls.startsWith('ease-')) continue; // skip easing modifiers
  }

  return style;
}

// ─── Transform className → style (like SDK's transformClassNames) ───
function transformClassNames(element, twFn) {
  if (!element || typeof element !== 'object') return element;
  if (Array.isArray(element)) return element.map(c => transformClassNames(c, twFn));
  if (!element.props) return element;

  const { className, style, children, ...rest } = element.props;
  let newStyle = style;
  let changed = false;

  if (typeof className === 'string' && className.trim()) {
    const twStyle = twFn(className);
    newStyle = style ? { ...twStyle, ...style } : twStyle;
    changed = true;
  }

  let newChildren = children;
  if (children) {
    if (Array.isArray(children)) {
      newChildren = children.map(c => transformClassNames(c, twFn));
    } else if (typeof children === 'object' && children.props) {
      newChildren = transformClassNames(children, twFn);
    }
    if (newChildren !== children) changed = true;
  }

  if (!changed && newStyle === style) return element;
  const newProps = { ...rest };
  if (newStyle) newProps.style = newStyle;
  if (newChildren !== undefined) newProps.children = newChildren;
  return React.cloneElement(element, newProps, ...(Array.isArray(newChildren) ? newChildren : newChildren !== undefined ? [newChildren] : []));
}

// ─── State ───
let currentTab = 'template';
const editors = {
  template: document.getElementById('editor-template'),
  props: document.getElementById('editor-props'),
  meta: document.getElementById('editor-meta'),
};
const previewImg = document.getElementById('preview-img');
const errorBar = document.getElementById('error-bar');
const renderTimeEl = document.getElementById('render-time');
const svgSizeEl = document.getElementById('svg-size');
const playBtn = document.getElementById('play-btn');
const videoControls = document.getElementById('video-controls');
const vcPlay = document.getElementById('vc-play');
const vcScrubber = document.getElementById('vc-scrubber');
const vcLabel = document.getElementById('vc-label');
const vcStatus = document.getElementById('vc-status');

let isVideo = false;
let playing = false;
let videoFrames = [];
let videoFrame = 0;
let videoTotalFrames = 0;
let videoFps = 60;
let rafId;
let lastFrameTime = 0;

function switchTab(tab) {
  currentTab = tab;
  document.querySelectorAll('.tab').forEach(t => t.classList.toggle('active', t.dataset.tab === tab));
  Object.entries(editors).forEach(([k, el]) => el.style.display = k === tab ? '' : 'none');
}

function loadExample(name) {
  const ex = EXAMPLES[name];
  if (!ex) return;
  editors.template.value = ex.template;
  editors.props.value = ex.props;
  editors.meta.value = ex.meta;
  document.getElementById('examples').value = '';
  checkMeta();
  renderNow();
}

function checkMeta() {
  try {
    const meta = JSON.parse(editors.meta.value);
    isVideo = meta.type === 'video';
    playBtn.style.display = isVideo ? '' : 'none';
    videoControls.classList.toggle('visible', isVideo);
    if (isVideo && meta.video) {
      videoFps = meta.video.fps || 60;
      videoTotalFrames = Math.floor(videoFps * (meta.video.duration || 3));
      vcScrubber.max = videoTotalFrames - 1;
    }
  } catch {}
}

// ─── Transpile + execute template ───
function compileTemplate(code) {
  // Replace export default
  code = code.replace(/export\\s+default\\s+function\\s+(\\w+)/g, 'function $1');
  const fnMatch = code.match(/function\\s+(\\w+)\\s*\\(/);
  if (fnMatch) code += '\\nexports.default = ' + fnMatch[1] + ';';

  const transpiled = sucrase.transform(code, {
    transforms: ['jsx', 'typescript'],
    jsxRuntime: 'classic',
    jsxPragma: 'React.createElement',
    jsxFragmentPragma: 'React.Fragment',
    production: true,
  });

  const exports = {};
  const fn = new Function('React', 'exports', transpiled.code);
  fn(React, exports);
  return exports.default;
}

// ─── Render a single frame client-side ───
async function renderSvg(component, props, meta, frame, progress) {
  const w = meta.size?.width || 1200;
  const h = meta.size?.height || 630;
  const fps = meta.video?.fps || 60;
  const duration = meta.video?.duration || 0;
  const totalFrames = duration > 0 ? Math.floor(fps * duration) : undefined;
  const durationMs = duration > 0 ? duration * 1000 : undefined;
  const animCtx = { progress: progress || 0, frame: frame || 0, totalFrames, durationMs };

  const mainTw = (classes) => basicTw(classes, null, null, animCtx);

  const fullProps = {
    ...props,
    frame: frame || 0,
    progress: progress || 0,
    tw: mainTw,
    qr: () => 'data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNk+M9QDwADhgGAWjR9awAAAABJRU5ErkJggg==',
    image: () => 'data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNk+M9QDwADhgGAWjR9awAAAABJRU5ErkJggg==',
  };

  const element = component(fullProps);
  const finalElement = transformClassNames(element, mainTw);

  // Monkey-patch toFixed during render to increase matrix precision
  // Satori uses toFixed(2) for matrix() transforms, causing animation jumps
  const origToFixed = Number.prototype.toFixed;
  Number.prototype.toFixed = function(digits) {
    if (digits === 2) return origToFixed.call(this, 6);
    return origToFixed.call(this, digits);
  };

  try {
    return await satoriFn(finalElement, {
      width: w,
      height: h,
      fonts: fontsData,
      embedFont: true,
      pointScaleFactor: 0,
    });
  } finally {
    Number.prototype.toFixed = origToFixed;
  }
}

// ─── Live preview state ───
let currentComponent = null;
let currentProps = {};
let currentMeta = {};
let debounceTimer = null;

// Re-render current frame on any editor change (debounced)
function onEditorChange() {
  clearTimeout(debounceTimer);
  debounceTimer = setTimeout(() => liveUpdate(), 200);
}

async function liveUpdate() {
  if (!satoriFn) return;
  errorBar.style.display = 'none';

  try {
    currentMeta = JSON.parse(editors.meta.value);
    currentProps = JSON.parse(editors.props.value);
    currentComponent = compileTemplate(editors.template.value);
    checkMeta();

    // Render at current video frame position, or frame 0 for images
    const f = isVideo ? videoFrame : 0;
    const p = isVideo && videoTotalFrames ? f / videoTotalFrames : 0;

    const start = performance.now();
    const svg = await renderSvg(currentComponent, currentProps, currentMeta, f, p);
    const elapsed = performance.now() - start;

    const blob = new Blob([svg], { type: 'image/svg+xml' });
    previewImg.src = URL.createObjectURL(blob);
    renderTimeEl.textContent = Math.round(elapsed) + 'ms';
    svgSizeEl.textContent = (blob.size / 1024).toFixed(1) + ' KB';
  } catch (e) {
    errorBar.textContent = e.message;
    errorBar.style.display = 'block';
  }
}

// Alias for button
async function renderNow() { await liveUpdate(); }

// ─── Video playback ───
async function togglePlay() {
  if (playing) { stopPlay(); return; }
  if (!satoriFn) return;
  errorBar.style.display = 'none';

  try {
    currentMeta = JSON.parse(editors.meta.value);
    currentProps = JSON.parse(editors.props.value);
    currentComponent = compileTemplate(editors.template.value);
    checkMeta();
  } catch (e) {
    errorBar.textContent = e.message;
    errorBar.style.display = 'block';
    return;
  }

  playing = true;
  vcPlay.textContent = '⏸';
  playBtn.textContent = '⏸ Stop';

  // Render on the fly using rAF — no pre-rendering needed
  videoFrame = 0;
  lastFrameTime = performance.now();
  rafId = requestAnimationFrame(playLoop);
}

let renderingFrame = false;

async function playLoop(ts) {
  if (!playing) return;

  const frameDur = 1000 / videoFps;
  if (ts - lastFrameTime >= frameDur && !renderingFrame) {
    lastFrameTime = ts - ((ts - lastFrameTime) % frameDur);
    videoFrame = (videoFrame + 1) % videoTotalFrames;

    renderingFrame = true;
    try {
      const p = videoFrame / videoTotalFrames;
      const svg = await renderSvg(currentComponent, currentProps, currentMeta, videoFrame, p);
      const blob = new Blob([svg], { type: 'image/svg+xml' });
      previewImg.src = URL.createObjectURL(blob);
      vcScrubber.value = videoFrame;
      vcLabel.textContent = videoFrame + '/' + videoTotalFrames;
    } catch {}
    renderingFrame = false;
  }

  if (playing) rafId = requestAnimationFrame(playLoop);
}

async function scrubTo(val) {
  videoFrame = parseInt(val);
  if (!currentComponent) return;
  try {
    const p = videoFrame / videoTotalFrames;
    const svg = await renderSvg(currentComponent, currentProps, currentMeta, videoFrame, p);
    const blob = new Blob([svg], { type: 'image/svg+xml' });
    previewImg.src = URL.createObjectURL(blob);
    vcLabel.textContent = videoFrame + '/' + videoTotalFrames;
  } catch {}
}

function stopPlay() {
  playing = false;
  cancelAnimationFrame(rafId);
  vcPlay.textContent = '▶';
  playBtn.textContent = '▶ Play';
}

// ─── Expose to window for onclick handlers ───
window.switchTab = switchTab;
window.loadExample = loadExample;
window.renderNow = renderNow;
window.togglePlay = togglePlay;
window.scrubTo = scrubTo;

// ─── Live editing — re-render on every change ───
editors.template.addEventListener('input', onEditorChange);
editors.props.addEventListener('input', onEditorChange);
editors.meta.addEventListener('input', onEditorChange);

// ─── Keyboard shortcut ───
document.addEventListener('keydown', e => {
  if ((e.metaKey || e.ctrlKey) && e.key === 'Enter') {
    e.preventDefault();
    renderNow();
  }
});

// ─── Init ───
initEngine().then(() => {
  loadExample('basic');
});
</script>
</body></html>`, { headers: { 'Content-Type': 'text/html' } });
      }

      // No server-side render API needed — playground runs entirely client-side

      return new Response('Not found', { status: 404 });
    } catch (e: any) {
      return Response.json({ error: e.message, stack: e.stack }, { status: 500 });
    }
  },
};
