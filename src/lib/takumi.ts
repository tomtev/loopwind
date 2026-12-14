/**
 * Render engine (Takumi): React element → PNG / JPEG / WebP / SVG / raw RGBA in one native call
 * (Rust). Video frames come out as raw pixels and go straight to the encoder.
 *
 * Element defaults (takumi-presets.ts): every element is a relatively positioned flex container with
 * border-box sizing, and headings, paragraphs and pre get margins.
 */
import React from 'react';
import { Renderer } from '@takumi-rs/core';
import { render as takumiRender, renderSvg as takumiRenderSvg } from 'takumi-js';
import { fromJsx } from 'takumi-js/helpers/jsx';
import { createHash } from 'crypto';
import { MORPH_KEY, morphNameOf, type MorphBox } from './scenes.js';

import { ELEMENT_DEFAULTS } from './takumi-presets.js';

export { ELEMENT_DEFAULTS };

const JSX_OPTIONS = { defaultStyles: ELEMENT_DEFAULTS as any };

// When a template asks for a font family that isn't loaded (e.g. "Courier New"), the loaded fonts
// are used; Takumi would warn about it on every frame, so those warnings are dropped.
const warn = console.warn.bind(console);
console.warn = (...args: unknown[]) => {
  if (typeof args[0] === 'string' && args[0].startsWith('takumi: No font provides the family')) return;
  warn(...args);
};

export interface FontDef {
  name: string;
  data: Buffer | Uint8Array | ArrayBuffer;
  weight?: number;
  style?: string;
}

/** One renderer per font set: fonts are registered once and glyphs stay cached across frames */
const renderers = new Map<string, Promise<Renderer>>();

function fontKey(fonts: FontDef[]): string {
  return fonts.map((f) => `${f.name}|${f.weight ?? 400}|${f.style ?? 'normal'}|${(f.data as any).byteLength ?? 0}`).join(';');
}

/** Font signature: fit() results are cached per font set */
export function fontSignature(fonts: FontDef[]): string {
  return fontKey(fonts);
}

export function getRenderer(fonts: FontDef[]): Promise<Renderer> {
  const key = fontKey(fonts);
  let r = renderers.get(key);
  if (!r) {
    r = (async () => {
      const renderer = new Renderer();
      for (const f of fonts) {
        const data = f.data instanceof ArrayBuffer ? new Uint8Array(f.data) : new Uint8Array(f.data.buffer, f.data.byteOffset, f.data.byteLength);
        await renderer.registerFont({ name: f.name, data, weight: f.weight ?? 400, style: (f.style ?? 'normal') as any } as any);
      }
      return renderer;
    })();
    renderers.set(key, r);
  }
  return r;
}

export type RasterFormat = 'png' | 'jpeg' | 'webp' | 'raw';

export interface TakumiRenderOptions {
  width: number;
  height: number;
  format: RasterFormat;
  /** Pixel density: output is width*scale × height*scale */
  scale?: number;
  /** JPEG / lossy WebP quality 0-100 */
  quality?: number;
  debug?: boolean;
}

/** Render a React element to an image buffer (or raw RGBA pixels with format 'raw') */
export async function renderElement(element: React.ReactNode, fonts: FontDef[], options: TakumiRenderOptions): Promise<Buffer> {
  return (await prepareElement(element, fonts, options)).render();
}

/** A frame ready to rasterize, and a key that is the same for frames that would draw the same pixels */
export interface PreparedElement {
  key: string;
  render(): Promise<Buffer>;
}

/**
 * Prepare a raster render without drawing it. Video frames with the same key (a hold, the end of
 * a count) are drawn once: a quarter of gallery frames repeat the one before.
 */
export async function prepareElement(element: React.ReactNode, fonts: FontDef[], options: TakumiRenderOptions): Promise<PreparedElement> {
  const renderer = await getRenderer(fonts);
  const images = new Map<string, ImageSource>();
  const tree = withTextDefaults(smoothTransforms(element, images));
  const key = JSON.stringify(tree, treeKeyPart);
  return { key, render: () => rasterize(tree, renderer, images, options) };
}

/** JSON of an element tree: type and props only (React's internal fields differ between equal elements) */
function treeKeyPart(this: any, k: string, v: any): any {
  if (v && typeof v === 'object' && v.$$typeof) return [typeof v.type === 'string' ? v.type : String(v.type?.name ?? v.type), v.props];
  if (typeof v === 'function') return `ƒ${v.name}`;
  return v;
}

async function rasterize(tree: any, renderer: Renderer, images: Map<string, ImageSource>, options: TakumiRenderOptions): Promise<Buffer> {
  const scale = options.scale ?? 1;
  const out = await takumiRender(tree, {
    renderer,
    // devicePixelRatio scales the content; the canvas is given in output pixels
    width: Math.round(options.width * scale),
    height: Math.round(options.height * scale),
    format: options.format,
    ...(scale !== 1 ? { devicePixelRatio: scale } : {}),
    ...(options.quality !== undefined && options.format !== 'png' && options.format !== 'raw' ? { quality: options.quality } : {}),
    ...(options.debug ? { drawDebugBorder: true } : {}),
    jsx: JSX_OPTIONS,
    images: { throwOnError: false, sources: [...images.values()] },
  } as any);
  return Buffer.from(out as any);
}

// ── Image bytes by key ──────────────────────────────────────────────────────
// image(), qr() and video() hand templates data URIs. Takumi decodes a data URI on every render,
// so a photo was decoded again on every frame (a 2400px JPEG made frames ~4× the CPU). Raster data
// URIs go to Takumi as bytes under a key from their content instead: Takumi keeps the decoded
// image in its own cache (LRU, 128 MiB) and later frames skip the decode. Raster output only: SVG
// output keeps the data URIs inline.

interface ImageSource { src: string; data: Uint8Array }

const KEYED_MIN = 512; // shorter data URIs (the 1×1 placeholder) aren't worth a lookup
const RASTER_DATA_URI = /^data:image\/(png|jpe?g|webp|gif|avif|bmp);base64,/i;
const keyed = new Map<string, ImageSource>();
let keyedBytes = 0;

function keyedImage(uri: string, used: Map<string, ImageSource>): string | undefined {
  if (uri.length < KEYED_MIN || !RASTER_DATA_URI.test(uri)) return undefined;
  let entry = keyed.get(uri);
  if (!entry) {
    const data = Buffer.from(uri.slice(uri.indexOf(',') + 1), 'base64');
    entry = { src: `loopwind-image:${createHash('sha1').update(data).digest('hex')}`, data };
    // Bytes stay here while the data URIs are in use; a long-lived process (the cloud renderer)
    // starts over past 256 MB. The key is the content hash, so Takumi's cache never goes stale.
    if (keyedBytes + data.byteLength > 256 * 1024 * 1024) { keyed.clear(); keyedBytes = 0; }
    keyed.set(uri, entry);
    keyedBytes += data.byteLength;
  }
  used.set(entry.src, entry);
  return entry.src;
}

/** Style values with url(data:…) images (backgroundImage, maskImage…) get keys in place of the data */
function keyStyleImages(style: any, used: Map<string, ImageSource>): any {
  if (!style || typeof style !== 'object') return style;
  let out = style;
  for (const k in style) {
    const v = style[k];
    if (typeof v !== 'string' || v.length < KEYED_MIN || !v.includes('url(')) continue;
    const next = v.replace(/url\(\s*(['"]?)(data:[^'")\s]+)\1\s*\)/g, (m, q, uri) => {
      const key = keyedImage(uri, used);
      return key ? `url(${q}${key}${q})` : m;
    });
    if (next !== v) {
      if (out === style) out = { ...style };
      out[k] = next;
    }
  }
  return out;
}

/** Render a React element to an SVG document */
export async function renderElementSvg(element: React.ReactNode, fonts: FontDef[], options: { width: number; height: number }): Promise<string> {
  const renderer = await getRenderer(fonts);
  return takumiRenderSvg(withTextDefaults(smoothTransforms(element)) as any, {
    renderer,
    width: options.width,
    height: options.height,
    jsx: JSX_OPTIONS,
    images: { throwOnError: false },
  } as any);
}

// ── Sub-pixel text ──────────────────────────────────────────────────────────
// Takumi draws text that is only translated or scaled snapped to whole pixels, so text that moves
// slowly (the last part of every ease-out) steps a pixel at a time instead of gliding. Any rotation
// takes its smooth path, so transformed elements get a rotation far too small to see
// (0.0001deg is 0.002px across 1000px).

const SMOOTH = ' rotate(0.0001deg)';

// ── 3D transforms ───────────────────────────────────────────────────────────
// Takumi draws in 2D and ignores a transform with 3D functions in it. They're flattened to what they
// look like head-on: rotateY(a) is scaleX(cos a), rotateX(a) is scaleY(cos a), rotateZ is rotate, and
// perspective and the Z parts are dropped. A flip still reads as a flip, without the foreshortening.

const toDeg = (v: string) => {
  const n = parseFloat(v);
  if (/rad$/.test(v)) return (n * 180) / Math.PI;
  if (/turn$/.test(v)) return n * 360;
  if (/grad$/.test(v)) return n * 0.9;
  return n;
};
const cosOf = (v: string) => {
  const c = Math.cos((toDeg(v.trim()) * Math.PI) / 180);
  return Math.abs(c) < 1e-6 ? 0 : Number(c.toFixed(6));
};

export function flatten3d(t: string): string {
  if (!/perspective|rotate[XYZ]|rotate3d|translate(Z|3d)|scale(Z|3d)|matrix3d/.test(t)) return t;
  return t
    .replace(/perspective\([^)]*\)/g, '')
    .replace(/rotateY\(([^)]*)\)/g, (_, a) => `scaleX(${cosOf(a)})`)
    .replace(/rotateX\(([^)]*)\)/g, (_, a) => `scaleY(${cosOf(a)})`)
    .replace(/rotateZ\(([^)]*)\)/g, 'rotate($1)')
    .replace(/rotate3d\([^)]*\)/g, '')
    .replace(/translateZ\([^)]*\)/g, '')
    .replace(/translate3d\(([^,]*),([^,]*),[^)]*\)/g, 'translate($1,$2)')
    .replace(/scaleZ\([^)]*\)/g, '')
    .replace(/scale3d\(([^,]*),([^,]*),[^)]*\)/g, 'scale($1,$2)')
    .replace(/matrix3d\([^)]*\)/g, '')
    .replace(/\s+/g, ' ')
    .trim() || 'none';
}

// ── Spaces between inline runs ──────────────────────────────────────────────
// Every element is a flex container, so in `Use code <b>X</b> at checkout` each text run is its own
// flex item and loses the spaces at its edges ("Use codeXat checkout"). When text with a space at an
// edge sits beside an element, the parent gets white-space: pre-wrap (unless it set white-space),
// which keeps those spaces; wrapping still works. A nowrap parent gets pre: same spaces, still one line.

function keepInlineSpaces(style: any, children: any): any {
  const ws = style && typeof style === 'object' ? style.whiteSpace : undefined;
  // nowrap (fit() sets it on one-line text) becomes pre, which also doesn't wrap but keeps the spaces
  if (!Array.isArray(children) || (ws !== undefined && ws !== 'nowrap')) return undefined;
  const list = children.flat(Infinity).filter((c: any) => c !== null && c !== undefined && c !== false && c !== true && c !== '');
  const isText = (c: any) => typeof c === 'string' || typeof c === 'number';
  let needs = false;
  for (let i = 0; i < list.length && !needs; i++) {
    const c = list[i];
    if (typeof c !== 'string') continue;
    const prevEl = i > 0 && !isText(list[i - 1]);
    const nextEl = i < list.length - 1 && !isText(list[i + 1]);
    if ((prevEl && /^\s/.test(c)) || (nextEl && /\s$/.test(c))) needs = true;
  }
  return needs ? { ...(style && typeof style === 'object' ? style : {}), whiteSpace: ws === 'nowrap' ? 'pre' : 'pre-wrap' } : undefined;
}

/**
 * The generic "monospace" family is a keyword Takumi resolves on its own, not a font name, so it never
 * reaches the bundled Geist Mono: put Geist Mono in front of it. A monospace font the project loads
 * itself still wins when it's named first.
 */
export function withMonoFont<T>(style: T): T {
  const ff = style && typeof style === 'object' ? (style as any).fontFamily : undefined;
  if (typeof ff !== 'string' || !/\b(ui-)?monospace\b/i.test(ff) || /Geist Mono/i.test(ff)) return style;
  return { ...(style as any), fontFamily: ff.replace(/\b(ui-)?monospace\b/i, 'Geist Mono, monospace') };
}

/**
 * Text defaults on the root element (inherited by everything inside): Inter's contextual alternates
 * are off, because they turn "2x9" into "2×9" and "=>" into an arrow in prices, codes and code.
 * A template can turn them back on with its own fontFeatureSettings.
 */
export function withTextDefaults(node: any): any {
  if (!React.isValidElement(node)) return node;
  const el = node as React.ReactElement<any>;
  const style = el.props?.style && typeof el.props.style === 'object' ? el.props.style : {};
  if (style.fontFeatureSettings !== undefined) return el;
  return React.cloneElement(el, { style: { ...style, fontFeatureSettings: '"calt" 0' } });
}

// ── Text alignment ──────────────────────────────────────────────────────────
// Text in a flex row is an item as wide as its text, so text-align has nothing to align it in when
// the text is one line (wrapped text fills the width, and its lines do align). For an element that
// holds only text, text-align center / right also sets justify-content (unless it sets its own).

const isTextChild = (c: any) => typeof c === 'string' || typeof c === 'number';

function alignText(style: any, children: any): any {
  if (!style || typeof style !== 'object' || style.justifyContent !== undefined) return undefined;
  const align = style.textAlign;
  const justify = align === 'center' ? 'center' : align === 'right' || align === 'end' ? 'flex-end' : undefined;
  if (!justify) return undefined;
  if (style.display && style.display !== 'flex') return undefined;
  if (style.flexDirection && style.flexDirection !== 'row') return undefined;
  const list = (Array.isArray(children) ? children.flat(Infinity) : [children]).filter((c: any) => c !== null && c !== undefined && c !== false && c !== true && c !== '');
  if (list.length === 0 || !list.every(isTextChild)) return undefined;
  return { ...style, justifyContent: justify };
}

// A child that holds only text, with a space at its edge, beside other elements: `<span>kiln-labs / </span><b>repo</b>`.
// Its text is its own flex item and loses that space, so the child gets white-space: pre (pre-wrap if it wraps).

function keepChildEdgeSpaces(children: any): any {
  if (!Array.isArray(children)) return children;
  const flat = children.flat(Infinity).filter((c: any) => c !== null && c !== undefined && c !== false && c !== true && c !== '');
  if (flat.length < 2) return children;
  let changed = false;
  const fix = (c: any): any => {
    if (Array.isArray(c)) return c.map(fix);
    if (!React.isValidElement(c) || typeof c.type !== 'string') return c;
    const p: any = c.props ?? {};
    const text = Array.isArray(p.children) ? p.children.flat(Infinity) : [p.children];
    if (!text.length || !text.every(isTextChild)) return c;
    const str = text.join('');
    if (!/^\s|\s$/.test(str) || !str.trim()) return c;
    const st = p.style && typeof p.style === 'object' ? p.style : {};
    if (st.whiteSpace !== undefined && st.whiteSpace !== 'nowrap') return c;
    changed = true;
    return React.cloneElement(c as React.ReactElement<any>, { style: { ...st, whiteSpace: st.whiteSpace === 'nowrap' ? 'pre' : 'pre-wrap' } });
  };
  const out = children.map(fix);
  return changed ? out : children;
}

// Float maths leaves values like -1.7e-14 for a height that is really 0; Takumi warns about negative
// sizes, so values that small are rounded to 0.
function roundTiny<T>(style: T): T {
  if (!style || typeof style !== 'object') return style;
  let out: any = style;
  for (const k in style as any) {
    const v = (style as any)[k];
    if (typeof v === 'number' && v !== 0 && Math.abs(v) < 1e-6) {
      if (out === style) out = { ...(style as any) };
      out[k] = 0;
    }
  }
  return out;
}

/** `images` (raster renders): data URIs become keys, and their bytes are collected there (see keyedImage) */
function smoothTransforms(node: any, images?: Map<string, ImageSource>): any {
  if (node === null || node === undefined || typeof node === 'boolean' || typeof node === 'string' || typeof node === 'number') return node;
  if (Array.isArray(node)) return node.map((n) => smoothTransforms(n, images));
  if (!React.isValidElement(node)) return node;
  const el = node as React.ReactElement<any>;
  if (typeof el.type === 'function') {
    const Comp = el.type as any;
    if (Comp.prototype?.isReactComponent) return el;
    return smoothTransforms(Comp(el.props), images);
  }
  const props = el.props ?? {};
  const children = props.children === undefined ? undefined : smoothTransforms(props.children, images);
  const style0 = withMonoFont(roundTiny(props.style));
  const style = images ? keyStyleImages(style0, images) : style0;
  const src = images && typeof props.src === 'string' ? keyedImage(props.src, images) : undefined;
  const t0 = style && typeof style === 'object' ? style.transform : undefined;
  const t = typeof t0 === 'string' ? flatten3d(t0) : t0;
  const extra: Record<string, any> = typeof t === 'string' && t !== 'none' && !/rotate|skew|matrix/.test(t)
    ? { style: { ...style, transform: t + SMOOTH } }
    : t !== t0 ? { style: { ...style, transform: t } } : {};
  if (style !== props.style && !extra.style) extra.style = style;
  const spaced = keepInlineSpaces(extra.style ?? style, children);
  if (spaced) extra.style = spaced;
  const aligned = alignText(extra.style ?? style, children);
  if (aligned) extra.style = aligned;
  if (src) extra.src = src;
  const kids = keepChildEdgeSpaces(children);
  if (kids !== children) return React.cloneElement(el, { ...extra, children: kids });
  // children go in as a prop: as extra arguments React would check every list for keys and warn
  return React.cloneElement(el, children === undefined ? extra : { ...extra, children });
}

// ── Morph measurement ────────────────────────────────────────────────────────
// Scenes mark morphing elements with a Symbol style key, which the JSX conversion drops. Before
// measuring, those elements get an id and lose their transforms (see tagMorphs); the converted node
// tree and the measured tree have the same shape, so walking both finds each id's box.

const MORPH_ID = '__loopwind_morph:';

function tagMorphs(node: any): any {
  if (node === null || node === undefined || typeof node === 'boolean' || typeof node === 'string' || typeof node === 'number') return node;
  if (Array.isArray(node)) return node.map(tagMorphs);
  if (!React.isValidElement(node)) return node;
  const el = node as React.ReactElement<any>;
  if (typeof el.type === 'function') {
    const Comp = el.type as any;
    if (Comp.prototype?.isReactComponent) return el;
    return tagMorphs(Comp(el.props));
  }
  const props = el.props ?? {};
  const style = props.style;
  const name = morphNameOf(style);
  const children = props.children === undefined ? undefined : tagMorphs(props.children);
  const extra: Record<string, unknown> = name ? { id: MORPH_ID + name } : {};
  // Same text layout as the render (see keepInlineSpaces), so morph boxes match what is drawn
  const spaced = keepInlineSpaces(style, children);
  if (spaced) { extra.style = spaced; if (name) (extra.style as any)[MORPH_KEY] = name; }
  // Morph boxes are layout boxes: Takumi's measure includes CSS transforms (a skewed title would
  // measure 20px off and jump when the morph hands over), so measure with transforms removed.
  // Transforms never affect layout, so nothing else moves.
  if (style && typeof style === 'object' && (style.transform || style.rotate || style.scale || style.translate)) {
    extra.style = { ...((extra.style as any) ?? style), transform: 'none', rotate: undefined, scale: undefined, translate: undefined };
    if (name) (extra.style as any)[MORPH_KEY] = name;
  }
  // children go in as a prop: as extra arguments React would check every list for keys and warn
  return React.cloneElement(el, children === undefined ? extra : { ...extra, children });
}

interface MeasuredLike {
  width: number;
  height: number;
  transform: number[];
  children: MeasuredLike[];
}

/** Layout boxes of the morph-named elements inside `element`, in px from the canvas top-left */
export async function measureMorphs(element: React.ReactNode, fonts: FontDef[], width: number, height: number): Promise<Map<string, MorphBox>> {
  const renderer = await getRenderer(fonts);
  const { node } = await fromJsx(withTextDefaults(tagMorphs(element)), JSX_OPTIONS);
  const measured = (await renderer.measure(node as any, { width, height })) as unknown as MeasuredLike;
  const boxes = new Map<string, MorphBox>();
  const walk = (n: any, m: MeasuredLike | undefined) => {
    if (!n || !m) return;
    const id: string | undefined = n.id;
    if (id && id.startsWith(MORPH_ID)) {
      const name = id.slice(MORPH_ID.length);
      if (!boxes.has(name)) boxes.set(name, { left: m.transform[4], top: m.transform[5], width: m.width, height: m.height });
    }
    const kids: any[] = n.children ?? [];
    kids.forEach((k, i) => walk(k, m.children[i]));
  };
  walk(node, measured);
  return boxes;
}
