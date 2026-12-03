export const meta = {
  name: 'smile-curve-offer',
  description: 'A square offer ad: the product arrives, then the offer writes itself on letter by letter along a smile-shaped curve beneath it, the price and CTA follow, everything holds, and the letters write off again for a clean loop. The curved offer sizes itself to the curve, so long translations fit. Colours from loopwind.json: background, foreground, primary, primary-foreground, muted-foreground',
  type: 'video',
  size: { width: 1080, height: 1080 },
  video: { fps: 30, duration: 6 },
  props: {
    brand: 'string?',
    offer: 'string?',
    detail: 'string?',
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

const OUT = 5100;

export default function SmileCurveOffer({
  tw,
  fit,
  image,
  config,
  textPath,
  frame = 0,
  brand = 'Lumen Skin',
  offer = 'Buy 2, get 1 free',
  detail = 'Glow Renewal Serum, $48 each. Mix and match the whole range.',
  cta = 'Shop the offer',
  photo = 'serum.jpg',
}) {
  const c = config.colors;
  const ms = (frame / 30) * 1000;
  const hl = stands(c, 'primary', 'background') ? 'primary' : 'foreground';
  const src = image(photo);

  // The smile: a quadratic curve under the product
  const p0 = { x: 110, y: 676 };
  const p1 = { x: 540, y: 900 };
  const p2 = { x: 970, y: 676 };
  const smile = makePath((t) => ({
    x: (1 - t) * (1 - t) * p0.x + 2 * (1 - t) * t * p1.x + t * t * p2.x,
    y: (1 - t) * (1 - t) * p0.y + 2 * (1 - t) * t * p1.y + t * t * p2.y,
  }));
  const tracking = -0.01;
  const em = textWidth(offer, tracking);
  const size = Math.min(118, (smile.L * 0.9) / em);
  const start = (smile.L - em * size) / 2;

  return (
    <div style={tw('flex w-full h-full bg-background relative overflow-hidden')}>
      <div style={tw('flex absolute top-12 left-12 items-center gap-3 ease-out enter-fade-in/0/600 exit-fade-out/5300/400')}>
        <div style={tw(`flex w-8 h-8 rounded-full bg-${hl}`)} />
        <span style={tw('text-3xl font-bold tracking-tight text-foreground')}>{brand}</span>
      </div>

      <div
        style={{
          ...tw('flex absolute rounded-[56px] overflow-hidden ease-out enter-fade-in-up/0/900 exit-fade-out/5300/500'),
          left: 290,
          top: 110,
          width: 500,
          height: 500,
          boxShadow: '0 30px 80px rgba(0,0,0,0.16)',
        }}
      >
        <img src={src} style={{ width: 500, height: 500, objectFit: 'cover' }} />
      </div>

      <div style={tw('flex absolute inset-0')}>
        {pathText(textPath, offer, smile, {
          size,
          start,
          tracking,
          color: () => hl,
          anim: (i) => writeOn(ms, i, { at: 600, stagger: 50, outAt: OUT }),
        })}
      </div>

      <div style={{ ...tw('flex absolute left-14 ease-out enter-fade-in-up/1500/700 exit-fade-out/5300/400'), top: 900, width: 520, height: 120 }}>
        <span style={fit(detail, { lines: 3, max: 30, min: 18, className: 'text-muted-foreground leading-snug' })}>{detail}</span>
      </div>
      <div style={{ ...tw('flex absolute items-center gap-3 px-10 py-5 rounded-full bg-primary ease-spring enter-zoom-in/1750/600 exit-fade-out/5300/400'), right: 56, top: 920 }}>
        <span style={fit(cta, { width: 300, lines: 1, max: 32, min: 18, className: 'font-bold text-primary-foreground' })}>{cta}</span>
        <Arrow color={c['primary-foreground']} size={28} />
      </div>
    </div>
  );
}
