export const meta = {
  name: 'valentines-gift-feed',
  description: "A 4:5 Valentine's gift ad driven by a heartbeat: a heart-monitor line traces across the frame and each spike makes the heart-shaped product photo pulse and release tiny hearts, as the headline, gift tag, two extra gifts and the button come in. Fades to the empty canvas to loop.",
  type: 'video',
  size: { width: 1080, height: 1350 },
  video: { fps: 30, duration: 7.5 },
  props: {
    brand: 'string?',
    headline: 'string?',
    hero: { type: 'object', optional: true, fields: { name: 'string', price: 'string', image: 'string' } },
    gifts: { type: 'list', label: 'More gifts', optional: true, min: 2, max: 2, item: { name: 'string', price: 'string', image: 'string' } },
    cta: 'string?',
    note: 'string?',
  },
};

const W = 1080;
const FPS = 30;
const D = 7500;
const BEAT = 900; // ms between heartbeats: the monitor line spikes every 270px at 0.3px/ms

function brightness(color) {
  const h = String(color || '').replace('#', '');
  if (!/^[0-9a-f]{3}([0-9a-f]{3})?$/i.test(h)) return 1;
  const f = h.length === 3 ? h.split('').map((x) => x + x).join('') : h;
  const [r, g, b] = [0, 2, 4].map((i) => parseInt(f.slice(i, i + 2), 16) / 255);
  return 0.299 * r + 0.587 * g + 0.114 * b;
}
const clamp = (x) => Math.max(0, Math.min(1, x));
const easeOut = (t) => 1 - Math.pow(1 - clamp(t), 3);
const easeBack = (t) => {
  const x = clamp(t);
  const k = 1.70158;
  return 1 + (k + 1) * Math.pow(x - 1, 3) + k * Math.pow(x - 1, 2);
};
function hash(a, b) {
  let h = Math.imul(a + 3, 374761393) ^ Math.imul(b + 11, 668265263);
  h = Math.imul(h ^ (h >>> 13), 1274126177);
  return ((h ^ (h >>> 16)) >>> 0) / 4294967296;
}

// A heart filling a w × h box, as an SVG/CSS path
function heartPath(w, h, x0 = 0, y0 = 0) {
  const X = (v) => (x0 + (v / 300) * w).toFixed(1);
  const Y = (v) => (y0 + ((v - 12) / 262) * h).toFixed(1);
  return `M${X(150)} ${Y(272)} C${X(58)} ${Y(204)} ${X(8)} ${Y(152)} ${X(8)} ${Y(92)} C${X(8)} ${Y(44)} ${X(44)} ${Y(12)} ${X(86)} ${Y(12)} C${X(116)} ${Y(12)} ${X(138)} ${Y(30)} ${X(150)} ${Y(54)} C${X(162)} ${Y(30)} ${X(184)} ${Y(12)} ${X(214)} ${Y(12)} C${X(256)} ${Y(12)} ${X(292)} ${Y(44)} ${X(292)} ${Y(92)} C${X(292)} ${Y(152)} ${X(242)} ${Y(204)} ${X(150)} ${Y(272)} Z`;
}

// "Lub-dub": two quick swells per beat
function heartbeat(ms) {
  const t = ((ms % BEAT) + BEAT) % BEAT;
  const bump = (x, len) => (x < 0 || x > len ? 0 : Math.sin((x / len) * Math.PI));
  return 0.07 * bump(t, 170) + 0.045 * bump(t - 210, 170);
}

// The monitor trace: flat with a spike every 270px
function ecgPath(width, mid) {
  let d = `M0 ${mid}`;
  for (let x = 0; x <= width + 270; x += 270) {
    d += ` L${x - 46} ${mid} L${x - 30} ${mid - 14} L${x - 18} ${mid} L${x - 8} ${mid + 26} L${x + 4} ${mid - 120} L${x + 16} ${mid + 54} L${x + 28} ${mid} L${x + 60} ${mid - 18} L${x + 86} ${mid}`;
  }
  return d;
}

export default function ValentinesGiftFeed({
  tw,
  fit,
  image,
  config,
  frame,
  brand = 'Atelier Rowe',
  headline = 'Gifts that set hearts racing.',
  hero = { name: 'Silk Neck Scarf', price: '$42', image: 'silk-bandana.jpg' },
  gifts = [
    { name: 'Leather Card Sleeve', price: '$36', image: 'card-holder.jpg' },
    { name: 'Leather Key Ring', price: '$24', image: 'key-fob.jpg' },
  ],
  cta = 'Find a gift for them',
  note = 'Order by Feb 11 to get it in time',
}) {
  const c = config.colors;
  const fs = (text, width, max, min, className, lines = 1) => fit(text, { width, lines, max, min, className }).fontSize;
  const hl = Math.abs(brightness(c.primary) - brightness(c.background)) > 0.25 ? 'primary' : 'foreground';
  const hlFg = hl === 'primary' ? 'primary-foreground' : 'background';
  const ms = (frame / FPS) * 1000;
  // Everything fades out at the end, back to the empty canvas of frame 0
  const out = 1 - clamp((ms - (D - 600)) / 533);

  // Heart geometry
  const HW = 600;
  const HH = 536;
  const HX = (W - HW) / 2;
  const HY = 380;
  const MID = HY + HH * 0.42;
  const appear = easeBack((ms - 0) / 750);
  const scale = Math.max(0, appear) * (1 + (ms > 300 ? heartbeat(ms) : 0));

  // Monitor pen: 0.3px/ms, wraps every 3.6s; a fading trail 620px long
  const pen = (ms * 0.3) % W;
  const TRAIL = 620;

  // Little hearts thrown off on each beat
  const sparks = [];
  for (let k = 1; k * BEAT < D - 700; k++) {
    const t0 = k * BEAT;
    const age = ms - t0;
    if (age < 0 || age > 1500) continue;
    for (let i = 0; i < 5; i++) {
      const a = -Math.PI / 2 + (hash(k, i) - 0.5) * 2.6;
      const dist = 180 + 160 * hash(k, i + 9);
      const p = easeOut(age / 1500);
      const x = W / 2 + Math.cos(a) * (HW * 0.3 + dist * p);
      const y = HY + HH * 0.45 + Math.sin(a) * (HH * 0.3 + dist * p) - 60 * p;
      const s = 18 + 26 * hash(k, i + 20);
      sparks.push(
        <svg key={`${k}-${i}`} width={s} height={s} viewBox={`0 0 ${s} ${s}`} style={{ position: 'absolute', left: x - s / 2, top: y - s / 2, opacity: (1 - p) * 0.9, transform: `rotate(${(hash(k, i + 30) - 0.5) * 50}deg)` }}>
          <path d={heartPath(s, s * 0.9, 0, s * 0.05)} fill={c[hl]} />
        </svg>
      );
    }
  }

  const words = headline.split(' ');
  const headSize = fs(headline, 940, 92, 44, 'font-bold tracking-tighter', 2);
  const giftIn = (i) => easeOut((ms - 2900 - i * 160) / 700);
  const ctaIn = easeBack((ms - 3500) / 700);
  const tagIn = easeBack((ms - 1900) / 650);

  return (
    <div style={tw('flex w-full h-full relative overflow-hidden bg-background')}>
      <div style={{ display: 'flex', position: 'absolute', left: 0, top: 0, width: W, height: 1350, opacity: out }}>
        {/* Brand */}
        <span style={{ ...tw('absolute font-bold tracking-tight text-foreground'), left: 70, top: 64, fontSize: fs(brand, 600, 30, 18, 'font-bold tracking-tight'), opacity: easeOut(ms / 500) }}>{brand}</span>

        {/* Headline, word by word */}
        <div style={{ ...tw('flex flex-wrap absolute justify-center'), left: 70, top: 140, width: 940, columnGap: headSize * 0.25 }}>
          {words.map((w, i) => {
            const t = easeOut((ms - 450 - i * 90) / 600);
            return (
              <span key={i} style={{ ...tw('font-bold tracking-tighter text-foreground'), fontSize: headSize, lineHeight: 1.04, opacity: t, transform: `translateY(${(1 - t) * 30}px)` }}>{w}</span>
            );
          })}
        </div>

        {/* Monitor trace behind the heart */}
        <svg width={W} height={1350} viewBox={`0 0 ${W} 1350`} style={{ position: 'absolute', left: 0, top: 0, opacity: easeOut(ms / 400) }}>
          <defs>
            <linearGradient id="trail" x1={pen - TRAIL} y1="0" x2={pen} y2="0" gradientUnits="userSpaceOnUse">
              <stop offset="0" stopColor={c[hl]} stopOpacity="0" />
              <stop offset="1" stopColor={c[hl]} stopOpacity="1" />
            </linearGradient>
            <clipPath id="win">
              <rect x={pen - TRAIL} y="0" width={TRAIL} height="1350" />
              {ms > W / 0.3 && <rect x={pen - TRAIL + W} y="0" width={TRAIL} height="1350" />}
            </clipPath>
          </defs>
          <g clipPath="url(#win)">
            <path d={ecgPath(W, MID)} stroke="url(#trail)" strokeWidth="6" fill="none" strokeLinejoin="round" strokeLinecap="round" />
          </g>
          <circle cx={pen} cy={MID} r="9" fill={c[hl]} />
        </svg>

        {/* The heart-shaped product photo */}
        <div style={{ display: 'flex', position: 'absolute', left: HX, top: HY, width: HW, height: HH, transform: `scale(${scale})`, filter: 'drop-shadow(0 30px 40px rgba(0,0,0,0.22))' }}>
          <div style={{ display: 'flex', width: HW, height: HH, clipPath: `path('${heartPath(HW, HH)}')` }}>
            <img src={image(hero.image)} style={{ width: HW, height: HH + 80, marginTop: -40, objectFit: 'cover' }} />
          </div>
        </div>
        {sparks}

        {/* Hero tag */}
        <div style={{ ...tw('flex flex-col absolute rounded-2xl bg-card px-6 py-4'), left: 640, top: HY + HH - 130, opacity: clamp(tagIn), transform: `scale(${0.6 + 0.4 * tagIn}) rotate(${(1 - tagIn) * 8 + 4}deg)`, boxShadow: '0 14px 30px rgba(0,0,0,0.14)' }}>
          <span style={{ ...tw('font-bold text-card-foreground'), fontSize: fs(hero.name, 300, 30, 18, 'font-bold') }}>{hero.name}</span>
          <span style={{ ...tw(`font-bold text-${hl}`), fontSize: 30 }}>{hero.price}</span>
        </div>

        {/* More gifts */}
        <div style={{ ...tw('flex absolute gap-6'), left: 70, top: 960, width: 940 }}>
          {gifts.slice(0, 2).map((g, i) => (
            <div key={i} style={{ ...tw('flex flex-1 items-center gap-5 rounded-3xl bg-card p-4'), opacity: giftIn(i), transform: `translateY(${(1 - giftIn(i)) * 40}px)` }}>
              <div style={tw('flex w-28 h-28 rounded-2xl overflow-hidden')}>
                <img src={image(g.image)} style={{ width: 112, height: 112, objectFit: 'cover' }} />
              </div>
              <div style={tw('flex flex-col')}>
                <span style={{ ...tw('font-bold text-card-foreground'), fontSize: fs(g.name, 270, 28, 18, 'font-bold') }}>{g.name}</span>
                <span style={{ ...tw('text-muted-foreground mt-1'), fontSize: 26 }}>{g.price}</span>
              </div>
            </div>
          ))}
        </div>

        {/* CTA */}
        <div style={{ ...tw('flex absolute items-center justify-between'), left: 70, top: 1170, width: 940 }}>
          <div style={{ ...tw(`flex items-center gap-3 px-10 py-5 rounded-full bg-${hl}`), opacity: clamp(ctaIn), transform: `scale(${0.8 + 0.2 * ctaIn})` }}>
            <span style={{ ...tw(`font-bold text-${hlFg}`), fontSize: fs(cta, 420, 32, 20, 'font-bold') }}>{cta}</span>
            <svg width="26" height="26" viewBox="0 0 24 24">
              <path d="M5 12 H18 M13 6 L19 12 L13 18" stroke={c[hlFg]} strokeWidth="2.8" fill="none" strokeLinecap="round" strokeLinejoin="round" />
            </svg>
          </div>
          <span style={{ ...tw('text-muted-foreground text-right'), fontSize: fs(note, 380, 26, 16, ''), opacity: easeOut((ms - 3800) / 600) }}>{note}</span>
        </div>
      </div>
    </div>
  );
}
