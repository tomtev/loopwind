export const meta = {
  name: 'ring-text-product',
  description: 'A square ad where a big ring of repeating text ("New season · Free shipping") turns slowly around a large product photo and fills the frame; the ring sizes its text so the phrase repeats a whole number of times and the loop is seamless. Colours from loopwind.json: background, foreground, primary, primary-foreground, muted-foreground',
  type: 'video',
  size: { width: 1080, height: 1080 },
  // The ring turns exactly one phrase per loop
  video: { fps: 30, duration: 8 },
  props: {
    brand: 'string?',
    ring: 'string?',
    name: 'string?',
    price: 'string?',
    cta: 'string?',
    photo: 'string?',
  },
};

// ── Text on a path, spaced by glyph width ───────────────────────────────────
// textPath.onPath spaces characters evenly along the path parameter, so narrow and wide letters get
// the same gap and curves that aren't arc-length parametrised bunch up. Here each character is placed
// by arc length using approximate Inter Bold advance widths (em), one textPath.onPath call per
// character, so every character can also animate on its own.
const ADV = {
  A: .72, B: .68, C: .72, D: .74, E: .62, F: .6, G: .76, H: .76, I: .3, J: .56, K: .7, L: .58, M: .9, N: .76, O: .78, P: .66, Q: .78, R: .68, S: .66, T: .64, U: .74, V: .7, W: 1, X: .7, Y: .68, Z: .64,
  a: .56, b: .6, c: .54, d: .6, e: .57, f: .37, g: .6, h: .6, i: .27, j: .28, k: .55, l: .27, m: .9, n: .6, o: .59, p: .6, q: .6, r: .4, s: .52, t: .38, u: .6, v: .55, w: .82, x: .55, y: .55, z: .52,
  ' ': .26, '·': .34, '.': .27, ',': .27, '%': .85, '$': .62, '!': .3, '-': .4, '&': .72, "'": .22, '’': .22, ':': .27, '+': .62, '/': .4, '?': .52, '×': .6,
};
const adv = (ch) => ADV[ch] ?? (/[0-9]/.test(ch) ? .62 : .62);
/** Width of a text in em (font size 1) */
const textWidth = (text, tracking = 0) => [...text].reduce((w, ch) => w + adv(ch) + tracking, 0);
const clamp01 = (x) => Math.max(0, Math.min(1, x));
const easeOut = (x) => 1 - Math.pow(1 - x, 3);

/** A path sampled by arc length: fn(u) gives {x, y} for u in 0..1; at(s) gives {x, y, angle} s px along it */
function makePath(fn, n = 720) {
  const pts = [];
  const len = [0];
  for (let i = 0; i <= n; i++) {
    pts.push(fn(i / n));
    if (i) len.push(len[i - 1] + Math.hypot(pts[i].x - pts[i - 1].x, pts[i].y - pts[i - 1].y));
  }
  const L = len[n];
  const at = (s) => {
    s = Math.max(0, Math.min(L, s));
    let lo = 0;
    let hi = n;
    while (hi - lo > 1) {
      const m = (lo + hi) >> 1;
      if (len[m] <= s) lo = m;
      else hi = m;
    }
    const f = (s - len[lo]) / (len[hi] - len[lo] || 1);
    const a = pts[lo];
    const b = pts[hi];
    return { x: a.x + (b.x - a.x) * f, y: a.y + (b.y - a.y) * f, angle: (Math.atan2(b.y - a.y, b.x - a.x) * 180) / Math.PI };
  };
  return { L, at };
}

/**
 * Characters of `text` along `path`, starting `start` px in. wrap: positions wrap around a closed path;
 * otherwise characters past either end are left out. color(i, ch) gives a token name per character;
 * anim(i) gives { opacity, dy, scale } (dy moves across the path).
 */
function pathText(textPath, text, path, { size, start = 0, tracking = 0, wrap = false, weight = 800, color, anim }) {
  const out = [];
  let s = start;
  [...text].forEach((ch, i) => {
    const w = (adv(ch) + tracking) * size;
    let c = s + w / 2;
    s += w;
    if (ch === ' ') return;
    if (wrap) c = ((c % path.L) + path.L) % path.L;
    else if (c < 0 || c > path.L) return;
    const a = anim ? anim(i) : { opacity: 1, dy: 0, scale: 1 };
    if (a.opacity <= 0.001) return;
    const p = path.at(c);
    out.push(
      <div key={i} style={{ display: 'flex', position: 'absolute', left: 0, top: 0 }}>
        {textPath.onPath(ch, () => p, {
          color: typeof color === 'function' ? color(i, ch) : color,
          style: {
            fontSize: size,
            fontWeight: weight,
            lineHeight: 1,
            whiteSpace: 'pre',
            opacity: a.opacity,
            transform: `translate(-50%, -50%) rotate(${p.angle}deg) translateY(${a.dy || 0}px) scale(${a.scale ?? 1})`,
          },
        })}
      </div>
    );
  });
  return out;
}

/** Letter-by-letter write-on (and optional write-off) timing for character i at time ms */
function writeOn(ms, i, { at = 300, stagger = 45, dur = 420, outAt, outStagger = 16, outDur = 280 } = {}) {
  const a = clamp01((ms - at - i * stagger) / dur);
  let opacity = a;
  let dy = (1 - easeOut(a)) * 34;
  const scale = 0.72 + 0.28 * easeOut(a);
  if (outAt !== undefined) {
    const b = clamp01((ms - outAt - i * outStagger) / outDur);
    opacity *= 1 - b;
    dy -= easeOut(b) * 24;
  }
  return { opacity, dy, scale };
}

// Perceived brightness 0-1 of a hex colour (non-hex colours count as light)
function brightness(color) {
  const h = String(color || '').replace('#', '');
  if (!/^[0-9a-f]{3}([0-9a-f]{3})?$/i.test(h)) return 1;
  const f = h.length === 3 ? h.split('').map((x) => x + x).join('') : h;
  const [r, g, b] = [0, 2, 4].map((i) => parseInt(f.slice(i, i + 2), 16) / 255);
  return 0.299 * r + 0.587 * g + 0.114 * b;
}
const stands = (c, a, b) => Math.abs(brightness(c[a]) - brightness(c[b])) > 0.25;

function Arrow({ color, size = 26 }) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24">
      <path d="M5 12 H18 M13 6 L19 12 L13 18" stroke={color} strokeWidth="2.6" fill="none" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  );
}
// ─────────────────────────────────────────────────────────────────────────────

const C = 540;
const R = 424;

export default function RingTextProduct({
  tw,
  fit,
  image,
  config,
  textPath,
  progress = 0,
  brand = 'Northwind',
  ring = 'New season · Free shipping ·',
  name = 'Taffy Keyboard',
  price = '$89',
  cta = 'Shop now',
  photo = 'keyboard.jpg',
}) {
  const c = config.colors;
  const hl = stands(c, 'primary', 'background') ? 'primary' : 'foreground';
  const src = image(photo);

  // Clockwise circle from the top; the phrase repeats a whole number of times around it
  const circle = makePath((u) => {
    const a = u * Math.PI * 2 - Math.PI / 2;
    return { x: C + R * Math.cos(a), y: C + R * Math.sin(a) };
  }, 1440);
  const unitText = ring.trim() + ' ';
  const em = textWidth(unitText, 0.02);
  const repeats = Math.max(1, Math.round(circle.L / (em * 66)));
  const size = circle.L / (repeats * em);
  const unit = em * size;

  return (
    <div style={tw('flex w-full h-full bg-background relative overflow-hidden')}>
      <div style={tw('flex absolute inset-0')}>
        {pathText(textPath, unitText.repeat(repeats), circle, {
          size,
          tracking: 0.02,
          wrap: true,
          start: unit * progress,
          color: (i, ch) => (ch === '·' ? hl : 'foreground'),
        })}
      </div>

      <div
        style={{
          ...tw('flex absolute rounded-[56px] overflow-hidden'),
          left: C - 270,
          top: C - 270,
          width: 540,
          height: 540,
          boxShadow: '0 30px 80px rgba(0,0,0,0.18)',
        }}
      >
        <img src={src} style={{ width: 540, height: 540, objectFit: 'cover' }} />
      </div>

      <div style={tw('flex absolute top-12 left-12 items-center gap-3')}>
        <div style={tw(`flex w-7 h-7 rounded-full bg-${hl}`)} />
        <span style={tw('text-3xl font-bold tracking-tight text-foreground')}>{brand}</span>
      </div>
      <div style={{ ...tw('flex flex-col absolute left-12 bottom-12'), width: 280 }}>
        <span style={fit(name, { width: 280, lines: 1, max: 32, min: 18, className: 'font-bold text-foreground' })}>{name}</span>
        <span style={tw('text-3xl text-muted-foreground mt-1')}>{price}</span>
      </div>
      <div style={tw('flex absolute right-12 bottom-12 items-center gap-3 px-8 py-4 rounded-full bg-primary')}>
        <span style={fit(cta, { width: 200, lines: 1, max: 28, min: 16, className: 'font-bold text-primary-foreground' })}>{cta}</span>
        <Arrow color={c['primary-foreground']} size={24} />
      </div>
    </div>
  );
}
