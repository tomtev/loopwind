/**
 * Colour normalisation for loopwind.json colours.
 *
 * shadcn themes come as hex, hsl(), oklch() (shadcn v4) or bare HSL channels ("222.2 84% 4.9%", shadcn v3
 * CSS variables). Templates read config.colors directly (SVG fills, brightness checks) and tw() applies
 * opacity modifiers (bg-primary/50), so every colour is turned into #rrggbb (or #rrggbbaa) once.
 */

const clamp01 = (x: number) => Math.max(0, Math.min(1, x));
const hex2 = (x: number) => Math.round(clamp01(x) * 255).toString(16).padStart(2, '0');

function toHexString(r: number, g: number, b: number, a = 1): string {
  return '#' + hex2(r) + hex2(g) + hex2(b) + (a < 1 ? hex2(a) : '');
}

/** "50%" → 0.5, "0.5" → 0.5 (or with `scale` for plain numbers, e.g. 255 for rgb channels) */
function num(part: string, scale = 1): number {
  const p = part.trim();
  if (p.endsWith('%')) return parseFloat(p) / 100;
  return parseFloat(p) / scale;
}

function hue(part: string): number {
  const p = part.trim().toLowerCase();
  const v = parseFloat(p);
  if (p.endsWith('turn')) return v * 360;
  if (p.endsWith('rad')) return (v * 180) / Math.PI;
  if (p.endsWith('grad')) return v * 0.9;
  return v;
}

/** Split "a b c / d" or "a, b, c, d" into channels and alpha */
function channels(body: string): { parts: string[]; alpha: number } {
  const [main, slashAlpha] = body.split('/');
  const parts = main.split(/[\s,]+/).filter(Boolean);
  let alpha = 1;
  if (slashAlpha !== undefined) alpha = num(slashAlpha);
  else if (parts.length === 4) alpha = num(parts.pop()!);
  return { parts, alpha: clamp01(alpha) };
}

function hslToRgb(h: number, s: number, l: number): [number, number, number] {
  h = ((h % 360) + 360) % 360;
  const c = (1 - Math.abs(2 * l - 1)) * s;
  const x = c * (1 - Math.abs(((h / 60) % 2) - 1));
  const m = l - c / 2;
  const [r, g, b] =
    h < 60 ? [c, x, 0] : h < 120 ? [x, c, 0] : h < 180 ? [0, c, x] : h < 240 ? [0, x, c] : h < 300 ? [x, 0, c] : [c, 0, x];
  return [r + m, g + m, b + m];
}

function oklabToRgb(L: number, a: number, b: number): [number, number, number] {
  const l_ = L + 0.3963377774 * a + 0.2158037573 * b;
  const m_ = L - 0.1055613458 * a - 0.0638541728 * b;
  const s_ = L - 0.0894841775 * a - 1.291485548 * b;
  const l = l_ ** 3;
  const m = m_ ** 3;
  const s = s_ ** 3;
  const lin = [
    4.0767416621 * l - 3.3077115913 * m + 0.2309699292 * s,
    -1.2684380046 * l + 2.6097574011 * m - 0.3413193965 * s,
    -0.0041960863 * l - 0.7034186147 * m + 1.707614701 * s,
  ];
  const gamma = (x: number) => (x <= 0.0031308 ? 12.92 * x : 1.055 * Math.pow(x, 1 / 2.4) - 0.055);
  return lin.map((x) => clamp01(gamma(x))) as [number, number, number];
}

/**
 * Convert a CSS colour to #rrggbb / #rrggbbaa. Returns the input unchanged when it isn't a format
 * handled here (named colours, var(), gradients...).
 */
export function normalizeColor(input: string): string {
  if (typeof input !== 'string') return input;
  const color = input.trim();
  const lower = color.toLowerCase();

  // Hex: #rgb, #rgba, #rrggbb, #rrggbbaa
  const hex = lower.match(/^#([0-9a-f]{3,8})$/);
  if (hex) {
    let h = hex[1];
    if (h.length === 3 || h.length === 4) h = h.split('').map((c) => c + c).join('');
    if (h.length === 8 && h.endsWith('ff')) h = h.slice(0, 6);
    return h.length === 6 || h.length === 8 ? '#' + h : color;
  }

  const fn = lower.match(/^(rgba?|hsla?|oklch|oklab)\((.*)\)$/);
  if (fn) {
    const [, name, body] = fn;
    const { parts, alpha } = channels(body);
    if (parts.length < 3) return color;
    if (name.startsWith('rgb')) {
      return toHexString(num(parts[0], 255), num(parts[1], 255), num(parts[2], 255), alpha);
    }
    if (name.startsWith('hsl')) {
      return toHexString(...hslToRgb(hue(parts[0]), num(parts[1], 100), num(parts[2], 100)), alpha);
    }
    if (name === 'oklch') {
      const L = num(parts[0]);
      const C = parts[1].endsWith('%') ? (parseFloat(parts[1]) / 100) * 0.4 : parseFloat(parts[1]);
      const H = (hue(parts[2]) * Math.PI) / 180;
      return toHexString(...oklabToRgb(L, C * Math.cos(H), C * Math.sin(H)), alpha);
    }
    if (name === 'oklab') {
      const ab = (p: string) => (p.endsWith('%') ? (parseFloat(p) / 100) * 0.4 : parseFloat(p));
      return toHexString(...oklabToRgb(num(parts[0]), ab(parts[1]), ab(parts[2])), alpha);
    }
  }

  // Bare HSL channels from shadcn v3 CSS variables: "222.2 84% 4.9%"
  const bare = lower.match(/^(-?[\d.]+)(?:deg)?\s+([\d.]+)%\s+([\d.]+)%$/);
  if (bare) {
    return toHexString(...hslToRgb(parseFloat(bare[1]), parseFloat(bare[2]) / 100, parseFloat(bare[3]) / 100));
  }

  return color;
}

/** Normalise every colour in a loopwind config (returns a new config object) */
export function normalizeConfigColors<T extends { colors?: Record<string, string> } | null | undefined>(config: T): T {
  if (!config || !config.colors) return config;
  const colors: Record<string, string> = {};
  for (const [key, value] of Object.entries(config.colors)) colors[key] = normalizeColor(value);
  return { ...config, colors };
}

/** Apply an opacity (0–1) to a colour: rgba() for colours we can parse, otherwise the colour unchanged */
export function colorWithOpacity(color: string, opacity: number): string {
  const hex = normalizeColor(color);
  const m = hex.match(/^#([0-9a-f]{6})([0-9a-f]{2})?$/i);
  if (!m) return color;
  const n = parseInt(m[1], 16);
  const base = m[2] ? parseInt(m[2], 16) / 255 : 1;
  const a = Math.round(base * opacity * 1000) / 1000;
  return `rgba(${(n >> 16) & 255}, ${(n >> 8) & 255}, ${n & 255}, ${a})`;
}
