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
  /**
   * How long each move takes, in ms. Moves end at the stop's `at`.
   * Default: based on distance, like real pointing (short hops are quick, long moves take longer).
   */
  move?: number;
  /** How much the path arcs: 0 = straight, default 0.1 */
  curve?: number;
  /** Overshoot the target slightly on long moves and settle back (default true) */
  overshoot?: boolean;
  /** Tiny hand drift while the pointer rests, in px (default 0 = still) */
  drift?: number;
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
const easeOutCubic = (t: number) => 1 - Math.pow(1 - t, 3);

const PRESS_MS = 260;
const RIPPLE_MS = 650;

/** Minimum-jerk profile: the bell-shaped speed curve of human reaching movements */
const minJerk = (t: number) => t * t * t * (10 - 15 * t + 6 * t * t);

/** Natural move duration for a distance (Fitts-like: grows with the log of the distance) */
function autoDuration(distance: number) {
  return Math.round(Math.min(1300, 260 + 170 * Math.log2(1 + distance / 60)));
}

/** Position of the pointer at a time, plus click state */
export function pointerState(stops: PointerStop[], ms: number, options: PointerOptions = {}) {
  const { curve = 0.1, overshoot = true, drift = 0 } = options;
  if (stops.length === 0) return { x: 0, y: 0, press: 0, ripples: [] as { x: number; y: number; t: number }[], opacity: 1 };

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
    const t = minJerk(raw);

    // Uneven arc: bows out early and straightens towards the target, like a wrist movement.
    // Alternate the bend direction so consecutive moves don't all curve the same way.
    const side = i % 2 === 0 ? 1 : -1;
    const nx = (-dy / dist) * side;
    const ny = (dx / dist) * side;
    const bow = dist * curve;
    const c1x = a.x + dx * 0.3 + nx * bow;
    const c1y = a.y + dy * 0.3 + ny * bow;
    const c2x = a.x + dx * 0.8 + nx * bow * 0.35;
    const c2y = a.y + dy * 0.8 + ny * bow * 0.35;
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
