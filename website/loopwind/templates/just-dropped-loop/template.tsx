export const meta = {
  name: 'just-dropped-loop',
  description: 'A seamless 4:5 announcement loop: the headline slams in word by word above the product, the product jolts and settles as the last word lands, then the words lift away and the loop starts over. The headline is a prop, so it works for any drop. Colours come from loopwind.json: background, foreground, primary, primary-foreground, muted and muted-foreground',
  type: 'video',
  size: { width: 1080, height: 1350 },
  // In 250ms + 230ms per word, hold, out at 3700–4300ms, rest until 4500ms = frame 0
  video: { fps: 30, duration: 4.5 },
  props: {
    headline: 'string?',
    brand: 'string?',
    name: 'string?',
    price: 'string?',
    cta: 'string?',
    photo: 'string?',
  },
};

const W = 1080;
const PAD = 72;
const IN = 250;
const STEP = 230;
const SLAM = 280;
const OUT = 3700;

const clamp = (x) => Math.max(0, Math.min(1, x));
const seg = (ms, a, b) => clamp((ms - a) / (b - a));
const outQuart = (t) => 1 - Math.pow(1 - t, 4);
const inCubic = (t) => t * t * t;

// Perceived brightness 0-1 of a hex colour (non-hex colours count as light)
function brightness(color) {
  const h = String(color || '').replace('#', '');
  if (!/^[0-9a-f]{3}([0-9a-f]{3})?$/i.test(h)) return 1;
  const f = h.length === 3 ? h.split('').map((x) => x + x).join('') : h;
  const [r, g, b] = [0, 2, 4].map((i) => parseInt(f.slice(i, i + 2), 16) / 255);
  return 0.299 * r + 0.587 * g + 0.114 * b;
}

export default function JustDroppedLoop({
  tw,
  fit,
  image,
  config,
  frame,
  headline = 'Just dropped.',
  brand = 'Northwind',
  name = 'Petal Fold Travel Keyboard',
  price = '$129',
  cta = 'Shop now',
  photo = 'petal-keyboard.jpg',
}) {
  const c = config.colors;
  const src = image(photo);
  const ms = (frame / 30) * 1000;
  // The last word is highlighted with primary when it stands out on the background
  const hl = Math.abs(brightness(c.primary) - brightness(c.background)) > 0.25 ? 'primary' : 'foreground';

  const words = headline.split(' ').filter(Boolean);
  const { fontSize } = fit(headline, { width: W - PAD * 2, height: 330, lines: 2, max: 220, min: 80, className: 'font-bold tracking-tighter leading-none' });
  const landAt = IN + (words.length - 1) * STEP + SLAM * 0.6;

  // The product jolts when the last word lands, then settles
  const since = ms - landAt;
  const jolt = since > 0 ? Math.exp(-since / 140) * Math.sin(since / 42) : 0;

  return (
    <div style={tw('flex w-full h-full relative bg-background')}>
      <span style={{ ...fit(brand, { width: 560, lines: 1, max: 30, min: 20, className: 'absolute font-bold tracking-tight text-foreground' }), left: PAD, top: 64 }}>{brand}</span>

      {/* Headline: each word slams in from big to its size */}
      <div style={{ ...tw('flex flex-wrap absolute items-end'), left: PAD, top: 140, width: W - PAD * 2, height: 330, columnGap: fontSize * 0.24, alignContent: 'flex-end' }}>
        {words.map((w, i) => {
          const p = seg(ms, IN + i * STEP, IN + i * STEP + SLAM);
          const q = inCubic(seg(ms, OUT + i * 70, OUT + i * 70 + 480));
          const scale = 1.9 - 0.9 * outQuart(p);
          return (
            <span
              key={i}
              style={{
                ...tw(`font-bold tracking-tighter text-${i === words.length - 1 ? hl : 'foreground'}`),
                fontSize,
                lineHeight: 1,
                opacity: clamp(p * 4) * (1 - q),
                transform: `translateY(${-50 * q}px) scale(${scale})`,
              }}
            >
              {w}
            </span>
          );
        })}
      </div>

      {/* Product */}
      <div
        style={{
          ...tw('flex absolute rounded-[44px] overflow-hidden bg-muted'),
          left: PAD,
          top: 510,
          width: W - PAD * 2,
          height: 610,
          transform: `translateY(${jolt * 16}px) scale(${1 + jolt * 0.012})`,
        }}
      >
        <img src={src} style={{ width: W - PAD * 2, height: 610, objectFit: 'cover' }} />
      </div>

      {/* Name, price and CTA */}
      <div style={{ ...tw('flex absolute items-center justify-between'), left: PAD, top: 1160, width: W - PAD * 2, height: 120 }}>
        <div style={tw('flex flex-col')}>
          <span style={fit(name, { width: 560, lines: 1, max: 40, min: 26, className: 'font-bold tracking-tight text-foreground' })}>{name}</span>
          <span style={fit(price, { width: 400, lines: 1, max: 30, min: 20, className: 'text-muted-foreground mt-1' })}>{price}</span>
        </div>
        <div style={tw('flex items-center gap-3 px-10 py-5 rounded-full bg-primary')}>
          <span style={fit(cta, { width: 300, lines: 1, max: 30, min: 20, className: 'font-bold text-primary-foreground' })}>{cta}</span>
          <svg width="28" height="28" viewBox="0 0 24 24">
            <path d="M5 12 H18 M13 6 L19 12 L13 18" stroke={c['primary-foreground']} strokeWidth="2.6" fill="none" strokeLinecap="round" strokeLinejoin="round" />
          </svg>
        </div>
      </div>
    </div>
  );
}
