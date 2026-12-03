/**
 * Text splitter: animate text in (and out) piece by piece — characters, words or lines —
 * with a stagger. Styles are computed per frame, so it works anywhere (and inside scenes).
 */
import { bezier, toEase, type Bezier, type CurveName } from './easing.js';
import React from 'react';

export type SplitPreset = 'fade' | 'fade-up' | 'fade-down' | 'blur' | 'scale' | 'rotate' | 'drop' | 'rise' | 'typewriter';
export type SplitEase = 'linear' | 'out-cubic' | 'out-quart' | 'out-expo' | 'out-back' | 'in-out-cubic' | CurveName | Bezier;
export type SplitOrder = 'start' | 'end' | 'center' | 'edges' | 'random';

export interface SplitExit {
  /** When the exit starts, in ms */
  at: number;
  preset?: SplitPreset;
  stagger?: number;
  duration?: number;
  ease?: SplitEase;
  order?: SplitOrder;
}

export interface SplitOptions {
  /** Split into 'chars', 'words' (default) or 'lines' (split on \n) */
  by?: 'chars' | 'words' | 'lines';
  /** Animation (default 'fade-up') */
  preset?: SplitPreset;
  /** Delay before the first piece, in ms (default 0) */
  start?: number;
  /** Delay between pieces, in ms (default: 30 for chars, 80 for words, 160 for lines) */
  stagger?: number;
  /** Duration of each piece's animation, in ms (default 600) */
  duration?: number;
  /** Easing (default 'out-cubic'; 'drop' defaults to 'out-back') */
  ease?: SplitEase;
  /** Order the pieces animate in (default 'start') */
  order?: SplitOrder;
  /** How far pieces travel, in em (default 0.4) */
  distance?: number;
  /** Max blur in px for the 'blur' preset (default 12) */
  blur?: number;
  /** Animate out as well */
  exit?: SplitExit;
  /** Horizontal alignment of the lines (default 'start') */
  align?: 'start' | 'center' | 'end';
  /** Style for the wrapper */
  style?: React.CSSProperties;
  /** Style for every piece */
  pieceStyle?: React.CSSProperties;
  /** Frame to evaluate at (inside scenes, the scene's frame is used automatically) */
  frame?: number;
}

const clamp01 = (t: number) => Math.min(1, Math.max(0, t));
const EASES: Record<string, (t: number) => number> = {
  linear: (t) => t,
  'out-cubic': (t) => 1 - Math.pow(1 - t, 3),
  'out-quart': (t) => 1 - Math.pow(1 - t, 4),
  'out-expo': (t) => (t >= 1 ? 1 : 1 - Math.pow(2, -10 * t)),
  'out-back': (t) => {
    const c1 = 1.70158;
    const c3 = c1 + 1;
    return 1 + c3 * Math.pow(t - 1, 3) + c1 * Math.pow(t - 1, 2);
  },
  'in-out-cubic': (t) => (t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2),
};

/** A split ease name, curve name or [x1, y1, x2, y2] → function */
const easeOf = (e: SplitEase) => (typeof e === 'string' && EASES[e]) || toEase(e) || bezier('arrive');

/** Position of piece i in the animation order (0 = first) */
function orderIndex(i: number, n: number, order: SplitOrder): number {
  switch (order) {
    case 'end':
      return n - 1 - i;
    case 'center':
      return Math.round(Math.abs(i - (n - 1) / 2));
    case 'edges':
      return Math.round((n - 1) / 2 - Math.abs(i - (n - 1) / 2));
    case 'random': {
      // Deterministic shuffle, so every frame agrees
      const x = Math.sin((i + 1) * 12.9898) * 43758.5453;
      return Math.floor((x - Math.floor(x)) * n);
    }
    default:
      return i;
  }
}

/**
 * Style for a piece at eased progress p (0 = hidden, 1 = in place).
 * Movement uses transforms, not top/left: layout positions snap to whole pixels, which makes slow
 * movement stutter, while transforms render at sub-pixel precision.
 */
function presetStyle(preset: SplitPreset, p: number, distance: number, blur: number, lineHeight: number): React.CSSProperties {
  const q = 1 - p;
  const t = (y: number, extra = '') => {
    const parts = [] as string[];
    // em in transforms isn't portable: convert to a percentage of the piece's height (one line)
    if (Math.abs(y) > 0.0005) parts.push(`translateY(${((y / lineHeight) * 100).toFixed(3)}%)`);
    if (extra) parts.push(extra);
    return parts.length ? { transform: parts.join(' ') } : {};
  };
  switch (preset) {
    case 'fade':
      return { opacity: clamp01(p) };
    case 'fade-down':
      return { opacity: clamp01(p), ...t(-q * distance) };
    case 'blur':
      return { opacity: clamp01(p), ...t(q * distance * 0.4), ...(q > 0.01 ? { filter: `blur(${(q * blur).toFixed(2)}px)` } : {}) };
    case 'scale':
      return { opacity: clamp01(p * 1.5), ...(Math.abs(p - 1) > 0.002 ? { transform: `scale(${(0.4 + 0.6 * p).toFixed(4)})` } : {}) };
    case 'rotate': {
      // Finish the rotation before the rise settles: tiny angles render with uneven glyph baselines
      // (letters wobble), so pass through them quickly and land exactly on 0deg.
      const r = clamp01((q - 0.12) / 0.88);
      return { opacity: clamp01(p), ...t(q * distance, r > 0 ? `rotate(${(r * 14).toFixed(2)}deg)` : '') };
    }
    case 'drop':
      return { opacity: clamp01(p * 2), ...t(-q * distance * 1.6) };
    case 'rise':
      return { opacity: clamp01(p * 3), ...t(q * distance * 2.2) };
    case 'typewriter':
      return { opacity: p > 0 ? 1 : 0 };
    case 'fade-up':
    default:
      return { opacity: clamp01(p), ...t(q * distance) };
  }
}

export function split(text: string, ms: number, options: SplitOptions = {}) {
  const {
    by = 'words',
    preset = 'fade-up',
    start = 0,
    duration = preset === 'typewriter' ? 1 : 600,
    order = 'start',
    distance = 0.4,
    blur = 12,
    exit,
    align = 'start',
    style,
    pieceStyle,
  } = options;
  const stagger = options.stagger ?? (by === 'chars' ? 30 : by === 'lines' ? 160 : 80);
  // Line height (in em) of each piece, used to express em distances as transform percentages
  const lhRaw = (pieceStyle as any)?.lineHeight ?? (style as any)?.lineHeight;
  const lineHeight = typeof lhRaw === 'number' && lhRaw > 0 && lhRaw < 4 ? lhRaw : 1.2;
  const ease = easeOf(options.ease ?? (preset === 'drop' ? 'out-back' : 'arrive'));

  // Lines → words → pieces. Pieces keep their word together so text still wraps at spaces.
  const lines = String(text ?? '').split('\n');
  type Piece = { text: string; index: number };
  const structure: Piece[][][] = []; // lines → words → pieces
  let count = 0;
  lines.forEach((line, li) => {
    const words = line.split(/\s+/).filter(Boolean);
    const lineWords: Piece[][] = [];
    if (by === 'lines') {
      lineWords.push([{ text: words.join(' '), index: li }]);
    } else {
      for (const word of words) {
        if (by === 'chars') lineWords.push(Array.from(word).map((ch) => ({ text: ch, index: count++ })));
        else lineWords.push([{ text: word, index: count++ }]);
      }
    }
    structure.push(lineWords);
  });
  const n = by === 'lines' ? lines.length : count;

  const pieceProgress = (index: number) => {
    const enterAt = start + orderIndex(index, n, order) * stagger;
    let p = ease(clamp01((ms - enterAt) / Math.max(1, duration)));
    let exitPreset: SplitPreset | null = null;
    let ep = 0;
    if (exit) {
      const xEase = easeOf(exit.ease ?? 'leave');
      const xStagger = exit.stagger ?? stagger;
      const xDuration = exit.duration ?? duration;
      const exitAt = exit.at + orderIndex(index, n, exit.order ?? order) * xStagger;
      ep = xEase(clamp01((ms - exitAt) / Math.max(1, xDuration)));
      if (ep > 0) exitPreset = exit.preset ?? preset;
    }
    return { p, exitPreset, ep };
  };

  const renderPiece = (piece: Piece, key: string) => {
    const { p, exitPreset, ep } = pieceProgress(piece.index);
    const s = exitPreset ? presetStyle(exitPreset, 1 - ep, distance, blur, lineHeight) : presetStyle(preset, p, distance, blur, lineHeight);
    return (
      <span key={key} style={{ display: 'flex', position: 'relative', whiteSpace: 'pre', ...pieceStyle, ...s }}>
        {piece.text}
      </span>
    );
  };

  const justify = align === 'center' ? 'center' : align === 'end' ? 'flex-end' : 'flex-start';
  return (
    <div style={{ display: 'flex', flexDirection: 'column', alignItems: justify, ...style }}>
      {structure.map((lineWords, li) => (
        <div key={`l${li}`} style={{ display: 'flex', flexWrap: 'wrap', justifyContent: justify }}>
          {lineWords.map((pieces, wi) => (
            <div key={`w${wi}`} style={{ display: 'flex', marginRight: wi < lineWords.length - 1 ? '0.25em' : 0 }}>
              {pieces.map((piece, pi) => renderPiece(piece, `p${pi}`))}
            </div>
          ))}
        </div>
      ))}
    </div>
  );
}
