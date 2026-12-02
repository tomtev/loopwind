/**
 * Animated pointer (mouse cursor or touch dot) for product demos.
 * Moves smoothly between waypoints along a gentle curve, presses on click
 * and leaves a ripple.
 */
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
  /** 'arrow' (mouse cursor, default) or 'touch' (finger dot) */
  type?: 'arrow' | 'touch';
  /** Cursor size in px (default 28) */
  size?: number;
  /** Cursor fill (default '#0a0a0a') */
  color?: string;
  /** Cursor outline (default '#ffffff') */
  outline?: string;
  /** How long each move takes, in ms (default 700). Moves end at the stop's `at` */
  move?: number;
  /** Curve of the path: 0 = straight, 0.15 = gentle arc (default 0.12) */
  curve?: number;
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

const clamp01 = (t: number) => Math.min(1, Math.max(0, t));
const easeInOutCubic = (t: number) => (t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2);
const easeOutCubic = (t: number) => 1 - Math.pow(1 - t, 3);

const PRESS_MS = 260;
const RIPPLE_MS = 650;

/** Position of the pointer at a time, plus click state */
export function pointerState(stops: PointerStop[], ms: number, options: PointerOptions = {}) {
  const { move = 700, curve = 0.12 } = options;
  if (stops.length === 0) return { x: 0, y: 0, press: 0, ripples: [] as { x: number; y: number; t: number }[] };
  const timed = stops.map((s, i) => ({ ...s, at: s.at ?? (i === 0 ? 0 : (stops[i - 1].at ?? 0) + move + 400) }));

  let x = timed[0].x;
  let y = timed[0].y;
  for (let i = 1; i < timed.length; i++) {
    const a = timed[i - 1];
    const b = timed[i];
    const duration = Math.min(move, Math.max(1, b.at - a.at));
    const startAt = b.at - duration;
    if (ms <= startAt) break;
    const t = easeInOutCubic(clamp01((ms - startAt) / duration));
    // Quadratic curve with the control point pushed sideways for a natural arc
    const mx = (a.x + b.x) / 2;
    const my = (a.y + b.y) / 2;
    const dx = b.x - a.x;
    const dy = b.y - a.y;
    const cx = mx - dy * curve;
    const cy = my + dx * curve;
    x = (1 - t) * (1 - t) * a.x + 2 * (1 - t) * t * cx + t * t * b.x;
    y = (1 - t) * (1 - t) * a.y + 2 * (1 - t) * t * cy + t * t * b.y;
  }

  let press = 0;
  const ripples: { x: number; y: number; t: number }[] = [];
  for (const s of timed) {
    if (!s.click) continue;
    const since = ms - s.at;
    if (since >= 0 && since < PRESS_MS) press = Math.sin((since / PRESS_MS) * Math.PI);
    if (since >= 0 && since < RIPPLE_MS) ripples.push({ x: s.x, y: s.y, t: since / RIPPLE_MS });
  }

  const first = timed[0].at;
  const last = timed[timed.length - 1].at;
  const opacity = options.fade ? Math.min(clamp01((ms - first + 300) / 300), 1 - clamp01((ms - last - 600) / 300)) : 1;
  return { x, y, press, ripples, opacity };
}

/** Render the pointer. Place it inside a `relative` container; coordinates are in that container's px. */
export function pointer(stops: PointerStop[], ms: number, options: PointerOptions = {}) {
  const {
    type = 'arrow',
    size = 28,
    color = '#0a0a0a',
    outline = '#ffffff',
    ripple = true,
    rippleSize = 34,
  } = options;
  const state = pointerState(stops, ms, options);
  const rippleColor = options.rippleColor ?? (type === 'touch' ? color : outline);
  const scale = 1 - state.press * 0.14;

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
          left: state.x - d / 2,
          top: state.y - d / 2,
          width: d,
          height: d,
          borderRadius: d / 2,
          backgroundColor: color,
          opacity: 0.55 * (state.opacity ?? 1),
          border: `2px solid ${outline}`,
        }}
      />
    );
  } else {
    const s = size * scale;
    // Hotspot (arrow tip) sits at x, y
    cursor = (
      <div
        key="c"
        style={{ display: 'flex', position: 'absolute', left: state.x - s * 0.13, top: state.y - s * 0.08, width: s, height: s, opacity: state.opacity ?? 1 }}
      >
        <svg width={s} height={s} viewBox="0 0 24 24">
          <path d="M4.6 3.4 L4.6 20.2 L9.1 16 L12.2 22.4 L15 21.1 L11.9 14.8 L18.2 14.8 Z" fill="#000000" fillOpacity="0.22" transform="translate(0.8 1.2)" />
          <path d="M3.4 2.2 L3.4 19 L7.9 14.8 L11 21.2 L13.8 19.9 L10.7 13.6 L17 13.6 Z" fill={color} stroke={outline} strokeWidth="1.6" strokeLinejoin="round" />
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
