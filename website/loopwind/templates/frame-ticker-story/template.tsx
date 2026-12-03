export const meta = {
  name: 'frame-ticker-story',
  description: 'A 9:16 story where a ticker of text runs all the way round the inside edge of the frame on a rounded-rectangle path, around a floating product, headline, price and CTA; the ticker moves one phrase per loop so it loops seamlessly. Colours from loopwind.json: background, foreground, primary, primary-foreground, muted-foreground',
  type: 'video',
  size: { width: 1080, height: 1920 },
  video: { fps: 30, duration: 8 },
  props: {
    brand: 'string?',
    ticker: 'string?',
    headline: 'string?',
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

const W = 1080;
const H = 1920;
const M = 58;
const RR = 150;

/** A clockwise rounded rectangle, u in 0..1 */
function roundedRect(x0, y0, x1, y1, r) {
  const w = x1 - x0 - 2 * r;
  const h = y1 - y0 - 2 * r;
  const arc = (Math.PI * r) / 2;
  const segs = [w, arc, h, arc, w, arc, h, arc];
  const total = segs.reduce((a, b) => a + b, 0);
  return (u) => {
    let d = u * total;
    let i = 0;
    while (i < 7 && d > segs[i]) d -= segs[i++];
    const corner = (cx, cy, from) => {
      const a = from + (d / arc) * (Math.PI / 2);
      return { x: cx + r * Math.cos(a), y: cy + r * Math.sin(a) };
    };
    switch (i) {
      case 0: return { x: x0 + r + d, y: y0 };
      case 1: return corner(x1 - r, y0 + r, -Math.PI / 2);
      case 2: return { x: x1, y: y0 + r + d };
      case 3: return corner(x1 - r, y1 - r, 0);
      case 4: return { x: x1 - r - d, y: y1 };
      case 5: return corner(x0 + r, y1 - r, Math.PI / 2);
      case 6: return { x: x0, y: y1 - r - d };
      default: return corner(x0 + r, y0 + r, Math.PI);
    }
  };
}

export default function FrameTickerStory({
  tw,
  fit,
  image,
  config,
  textPath,
  progress = 0,
  brand = 'Northwind',
  ticker = 'New drop · Lo-Fi Cube Speakers · Free shipping ·',
  headline = 'Small speakers. Big room sound.',
  price = '$79',
  cta = 'Shop now',
  photo = 'speakers.jpg',
}) {
  const c = config.colors;
  const hl = stands(c, 'primary', 'background') ? 'primary' : 'foreground';
  const src = image(photo);

  const frame = makePath(roundedRect(M, M, W - M, H - M, RR), 2400);
  const unitText = ticker.trim() + ' ';
  const em = textWidth(unitText, 0.01);
  const repeats = Math.max(1, Math.round(frame.L / (em * 44)));
  const size = frame.L / (repeats * em);
  const unit = em * size;
  const float = Math.sin(progress * Math.PI * 2) * 14;

  return (
    <div style={tw('flex w-full h-full bg-background relative overflow-hidden')}>
      <div style={tw('flex absolute inset-0')}>
        {pathText(textPath, unitText.repeat(repeats), frame, {
          size,
          tracking: 0.01,
          wrap: true,
          start: unit * progress,
          color: (i, ch) => (ch === '·' ? 'muted-foreground' : hl),
        })}
      </div>

      <div style={{ ...tw('flex flex-col absolute items-center'), left: 140, top: 230, width: W - 280 }}>
        <div style={tw('flex items-center gap-3')}>
          <div style={tw(`flex w-8 h-8 rounded-full bg-${hl}`)} />
          <span style={tw('text-4xl font-bold tracking-tight text-foreground')}>{brand}</span>
        </div>
        <div
          style={{
            ...tw('flex mt-16 rounded-[64px] overflow-hidden'),
            width: 760,
            height: 760,
            boxShadow: '0 36px 90px rgba(0,0,0,0.18)',
            transform: `translateY(${float}px)`,
          }}
        >
          <img src={src} style={{ width: 760, height: 760, objectFit: 'cover' }} />
        </div>
        <div style={{ ...tw('flex justify-center mt-16'), width: 800, height: 230 }}>
          <span style={fit(headline, { lines: 2, max: 104, min: 48, className: 'font-bold tracking-tight text-foreground text-center leading-none' })}>{headline}</span>
        </div>
        <div style={tw('flex items-center gap-8 mt-10')}>
          <span style={tw('text-6xl font-bold text-foreground')}>{price}</span>
          <div style={tw('flex items-center gap-4 px-12 py-6 rounded-full bg-primary')}>
            <span style={fit(cta, { width: 320, lines: 1, max: 40, min: 22, className: 'font-bold text-primary-foreground' })}>{cta}</span>
            <Arrow color={c['primary-foreground']} size={34} />
          </div>
        </div>
      </div>
    </div>
  );
}
