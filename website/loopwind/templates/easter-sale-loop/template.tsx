export const meta = {
  name: 'easter-sale-loop',
  description: "A seamless 4:5 Easter loop: a brand-colour egg falls in and bounces, wobbles, cracks along a zigzag, its top bursts off in pieces and a product pops out like a hatchling with its name and sale price, then everything drops away as the next egg arrives. Headline and button stay fixed.",
  type: 'video',
  size: { width: 1080, height: 1350 },
  video: { fps: 30, duration: 7.8 },
  props: {
    brand: 'string?',
    headline: 'string?',
    products: { type: 'list', label: 'Products', optional: true, min: 3, max: 3, item: { name: 'string', price: 'string', was: 'string', image: 'string' } },
    cta: 'string?',
    note: 'string?',
  },
};

const W = 1080;
const FPS = 30;
const FRAMES = Math.round(7.8 * FPS);
const CYCLE = 2600; // ms per egg

function brightness(color) {
  const h = String(color || '').replace('#', '');
  if (!/^[0-9a-f]{3}([0-9a-f]{3})?$/i.test(h)) return 1;
  const f = h.length === 3 ? h.split('').map((x) => x + x).join('') : h;
  const [r, g, b] = [0, 2, 4].map((i) => parseInt(f.slice(i, i + 2), 16) / 255);
  return 0.299 * r + 0.587 * g + 0.114 * b;
}
const clamp = (x) => Math.max(0, Math.min(1, x));
const easeOut = (t) => 1 - Math.pow(1 - clamp(t), 3);
const easeIn = (t) => Math.pow(clamp(t), 3);
const easeBack = (t) => {
  const x = clamp(t);
  return 1 + 2.70158 * Math.pow(x - 1, 3) + 1.70158 * Math.pow(x - 1, 2);
};
function bounce(t) {
  let x = clamp(t);
  const n = 7.5625;
  const d = 2.75;
  if (x < 1 / d) return n * x * x;
  if (x < 2 / d) return n * (x -= 1.5 / d) * x + 0.75;
  if (x < 2.5 / d) return n * (x -= 2.25 / d) * x + 0.9375;
  return n * (x -= 2.625 / d) * x + 0.984375;
}

// Egg in a w × h box
const egg = (w, h) =>
  `M${w / 2} 0 C${w * 0.93} 0 ${w} ${h * 0.52} ${w} ${h * 0.64} C${w} ${h * 0.87} ${w * 0.79} ${h} ${w / 2} ${h} C${w * 0.21} ${h} 0 ${h * 0.87} 0 ${h * 0.64} C0 ${h * 0.52} ${w * 0.07} 0 ${w / 2} 0 Z`;
// The zigzag crack across the egg at height y
const zig = (w, y) => {
  const n = 7;
  let pts = [];
  for (let i = 0; i <= n; i++) pts.push([(i / n) * w, y + (i % 2 ? -26 : 22)]);
  return pts;
};

const EW = 470;
const EH = 590;
const EX = (W - EW) / 2;
const EY = 450;
const CRACK = EH * 0.5;

export default function EasterSaleLoop({
  tw,
  fit,
  image,
  config,
  frame,
  brand = 'Tiny Meadow',
  headline = 'Spring egg hunt. Up to 25% off.',
  products = [
    { name: 'Plush Bunny Blanket', price: '$26', was: '$34', image: 'bunny.jpg' },
    { name: 'Rainbow Ring Stacker', price: '$29', was: '$38', image: 'stacking-tower.jpg' },
    { name: 'Wooden Waddle Duck', price: '$32', was: '$42', image: 'wooden-duck.jpg' },
  ],
  cta = 'Shop the egg hunt',
  note = 'Until Easter Monday',
}) {
  const c = config.colors;
  const fs = (text, width, max, min, className, lines = 1) => fit(text, { width, lines, max, min, className }).fontSize;
  const hl = Math.abs(brightness(c.primary) - brightness(c.background)) > 0.25 ? 'primary' : 'foreground';
  const hlFg = hl === 'primary' ? 'primary-foreground' : 'background';
  const loopMs = (FRAMES / FPS) * 1000;
  const ms = (((frame % FRAMES) / FPS) * 1000) % loopMs;
  const k = Math.floor(ms / CYCLE) % products.length;
  const t = ms - Math.floor(ms / CYCLE) * CYCLE;
  const p = products[k];

  // Egg: drop and bounce, wobble, crack
  const drop = bounce(t / 620);
  const eggY = EY - (1 - drop) * 1000;
  const wob = t > 620 && t < 1100 ? Math.sin((t - 620) / 50) * 9 * (1 - (t - 620) / 480) : 0;
  const crack = clamp((t - 1080) / 140);
  const lid = easeOut((t - 1220) / 520);
  const rise = easeBack((t - 1260) / 600);
  const leave = easeIn((t - 2250) / 350);
  const labelIn = easeOut((t - 1500) / 450) * (1 - leave);
  const all = 1 - leave;

  const zz = zig(EW, CRACK);
  const topPoly = `0,-40 ${EW},-40 ` + zz.slice().reverse().map((q) => q.join(',')).join(' ');
  const botPoly = zz.map((q) => q.join(',')).join(' ') + ` ${EW},${EH + 40} 0,${EH + 40}`;
  const crackLen = zz.reduce((s, q, i) => (i ? s + Math.hypot(q[0] - zz[i - 1][0], q[1] - zz[i - 1][1]) : 0), 0);
  const speck = [
    [0.3, 0.3, 14], [0.62, 0.2, 10], [0.72, 0.45, 16], [0.25, 0.62, 12], [0.55, 0.72, 18], [0.8, 0.7, 9], [0.42, 0.88, 11], [0.15, 0.45, 8],
  ];
  const Shell = ({ clip }) => (
    <svg width={EW} height={EH} viewBox={`0 0 ${EW} ${EH}`} style={{ position: 'absolute', left: 0, top: 0 }}>
      <defs>
        <clipPath id={`c-${clip}`}>
          <polygon points={clip === 'top' ? topPoly : botPoly} />
        </clipPath>
        <linearGradient id={`g-${clip}`} x1="0" y1="0" x2="1" y2="1">
          <stop offset="0" stopColor="#ffffff" stopOpacity="0.22" />
          <stop offset="0.55" stopColor="#ffffff" stopOpacity="0" />
          <stop offset="1" stopColor="#000000" stopOpacity="0.12" />
        </linearGradient>
      </defs>
      <g clipPath={clip === 'whole' ? undefined : `url(#c-${clip})`}>
        <path d={egg(EW, EH)} fill={c[hl]} />
        <path d={egg(EW, EH)} fill={`url(#g-${clip})`} />
        {speck.map(([x, y, r], i) => (
          <circle key={i} cx={x * EW} cy={y * EH} r={r} fill={c[hlFg]} opacity="0.28" />
        ))}
      </g>
    </svg>
  );

  // Shell crumbs that burst out of the crack
  const crumbs = [];
  if (t > 1180 && t < 1900) {
    const a = (t - 1180) / 720;
    for (let i = 0; i < 9; i++) {
      const ang = -Math.PI * (0.1 + 0.8 * (i / 8));
      const dist = 140 + (i % 3) * 60;
      const x = EX + EW / 2 + Math.cos(ang) * dist * easeOut(a) * 1.4;
      const y = eggY + CRACK + Math.sin(ang) * dist * easeOut(a) + 500 * a * a;
      crumbs.push(<polygon key={i} points="0,0 18,6 6,18" transform={`translate(${x} ${y}) rotate(${i * 50 + a * 300})`} fill={c[hl]} opacity={1 - a} />);
    }
  }

  const headSize = fs(headline, 940, 96, 44, 'font-bold tracking-tighter', 2);
  const PW = 400;
  const PH = 440;
  const prodTop = eggY + EH - 80 - rise * 520;

  return (
    <div style={tw('flex w-full h-full relative overflow-hidden bg-background')}>
      <span style={{ ...tw('absolute font-bold tracking-tight text-foreground'), left: 70, top: 64, fontSize: fs(brand, 600, 30, 18, 'font-bold tracking-tight') }}>{brand}</span>
      <div style={{ ...tw('flex absolute'), left: 70, top: 120, width: 940 }}>
        <span style={{ ...tw('font-bold tracking-tighter text-foreground text-balance'), fontSize: headSize, lineHeight: 1.04 }}>{headline}</span>
      </div>

      {/* The egg and its product */}
      <div style={{ display: 'flex', position: 'absolute', left: 0, top: 0, width: W, height: 1350, opacity: all, transform: `translateY(${leave * 520}px)` }}>
        {/* Product: rises out of the bottom shell; clipped at the shell's rim line so it comes from inside */}
        <div style={{ display: 'flex', position: 'absolute', left: 0, top: 0, width: W, height: eggY + CRACK + 30, overflow: 'hidden' }}>
          <div style={{ ...tw('flex absolute rounded-[48px] overflow-hidden bg-card'), left: (W - PW) / 2, top: prodTop, width: PW, height: PH, opacity: t > 1200 ? 1 : 0, transform: `rotate(${(1 - rise) * 6 - 2}deg)`, boxShadow: '0 20px 40px rgba(0,0,0,0.2)' }}>
            <img src={image(p.image)} style={{ width: PW, height: PH * 1.1, marginTop: -PH * 0.05, objectFit: 'cover' }} />
          </div>
        </div>
        {/* Bottom shell */}
        <div style={{ display: 'flex', position: 'absolute', left: EX, top: eggY, width: EW, height: EH, transform: `rotate(${wob}deg)`, transformOrigin: `${EW / 2}px ${EH}px`, filter: 'drop-shadow(0 26px 30px rgba(0,0,0,0.18))' }}>
          {/* One whole egg until the lid lifts (two clipped halves would show a hairline seam) */}
          <Shell clip={lid > 0 ? 'bot' : 'whole'} />
          {/* The crack drawing itself across the shell */}
          {crack > 0 && lid < 0.05 && (
          <svg width={EW} height={EH} viewBox={`0 0 ${EW} ${EH}`} style={{ position: 'absolute', left: 0, top: 0 }}>
            <polyline points={zz.map((q) => q.join(',')).join(' ')} stroke={c[hlFg]} strokeWidth="7" fill="none" strokeLinejoin="round" strokeDasharray={`${crackLen} ${crackLen}`} strokeDashoffset={crackLen * (1 - crack)} />
          </svg>
          )}
        </div>
        {/* Top shell: flies off */}
        {lid > 0 && (
          <div style={{ display: 'flex', position: 'absolute', left: EX, top: eggY, width: EW, height: EH, transformOrigin: `${EW / 2}px ${EH / 2}px`, transform: `translate(${lid * 360}px, ${-lid * 520}px) rotate(${wob + lid * 70}deg)`, opacity: 1 - clamp((lid - 0.6) / 0.4) }}>
            <Shell clip="top" />
          </div>
        )}
        <svg width={W} height={1350} viewBox={`0 0 ${W} 1350`} style={{ position: 'absolute', left: 0, top: 0 }}>
          {crumbs}
        </svg>
        {/* Name and price */}
        <div style={{ ...tw('flex flex-col absolute items-center'), left: 90, top: eggY + EH + 22, width: 900, opacity: labelIn, transform: `translateY(${(1 - labelIn) * 20}px)` }}>
          <span style={{ ...tw('font-bold text-foreground'), fontSize: fs(p.name, 860, 40, 24, 'font-bold') }}>{p.name}</span>
          <div style={tw('flex items-baseline gap-4 mt-1')}>
            <span style={{ ...tw(`font-bold text-${hl}`), fontSize: 44 }}>{p.price}</span>
            <span style={{ ...tw('text-muted-foreground line-through'), fontSize: 30 }}>{p.was}</span>
          </div>
        </div>
      </div>

      {/* CTA */}
      <div style={{ ...tw('flex absolute items-center justify-between'), left: 70, top: 1220, width: 940 }}>
        <div style={tw(`flex items-center gap-3 px-10 py-5 rounded-full bg-${hl}`)}>
          <span style={{ ...tw(`font-bold text-${hlFg}`), fontSize: fs(cta, 440, 32, 20, 'font-bold') }}>{cta}</span>
          <svg width="26" height="26" viewBox="0 0 24 24">
            <path d="M5 12 H18 M13 6 L19 12 L13 18" stroke={c[hlFg]} strokeWidth="2.8" fill="none" strokeLinecap="round" strokeLinejoin="round" />
          </svg>
        </div>
        <span style={{ ...tw('text-muted-foreground text-right'), fontSize: fs(note, 380, 26, 16, '') }}>{note}</span>
      </div>
    </div>
  );
}
