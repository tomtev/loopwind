export const meta = {
  name: 'last-minute-gift-loop',
  description: 'A seamless 4:5 last-minute gift loop: under "Still need a gift?", products crossfade in a card with a slow zoom while a ribbon in your brand colour wraps each one and ties a bow, then unwraps for the next. Name and price change with each product, "Delivered by Christmas" sits beside a van, and a digital gift card line covers anyone too late to ship. Faint snow falls behind. Colours come from loopwind.json: background, foreground, card, primary, primary-foreground and muted-foreground',
  type: 'video',
  size: { width: 1080, height: 1350 },
  // 3 products x 2s; with another count, set duration to 2s per product
  video: { fps: 30, duration: 6 },
  props: {
    brand: 'string?',
    headline: 'string?',
    products: { type: 'list', label: 'Products', optional: true, min: 2, max: 5, item: { name: 'string', price: 'string', photo: 'string' } },
    delivery: 'string?',
    fallback: 'string?',
    cta: 'string?',
  },
};

const W = 1080;
const H = 1350;
const FPS = 30;
const SLOT = 2000;
const FADE = 350;
const CARD = { x: 170, y: 250, w: 740, h: 740 };

// ── Snow ─────────────────────────────────────────────────────────────────────
// Three layers of flakes (small, slow and faint at the back; bigger, faster in front). Each flake lives a
// few seconds: it fades in, falls with a gentle sideways sway and fades out, then reappears somewhere new.
// Its lives repeat exactly once per loop, so the snow loops seamlessly at any frame size.
const SNOW_LAYERS = [
  { n: 46, r: [1.6, 3], speed: 46, op: 0.45, drift: 8 },
  { n: 30, r: [3, 5], speed: 80, op: 0.7, drift: 14 },
  { n: 14, r: [5.5, 8.5], speed: 128, op: 0.92, drift: 22 },
];
function hash(a, b, c) {
  let h = Math.imul(a + 1, 374761393) ^ Math.imul(b + 7, 668265263) ^ Math.imul(c + 13, 2246822519);
  h = Math.imul(h ^ (h >>> 13), 1274126177);
  h ^= h >>> 16;
  return (h >>> 0) / 4294967296;
}
function Snow({ width, height, ms, loopMs, color, layers = [0, 1, 2], density = 1 }) {
  const lives = Math.max(1, Math.round(loopMs / 2600));
  const life = loopMs / lives;
  const area = (width * height) / (1080 * 1080);
  const flakes = [];
  layers.forEach((li) => {
    const L = SNOW_LAYERS[li];
    const n = Math.max(4, Math.round(L.n * area * density));
    const travel = (L.speed * life) / 1000;
    for (let i = 0; i < n; i++) {
      const t = ms / life + hash(li, i, 1) * lives;
      const j = ((Math.floor(t) % lives) + lives) % lives;
      const f = t - Math.floor(t);
      const x = hash(li, i, 10 + j) * width + L.drift * Math.sin(2 * Math.PI * (f * 1.2 + hash(li, i, 90)));
      const y = hash(li, i, 50 + j) * (height + travel * 0.5) - travel * 0.5 + travel * f;
      const r = L.r[0] + (L.r[1] - L.r[0]) * hash(li, i, 70);
      flakes.push(<circle key={`${li}-${i}`} cx={x} cy={y} r={r} fill={color} opacity={L.op * Math.pow(Math.sin(Math.PI * f), 0.6)} />);
    }
  });
  return (
    <svg width={width} height={height} viewBox={`0 0 ${width} ${height}`} style={{ position: 'absolute', left: 0, top: 0 }}>
      {flakes}
    </svg>
  );
}

// Perceived brightness 0-1 of a hex colour (non-hex colours count as light)
function brightness(color) {
  const h = String(color || '').replace('#', '');
  if (!/^[0-9a-f]{3}([0-9a-f]{3})?$/i.test(h)) return 1;
  const f = h.length === 3 ? h.split('').map((x) => x + x).join('') : h;
  const [r, g, b] = [0, 2, 4].map((i) => parseInt(f.slice(i, i + 2), 16) / 255);
  return 0.299 * r + 0.587 * g + 0.114 * b;
}
const contrast = (a, b) => Math.abs(brightness(a) - brightness(b));

const clamp = (x) => Math.max(0, Math.min(1, x));
const easeOut = (t) => 1 - Math.pow(1 - t, 3);
const easeInOut = (t) => (t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2);

export default function LastMinuteGiftLoop({
  tw,
  fit,
  image,
  config,
  frame,
  brand = 'Northwind',
  headline = 'Still need a gift?',
  products = [
    { name: 'Taffy Keyboard', price: '$129', photo: 'taffy-pink.jpg' },
    { name: 'Starfruit Mouse', price: '$49', photo: 'starfruit-2.jpg' },
    { name: 'Tiny Retro PC', price: '$399', photo: 'retro-pc.jpg' },
  ],
  delivery = 'Order by Dec 19 and it arrives by Christmas',
  fallback = 'Too late to ship? Send a digital gift card instantly.',
  cta = 'Shop gifts',
}) {
  const c = config.colors;
  const fs = (text, width, max, min, className, lines = 1) => fit(text, { width, lines, max, min, className }).fontSize;
  const hl = contrast(c.primary, c.background) > 0.25 ? 'primary' : 'foreground';
  const hlFg = hl === 'primary' ? 'primary-foreground' : 'background';
  const list = products.slice(0, 5);
  const n = list.length;
  const LOOP = n * SLOT;
  const FRAMES = Math.round((LOOP / 1000) * FPS);
  const ms = ((frame % FRAMES) * 1000) / FPS;
  const shots = list.map((p) => image(p.photo));
  const cur = Math.floor(ms / SLOT) % n;
  const u = ms % SLOT;

  // Photos: the newest on top, fading in over the one before; each zooms in slowly while it shows
  const layers = list
    .map((_, i) => ({ i, d: (((ms - i * SLOT) % LOOP) + LOOP) % LOOP }))
    .filter((l) => l.d < SLOT + FADE)
    .sort((a, b) => b.d - a.d);

  // Ribbon: wraps on, ties the bow, then unwraps before the next product
  const wrap = u < 1600 ? easeInOut(clamp((u - 250) / 750)) : 1 - easeInOut(clamp((u - 1600) / 400));
  const bow = easeOut(clamp((u - 900) / 350)) * (u < 1600 ? 1 : wrap);
  const RX = 500;
  const RY = 210;
  const textIn = easeOut(clamp(u / 300)) * (1 - clamp((u - 1820) / 180));

  const nameSize = Math.min(...list.map((p) => fs(p.name, 520, 52, 26, 'font-bold tracking-tight')));
  const priceSize = Math.min(...list.map((p) => fs(p.price, 200, 52, 26, 'font-bold')));

  return (
    <div style={tw('flex w-full h-full relative overflow-hidden bg-background')}>
      <div style={{ display: 'flex', position: 'absolute', left: 0, top: 0, width: W, height: H, opacity: 0.3 }}>
        <Snow width={W} height={H} ms={ms} loopMs={LOOP} color={c[hl]} density={0.9} />
      </div>

      <span style={{ ...tw('absolute font-bold tracking-tight text-foreground'), left: 70, top: 64, fontSize: fs(brand, 600, 30, 18, 'font-bold tracking-tight') }}>{brand}</span>
      <div style={{ ...tw('flex absolute justify-center'), left: 70, top: 116, width: W - 140 }}>
        <span style={fit(headline, { width: W - 140, lines: 1, max: 108, min: 48, className: 'font-bold tracking-tighter leading-none text-foreground' })}>{headline}</span>
      </div>

      {/* Product card */}
      <div style={{ ...tw('flex absolute rounded-[44px] overflow-hidden bg-card'), left: CARD.x, top: CARD.y, width: CARD.w, height: CARD.h, boxShadow: '0 30px 70px rgba(0,0,0,0.16)' }}>
        {layers.map(({ i, d }) => (
          <div key={i} style={{ display: 'flex', position: 'absolute', left: 0, top: 0, width: CARD.w, height: CARD.h, opacity: clamp(d / FADE) }}>
            <img src={shots[i]} style={{ width: CARD.w, height: CARD.h, objectFit: 'cover', transform: `scale(${1 + 0.08 * (d / (SLOT + FADE))})` }} />
          </div>
        ))}
        {/* Ribbon wrapped around the card, and the bow where the bands cross */}
        <svg width={CARD.w} height={CARD.h} viewBox={`0 0 ${CARD.w} ${CARD.h}`} style={{ position: 'absolute', left: 0, top: 0 }}>
          <line x1={RX} y1={0} x2={RX} y2={CARD.h} stroke={c[hl]} strokeWidth="30" strokeDasharray={CARD.h} strokeDashoffset={CARD.h * (1 - wrap)} />
          <line x1={0} y1={RY} x2={CARD.w} y2={RY} stroke={c[hl]} strokeWidth="30" strokeDasharray={CARD.w} strokeDashoffset={CARD.w * (1 - wrap)} />
          <g transform={`translate(${RX} ${RY}) scale(${bow * 1.45})`}>
            <path d="M0 0 C -30 -60 -95 -50 -80 -10 C -70 15 -30 10 0 0 Z" fill={c[hl]} />
            <path d="M0 0 C 30 -60 95 -50 80 -10 C 70 15 30 10 0 0 Z" fill={c[hl]} />
            <path d="M-4 4 L -40 70 L -22 66 L -12 84 Z" fill={c[hl]} />
            <path d="M4 4 L 40 70 L 22 66 L 12 84 Z" fill={c[hl]} />
            <circle cx="0" cy="0" r="16" fill={c[hl]} stroke={c[hlFg]} strokeOpacity="0.35" strokeWidth="3" />
          </g>
        </svg>
      </div>

      {/* Name and price of the product showing */}
      <div style={{ ...tw('flex absolute items-baseline justify-between'), left: CARD.x, top: CARD.y + CARD.h + 34, width: CARD.w, opacity: textIn, transform: `translateY(${(1 - textIn) * 14}px)` }}>
        <span style={{ ...tw('font-bold tracking-tight text-foreground'), fontSize: nameSize }}>{list[cur].name}</span>
        <span style={{ ...tw(`font-bold text-${hl}`), fontSize: priceSize }}>{list[cur].price}</span>
      </div>
      <div style={{ ...tw('flex absolute items-center gap-4'), left: CARD.x, top: CARD.y + CARD.h + 112, width: CARD.w }}>
        <svg width="44" height="28" viewBox="0 0 64 40">
          <path d="M4 8 a4 4 0 0 1 4 -4 H38 a3 3 0 0 1 3 3 V30 H4 Z M41 12 H51 a3 3 0 0 1 2.6 1.5 L60 24 V30 H41 Z" fill={c[hl]} />
          <circle cx="16" cy="31" r="5.5" fill={c[hl]} stroke={c.background} strokeWidth="2.5" />
          <circle cx="48" cy="31" r="5.5" fill={c[hl]} stroke={c.background} strokeWidth="2.5" />
        </svg>
        <span style={fit(delivery, { width: CARD.w - 64, lines: 1, max: 30, min: 18, className: 'font-bold text-foreground' })}>{delivery}</span>
      </div>

      {/* Gift card fallback and CTA */}
      <div style={{ ...tw('flex absolute items-center justify-between'), left: 70, right: 70, bottom: 60, height: 100 }}>
        <span style={fit(fallback, { width: 520, lines: 2, max: 26, min: 16, className: 'leading-snug text-muted-foreground' })}>{fallback}</span>
        <div style={{ ...tw(`flex items-center gap-3 px-10 py-5 rounded-full bg-${hl}`), flexShrink: 0 }}>
          <span style={{ ...tw(`font-bold text-${hlFg}`), whiteSpace: 'nowrap', fontSize: fs(cta, 280, 32, 18, 'font-bold') }}>{cta}</span>
          <svg width="26" height="26" viewBox="0 0 24 24">
            <path d="M5 12 H18 M13 6 L19 12 L13 18" stroke={c[hlFg]} strokeWidth="2.8" fill="none" strokeLinecap="round" strokeLinejoin="round" />
          </svg>
        </div>
      </div>
    </div>
  );
}
