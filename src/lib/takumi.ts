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
  const renderer = await getRenderer(fonts);
  const scale = options.scale ?? 1;
  const out = await takumiRender(smoothTransforms(element) as any, {
    renderer,
    // devicePixelRatio scales the content; the canvas is given in output pixels
    width: Math.round(options.width * scale),
    height: Math.round(options.height * scale),
    format: options.format,
    ...(scale !== 1 ? { devicePixelRatio: scale } : {}),
    ...(options.quality !== undefined && options.format !== 'png' && options.format !== 'raw' ? { quality: options.quality } : {}),
    ...(options.debug ? { drawDebugBorder: true } : {}),
    jsx: JSX_OPTIONS,
    images: { throwOnError: false },
  } as any);
  return Buffer.from(out as any);
}

/** Render a React element to an SVG document */
export async function renderElementSvg(element: React.ReactNode, fonts: FontDef[], options: { width: number; height: number }): Promise<string> {
  const renderer = await getRenderer(fonts);
  return takumiRenderSvg(smoothTransforms(element) as any, {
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

function smoothTransforms(node: any): any {
  if (node === null || node === undefined || typeof node === 'boolean' || typeof node === 'string' || typeof node === 'number') return node;
  if (Array.isArray(node)) return node.map(smoothTransforms);
  if (!React.isValidElement(node)) return node;
  const el = node as React.ReactElement<any>;
  if (typeof el.type === 'function') {
    const Comp = el.type as any;
    if (Comp.prototype?.isReactComponent) return el;
    return smoothTransforms(Comp(el.props));
  }
  const props = el.props ?? {};
  const children = props.children === undefined ? undefined : smoothTransforms(props.children);
  const style = props.style;
  const t = style && typeof style === 'object' ? style.transform : undefined;
  const extra: Record<string, any> = typeof t === 'string' && t !== 'none' && !/rotate|skew|matrix/.test(t) ? { style: { ...style, transform: t + SMOOTH } } : {};
  const spaced = keepInlineSpaces(extra.style ?? style, children);
  if (spaced) extra.style = spaced;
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
  const { node } = await fromJsx(tagMorphs(element), JSX_OPTIONS);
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
