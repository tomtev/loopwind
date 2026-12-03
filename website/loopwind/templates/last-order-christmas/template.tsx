export const meta = {
  name: 'last-order-christmas',
  description: 'A 4:5 last-order-day ad on your brand colour with falling snow: "Last day to order for Christmas delivery." rises in word by word, a calendar page rolls its day up to the cutoff date and settles with a nudge, the product card lifts in beside it, then the CTA. The content fades out at the end while the snow keeps falling, so it loops. Colours come from loopwind.json: primary, primary-foreground, card, card-foreground, foreground and background',
  type: 'video',
  size: { width: 1080, height: 1350 },
  video: { fps: 30, duration: 7 },
  props: {
    brand: 'string?',
    headline: 'string?',
    month: 'string?',
    day: 'number?',
    deadline: 'string?',
    product: 'string?',
    price: 'string?',
    photo: 'string?',
    cta: 'string?',
    note: 'string?',
  },
};

const W = 1080;
const H = 1350;
const FPS = 30;
const FRAMES = 7 * FPS;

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

export default function LastOrderChristmas({
  tw,
  fit,
  image,
  config,
  frame,
  brand = 'Northwind',
  headline = 'Last day to order for Christmas delivery.',
  month = 'Dec',
  day = 18,
  deadline = 'Order by 11:59 pm tonight',
  product = 'Retro Webcam Cube',
  price = '$79',
  photo = 'webcam-cube.jpg',
  cta = 'Order now',
  note = 'Free express shipping on all orders',
}) {
  const c = config.colors;
  const fs = (text, width, max, min, className, lines = 1) => fit(text, { width, lines, max, min, className }).fontSize;
  const ink = contrast(c['primary-foreground'], c.primary) >= contrast(c.background, c.primary) ? 'primary-foreground' : 'background';
  const ms = ((frame % FRAMES) * 1000) / FPS;
  const loopMs = (FRAMES * 1000) / FPS;

  // Calendar: the day rolls up to the cutoff (from 6 days before), then the page nudges
  const roll = easeOut(clamp((ms - 1300) / 1200));
  const from = Math.max(1, day - 6);
  const pos = from + (day - from) * roll;
  const lo = Math.floor(pos);
  const sub = pos - lo;
  const nudge = ms > 2500 && ms < 2900 ? Math.sin(((ms - 2500) / 400) * Math.PI * 3) * 3 * (1 - (ms - 2500) / 400) : 0;

  // Words of the headline rise in
  const words = headline.split(' ');
  const hSize = fs(headline, 940, 112, 52, 'font-bold tracking-tighter leading-none', 3);

  return (
    <div style={tw('flex w-full h-full relative overflow-hidden bg-primary')}>
      <Snow width={W} height={H} ms={ms} loopMs={loopMs} color={c[ink]} layers={[0, 1]} density={1.3} />

      <div style={tw('flex flex-col w-full h-full relative exit-fade-out/6300/550')}>
        <span style={{ ...tw(`absolute font-bold tracking-tight text-${ink} enter-fade-in/0/600`), left: 70, top: 64, fontSize: fs(brand, 600, 30, 18, 'font-bold tracking-tight') }}>{brand}</span>

        {/* Headline */}
        <div style={{ ...tw('flex flex-wrap absolute'), left: 70, top: 140, width: 940, columnGap: hSize * 0.24 }}>
          {words.map((w, i) => {
            const t = easeOut(clamp((ms - 150 - i * 90) / 650));
            return (
              <span key={i} style={{ ...tw(`font-bold tracking-tighter text-${ink}`), fontSize: hSize, lineHeight: 1.02, opacity: t, transform: `translateY(${(1 - t) * 40}px)` }}>{w}</span>
            );
          })}
        </div>

        {/* Calendar page */}
        <div style={{ ...tw('flex flex-col absolute rounded-[36px] overflow-hidden bg-card enter-fade-in-up/900/800'), left: 70, top: 560, width: 380, height: 420, boxShadow: '0 30px 60px rgba(0,0,0,0.22)', transform: `rotate(${-4 + nudge}deg)` }}>
          <div style={{ ...tw('flex items-center justify-center bg-foreground'), height: 96 }}>
            <span style={{ ...tw('font-bold text-background'), fontSize: fs(month, 320, 48, 24, 'font-bold') }}>{month}</span>
          </div>
          {/* the two rings that hold the page */}
          <div style={{ ...tw('flex absolute rounded-full bg-background'), left: 96, top: 30, width: 22, height: 22 }} />
          <div style={{ ...tw('flex absolute rounded-full bg-background'), right: 96, top: 30, width: 22, height: 22 }} />
          <div style={{ ...tw('flex flex-1 relative overflow-hidden') }}>
            {[lo, lo + 1].map((d, k) => (
              <div key={k} style={{ ...tw('flex absolute w-full items-center justify-center'), top: 0, height: 324, transform: `translateY(${(k - sub) * -324}px)` }}>
                <span style={{ ...tw('font-bold tracking-tighter text-card-foreground'), fontSize: 210, lineHeight: 1 }}>{d}</span>
              </div>
            ))}
          </div>
        </div>

        {/* Product card */}
        <div style={{ ...tw('flex flex-col absolute rounded-[36px] overflow-hidden bg-card enter-fade-in-up/1200/900'), left: 490, top: 540, width: 520, height: 600, boxShadow: '0 30px 60px rgba(0,0,0,0.22)', transform: 'rotate(3deg)' }}>
          <img src={image(photo)} style={{ width: 520, height: 470, objectFit: 'cover' }} />
          <div style={tw('flex flex-1 items-center justify-between px-8')}>
            <span style={{ ...tw('font-bold text-card-foreground'), fontSize: fs(product, 330, 32, 18, 'font-bold') }}>{product}</span>
            <span style={{ ...tw('font-bold text-card-foreground'), fontSize: fs(price, 130, 34, 20, 'font-bold') }}>{price}</span>
          </div>
        </div>

        {/* Deadline + CTA */}
        <div style={{ ...tw('flex flex-col absolute enter-fade-in-up/2600/700'), left: 70, top: 1032, width: 400 }}>
          <span style={fit(deadline, { width: 390, lines: 2, max: 34, min: 20, className: `font-bold leading-tight text-${ink}` })}>{deadline}</span>
        </div>
        <div style={{ ...tw('flex absolute items-center justify-between enter-fade-in-up/2900/700'), left: 70, right: 70, bottom: 64, height: 104 }}>
          <span style={fit(note, { width: 520, lines: 2, max: 28, min: 17, className: `leading-snug text-${ink}/80` })}>{note}</span>
          <div style={{ ...tw(`flex items-center gap-3 px-10 py-5 rounded-full bg-${ink}`), flexShrink: 0 }}>
            <span style={{ ...tw('font-bold text-primary'), whiteSpace: 'nowrap', fontSize: fs(cta, 300, 34, 18, 'font-bold') }}>{cta}</span>
            <svg width="28" height="28" viewBox="0 0 24 24">
              <path d="M5 12 H18 M13 6 L19 12 L13 18" stroke={c.primary} strokeWidth="2.8" fill="none" strokeLinecap="round" strokeLinejoin="round" />
            </svg>
          </div>
        </div>
      </div>

      <Snow width={W} height={H} ms={ms} loopMs={loopMs} color={c[ink]} layers={[2]} density={1.3} />
    </div>
  );
}
