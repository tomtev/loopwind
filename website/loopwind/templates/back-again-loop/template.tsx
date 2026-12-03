export const meta = {
  name: 'back-again-loop',
  description: 'A seamless 4:5 restock loop: an empty product frame reads Sold out, the product slides back into it and the headline appears word by word, then the product slides out the other side and the frame is empty again. The headline is a prop. Colours come from loopwind.json: background, foreground, primary, primary-foreground, muted and muted-foreground',
  type: 'video',
  size: { width: 1080, height: 1350 },
  // In 300–1150ms, headline 950ms+, out 3900–4600ms, empty until 5000ms = frame 0
  video: { fps: 30, duration: 5 },
  props: {
    headline: 'string?',
    empty: 'string?',
    brand: 'string?',
    name: 'string?',
    price: 'string?',
    cta: 'string?',
    photo: 'string?',
  },
};

const W = 1080;
const PAD = 72;
const SLOT = { x: PAD, y: 150, w: W - PAD * 2, h: 840 };

const clamp = (x) => Math.max(0, Math.min(1, x));
const seg = (ms, a, b) => clamp((ms - a) / (b - a));
const outQuart = (t) => 1 - Math.pow(1 - t, 4);
const inCubic = (t) => t * t * t;

function brightness(color) {
  const h = String(color || '').replace('#', '');
  if (!/^[0-9a-f]{3}([0-9a-f]{3})?$/i.test(h)) return 1;
  const f = h.length === 3 ? h.split('').map((x) => x + x).join('') : h;
  const [r, g, b] = [0, 2, 4].map((i) => parseInt(f.slice(i, i + 2), 16) / 255);
  return 0.299 * r + 0.587 * g + 0.114 * b;
}

export default function BackAgainLoop({
  tw,
  fit,
  image,
  config,
  frame,
  headline = 'It’s back.',
  empty = 'Sold out',
  brand = 'Northwind',
  name = 'Tiny Jelly Mini PC',
  price = '$399',
  cta = 'Shop now',
  photo = 'mini-pc.jpg',
}) {
  const c = config.colors;
  const src = image(photo);
  const ms = (frame / 30) * 1000;
  const hl = Math.abs(brightness(c.primary) - brightness(c.background)) > 0.25 ? 'primary' : 'foreground';

  // The product slides in from the right and leaves to the left
  const pin = outQuart(seg(ms, 300, 1150));
  const pout = inCubic(seg(ms, 3900, 4600));
  const x = (1 - pin) * (SLOT.w + 80) - pout * (SLOT.w + 80);
  const tilt = (1 - pin) * 5 - pout * 5;

  const words = headline.split(' ').filter(Boolean);
  const { fontSize } = fit(headline, { width: 620, height: 150, lines: 1, max: 150, min: 64, className: 'font-bold tracking-tighter leading-none' });

  return (
    <div style={tw('flex w-full h-full relative bg-background')}>
      <span style={{ ...fit(brand, { width: 560, lines: 1, max: 30, min: 20, className: 'absolute font-bold tracking-tight text-foreground' }), left: PAD, top: 64 }}>{brand}</span>

      {/* The frame: empty (sold out) until the product slides back in */}
      <div style={{ ...tw('flex absolute items-center justify-center overflow-hidden rounded-[48px] bg-muted'), left: SLOT.x, top: SLOT.y, width: SLOT.w, height: SLOT.h }}>
        <span style={fit(empty, { width: 700, lines: 1, max: 56, min: 30, className: 'font-bold tracking-tight text-muted-foreground' })}>{empty}</span>
        <div
          style={{
            ...tw('flex absolute overflow-hidden rounded-[48px]'),
            left: 0,
            top: 0,
            width: SLOT.w,
            height: SLOT.h,
            transform: `translateX(${x}px) rotate(${tilt}deg)`,
          }}
        >
          <img src={src} style={{ width: SLOT.w, height: SLOT.h, objectFit: 'cover' }} />
        </div>
      </div>

      {/* Headline appears word by word once the product is back */}
      <div style={{ ...tw('flex absolute items-end'), left: PAD, top: 1030, width: 620, height: 150, gap: fontSize * 0.24 }}>
        {words.map((w, i) => {
          const p = outQuart(seg(ms, 950 + i * 140, 950 + i * 140 + 650));
          const q = inCubic(seg(ms, 3800 + i * 60, 3800 + i * 60 + 400));
          return (
            <span
              key={i}
              style={{
                ...tw(`font-bold tracking-tighter text-${i === words.length - 1 ? hl : 'foreground'}`),
                fontSize,
                lineHeight: 1,
                opacity: p * (1 - q),
                transform: `translateY(${(1 - p) * 40 - q * 30}px)`,
              }}
            >
              {w}
            </span>
          );
        })}
      </div>
      <span style={{ ...fit(`${name} · ${price}`, { width: 560, lines: 1, max: 30, min: 20, className: 'absolute text-muted-foreground' }), left: PAD, top: 1206 }}>
        {name} · {price}
      </span>

      <div style={{ ...tw('flex absolute items-center gap-3 px-10 py-5 rounded-full bg-primary'), right: PAD, top: 1170 }}>
        <span style={fit(cta, { width: 300, lines: 1, max: 30, min: 20, className: 'font-bold text-primary-foreground' })}>{cta}</span>
        <svg width="28" height="28" viewBox="0 0 24 24">
          <path d="M5 12 H18 M13 6 L19 12 L13 18" stroke={c['primary-foreground']} strokeWidth="2.6" fill="none" strokeLinecap="round" strokeLinejoin="round" />
        </svg>
      </div>
    </div>
  );
}
