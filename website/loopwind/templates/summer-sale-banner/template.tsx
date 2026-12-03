export const meta = {
  name: 'summer-sale-banner',
  description: 'A seamless 1200×628 summer sale banner: on the right, the product floats and bobs above the water against a low sun, and its reflection ripples below the waterline in wavering slices while sun glints shimmer across the water. On the left sit your headline, offer line and Shop button. Colours come from loopwind.json: background, foreground, primary, primary-foreground (or background where it contrasts better) and muted-foreground',
  type: 'video',
  size: { width: 1200, height: 628 },
  video: { fps: 30, duration: 6 },
  props: {
    brand: 'string?',
    headline: 'string?',
    sub: 'string?',
    cta: 'string?',
    photo: 'string?',
  },
};

const FPS = 30;
const FRAMES = 6 * FPS;
// Scene panel on the right
const P = { x: 610, y: 28, w: 562, h: 572 };
const HORIZON = 372; // panel coords
const CARD = { w: 230, h: 270 };

function brightness(color) {
  const h = String(color || '').replace('#', '');
  if (!/^[0-9a-f]{3}([0-9a-f]{3})?$/i.test(h)) return 1;
  const f = h.length === 3 ? h.split('').map((x) => x + x).join('') : h;
  const [r, g, b] = [0, 2, 4].map((i) => parseInt(f.slice(i, i + 2), 16) / 255);
  return 0.299 * r + 0.587 * g + 0.114 * b;
}
const contrast = (a, b) => Math.abs(brightness(a) - brightness(b));
function hash(a, b) {
  let h = Math.imul(a + 5, 374761393) ^ Math.imul(b + 17, 668265263);
  h = Math.imul(h ^ (h >>> 13), 1274126177);
  return ((h ^ (h >>> 16)) >>> 0) / 4294967296;
}

export default function SummerSaleBanner({
  tw,
  fit,
  image,
  config,
  frame,
  brand = 'Courtside',
  headline = 'The Summer Sale',
  sub = 'Up to 40% off hats, shades and everything for long days outside.',
  cta = 'Shop the sale',
  photo = 'bucket-hat.jpg',
}) {
  const c = config.colors;
  const fs = (text, width, max, min, className, lines = 1) => fit(text, { width, lines, max, min, className }).fontSize;
  // Things drawn on the brand colour: primary-foreground, or background if it stands out more
  const ink = contrast(c['primary-foreground'], c.primary) >= contrast(c.background, c.primary) ? 'primary-foreground' : 'background';
  // The button sits on the page background
  const btn = contrast(c.primary, c.background) > 0.25 ? 'primary' : 'foreground';
  const btnFg = btn === 'primary' ? 'primary-foreground' : 'background';

  const phase = (frame % FRAMES) / FRAMES; // 0 → just under 1: every motion completes whole cycles
  const TAU = Math.PI * 2;
  const bob = Math.sin(TAU * 2 * phase) * 9;
  const tilt = Math.sin(TAU * 2 * phase + 0.9) * 2.2;
  const src = image(photo);

  const cardX = P.w / 2 - CARD.w / 2 + 40;
  const cardY = HORIZON - CARD.h + 18 + bob;
  const sun = { x: P.w / 2 - 90, y: HORIZON - 40, r: 128 };

  // Reflection: the card flipped, cut into thin slices that each sway sideways
  const STRIP = 8;
  const REFL = 190;
  const strips = [];
  for (let j = 0; j < REFL / STRIP; j++) {
    const y = HORIZON + j * STRIP;
    const depth = j / (REFL / STRIP);
    const dx = Math.sin(TAU * (3 * phase + j * 0.11)) * (2 + depth * 10);
    // Mirror line is the card's bottom edge (at the waterline)
    const mirror = cardY + CARD.h;
    const srcTop = 2 * mirror - y - STRIP; // the card row this slice shows, flipped
    strips.push(
      <div key={j} style={{ display: 'flex', position: 'absolute', left: cardX + dx, top: y, width: CARD.w, height: STRIP, overflow: 'hidden', opacity: 0.5 * (1 - depth) }}>
        <div style={{ display: 'flex', position: 'absolute', left: 0, top: -(srcTop - cardY) - CARD.h + STRIP, width: CARD.w, height: CARD.h, transform: 'scaleY(-1)' }}>
          <img src={src} style={{ width: CARD.w, height: CARD.h, objectFit: 'cover', transform: `rotate(${-tilt}deg)` }} />
        </div>
      </div>
    );
  }

  // Glints on the water: short dashes that slide sideways (whole laps per loop) and twinkle
  const glints = [];
  for (let i = 0; i < 34; i++) {
    const y = HORIZON + 14 + Math.pow(hash(i, 1), 1.4) * (P.h - HORIZON - 24);
    const near = (y - HORIZON) / (P.h - HORIZON);
    const len = 10 + 34 * hash(i, 2) * (0.4 + near);
    const lane = hash(i, 3) < 0.55; // most glints sit in the sun's path
    const span = lane ? 150 + near * 120 : P.w;
    const x0 = lane ? sun.x - span / 2 : 0;
    const laps = hash(i, 4) < 0.5 ? 1 : -1;
    const x = x0 + ((((hash(i, 5) + laps * phase) % 1) + 1) % 1) * span;
    const tw2 = 0.5 + 0.5 * Math.sin(TAU * (2 * phase + hash(i, 6)));
    glints.push(<rect key={i} x={x} y={y} width={len} height={3 + near * 2} rx="2" fill={c[ink]} opacity={(lane ? 0.75 : 0.35) * tw2} />);
  }

  return (
    <div style={tw('flex w-full h-full relative overflow-hidden bg-background')}>
      {/* Copy */}
      <div style={{ ...tw('flex flex-col absolute justify-center'), left: 64, top: 0, width: 500, height: 628 }}>
        <span style={{ ...tw('font-bold tracking-tight text-foreground'), fontSize: fs(brand, 400, 26, 16, 'font-bold tracking-tight') }}>{brand}</span>
        <div style={{ display: 'flex', width: 500, marginTop: 16 }}>
          <span style={fit(headline, { width: 500, lines: 2, max: 96, min: 44, className: 'font-bold tracking-tighter leading-none text-foreground text-balance' })}>{headline}</span>
        </div>
        <div style={{ display: 'flex', width: 470, marginTop: 20 }}>
          <span style={fit(sub, { width: 470, lines: 2, max: 26, min: 16, className: 'leading-snug text-muted-foreground' })}>{sub}</span>
        </div>
        <div style={tw(`flex self-start items-center gap-3 mt-8 px-8 py-4 rounded-full bg-${btn}`)}>
          <span style={{ ...tw(`font-bold text-${btnFg}`), fontSize: fs(cta, 300, 26, 16, 'font-bold') }}>{cta}</span>
          <svg width="22" height="22" viewBox="0 0 24 24">
            <path d="M5 12 H18 M13 6 L19 12 L13 18" stroke={c[btnFg]} strokeWidth="2.8" fill="none" strokeLinecap="round" strokeLinejoin="round" />
          </svg>
        </div>
      </div>

      {/* Scene */}
      <div style={{ ...tw('flex absolute rounded-[36px] overflow-hidden bg-primary'), left: P.x, top: P.y, width: P.w, height: P.h }}>
        <svg width={P.w} height={P.h} viewBox={`0 0 ${P.w} ${P.h}`} style={{ position: 'absolute', left: 0, top: 0 }}>
          <defs>
            <radialGradient id="glow" cx={sun.x} cy={sun.y} r={sun.r * 2.6} gradientUnits="userSpaceOnUse">
              <stop offset="0" stopColor={c[ink]} stopOpacity="0.4" />
              <stop offset="1" stopColor={c[ink]} stopOpacity="0" />
            </radialGradient>
            <clipPath id="sky">
              <rect x="0" y="0" width={P.w} height={HORIZON} />
            </clipPath>
          </defs>
          <g clipPath="url(#sky)">
            <rect x="0" y="0" width={P.w} height={HORIZON} fill="url(#glow)" />
            <circle cx={sun.x} cy={sun.y} r={sun.r * (1 + Math.sin(TAU * phase) * 0.015)} fill={c[ink]} opacity="0.92" />
          </g>
          {/* Water: the brand colour, a little deeper */}
          <rect x="0" y={HORIZON} width={P.w} height={P.h - HORIZON} fill="#000000" opacity="0.16" />
          {glints}
          {/* Waterline */}
          <rect x="0" y={HORIZON - 1} width={P.w} height="2" fill={c[ink]} opacity="0.35" />
        </svg>
        {strips}
        {/* The floating product */}
        <div style={{ ...tw('flex absolute rounded-[28px] overflow-hidden'), left: cardX, top: cardY, width: CARD.w, height: CARD.h, transform: `rotate(${tilt}deg)`, boxShadow: '0 18px 36px rgba(0,0,0,0.22)' }}>
          <img src={src} style={{ width: CARD.w, height: CARD.h, objectFit: 'cover' }} />
        </div>
      </div>
    </div>
  );
}
