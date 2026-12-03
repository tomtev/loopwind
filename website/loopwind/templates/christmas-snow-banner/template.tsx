export const meta = {
  name: 'christmas-snow-banner',
  description: 'A 1200×628 Christmas link and feed banner on your brand colour: soft snow falls in three layers of depth (the front flakes drift over the product), the product photo floats gently, with your headline, a sub line and a Shop button. Seamless loop. Colours come from loopwind.json: primary and primary-foreground (background when it contrasts better)',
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

const W = 1200;
const H = 628;
const FPS = 30;
const FRAMES = 6 * FPS;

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

export default function ChristmasSnowBanner({
  tw,
  fit,
  image,
  config,
  frame,
  brand = 'Northwind',
  headline = 'The Christmas Sale',
  sub = 'Gifts they will actually use. Up to 30% off until Dec 24.',
  cta = 'Shop gifts',
  photo = 'glow-lamp.jpg',
}) {
  const c = config.colors;
  const fs = (text, width, max, min, className, lines = 1) => fit(text, { width, lines, max, min, className }).fontSize;
  // Snow and text: primary-foreground, unless background stands out more on the brand colour
  const ink = contrast(c['primary-foreground'], c.primary) >= contrast(c.background, c.primary) ? 'primary-foreground' : 'background';
  const ms = ((frame % FRAMES) * 1000) / FPS;
  const loopMs = (FRAMES * 1000) / FPS;
  const phase = (frame % FRAMES) / FRAMES;
  const float = Math.sin(2 * Math.PI * phase) * 8;
  const tilt = -3 + Math.sin(2 * Math.PI * phase + 1) * 0.8;

  return (
    <div style={tw('flex w-full h-full relative overflow-hidden bg-primary')}>
      {/* Soft light behind the product */}
      <div style={{ position: 'absolute', display: 'flex', left: 600, top: -120, width: 720, height: 720, borderRadius: 999, backgroundImage: `radial-gradient(closest-side, ${c[ink]}2e, ${c[ink]}00)` }} />
      <Snow width={W} height={H} ms={ms} loopMs={loopMs} color={c[ink]} layers={[0, 1]} density={1.5} />

      <div style={{ ...tw('flex flex-col absolute justify-center'), left: 72, top: 0, width: 560, height: H }}>
        <span style={{ ...tw(`font-bold tracking-tight text-${ink}`), fontSize: fs(brand, 400, 26, 16, 'font-bold tracking-tight'), opacity: 0.85 }}>{brand}</span>
        <div style={{ display: 'flex', width: 560, marginTop: 18 }}>
          <span style={fit(headline, { width: 560, lines: 2, max: 92, min: 44, className: `font-bold tracking-tighter leading-none text-${ink}` })}>{headline}</span>
        </div>
        <div style={{ display: 'flex', width: 500, marginTop: 20 }}>
          <span style={fit(sub, { width: 500, lines: 2, max: 28, min: 17, className: `leading-snug text-${ink}/80` })}>{sub}</span>
        </div>
        <div style={tw(`flex self-start items-center gap-3 mt-8 px-8 py-4 rounded-full bg-${ink}`)}>
          <span style={{ ...tw('font-bold text-primary'), whiteSpace: 'nowrap', fontSize: fs(cta, 300, 26, 16, 'font-bold') }}>{cta}</span>
          <svg width="22" height="22" viewBox="0 0 24 24">
            <path d="M5 12 H18 M13 6 L19 12 L13 18" stroke={c.primary} strokeWidth="2.8" fill="none" strokeLinecap="round" strokeLinejoin="round" />
          </svg>
        </div>
      </div>

      {/* Product */}
      <div style={{ ...tw('flex absolute rounded-[36px] overflow-hidden'), left: 712, top: 84 + float, width: 420, height: 460, transform: `rotate(${tilt}deg)`, boxShadow: '0 30px 60px rgba(0,0,0,0.28)' }}>
        <img src={image(photo)} style={{ width: 420, height: 460, objectFit: 'cover' }} />
      </div>

      {/* Front flakes drift over everything */}
      <Snow width={W} height={H} ms={ms} loopMs={loopMs} color={c[ink]} layers={[2]} density={1.5} />
    </div>
  );
}
