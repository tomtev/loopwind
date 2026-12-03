/**
 * loopwind's easing curves, shared by tw() animations, scenes, morphs, pointer(), split() and count().
 *
 * The named motion curves (arrive, travel, house, through, settle, quick, trip) and the bezier solver
 * come from Benji Taylor's stageshow skill (MIT, https://github.com/benjitaylor/skills/tree/main/stageshow),
 * where they are measured from product launch films. `leave` is Material's emphasized accelerate
 * (stageshow has no exit curve). The tw() classes map onto them: ease-out = arrive,
 * ease-in-out = travel, ease-in = leave, so every move ends in a long, soft settle.
 */

export type Bezier = readonly [number, number, number, number];

export const CURVES = {
  /** Something appearing: arrives with speed and a long, soft landing. The default for enter-* (0.8–1 s reads best). */
  arrive: [0.25, 0.8, 0.25, 1],
  /** Something leaving: gathers speed and goes. The default for exit-*. */
  leave: [0.3, 0, 0.8, 0.15],
  /** An object moving to a new place: soft start, clear travel, soft arrival. The default for morphs and pointer moves. */
  travel: [0.45, 0, 0.1, 1],
  /** A long move inside one shot (push-in, pan): peaks at about 40%, long tail. Scene transitions that move use it. */
  house: [0.65, 0, 0.1, 1],
  /** The outgoing half of a move that ends in a cut: accelerates into it. */
  through: [0.8, 0, 0.1, 1],
  /** The incoming half after a cut: arrives at speed, settles. */
  settle: [0.05, 0.85, 0.3, 1],
  /** UI feedback, iOS-quick: 0.3–0.5 s. */
  quick: [0.3, 0.75, 0.1, 1],
  /** One long pointer trip across the frame. */
  trip: [0.78, 0, 0.17, 1],
  /** Crossfades: symmetric, no lurch. */
  fade: [0.45, 0, 0.55, 1],
} as const satisfies Record<string, Bezier>;

export type CurveName = keyof typeof CURVES;

const cache = new Map<string, (t: number) => number>();

/** cubic-bezier(x1, y1, x2, y2) as a function of time 0..1, as CSS works it out. */
export function bezier(e: CurveName | Bezier): (t: number) => number {
  const key = typeof e === 'string' ? e : e.join(',');
  const hit = cache.get(key);
  if (hit) return hit;
  const [x1, y1, x2, y2] = typeof e === 'string' ? CURVES[e] : e;
  const cx = 3 * x1, bx = 3 * (x2 - x1) - cx, ax = 1 - cx - bx;
  const cy = 3 * y1, by = 3 * (y2 - y1) - cy, ay = 1 - cy - by;
  const x = (u: number) => ((ax * u + bx) * u + cx) * u;
  const dx = (u: number) => (3 * ax * u + 2 * bx) * u + cx;
  const fn = (t: number) => {
    if (t <= 0) return 0;
    if (t >= 1) return 1;
    // Newton, falling back to bisection where the slope is flat
    let u = t;
    for (let i = 0; i < 8; i++) {
      const d = dx(u);
      if (Math.abs(d) < 1e-6) break;
      const next = u - (x(u) - t) / d;
      if (next < 0 || next > 1) break;
      u = next;
    }
    if (Math.abs(x(u) - t) > 1e-6) {
      let lo = 0, hi = 1;
      for (let i = 0; i < 40; i++) {
        u = (lo + hi) / 2;
        if (x(u) < t) lo = u;
        else hi = u;
      }
    }
    return ((ay * u + by) * u + cy) * u;
  };
  cache.set(key, fn);
  return fn;
}

/** A curve name, a [x1, y1, x2, y2] array, or a function → easing function (undefined when unknown) */
export function toEase(e: unknown): ((t: number) => number) | undefined {
  if (typeof e === 'function') return e as (t: number) => number;
  if (Array.isArray(e) && e.length === 4 && e.every((n) => typeof n === 'number')) return bezier(e as unknown as Bezier);
  if (typeof e === 'string' && e in CURVES) return bezier(e as CurveName);
  return undefined;
}

/** Parse "[0.25,0.8,0.25,1]" (the inside of an ease-[...] class) */
export function parseBezier(s: string): Bezier | undefined {
  const m = s.match(/^\[\s*(-?[\d.]+)\s*,\s*(-?[\d.]+)\s*,\s*(-?[\d.]+)\s*,\s*(-?[\d.]+)\s*\]$/);
  if (!m) return undefined;
  const v = m.slice(1).map(Number) as unknown as Bezier;
  return v.every((n) => Number.isFinite(n)) ? v : undefined;
}
