/**
 * Animated pointer (mouse cursor or touch dot) for product demos.
 * Moves smoothly between waypoints along a gentle curve, presses on click
 * and leaves a ripple.
 */
import { bezier, toEase, type Bezier, type CurveName } from './easing.js';
import React from 'react';

export interface PointerStop {
  x: number;
  y: number;
  /** Time in ms when the pointer arrives here (the first stop defaults to 0) */
  at?: number;
  /** Click when arriving */
  click?: boolean;
}

export interface PointerOptions {
  /** 'arrow' (mouse cursor, default), 'hand' (the pointing hand over links and buttons) or 'touch' (finger dot) */
  type?: 'arrow' | 'hand' | 'touch';
  /** Cursor size in px (default 32) */
  size?: number;
  /** Cursor fill (default '#0a0a0a') */
  color?: string;
  /** Cursor outline (default '#ffffff') */
  outline?: string;
  /**
   * How long each move takes, in ms. Moves end at the stop's `at`.
   * Default: based on distance, like real pointing (short hops are quick, long moves take longer).
   */
  move?: number;
  /**
   * Easing for each move. Default 'travel': a soft start, clear travel and a soft landing.
   * Any curve name ('travel', 'trip' for one long move across the frame, 'quick', 'arrive'…),
   * 'linear' | 'in-out-cubic' | 'in-out-quart' | 'out-cubic' | 'out-expo' | 'natural'
   * (bell-shaped hand speed), or a CSS-style cubic-bezier as [x1, y1, x2, y2].
   */
  ease?: PointerEase;
  /** How much the path arcs: 0 = straight, default 0.08 */
  curve?: number;
  /** Overshoot the target slightly on long moves and settle back (default false) */
  overshoot?: boolean;
  /** Tiny hand drift while the pointer rests, in px (default 0 = still) */
  drift?: number;
  /** Springy bounce when clicking: squeeze, overshoot, settle (default true). false = a plain press */
  bounce?: boolean;
  /** Ripple on click (default true) */
  ripple?: boolean;
  /** Ripple colour (default: the outline colour for arrow, the fill for touch) */
  rippleColor?: string;
  /** Ripple radius in px (default 34) */
  rippleSize?: number;
  /** Fade the pointer in at the start and out after the last stop (default false) */
  fade?: boolean;
  /** Frame to evaluate at (inside scenes, the scene's frame is used automatically) */
  frame?: number;
}

export type PointerEase =
  | CurveName
  | 'linear'
  | 'in-out-cubic'
  | 'in-out-quart'
  | 'out-cubic'
  | 'out-expo'
  | 'natural'
  | Bezier;

const clamp01 = (t: number) => Math.min(1, Math.max(0, t));

function easing(ease: PointerEase): (t: number) => number {
  const curve = toEase(ease);
  if (curve) return curve;
  switch (ease) {
    case 'linear':
      return (t) => t;
    case 'in-out-cubic':
      return (t) => (t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2);
    case 'in-out-quart':
      return (t) => (t < 0.5 ? 8 * t * t * t * t : 1 - Math.pow(-2 * t + 2, 4) / 2);
    case 'out-cubic':
      return (t) => 1 - Math.pow(1 - t, 3);
    case 'out-expo':
      return (t) => (t >= 1 ? 1 : 1 - Math.pow(2, -10 * t));
    case 'natural':
      return minJerk;
    default:
      return bezier('travel');
  }
}
const easeOutCubic = (t: number) => 1 - Math.pow(1 - t, 3);

const PRESS_MS = 260;
const BOUNCE_MS = 700;
const PRESS_DOWN_MS = 90;
const PRESS_DEPTH = 0.2;

/** Cursor scale over time since a click: quick squeeze, then a damped spring back past 1 */
function clickScale(since: number, bounce: boolean): number {
  if (since < 0) return 1;
  if (!bounce) return since < PRESS_MS ? 1 - Math.sin((since / PRESS_MS) * Math.PI) * 0.14 : 1;
  if (since < PRESS_DOWN_MS) return 1 - PRESS_DEPTH * (1 - Math.pow(1 - since / PRESS_DOWN_MS, 2));
  if (since > BOUNCE_MS) return 1;
  const t = (since - PRESS_DOWN_MS) / 1000;
  return 1 - PRESS_DEPTH * Math.exp(-8 * t) * Math.cos(2 * Math.PI * 3 * t);
}
const RIPPLE_MS = 650;

/** Minimum-jerk profile: the bell-shaped speed curve of human reaching movements */
const minJerk = (t: number) => t * t * t * (10 - 15 * t + 6 * t * t);

/** Natural move duration for a distance (Fitts-like: grows with the log of the distance) */
function autoDuration(distance: number) {
  return Math.round(Math.min(1200, 380 + 150 * Math.log2(1 + distance / 80)));
}

/** Position of the pointer at a time, plus click state */
export function pointerState(stops: PointerStop[], ms: number, options: PointerOptions = {}) {
  const { curve = 0.08, overshoot = false, drift = 0 } = options;
  const ease = easing(options.ease ?? 'travel');
  if (stops.length === 0) return { x: 0, y: 0, scale: 1, ripples: [] as { x: number; y: number; t: number }[], opacity: 1 };

  // Fill in missing arrival times: each move after the previous stop, plus a short pause
  const timed: Required<Pick<PointerStop, 'x' | 'y' | 'at'>>[] & { click?: boolean }[] = [] as any;
  stops.forEach((stop, i) => {
    if (i === 0) return timed.push({ ...stop, at: stop.at ?? 0 } as any);
    const prev = timed[i - 1] as any;
    const d = Math.hypot(stop.x - prev.x, stop.y - prev.y);
    timed.push({ ...stop, at: stop.at ?? prev.at + (options.move ?? autoDuration(d)) + 350 } as any);
  });

  let x = (timed[0] as any).x;
  let y = (timed[0] as any).y;
  let restingSince = (timed[0] as any).at;
  for (let i = 1; i < timed.length; i++) {
    const a = timed[i - 1] as any;
    const b = timed[i] as any;
    const dx = b.x - a.x;
    const dy = b.y - a.y;
    const dist = Math.hypot(dx, dy);
    const duration = Math.min(options.move ?? autoDuration(dist), Math.max(1, b.at - a.at));
    const startAt = b.at - duration;
    if (ms <= startAt) break;
    restingSince = b.at;
    if (dist < 0.5) {
      x = b.x;
      y = b.y;
      continue;
    }
    const raw = clamp01((ms - startAt) / duration);
    const t = ease(raw);

    // Gentle arc, alternating sides so consecutive moves don't all bend the same way
    const side = i % 2 === 0 ? 1 : -1;
    const nx = (-dy / dist) * side;
    const ny = (dx / dist) * side;
    const bow = dist * curve;
    const c1x = a.x + dx * 0.3 + nx * bow;
    const c1y = a.y + dy * 0.3 + ny * bow;
    const c2x = a.x + dx * 0.7 + nx * bow;
    const c2y = a.y + dy * 0.7 + ny * bow;
    const u = 1 - t;
    x = u * u * u * a.x + 3 * u * u * t * c1x + 3 * u * t * t * c2x + t * t * t * b.x;
    y = u * u * u * a.y + 3 * u * u * t * c1y + 3 * u * t * t * c2y + t * t * t * b.y;

    // Small overshoot past the target on long moves, corrected in the last part of the move
    if (overshoot && dist > 120) {
      const amount = Math.min(10, dist * 0.025);
      const o = Math.sin(clamp01((raw - 0.55) / 0.45) * Math.PI) * amount;
      x += (dx / dist) * o;
      y += (dy / dist) * o;
    }
  }

  // Optional micro drift while resting (fades in after the pointer has settled)
  if (drift > 0 && ms > restingSince) {
    const k = clamp01((ms - restingSince) / 400) * drift;
    x += Math.sin(ms / 530) * k + Math.sin(ms / 211) * k * 0.35;
    y += Math.cos(ms / 610) * k + Math.sin(ms / 173) * k * 0.3;
  }

  let scale = 1;
  const ripples: { x: number; y: number; t: number }[] = [];
  for (const s of timed) {
    if (!s.click) continue;
    const since = ms - s.at;
    if (since >= 0 && since < BOUNCE_MS) scale = clickScale(since, options.bounce !== false);
    if (since >= 0 && since < RIPPLE_MS) ripples.push({ x: s.x, y: s.y, t: since / RIPPLE_MS });
  }

  const first = timed[0].at;
  const last = timed[timed.length - 1].at;
  // Fade in over 300ms ending at the first stop, or from 0 when the first stop is too early for that
  const fadeFrom = Math.max(0, first - 300);
  const opacity = options.fade ? Math.min(clamp01((ms - fadeFrom) / 300), 1 - clamp01((ms - last - 600) / 300)) : 1;
  return { x, y, scale, ripples, opacity };
}

/** Pointing-hand cursor on a 24px grid: index finger up, three folded fingers, thumb out to the left */
const HAND =
  'M9.1 3.4 C9.1 2.6 9.7 2 10.45 2 C11.2 2 11.8 2.6 11.8 3.4 L11.8 8.9 C12.6 8.3 13.9 8.5 14.1 9.6 ' +
  'C14.9 9 16.2 9.3 16.3 10.4 C17.1 9.9 18.4 10.3 18.4 11.5 L18.4 15.2 C18.4 18 16.6 20.5 13.6 20.5 ' +
  'L11.9 20.5 C10.2 20.5 9 19.7 8 18.3 L5.2 14.4 C4.6 13.6 4.8 12.6 5.6 12.2 C6.3 11.8 7.2 12 7.7 12.7 L9.1 14.6 Z';

/** Render the pointer. Place it inside a `relative` container; coordinates are in that container's px. */
export function pointer(stops: PointerStop[], ms: number, options: PointerOptions = {}) {
  const {
    type = 'arrow',
    size = 32,
    color = '#0a0a0a',
    outline = '#ffffff',
    ripple = true,
    rippleSize = 34,
  } = options;
  const state = pointerState(stops, ms, options);
  const rippleColor = options.rippleColor ?? (type === 'touch' ? color : outline);
  const scale = state.scale;

  const ripples = ripple
    ? state.ripples.map((r, i) => {
        const e = easeOutCubic(r.t);
        const radius = 6 + e * rippleSize;
        return (
          <div
            key={`r${i}`}
            style={{
              display: 'flex',
              position: 'absolute',
              left: r.x - radius,
              top: r.y - radius,
              width: radius * 2,
              height: radius * 2,
              borderRadius: radius,
              border: `2px solid ${rippleColor}`,
              backgroundColor: type === 'touch' ? rippleColor : 'transparent',
              opacity: (1 - r.t) * (type === 'touch' ? 0.35 : 0.8),
            }}
          />
        );
      })
    : [];

  let cursor: any;
  if (type === 'touch') {
    const d = size * scale;
    cursor = (
      <div
        key="c"
        style={{
          display: 'flex',
          position: 'absolute',
          left: 0,
          top: 0,
          transform: `translate(${(state.x - d / 2).toFixed(2)}px, ${(state.y - d / 2).toFixed(2)}px)`,
          width: d,
          height: d,
          borderRadius: d / 2,
          backgroundColor: color,
          opacity: 0.55 * (state.opacity ?? 1),
          border: `2px solid ${outline}`,
        }}
      />
    );
  } else if (type === 'hand') {
    const s = size * scale;
    // Hotspot (index fingertip) sits at x, y
    cursor = (
      <div
        key="c"
        style={{ display: 'flex', position: 'absolute', left: 0, top: 0, transform: `translate(${(state.x - s * 0.435).toFixed(2)}px, ${(state.y - s * 0.085).toFixed(2)}px)`, width: s, height: s, opacity: state.opacity ?? 1 }}
      >
        <svg width={s} height={s} viewBox="0 0 24 24">
          <path d={HAND} fill="#000000" fillOpacity="0.12" stroke="#000000" strokeOpacity="0.12" strokeWidth="3.2" strokeLinejoin="round" transform="translate(0.6 1.1)" />
          <path d={HAND} fill={color} stroke={outline} strokeWidth="1.5" strokeLinejoin="round" />
          <path d="M11.8 9.2 V13 M14.1 9.8 V13.2 M16.3 10.6 V13.4" stroke={outline} strokeWidth="1" strokeLinecap="round" />
        </svg>
      </div>
    );
  } else {
    const s = size * scale;
    // Hotspot (arrow tip) sits at x, y
    cursor = (
      <div
        key="c"
        // Positioned with a transform: left/top snap to whole pixels, which makes slow moves stutter
        style={{ display: 'flex', position: 'absolute', left: 0, top: 0, transform: `translate(${(state.x - s * 0.13).toFixed(2)}px, ${(state.y - s * 0.08).toFixed(2)}px)`, width: s, height: s, opacity: state.opacity ?? 1 }}
      >
        <svg width={s} height={s} viewBox="0 0 24 24">
          <path d="M3.4 2.2 L3.4 19 L7.9 14.8 L11 21.2 L13.8 19.9 L10.7 13.6 L17 13.6 Z" fill="#000000" fillOpacity="0.12" stroke="#000000" strokeOpacity="0.12" strokeWidth="3.2" strokeLinejoin="round" transform="translate(0.6 1.1)" />
          <path d="M3.4 2.2 L3.4 19 L7.9 14.8 L11 21.2 L13.8 19.9 L10.7 13.6 L17 13.6 Z" fill={color} stroke={outline} strokeWidth="1.5" strokeLinejoin="round" />
        </svg>
      </div>
    );
  }

  return (
    <div style={{ display: 'flex', position: 'absolute', left: 0, top: 0, width: '100%', height: '100%' }}>
      {ripples}
      {cursor}
    </div>
  );
}
