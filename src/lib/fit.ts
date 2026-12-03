/**
 * fit(): the largest font size at which a text fits a box, measured with the template's real fonts.
 *
 *   <span style={fit(title, { width: 1000, lines: 2, max: 120, min: 40, className: 'font-bold' })}>{title}</span>
 *
 * Templates call fit() synchronously while they render, but measuring is asynchronous, so it works like
 * morphs: the first render records the texts it doesn't know yet (and draws them at `max`), the renderer
 * measures them all, then renders again. Results are cached for the process, so every later video frame
 * gets the size straight away.
 */
import React from 'react';
import type { CSSProperties } from 'react';
import type { FontDef } from './takumi.js';
import { getRenderer, withTextDefaults, withMonoFont } from './takumi.js';
import { fromJsx } from 'takumi-js/helpers/jsx';

export interface FitOptions {
  /** Box width in px the text must fit (default: the width its parent element gives it) */
  width?: number;
  /** Box height in px the text must fit (default: the height its parent gives it, when the parent's height doesn't grow with its content) */
  height?: number;
  /** Most lines the text may wrap to (default 1) */
  lines?: number;
  /** Largest font size in px (default 160) */
  max?: number;
  /** Smallest font size in px (default 12). If the text doesn't fit even at min, it is drawn at min and a warning is printed. */
  min?: number;
  /** Size precision in px (default 1) */
  step?: number;
  /** Line height as a multiple of the font size (default: the className's leading-*, else 1.2) */
  lineHeight?: number;
  /** Tailwind classes for the text (font, weight, tracking, color...). They are measured, and returned in the style. */
  className?: string;
  /** Extra inline style for the text, measured and returned like className */
  style?: CSSProperties;
}

/** What one fit() call needs measured */
export interface FitRequest {
  text: string;
  width: number;
  height?: number;
  lines: number;
  min: number;
  max: number;
  step: number;
  /** Text style without font size (font family, weight, letter spacing, line height...) */
  style: CSSProperties;
}

export interface FitResult {
  /** Chosen font size in px */
  size: number;
  /** False when the text doesn't fit even at min */
  fits: boolean;
}

/** Normalise fit() options into a request. `baseStyle` is the className resolved by tw(). */
export function fitRequest(text: unknown, opts: FitOptions, baseStyle: CSSProperties, canvasWidth: number): FitRequest {
  const num = (v: unknown, d: number) => (typeof v === 'number' && Number.isFinite(v) ? v : d);
  const max = Math.max(1, num(opts.max, 160));
  const min = Math.min(max, Math.max(1, num(opts.min, 12)));
  const style: CSSProperties = { ...baseStyle, ...(opts.style ?? {}) };
  // Sizing comes from fit, and layout-only props would change what's measured
  delete style.fontSize;
  delete (style as any).width;
  delete (style as any).maxWidth;
  if (opts.lineHeight !== undefined) style.lineHeight = opts.lineHeight;
  else if (style.lineHeight === undefined) style.lineHeight = 1.2;
  return {
    text: text === null || text === undefined ? '' : String(text),
    width: Math.max(1, num(opts.width, canvasWidth)),
    height: typeof opts.height === 'number' && opts.height > 0 ? opts.height : undefined,
    lines: Math.max(1, Math.floor(num(opts.lines, 1))),
    min,
    max,
    step: Math.max(0.25, num(opts.step, 1)),
    style,
  };
}

/** Cache key for a request: same text, box and style give the same size */
export function fitKey(req: FitRequest, fontSignature = ''): string {
  return JSON.stringify([req.text, req.width, req.height ?? 0, req.lines, req.min, req.max, req.step, req.style, fontSignature]);
}

/** The style fit() hands back: the text style plus the chosen size */
export function fitStyle(req: FitRequest, size: number): CSSProperties {
  // One-line text was measured on one line: siblings in a flex row must not squeeze it into wrapping.
  // (Multi-line text has to stay shrinkable: in a flex row, text that can't shrink never wraps.)
  const style: CSSProperties = { ...req.style, fontSize: size };
  if (req.lines === 1) {
    if (style.flexShrink === undefined) style.flexShrink = 0;
    if (style.whiteSpace === undefined) style.whiteSpace = 'nowrap';
  }
  return style;
}

interface Measured {
  width: number;
  height: number;
  children: Measured[];
  runs: { y: number; width: number; x: number }[];
}

/** Lines a measured text node wraps to (runs on the same line share their y) */
function lineCount(node: Measured): number {
  const ys = new Set<number>();
  const collect = (n: Measured) => {
    for (const r of n.runs ?? []) ys.add(Math.round(r.y));
    for (const c of n.children ?? []) collect(c);
  };
  collect(node);
  return Math.max(1, ys.size);
}

/** For each size, whether the text fits the box at that size: one layout pass for all of them */
async function fitsAt(req: FitRequest, sizes: number[], fonts: FontDef[]): Promise<boolean[]> {
  const renderer = await getRenderer(fonts);
  const rows = sizes.map((size, i) =>
    React.createElement(
      'div',
      { key: i, style: { display: 'flex', width: req.width, flexShrink: 0 } },
      React.createElement('span', { style: withMonoFont({ ...req.style, fontSize: size }) }, req.text)
    )
  );
  const tree = React.createElement('div', { style: { display: 'flex', flexDirection: 'column', width: req.width, fontFeatureSettings: '"calt" 0' } }, rows);
  const { node } = await fromJsx(tree);
  const total = sizes.reduce((sum, s) => sum + s * 4 * req.lines + 8, 0);
  const measured = (await renderer.measure(node as any, { width: Math.ceil(req.width), height: Math.ceil(Math.max(total, 100)) })) as unknown as Measured;
  return sizes.map((_, i) => {
    const span = measured.children[i]?.children[0];
    if (!span) return false;
    if (span.width > req.width + 0.5) return false; // a word wider than the box
    if (lineCount(span) > req.lines) return false;
    if (req.height !== undefined && span.height > req.height + 0.5) return false;
    return true;
  });
}

/** Candidate sizes from lo to hi (both included), at most `n`, on the step grid */
function candidates(lo: number, hi: number, step: number, n: number): number[] {
  const steps = Math.round((hi - lo) / step);
  const count = Math.min(n, steps + 1);
  const out = new Set<number>();
  for (let i = 0; i < count; i++) out.add(lo + Math.round((steps * i) / Math.max(1, count - 1)) * step);
  return [...out].sort((a, b) => a - b);
}

/** Largest size between min and max (on the step grid) at which the text fits */
export async function measureFit(req: FitRequest, fonts: FontDef[]): Promise<FitResult> {
  if (!req.text.trim()) return { size: req.max, fits: true };
  const [atMax, atMin] = await fitsAt(req, [req.max, req.min], fonts);
  if (atMax) return { size: req.max, fits: true };
  if (!atMin) return { size: req.min, fits: false };
  // Invariant: lo fits, hi doesn't. Narrow with up to 12 sizes per layout pass.
  let lo = req.min;
  let hi = req.max;
  while (hi - lo > req.step + 1e-9) {
    const sizes = candidates(lo, hi, req.step, 12).filter((s) => s > lo && s < hi);
    if (sizes.length === 0) break;
    const ok = await fitsAt(req, sizes, fonts);
    let newLo = lo;
    let newHi = hi;
    for (let i = 0; i < sizes.length; i++) {
      if (ok[i]) newLo = sizes[i];
      else {
        newHi = sizes[i];
        break;
      }
    }
    if (newLo === lo && newHi === hi) break;
    lo = newLo;
    hi = newHi;
  }
  return { size: lo, fits: true };
}

// ── Fitting the container ────────────────────────────────────────────────────
// Without width/height, fit() fits the space the text's parent gives it. fit() marks its style with a
// Symbol key (the JSX conversion drops it). To measure, each marked element is swapped for an empty
// box that stretches into the space available to it:
//   pass A: flex: 1 and align-self: stretch, so its box is the available width and height;
//   pass B: the box asks for a huge height. If its parent grows, the parent's height comes from its
//           content (no height limit); if not, the parent's height is fixed and pass A's height is the limit.

export const FIT_KEY = Symbol.for('loopwind.fit');
const FIT_ID = '__loopwind_fit:';
const FIT_PARENT_ID = '__loopwind_fitp:';

/** The available box for a fit() text that has no explicit size */
export interface FitBox {
  width: number;
  /** undefined: the parent grows with its content, so no height limit */
  height?: number;
}

function fitKeyOf(style: any): string | undefined {
  return style && typeof style === 'object' ? style[FIT_KEY] : undefined;
}

/** Swap marked elements for placeholder boxes, and give their parents ids */
function placeholders(node: any, tall: boolean, parents: Map<string, string[]>): any {
  if (node === null || node === undefined || typeof node === 'boolean' || typeof node === 'string' || typeof node === 'number') return node;
  if (Array.isArray(node)) return node.map((n) => placeholders(n, tall, parents));
  if (!React.isValidElement(node)) return node;
  const el = node as React.ReactElement<any>;
  if (typeof el.type === 'function') {
    const Comp = el.type as any;
    if (Comp.prototype?.isReactComponent) return el;
    return placeholders(Comp(el.props), tall, parents);
  }
  const props = el.props ?? {};
  const key = fitKeyOf(props.style);
  if (key) {
    const box = { display: 'flex', flexGrow: 1, flexShrink: 1, flexBasis: 0, alignSelf: 'stretch', minWidth: 0, minHeight: 0 };
    return React.createElement('div', { id: FIT_ID + key, style: tall ? { ...box, flexGrow: 0, flexShrink: 0, flexBasis: 'auto', height: 100000 } : box });
  }
  // Direct children marked with fit(): this element is their parent
  const kids = React.Children.toArray(props.children) as any[];
  const marked = kids.map((k) => (React.isValidElement(k) ? fitKeyOf((k as any).props?.style) : undefined)).filter(Boolean) as string[];
  const children = props.children === undefined ? undefined : placeholders(props.children, tall, parents);
  const extra: Record<string, unknown> = {};
  if (marked.length) {
    const id = FIT_PARENT_ID + parents.size;
    parents.set(id, marked);
    extra.id = id;
    // A flex item's min-height is its content by default, so a flex: 1 area would stretch around the
    // tall placeholder in pass B and look content-sized. Its size comes from the layout: measure it so.
    extra.style = { ...(props.style ?? {}), minHeight: 0, minWidth: 0 };
  }
  return React.cloneElement(el, children === undefined ? extra : { ...extra, children });
}

interface Boxes {
  fit: Map<string, { width: number; height: number }>;
  parent: Map<string, { width: number; height: number }>;
}

async function measureBoxes(element: any, tall: boolean, fonts: FontDef[], width: number, height: number): Promise<Boxes> {
  const renderer = await getRenderer(fonts);
  const parents = new Map<string, string[]>();
  const tree = withTextDefaults(placeholders(element, tall, parents));
  const { node } = await fromJsx(tree);
  const measured = (await renderer.measure(node as any, { width, height })) as unknown as Measured;
  const out: Boxes = { fit: new Map(), parent: new Map() };
  const walk = (n: any, m: Measured | undefined) => {
    if (!n || !m) return;
    const id: string | undefined = n.id;
    if (id?.startsWith(FIT_ID)) out.fit.set(id.slice(FIT_ID.length), { width: m.width, height: m.height });
    if (id?.startsWith(FIT_PARENT_ID)) for (const k of parents.get(id) ?? []) out.parent.set(k, { width: m.width, height: m.height });
    const kids: any[] = n.children ?? [];
    kids.forEach((k, i) => walk(k, m.children?.[i]));
  };
  walk(node, measured);
  return out;
}

/** Available boxes for the marked fit() texts in `element` (keyed by their fit key) */
export async function measureFitBoxes(element: any, fonts: FontDef[], width: number, height: number): Promise<Map<string, FitBox>> {
  const [a, b] = await Promise.all([
    measureBoxes(element, false, fonts, width, height),
    measureBoxes(element, true, fonts, width, height),
  ]);
  const boxes = new Map<string, FitBox>();
  for (const [key, box] of a.fit) {
    const parentA = a.parent.get(key);
    const parentB = b.parent.get(key);
    const grows = !parentA || !parentB || parentB.height > parentA.height + 1;
    boxes.set(key, { width: box.width, height: grows || box.height < 1 ? undefined : box.height });
  }
  return boxes;
}
