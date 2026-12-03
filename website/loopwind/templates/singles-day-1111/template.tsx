export const meta = {
  name: 'singles-day-1111',
  description: "A 9:16 11.11 story built like a slot machine: the four tall 1s are reels of product photos that spin with motion blur and lock one at a time with a clunk, each on a deal, before the names, prices, offer and button come in. Sits on the brand's darkest colour and fades back to it so it loops.",
  type: 'video',
  size: { width: 1080, height: 1920 },
  video: { fps: 30, duration: 8 },
  props: {
    brand: 'string?',
    headline: 'string?',
    products: { type: 'list', label: 'Reel products', optional: true, min: 4, max: 4, item: { name: 'string', price: 'string', image: 'string' } },
    offer: 'string?',
    cta: 'string?',
    note: 'string?',
  },
};

const W = 1080;
const FPS = 30;
const D = 8000;

function brightness(color) {
  const h = String(color || '').replace('#', '');
  if (!/^[0-9a-f]{3}([0-9a-f]{3})?$/i.test(h)) return 1;
  const f = h.length === 3 ? h.split('').map((x) => x + x).join('') : h;
  const [r, g, b] = [0, 2, 4].map((i) => parseInt(f.slice(i, i + 2), 16) / 255);
  return 0.299 * r + 0.587 * g + 0.114 * b;
}
const clamp = (x) => Math.max(0, Math.min(1, x));
const easeOut = (t) => 1 - Math.pow(1 - clamp(t), 3);
const easeBack = (t, k = 1.70158) => {
  const x = clamp(t);
  return 1 + (k + 1) * Math.pow(x - 1, 3) + k * Math.pow(x - 1, 2);
};

// A display "1" in a w × h box: the stem on the right, the flag on the left
const one = (w, h) => `M${w * 0.3} 0 H${w} V${h} H${w * 0.3} V${h * 0.27} L0 ${h * 0.33} V${h * 0.14} Z`;

const DW = 230; // digit width
const DH = 660; // digit height
const TILE = 330; // reel tile height
const TOP = 600;
// x of each digit; the dot sits between the pairs
const XS = [30, 270, 580, 820];
const DOT_X = 513;
const SPIN0 = 700;
const STOPS = [1900, 2300, 2700, 3100];
const LAPS = 5;

export default function SinglesDay1111({
  tw,
  fit,
  image,
  config,
  frame,
  brand = 'Candy Desk Studio',
  headline = "Singles' Day",
  products = [
    { name: 'Pink Fizz Keyboard', price: '$75', image: 'bubblegum-keyboard.jpg' },
    { name: 'Icy Glide Mouse', price: '$35', image: 'frosted-mouse.jpg' },
    { name: 'Gummy Keycap Set', price: '$25', image: 'keycaps.jpg' },
    { name: 'Mint Mini Board', price: '$85', image: 'mint-keyboard.jpg' },
  ],
  offer = 'Half off, for one day only.',
  cta = 'Grab your 11.11 deal',
  note = 'Deals close at 23:59 on 11.11',
}) {
  const c = config.colors;
  const fs = (text, width, max, min, className, lines = 1) => fit(text, { width, lines, max, min, className }).fontSize;
  // A night-time sale: the darker of background/foreground is the canvas
  const darkBg = brightness(c.background) < brightness(c.foreground);
  const bg = darkBg ? 'background' : 'foreground';
  const ink = darkBg ? 'foreground' : 'background';
  const hl = Math.abs(brightness(c.primary) - brightness(c[bg])) > 0.25 ? 'primary' : ink;
  const hlFg = hl === 'primary' ? 'primary-foreground' : bg;
  const ms = (frame / FPS) * 1000;
  const out = 1 - clamp((ms - (D - 600)) / 533);
  const n = products.length;
  const shots = products.map((p) => image(p.image));

  // Reel position (px scrolled) for reel r at time t
  const reelPos = (r, t) => {
    const target = (LAPS * n + r) * TILE;
    const p = clamp((t - SPIN0) / (STOPS[r] - SPIN0));
    // Kick off fast, then decelerate into a small overshoot (the clunk)
    return target * easeBack(p, 0.9);
  };
  const appear = easeOut(ms / 600);
  const win = easeOut((ms - 3200) / 500) - easeOut((ms - 3700) / 500);

  const Reel = ({ r }) => {
    const pos = reelPos(r, ms);
    const speed = Math.abs(reelPos(r, ms + 33) - pos);
    const blur = Math.min(10, speed / 24);
    const centre = (DH - TILE) / 2;
    const first = Math.floor((pos - centre) / TILE) - 1;
    const tiles = [];
    for (let j = first; j < first + 4; j++) {
      const k = ((j % n) + n) % n;
      tiles.push(
        <div key={j} style={{ display: 'flex', position: 'absolute', left: 0, top: centre + j * TILE - pos, width: DW, height: TILE, padding: 8 }}>
          <div style={tw('flex w-full h-full rounded-2xl overflow-hidden')}>
            <img src={shots[k]} style={{ width: DW - 16, height: TILE - 16, objectFit: 'cover' }} />
          </div>
        </div>
      );
    }
    const landed = ms > STOPS[r];
    const bump = landed ? Math.sin(clamp((ms - STOPS[r]) / 260) * Math.PI) * 0.04 : 0;
    return (
      <div style={{ display: 'flex', position: 'absolute', left: XS[r], top: TOP, width: DW, height: DH, transform: `scale(${1 + bump + win * 0.03})`, opacity: appear, filter: 'drop-shadow(0 24px 40px rgba(0,0,0,0.35))' }}>
        <div style={{ ...tw('flex w-full h-full bg-card relative overflow-hidden'), clipPath: `path('${one(DW, DH)}')` }}>
          <div style={{ display: 'flex', position: 'absolute', left: 0, top: 0, width: DW, height: DH, filter: blur > 0.3 ? `blur(${blur}px)` : 'none' }}>{tiles}</div>
          {/* Shade at the reel's top and bottom, like a slot window */}
          <div style={{ display: 'flex', position: 'absolute', left: 0, top: 0, width: DW, height: DH, backgroundImage: 'linear-gradient(180deg, rgba(0,0,0,0.38) 0%, rgba(0,0,0,0) 22%, rgba(0,0,0,0) 78%, rgba(0,0,0,0.38) 100%)' }} />
        </div>
      </div>
    );
  };

  return (
    <div style={tw(`flex w-full h-full relative overflow-hidden bg-${bg}`)}>
      <div style={{ display: 'flex', position: 'absolute', left: 0, top: 0, width: W, height: 1920, opacity: out }}>
        {/* Glow behind the reels */}
        <div style={{ display: 'flex', position: 'absolute', left: 40, top: TOP - 160, width: 1000, height: DH + 320, borderRadius: 999, backgroundImage: `radial-gradient(closest-side, ${c[hl]}${win > 0 ? '66' : '40'}, ${c[hl]}00)`, opacity: appear }} />

        <span style={{ ...tw(`absolute font-bold tracking-tight text-${ink}`), left: 90, top: 330, fontSize: fs(brand, 600, 30, 18, 'font-bold tracking-tight'), opacity: easeOut((ms - 200) / 500) }}>{brand}</span>
        <div style={{ ...tw('flex absolute'), left: 90, top: 390, width: 900, opacity: easeOut((ms - 300) / 600), transform: `translateY(${(1 - easeOut((ms - 300) / 600)) * 30}px)` }}>
          <span style={{ ...tw(`font-bold tracking-tighter text-${ink}`), fontSize: fs(headline, 900, 110, 52, 'font-bold tracking-tighter'), lineHeight: 1 }}>{headline}</span>
        </div>

        {[0, 1, 2, 3].map((r) => (
          <Reel key={r} r={r} />
        ))}
        {/* The dot of 11.11 */}
        <div style={{ ...tw(`flex absolute rounded-full bg-${hl}`), left: DOT_X, top: TOP + DH - 64, width: 58, height: 58, opacity: appear, transform: `scale(${1 + win * 0.25})` }} />

        {/* What each reel landed on */}
        {products.slice(0, 4).map((p, r) => {
          const t = easeOut((ms - STOPS[r] - 150) / 400);
          return (
            <div key={r} style={{ ...tw('flex flex-col absolute items-center'), left: XS[r] - 14, top: TOP + DH + 30, width: DW + 28, opacity: t, transform: `translateY(${(1 - t) * 16}px)` }}>
              <span style={{ ...tw(`font-bold text-${hl}`), fontSize: fs(p.price, DW, 46, 26, 'font-bold') }}>{p.price}</span>
              <span style={{ ...tw(`text-${ink} text-center`), fontSize: fs(p.name, DW + 20, 22, 14, '', 2), lineHeight: 1.15, opacity: 0.75 }}>{p.name}</span>
            </div>
          );
        })}

        {/* Offer and CTA */}
        <div style={{ ...tw('flex flex-col absolute items-center'), left: 90, top: 1480, width: 900 }}>
          <div style={{ display: 'flex', width: 900, justifyContent: 'center', opacity: easeOut((ms - 3400) / 600), transform: `translateY(${(1 - easeOut((ms - 3400) / 600)) * 24}px)` }}>
            <span style={fit(offer, { width: 900, lines: 2, max: 76, min: 36, className: `font-bold tracking-tighter leading-none text-center text-balance text-${ink}` })}>{offer}</span>
          </div>
          <div style={{ ...tw(`flex items-center gap-3 px-12 py-6 mt-10 rounded-full bg-${hl}`), opacity: clamp(easeBack((ms - 3900) / 650)), transform: `scale(${0.8 + 0.2 * easeBack((ms - 3900) / 650)})` }}>
            <span style={{ ...tw(`font-bold text-${hlFg}`), fontSize: fs(cta, 560, 36, 22, 'font-bold') }}>{cta}</span>
            <svg width="28" height="28" viewBox="0 0 24 24">
              <path d="M5 12 H18 M13 6 L19 12 L13 18" stroke={c[hlFg]} strokeWidth="2.8" fill="none" strokeLinecap="round" strokeLinejoin="round" />
            </svg>
          </div>
          <span style={{ ...tw(`text-${ink} mt-5`), fontSize: fs(note, 800, 28, 18, ''), opacity: easeOut((ms - 4200) / 600) * 0.7 }}>{note}</span>
        </div>
      </div>
    </div>
  );
}
