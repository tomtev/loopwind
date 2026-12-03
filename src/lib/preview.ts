/**
 * Previewing by rendering: one still from a video (--at) and a contact sheet of evenly spaced
 * frames (--sheet). Both write a PNG, so people and AI agents can check a video without playing it.
 */
import React from 'react';
import fs from 'fs/promises';
import path from 'path';
import { fileURLToPath } from 'url';
import { renderToRaster } from './renderer.js';
import { renderElement } from './takumi.js';
import { loadTemplateMeta } from './utils.js';
import type { TemplateProps } from '../types/template.js';

/** Parse a time: "1.2s", "1200ms", "1200" (ms), or "50%" of the duration → ms */
export function parseAt(value: string, durationMs: number): number {
  const v = String(value).trim();
  let ms: number;
  if (v.endsWith('%')) ms = (parseFloat(v) / 100) * durationMs;
  else if (v.endsWith('ms')) ms = parseFloat(v);
  else if (v.endsWith('s')) ms = parseFloat(v) * 1000;
  else ms = parseFloat(v);
  if (!Number.isFinite(ms)) throw new Error(`Invalid time "${value}". Use 1.2s, 1200ms or 50%.`);
  return Math.min(Math.max(0, ms), durationMs);
}

async function videoInfo(templateName: string) {
  const meta = await loadTemplateMeta(templateName);
  if (meta.type !== 'video' || !meta.video) throw new Error(`"${templateName}" is not a video template: --at and --sheet need a video`);
  const { fps, duration } = meta.video;
  const totalFrames = Math.floor(fps * duration);
  return { fps, totalFrames, durationMs: duration * 1000, width: meta.size.width, height: meta.size.height };
}

/** Frame index for a time, clamped to the video */
const frameAt = (ms: number, fps: number, totalFrames: number) => Math.min(totalFrames - 1, Math.max(0, Math.round((ms / 1000) * fps)));

const renderFramePng = (templateName: string, props: TemplateProps, frame: number, totalFrames: number, scale: number, sharedCache?: any) =>
  renderToRaster(templateName, { ...props, frame, progress: totalFrames > 1 ? frame / (totalFrames - 1) : 0 }, { format: 'png', scale, sharedCache });

/** Render the frame at a time to a PNG. Returns the frame index and its time. */
export async function renderStill(templateName: string, props: TemplateProps, at: string, outputPath: string, options: { scale?: number } = {}) {
  const v = await videoInfo(templateName);
  const frame = frameAt(parseAt(at, v.durationMs), v.fps, v.totalFrames);
  const png = await renderFramePng(templateName, props, frame, v.totalFrames, options.scale ?? 1);
  await fs.mkdir(path.dirname(path.resolve(outputPath)), { recursive: true });
  await fs.writeFile(outputPath, png);
  return { frame, ms: Math.round((frame / v.fps) * 1000) };
}

let labelFonts: { name: string; data: Buffer; weight: number; style: 'normal' }[] | null = null;
async function sheetFonts() {
  if (labelFonts) return labelFonts;
  const dir = path.join(path.dirname(fileURLToPath(import.meta.url)), '..', 'assets', 'fonts');
  labelFonts = [
    { name: 'Inter', data: await fs.readFile(path.join(dir, 'Inter-Regular.woff')), weight: 400, style: 'normal' },
    { name: 'Inter', data: await fs.readFile(path.join(dir, 'Inter-Bold.woff')), weight: 700, style: 'normal' },
  ];
  return labelFonts;
}

/**
 * Render `count` evenly spaced frames (first to last) into one PNG grid, each labelled with its
 * time and frame number. Fits about 1800px wide.
 */
export async function renderSheet(templateName: string, props: TemplateProps, count: number, outputPath: string) {
  const v = await videoInfo(templateName);
  const n = Math.max(2, Math.min(48, Math.round(count) || 12));
  const frames = Array.from({ length: n }, (_, i) => Math.round((i / (n - 1)) * (v.totalFrames - 1)));

  // Columns: aim for a sheet about 16:10 overall
  const aspect = v.width / v.height;
  let cols = 1;
  let best = Infinity;
  for (let c = 1; c <= n; c++) {
    const rows = Math.ceil(n / c);
    const score = Math.abs(Math.log(((c * aspect) / rows) / 1.6));
    if (score < best) { best = score; cols = c; }
  }
  const rows = Math.ceil(n / cols);
  const GAP = 12, PAD = 16, LABEL = 22;
  const thumbW = Math.min(v.width, Math.floor((1800 - PAD * 2 - GAP * (cols - 1)) / cols));
  const thumbH = Math.round(thumbW / aspect);
  const scale = Math.min(1, (thumbW * 1.5) / v.width); // render a bit above thumbnail size, then let the sheet scale down

  const sharedCache = { qr: new Map<string, string>(), image: new Map<string, string>() };
  const pngs = await Promise.all(frames.map((f) => renderFramePng(templateName, props, f, v.totalFrames, scale, sharedCache)));

  const h = React.createElement;
  const sheetW = PAD * 2 + cols * thumbW + (cols - 1) * GAP;
  const sheetH = PAD * 2 + rows * (thumbH + LABEL) + (rows - 1) * GAP;
  const cells = frames.map((f, i) =>
    h('div', { key: i, style: { display: 'flex', flexDirection: 'column', width: thumbW } },
      h('img', { src: `data:image/png;base64,${pngs[i].toString('base64')}`, width: thumbW, height: thumbH, style: { width: thumbW, height: thumbH, borderRadius: 4 } }),
      h('div', { style: { display: 'flex', height: LABEL, alignItems: 'flex-end', gap: 8, fontSize: 13, color: '#e5e5e5', fontFamily: 'Inter' } },
        h('span', { style: { fontWeight: 700 } }, `${((f / v.fps)).toFixed(2)}s`),
        h('span', { style: { color: '#8a8a8a' } }, `frame ${f}`))));
  const sheet = h('div', { style: { display: 'flex', flexWrap: 'wrap', gap: GAP, padding: PAD, width: sheetW, height: sheetH, backgroundColor: '#141414' } }, cells);

  const png = await renderElement(sheet, await sheetFonts(), { width: sheetW, height: sheetH, format: 'png', scale: 1 });
  await fs.mkdir(path.dirname(path.resolve(outputPath)), { recursive: true });
  await fs.writeFile(outputPath, png);
  return { frames, fps: v.fps, cols, rows };
}
