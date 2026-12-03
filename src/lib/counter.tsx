/**
 * Smooth number counters for video templates.
 *
 * Digits sit in fixed-width cells (so centered text doesn't jitter), roll like an
 * odometer with a crossfade between the outgoing and incoming digit, get a motion-blur
 * trail while they move fast, and new leading digits/separators grow in smoothly
 * (99 → 100 widens gradually instead of snapping).
 */
import { bezier, toEase, type Bezier, type CurveName } from './easing.js';
import React from 'react';

export type CountEase = 'linear' | 'out-cubic' | 'out-quart' | 'out-expo' | 'in-out-cubic' | CurveName | Bezier;

export interface CounterOptions {
  /** Digits after the decimal point (default 0) */
  decimals?: number;
  /** Text before the number, e.g. "$" */
  prefix?: string;
  /** Text after the number, e.g. "+" or "%" */
  suffix?: string;
  /** Thousands separator (default ","; "" to disable) */
  separator?: string;
  /** Decimal point (default ".") */
  point?: string;
  /** Width of one digit cell in em (default 0.62) */
  digitWidth?: number;
  /** Vertical motion-blur strength while digits spin fast (default 6; 0 to disable). Slow digits stay crisp */
  blur?: number;
  /** Roll digits like an odometer (default true). false = crossfade in place */
  roll?: boolean;
  /** Number that sets how many digit places are reserved (defaults to value) */
  max?: number;
  /** Value one frame earlier; used for motion blur speed */
  previous?: number;
  /** Extra style for the wrapper */
  style?: React.CSSProperties;
}

export interface CountOptions extends CounterOptions {
  /** Start value (default 0) */
  from?: number;
  /** Delay before counting starts, in ms (default 0) */
  start?: number;
  /** Counting duration in ms (default 1500) */
  duration?: number;
  /** Easing (default "out-quart") */
  ease?: CountEase;
  /** Frame to evaluate at (default: the current frame). Pass a scene's frame inside scenes(). */
  frame?: number;
}

const clamp01 = (t: number) => Math.min(1, Math.max(0, t));

const EASES: Record<string, (t: number) => number> = {
  linear: (t) => t,
  'out-cubic': (t) => 1 - Math.pow(1 - t, 3),
  'out-quart': (t) => 1 - Math.pow(1 - t, 4),
  'out-expo': (t) => (t >= 1 ? 1 : 1 - Math.pow(2, -10 * t)),
  'in-out-cubic': (t) => (t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2),
};

const CELL_H = 1.15; // em
const TRAVEL = 0.38; // em a digit slides while it crossfades

/**
 * Continuous odometer positions for every place, lowest first.
 * A place only rolls while the place below it rolls from 9 to 0.
 */
function placePositions(v: number, highExp: number, lowestExp: number): Map<number, number> {
  const out = new Map<number, number>();
  let carry = 0;
  for (let exp = lowestExp; exp <= highExp; exp++) {
    const scaled = v / Math.pow(10, exp);
    const pos = exp === lowestExp ? scaled : Math.floor(scaled + 1e-9) + carry;
    out.set(exp, pos);
    const whole = Math.floor(pos + 1e-9);
    carry = ((whole % 10) + 10) % 10 === 9 ? pos - whole : 0;
  }
  return out;
}

function digitCell(
  key: string,
  pos: number,
  speed: number,
  width: number,
  opts: { blur: number; roll: boolean; widthFactor: number; leading: boolean }
) {
  const base = Math.floor(pos + 1e-9);
  const f = pos - base;
  const d0 = ((base % 10) + 10) % 10;
  const d1 = (d0 + 1) % 10;
  // Ease each step so digits settle softly
  const fe = f < 0.5 ? 2 * f * f : 1 - Math.pow(-2 * f + 2, 2) / 2;
  const travel = opts.roll ? TRAVEL : 0;
  // Vertical motion blur: faint copies streaked along the direction of travel.
  // Places that move slowly stay crisp; only fast-spinning places smear.
  const smear = opts.blur > 0 ? clamp01((speed - 0.2) / 0.9) : 0;
  const streak = (opts.blur / 6) * 0.11 * smear; // em
  const offset = (-width * (1 - opts.widthFactor)) / 2;

  const copy = (d: number, top: number, opacity: number, key: string) => (
    <span
      key={key}
      style={{
        display: 'flex',
        position: 'absolute',
        left: `${offset}em`,
        top: 0,
        // Transform, not top: layout snaps to whole pixels and would make slow rolls stutter
        // (em in transforms isn't portable, so it's a percentage of the cell height)
        ...(Math.abs(top) > 0.0005 ? { transform: `translateY(${((top / CELL_H) * 100).toFixed(3)}%)` } : {}),
        width: `${width}em`,
        height: `${CELL_H}em`,
        alignItems: 'center',
        justifyContent: 'center',
        lineHeight: 1,
        opacity: Number(opacity.toFixed(3)),
      }}
    >
      {String(d)}
    </span>
  );
  const glyph = (d: number, top: number, opacity: number) => {
    if (opacity <= 0.01) return null;
    if (streak < 0.004) return copy(d, top, opacity, `g${d}`);
    // Main glyph dims a little while the streak copies carry the rest
    return [
      copy(d, top - streak, opacity * 0.14, `g${d}a`),
      copy(d, top - streak * 0.5, opacity * 0.22, `g${d}b`),
      copy(d, top, opacity * (1 - 0.3 * smear), `g${d}c`),
      copy(d, top + streak * 0.5, opacity * 0.22, `g${d}d`),
      copy(d, top + streak, opacity * 0.14, `g${d}e`),
    ];
  };

  // A leading place has no digit before its first roll (no "0" shown)
  const hideD0 = opts.leading && base === 0;

  return (
    <div
      key={key}
      style={{
        display: 'flex',
        position: 'relative',
        width: `${width * opts.widthFactor}em`,
        height: `${CELL_H}em`,
      }}
    >
      {smear > 0.5 ? (
        // Spinning faster than the eye can follow: one streaked digit, no crossfade ghosts
        glyph(fe < 0.5 ? d0 : d1, 0, hideD0 && fe < 0.5 ? 0 : 1)
      ) : (
        <>
          {glyph(d0, -fe * travel, hideD0 ? 0 : 1 - fe)}
          {f > 0.001 ? glyph(d1, (1 - fe) * travel, fe) : null}
        </>
      )}
    </div>
  );
}

/** Render a number (possibly fractional mid-animation) as a smooth odometer */
export function counter(value: number, options: CounterOptions = {}) {
  const {
    decimals = 0,
    prefix = '',
    suffix = '',
    separator = ',',
    point = '.',
    digitWidth = 0.62,
    blur = 6,
    roll = true,
    max,
    previous,
    style,
  } = options;

  const negative = value < 0;
  const v = Math.abs(value);
  const prev = previous === undefined ? v : Math.abs(previous);
  const top = Math.max(v, Math.abs(max ?? 0), 1);
  const intPlaces = Math.max(1, Math.floor(Math.log10(top + 1e-9)) + 1);
  const lowestExp = -decimals;

  const children: any[] = [];
  if (negative) children.push(<span key="neg">-</span>);
  if (prefix) children.push(<span key="pre" style={{ display: 'flex', whiteSpace: 'pre' }}>{prefix}</span>);

  const now = placePositions(v, intPlaces - 1, lowestExp);
  const before = placePositions(prev, intPlaces - 1, lowestExp);
  for (let exp = intPlaces - 1; exp >= lowestExp; exp--) {
    const pos = now.get(exp)!;
    const speed = Math.abs(pos - before.get(exp)!);
    // Leading places grow in while their first digit rolls in
    const leading = exp > 0 && pos < 1;
    const widthFactor = leading ? clamp01(pos) : 1;
    if (widthFactor <= 0.001) continue;

    children.push(digitCell(`d${exp}`, pos, speed, digitWidth, { blur, roll, widthFactor, leading }));

    if (exp > 0 && exp % 3 === 0 && separator) {
      children.push(
        <span
          key={`s${exp}`}
          style={{ display: 'flex', width: `${0.28 * widthFactor}em`, justifyContent: 'center', opacity: widthFactor, overflow: 'hidden' }}
        >
          {separator}
        </span>
      );
    }
    if (exp === 0 && decimals > 0) {
      children.push(
        <span key="pt" style={{ display: 'flex', width: '0.28em', justifyContent: 'center' }}>
          {point}
        </span>
      );
    }
  }

  if (suffix) children.push(<span key="suf" style={{ display: 'flex', whiteSpace: 'pre' }}>{suffix}</span>);

  return <div style={{ display: 'flex', alignItems: 'center', ...style }}>{children}</div>;
}

/** Value of an eased count at a given time in ms */
export function countValue(to: number, ms: number, options: CountOptions = {}) {
  const { from = 0, start = 0, duration = 1500, ease = 'arrive' } = options;
  const t = clamp01((ms - start) / Math.max(1, duration));
  const fn = (typeof ease === 'string' && EASES[ease]) || toEase(ease) || bezier('arrive');
  return from + (to - from) * fn(t);
}

/** Animated counter from `from` to `to`, evaluated at the current (or given) frame */
export function count(to: number, fps: number, currentFrame: number, options: CountOptions = {}) {
  const frame = options.frame ?? currentFrame;
  const ms = (frame / fps) * 1000;
  const value = countValue(to, ms, options);
  const previous = countValue(to, ms - 1000 / fps, options);
  return counter(value, { ...options, previous });
}
