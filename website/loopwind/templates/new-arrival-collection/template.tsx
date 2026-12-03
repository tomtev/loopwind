export const meta = {
  name: 'new-arrival-collection',
  description: 'A 4:5 new-collection reveal in your brand colours: under the headline each new product arrives large with its name and price, then flies into its place in a 2×2 grid while the others wait dimmed, and the finished grid ends on Shop new in before it fades and starts again. Colours come from loopwind.json: background, foreground, card, primary, primary-foreground and muted-foreground',
  type: 'video',
  size: { width: 1080, height: 1350 },
  video: { fps: 30, duration: 8 },
  props: {
    brand: 'string?',
    headline: 'string?',
    tag: 'string?',
    products: {
      type: 'list',
      label: 'Products',
      optional: true,
      min: 4,
      max: 4,
      item: { name: 'string', price: { type: 'number' }, image: 'string' },
    },
    cta: 'string?',
  },
};

// Perceived brightness 0-1 of a hex colour (non-hex colours count as light)
function brightness(color) {
  const h = String(color || '').replace('#', '');
  if (!/^[0-9a-f]{3}([0-9a-f]{3})?$/i.test(h)) return 1;
  const f = h.length === 3 ? h.split('').map((x) => x + x).join('') : h;
  const [r, g, b] = [0, 2, 4].map((i) => parseInt(f.slice(i, i + 2), 16) / 255);
  return 0.299 * r + 0.587 * g + 0.114 * b;
}

const money = (n) => '$' + (Number.isInteger(n) ? n : n.toFixed(2));
const clamp = (x) => Math.max(0, Math.min(1, x));
const easeOut = (t) => 1 - Math.pow(1 - t, 3);
const easeInOut = (t) => (t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2);
const lerp = (a, b, t) => a + (b - a) * t;

const FPS = 30;
const TOTAL = 8000;
const START = 650; // first product arrives
const STEP = 1250; // one product per step
const HOLD = 750; // shown large before it flies to its slot
const FLY = 500;
// Grid slots (2×2) and the large centre spot
const TILE = { w: 460, h: 360 };
const SLOTS = [
  { x: 64, y: 280 },
  { x: 556, y: 280 },
  { x: 64, y: 730 },
  { x: 556, y: 730 },
];
const BIG = { x: 230, y: 290, w: 620, h: 640 };

export default function NewArrivalCollection({
  tw,
  fit,
  image,
  config,
  frame,
  brand = 'Pastel Desk Co.',
  headline = 'The new collection',
  tag = 'New',
  products = [
    { name: 'Cassette Audio Dock', price: 119, image: 'cassette.jpg' },
    { name: 'Pocket Pixel Display', price: 69, image: 'pixel-display.jpg' },
    { name: 'Peach Number Pad', price: 45, image: 'number-pad.jpg' },
    { name: 'Jellybean Speakers', price: 99, image: 'speakers.jpg' },
  ],
  cta = 'Shop new in',
}) {
  const c = config.colors;
  const items = products.slice(0, 4);
  const shots = items.map((p) => image(p.image));
  const ms = ((frame % (TOTAL / 1000 * FPS)) / FPS) * 1000;
  // Text from props is sized with fit(), so longer languages shrink instead of overflowing
  const fs = (text, width, max, min, className, lines = 1) => fit(text, { width, lines, max, min, className }).fontSize;
  const hl = Math.abs(brightness(c.primary) - brightness(c.background)) > 0.25 ? 'primary' : 'foreground';

  // Everything fades out at the end so the loop starts from the empty background again
  const out = 1 - clamp((ms - (TOTAL - 450)) / 400);
  const headIn = easeOut(clamp((ms - 50) / 600));
  const done = START + (items.length - 1) * STEP + HOLD + FLY;
  const ctaIn = easeOut(clamp((ms - done - 100) / 600));
  // Which product is shown large right now (-1: none)
  const active = items.findIndex((_, i) => ms >= START + i * STEP && ms < START + i * STEP + HOLD + FLY);
  // How much the landed tiles step back: rises as the active product arrives, falls as it flies to its slot
  const focus = active === -1 ? 0 : easeOut(clamp((ms - START - active * STEP) / 400)) * (1 - easeInOut(clamp((ms - START - active * STEP - HOLD) / FLY)));

  return (
    <div style={tw('flex w-full h-full bg-background')}>
      <div style={{ ...tw('flex flex-col w-full h-full relative'), opacity: out }}>
        {/* Header */}
        <div style={{ ...tw('flex items-center gap-3 absolute'), left: 64, top: 64, opacity: headIn }}>
          <div style={tw('flex w-9 h-9 rounded-full items-center justify-center bg-primary')}>
            <div style={tw('flex w-3 h-3 rounded-full bg-primary-foreground')} />
          </div>
          <span style={fit(brand, { width: 600, lines: 1, max: 30, min: 18, className: 'font-bold tracking-tight text-foreground' })}>{brand}</span>
        </div>
        <div style={{ ...tw('flex absolute'), left: 64, top: 128, width: 952, opacity: headIn, transform: `translateY(${(1 - headIn) * 24}px)` }}>
          <span style={fit(headline, { width: 952, lines: 1, max: 96, min: 44, className: 'font-bold tracking-tighter text-foreground leading-none' })}>{headline}</span>
        </div>

        {/* Products: arrive large, then fly into their grid slot */}
        {items.map((p, i) => {
          const t0 = START + i * STEP;
          if (ms < t0) return null;
          const arrive = easeOut(clamp((ms - t0) / 500));
          const fly = easeInOut(clamp((ms - t0 - HOLD) / FLY));
          const s = SLOTS[i];
          const x = lerp(BIG.x, s.x, fly);
          const y = lerp(BIG.y, s.y, fly) + (1 - arrive) * 60;
          const w = lerp(BIG.w, TILE.w, fly);
          const h = lerp(BIG.h, TILE.h, fly);
          const r = i % 2 === 0 ? `${w / 2}px ${w / 2}px 28px 28px` : '28px';
          // Landed tiles wait dimmed while another product is shown large
          const dim = active !== i && fly >= 1 ? 1 - 0.7 * focus : 1;
          const labelIn = easeOut(clamp((ms - t0 - HOLD - FLY + 100) / 400));
          return (
            <div key={i} style={{ display: 'flex' }}>
              <div
                style={{
                  ...tw('flex absolute bg-card overflow-hidden'),
                  left: x,
                  top: y,
                  width: w,
                  height: h,
                  borderRadius: r,
                  opacity: arrive * dim,
                  boxShadow: fly < 1 ? `0 ${30 * (1 - fly)}px ${60 * (1 - fly)}px rgba(0,0,0,0.14)` : 'none',
                }}
              >
                <img src={shots[i]} style={{ width: '100%', height: '100%', objectFit: 'cover' }} />
              </div>
              {/* Label under the grid tile */}
              <div style={{ ...tw('flex items-center justify-between absolute'), left: s.x, top: s.y + TILE.h + 14, width: TILE.w, opacity: labelIn * dim }}>
                <span style={fit(p.name, { width: TILE.w - 110, lines: 1, max: 28, min: 16, className: 'font-bold text-foreground' })}>{p.name}</span>
                <span style={tw(`text-2xl font-bold text-${hl}`)}>{money(p.price)}</span>
              </div>
            </div>
          );
        })}

        {/* Large caption for the product that's shown large */}
        {items.map((p, i) => {
          const t0 = START + i * STEP;
          const inT = easeOut(clamp((ms - t0 - 150) / 450));
          const outT = clamp((ms - t0 - HOLD + 50) / 200);
          const o = inT * (1 - outT);
          if (o <= 0) return null;
          return (
            <div key={i} style={{ ...tw('flex flex-col items-center absolute'), left: 64, width: 952, top: BIG.y + BIG.h + 36, opacity: o, transform: `translateY(${(1 - inT) * 20}px)` }}>
              <span style={{ ...tw(`font-bold text-${hl}`), fontSize: fs(`${tag} · ${String(i + 1).padStart(2, '0')}`, 600, 30, 18, 'font-bold') }}>
                {tag} · {String(i + 1).padStart(2, '0')}
              </span>
              <span style={fit(p.name, { width: 900, lines: 1, max: 64, min: 32, className: 'font-bold tracking-tight text-foreground mt-2' })}>{p.name}</span>
              <span style={tw('text-4xl text-muted-foreground mt-2')}>{money(p.price)}</span>
            </div>
          );
        })}

        {/* CTA once the grid is complete */}
        <div style={{ ...tw('flex absolute justify-center'), left: 0, width: 1080, top: 1196, opacity: ctaIn, transform: `scale(${0.9 + 0.1 * ctaIn})` }}>
          <div style={tw('flex items-center gap-4 px-12 py-6 rounded-full bg-primary')}>
            <span style={{ ...tw('font-bold text-primary-foreground'), fontSize: fs(cta, 700, 36, 20, 'font-bold') }}>{cta}</span>
            <svg width="34" height="34" viewBox="0 0 24 24">
              <path d="M5 12 H18 M13 6 L19 12 L13 18" stroke={c['primary-foreground']} strokeWidth="2.6" fill="none" strokeLinecap="round" strokeLinejoin="round" />
            </svg>
          </div>
        </div>
      </div>
    </div>
  );
}
