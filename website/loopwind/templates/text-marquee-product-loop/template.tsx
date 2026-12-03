export const meta = {
  name: 'text-marquee-product-loop',
  description: 'A seamless 9:16 marquee loop: the headline repeats in giant rows that scroll in alternating directions behind a gently bobbing product, exactly one repeat per loop, with the name, price and a CTA below. The headline is a prop. Colours come from loopwind.json: background, foreground, primary, primary-foreground, muted and muted-foreground',
  type: 'video',
  size: { width: 1080, height: 1920 },
  // Every row moves exactly one repeat (UNIT px) per loop
  video: { fps: 30, duration: 5 },
  props: {
    headline: 'string?',
    name: 'string?',
    price: 'string?',
    cta: 'string?',
    photo: 'string?',
  },
};

const W = 1080;
const PAD = 72;
const DUR = 5000;
const UNIT = 1100;
const ROW_H = 230;
const ROWS = 5;
const TOP = 220;
const PHOTO = 640;

function brightness(color) {
  const h = String(color || '').replace('#', '');
  if (!/^[0-9a-f]{3}([0-9a-f]{3})?$/i.test(h)) return 1;
  const f = h.length === 3 ? h.split('').map((x) => x + x).join('') : h;
  const [r, g, b] = [0, 2, 4].map((i) => parseInt(f.slice(i, i + 2), 16) / 255);
  return 0.299 * r + 0.587 * g + 0.114 * b;
}

export default function TextMarqueeProductLoop({
  tw,
  fit,
  image,
  config,
  frame,
  headline = 'Just dropped.',
  name = 'Lilac Pen Tablet',
  price = '$149',
  cta = 'Shop now',
  photo = 'pen-tablet.jpg',
}) {
  const c = config.colors;
  const src = image(photo);
  const ms = (frame / 30) * 1000;
  const hl = Math.abs(brightness(c.primary) - brightness(c.background)) > 0.25 ? 'primary' : 'foreground';

  // Each repeat is a fixed-width box, so scrolling by UNIT is seamless whatever the text measures
  const textStyle = fit(headline, { width: UNIT - 100, height: ROW_H - 20, lines: 1, max: 220, min: 80, className: 'font-bold tracking-tighter leading-none' });
  const shift = (ms / DUR) * UNIT;
  const bob = Math.sin((2 * Math.PI * ms) / DUR) * 14;

  return (
    <div style={tw('flex w-full h-full relative overflow-hidden bg-background')}>
      {Array.from({ length: ROWS }).map((_, r) => {
        const x = r % 2 === 0 ? -UNIT + shift : -shift;
        const color = r === ROWS - 1 ? hl : 'foreground';
        return (
          <div key={r} style={{ ...tw('flex absolute'), left: x, top: TOP + r * ROW_H, height: ROW_H }}>
            {[0, 1, 2].map((j) => (
              <div key={j} style={{ ...tw('flex items-center justify-center'), width: UNIT, height: ROW_H }}>
                <span style={{ ...textStyle, ...tw(`text-${color}`) }}>{headline}</span>
              </div>
            ))}
          </div>
        );
      })}

      {/* Product over the marquee */}
      <div
        style={{
          ...tw('flex absolute rounded-[48px] overflow-hidden bg-muted'),
          left: (W - PHOTO) / 2,
          top: 420,
          width: PHOTO,
          height: PHOTO,
          transform: `translateY(${bob}px) rotate(-3deg)`,
          boxShadow: '0 40px 90px rgba(0,0,0,0.28)',
        }}
      >
        <img src={src} style={{ width: PHOTO, height: PHOTO, objectFit: 'cover' }} />
      </div>

      {/* Name, price, CTA: left-aligned, clear of the story UI (bottom) and the side buttons (right) */}
      <div style={{ ...tw('flex flex-col absolute items-start'), left: PAD, top: 1392, width: 780 }}>
        <span style={fit(`${name} · ${price}`, { width: 780, lines: 1, max: 44, min: 26, className: 'font-bold tracking-tight text-foreground' })}>
          {name} <span style={tw('text-muted-foreground')}>· {price}</span>
        </span>
        <div style={tw('flex items-center gap-3 mt-5 px-10 py-5 rounded-full bg-primary')}>
          <span style={fit(cta, { width: 320, lines: 1, max: 34, min: 22, className: 'font-bold text-primary-foreground' })}>{cta}</span>
          <svg width="30" height="30" viewBox="0 0 24 24">
            <path d="M5 12 H18 M13 6 L19 12 L13 18" stroke={c['primary-foreground']} strokeWidth="2.6" fill="none" strokeLinecap="round" strokeLinejoin="round" />
          </svg>
        </div>
      </div>
    </div>
  );
}
