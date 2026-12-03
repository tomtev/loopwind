export const meta = {
  name: 'christmas-shipping-countdown',
  description: 'A 9:16 Christmas order-cutoff story on your brand\'s darkest colour with falling snow: "Get it before Christmas." rises in, a days / hours / minutes / seconds countdown rolls up to the time left and then ticks down live, the cutoff line and the product with its price and CTA follow, all clear of the TikTok and Reels UI. Colours come from loopwind.json: background, foreground, primary, primary-foreground and card',
  type: 'video',
  size: { width: 1080, height: 1920 },
  video: { fps: 30, duration: 6.5 },
  props: {
    brand: 'string?',
    headline: 'string?',
    days: 'number?',
    hours: 'number?',
    minutes: 'number?',
    seconds: 'number?',
    labels: 'string[]?',
    cutoff: 'string?',
    product: 'string?',
    price: 'string?',
    photo: 'string?',
    cta: 'string?',
  },
};

const W = 1080;
const H = 1920;
const FPS = 30;
const FRAMES = 6.5 * FPS;
const X = 80;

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
const pad = (n, mod) => String(mod ? ((n % mod) + mod) % mod : Math.max(0, n)).padStart(2, '0');

export default function ChristmasShippingCountdown({
  tw,
  fit,
  image,
  config,
  frame,
  brand = 'Northwind',
  headline = 'Get it before Christmas.',
  days = 2,
  hours = 14,
  minutes = 37,
  seconds = 48,
  labels = ['days', 'hours', 'min', 'sec'],
  cutoff = 'Order by Dec 18, 11:59 pm for delivery by Dec 24',
  product = 'Desktop Arcade Pad',
  price = '$89',
  photo = 'arcade-pad.jpg',
  cta = 'Order now',
}) {
  const c = config.colors;
  const fs = (text, width, max, min, className, lines = 1) => fit(text, { width, lines, max, min, className }).fontSize;
  // A dark canvas: the darker of background and foreground
  const darkBg = brightness(c.background) < brightness(c.foreground);
  const bg = darkBg ? 'background' : 'foreground';
  const ink = darkBg ? 'foreground' : 'background';
  const hl = contrast(c.primary, c[bg]) > 0.25 ? 'primary' : ink;
  const hlFg = hl === 'primary' ? 'primary-foreground' : bg;
  const ms = ((frame % FRAMES) * 1000) / FPS;
  const loopMs = (FRAMES * 1000) / FPS;

  // The units roll up from 0, then the seconds tick down once a second (each tick rolls in 280ms)
  const up = easeOut(clamp((ms - 900) / 1100));
  const tickT = Math.max(0, (ms - 2000) / 1000);
  const tick = Math.floor(tickT) + easeOut(clamp((tickT - Math.floor(tickT)) / 0.28));
  const values = [days * up, hours * up, minutes * up, seconds * up - (ms > 2000 ? tick : 0)];
  const mods = [0, 24, 60, 60];

  const NUM = 150;
  const CELL = 196;
  const Roll = ({ v, mod, color }) => {
    const lo = Math.floor(v);
    const sub = v - lo;
    return (
      <div style={{ display: 'flex', position: 'relative', width: CELL, height: NUM * 1.05, overflow: 'hidden' }}>
        {[lo, lo + 1].map((d, k) => (
          <div key={k} style={{ display: 'flex', position: 'absolute', left: 0, top: 0, width: CELL, height: NUM * 1.05, justifyContent: 'center', alignItems: 'center', transform: `translateY(${(k - sub) * -NUM * 1.05}px)` }}>
            <span style={{ ...tw(`font-bold tracking-tighter text-${color}`), fontSize: NUM, lineHeight: 1 }}>{pad(d, mod)}</span>
          </div>
        ))}
      </div>
    );
  };

  const words = headline.split(' ');
  // Sized for its box (up to 3 lines in 370px), so a long headline never reaches the countdown
  const hSize = fit(headline, { width: W - 2 * X, height: 370, lines: 3, max: 136, min: 56, className: 'font-bold tracking-tighter leading-none' }).fontSize;
  const labelSize = Math.min(...labels.slice(0, 4).map((l) => fs(l, CELL - 20, 32, 16, '')));

  return (
    <div style={tw(`flex w-full h-full relative overflow-hidden bg-${bg}`)}>
      <Snow width={W} height={H} ms={ms} loopMs={loopMs} color={c[ink]} layers={[0, 1]} density={1.1} />

      <div style={tw('flex flex-col w-full h-full relative exit-fade-out/5900/550')}>
        <span style={{ ...tw(`absolute font-bold tracking-tight text-${ink} enter-fade-in/0/600`), left: X, top: 170, fontSize: fs(brand, 600, 32, 18, 'font-bold tracking-tight') }}>{brand}</span>

        <div style={{ ...tw('flex flex-wrap absolute'), left: X, top: 240, width: W - 2 * X, columnGap: hSize * 0.24 }}>
          {words.map((w, i) => {
            const t = easeOut(clamp((ms - 150 - i * 90) / 650));
            const last = i === words.length - 1;
            return (
              <span key={i} style={{ ...tw(`font-bold tracking-tighter text-${last ? hl : ink}`), fontSize: hSize, lineHeight: 1.02, opacity: t, transform: `translateY(${(1 - t) * 40}px)` }}>{w}</span>
            );
          })}
        </div>

        {/* Countdown */}
        <div style={{ ...tw('flex absolute items-start enter-fade-in-up/700/700'), left: X - 30, top: 690 }}>
          {values.map((v, i) => (
            <div key={i} style={tw('flex items-start')}>
              <div style={tw('flex flex-col items-center')}>
                <Roll v={v} mod={mods[i]} color={i === 3 ? hl : ink} />
                <span style={{ ...tw(`text-${ink}/60 mt-2`), fontSize: labelSize }}>{labels[i] ?? ''}</span>
              </div>
              {i < 3 && <span style={{ ...tw(`font-bold text-${ink}/30`), fontSize: 110, lineHeight: 1.2, width: 34, textAlign: 'center' }}>:</span>}
            </div>
          ))}
        </div>

        <div style={{ ...tw('flex absolute enter-fade-in-up/1500/700'), left: X, top: 950, width: W - 2 * X }}>
          <span style={fit(cutoff, { width: W - 2 * X, lines: 2, max: 40, min: 22, className: `leading-snug text-balance text-${ink}/80` })}>{cutoff}</span>
        </div>

        {/* Product with name, price and CTA */}
        <div style={{ ...tw('flex absolute rounded-[40px] overflow-hidden bg-card enter-fade-in-up/1900/800'), left: X, top: 1080, width: 440, height: 440, boxShadow: '0 30px 60px rgba(0,0,0,0.35)' }}>
          <img src={image(photo)} style={{ width: 440, height: 440, objectFit: 'cover' }} />
        </div>
        <div style={{ ...tw('flex flex-col absolute enter-fade-in-up/2200/700'), left: X + 480, top: 1120, width: 340 }}>
          <span style={fit(product, { width: 340, lines: 2, max: 46, min: 24, className: `font-bold leading-tight text-${ink}` })}>{product}</span>
          <span style={{ ...tw(`font-bold text-${ink}/70 mt-3`), fontSize: fs(price, 340, 44, 24, 'font-bold') }}>{price}</span>
          <div style={{ ...tw(`flex self-start items-center gap-3 mt-10 px-9 py-5 rounded-full bg-${hl}`), transform: `scale(${1 + 0.03 * Math.max(0, Math.sin(((ms - 3000) / 1000) * Math.PI * 2)) * (ms > 3000 ? 1 : 0)})` }}>
            <span style={{ ...tw(`font-bold text-${hlFg}`), whiteSpace: 'nowrap', fontSize: fs(cta, 220, 34, 18, 'font-bold') }}>{cta}</span>
            <svg width="26" height="26" viewBox="0 0 24 24">
              <path d="M5 12 H18 M13 6 L19 12 L13 18" stroke={c[hlFg]} strokeWidth="2.8" fill="none" strokeLinecap="round" strokeLinejoin="round" />
            </svg>
          </div>
        </div>
      </div>

      <Snow width={W} height={H} ms={ms} loopMs={loopMs} color={c[ink]} layers={[2]} density={1.1} />
    </div>
  );
}
