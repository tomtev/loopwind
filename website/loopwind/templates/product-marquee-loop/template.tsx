export const meta = {
  name: 'product-marquee-loop',
  description: 'A seamless square loop: an endless row of product cards with names and prices glides left through the whole set once per loop under a fixed headline, with a Shop all button below. Colours come from loopwind.json: background, foreground, card, card-foreground, muted-foreground, primary and primary-foreground',
  type: 'video',
  size: { width: 1080, height: 1080 },
  // The row scrolls through every product once per loop, so the last frame flows into the first
  video: { fps: 30, duration: 9 },
  props: {
    brand: 'string?',
    headline: 'string?',
    products: { type: 'list', label: 'Products', optional: true, min: 3, max: 10, item: { name: 'string', price: 'string', photo: 'string' } },
    cta: 'string?',
  },
};

const FRAMES = 30 * 9;
const CARD = 420;
const GAP = 36;
const STEP = CARD + GAP;

function brightness(color) {
  const h = String(color || '').replace('#', '');
  if (!/^[0-9a-f]{6}/i.test(h)) return 1;
  const [r, g, b] = [0, 2, 4].map((i) => parseInt(h.slice(i, i + 2), 16) / 255);
  return 0.299 * r + 0.587 * g + 0.114 * b;
}

export default function ProductMarqueeLoop({
  tw,
  fit,
  image,
  config,
  frame,
  brand = 'Deskwell',
  headline = 'Small things, better desk.',
  products = [
    { name: 'Starfruit Mouse', price: '$49', photo: 'mouse.jpg' },
    { name: 'Orbit Macro Pad', price: '$89', photo: 'macro-pad.jpg' },
    { name: 'Mint Status Screen', price: '$69', photo: 'status-screen.jpg' },
    { name: 'Soda Pop Stand', price: '$39', photo: 'headset-stand.jpg' },
    { name: 'Crystal Cable Coil', price: '$24', photo: 'cable-coil.jpg' },
    { name: 'Bubble Trackball', price: '$79', photo: 'trackball.jpg' },
  ],
  cta = 'Shop all',
}) {
  const c = config.colors;
  const shots = products.map((p) => image(p.photo));
  const n = products.length;
  const p = (frame % FRAMES) / FRAMES;
  const offset = -p * n * STEP;
  const firstX = 540 - CARD / 2 - 2 * STEP; // two cards left of the centre one
  const btn = Math.abs(brightness(c.primary) - brightness(c.background)) > 0.25 ? 'primary' : 'foreground';
  const btnFg = btn === 'primary' ? 'primary-foreground' : 'background';

  return (
    <div style={tw('flex flex-col w-full h-full bg-background relative overflow-hidden')}>
      <div style={tw('flex items-center justify-between px-20 pt-16')}>
        <span style={{ ...fit(brand, { width: 520, lines: 1, max: 40, min: 24, className: 'font-bold tracking-tight text-foreground' }), whiteSpace: 'nowrap', flexShrink: 0 }}>{brand}</span>
      </div>
      <div style={{ ...tw('flex px-20 mt-6'), width: 1080, height: 120 }}>
        <span style={{ ...fit(headline, { width: 920, lines: 1, max: 88, min: 48, className: 'font-bold tracking-tight text-foreground leading-tight' }), whiteSpace: 'nowrap', flexShrink: 0 }}>{headline}</span>
      </div>

      {Array.from({ length: n + 5 }, (_, k) => {
        const idx = k % n;
        const prod = products[idx];
        const x = firstX + k * STEP + offset;
        if (x > 1080 || x + CARD < 0) return null;
        return (
          <div
            key={k}
            style={{
              ...tw('flex flex-col absolute rounded-[40px] bg-card overflow-hidden'),
              left: x,
              top: 300,
              width: CARD,
              height: CARD + 120,
              boxShadow: '0 20px 50px rgba(0,0,0,0.10)',
            }}
          >
            <img src={shots[idx]} style={{ width: CARD, height: CARD, objectFit: 'cover' }} />
            <div style={tw('flex items-center justify-between px-8')} >
              <div style={{ ...tw('flex flex-col justify-center'), height: 120, width: CARD - 150 }}>
                <span style={{ ...fit(prod.name, { width: CARD - 150, lines: 1, max: 32, min: 20, className: 'font-bold text-card-foreground' }), whiteSpace: 'nowrap', flexShrink: 0 }}>{prod.name}</span>
              </div>
              <span style={{ ...fit(prod.price, { width: 120, lines: 1, max: 36, min: 20, className: 'font-bold text-card-foreground text-right' }), whiteSpace: 'nowrap', flexShrink: 0 }}>{prod.price}</span>
            </div>
          </div>
        );
      })}

      <div style={{ ...tw('flex absolute items-center justify-center'), left: 0, right: 0, top: 920 }}>
        <div style={tw(`flex items-center gap-3 px-12 py-5 rounded-full bg-${btn}`)}>
          <span style={{ ...fit(cta, { width: 340, lines: 1, max: 30, min: 20, className: `font-bold text-${btnFg}` }), whiteSpace: 'nowrap', flexShrink: 0 }}>{cta}</span>
          <svg width="28" height="28" viewBox="0 0 24 24">
            <path d="M5 12 H18 M13 6 L19 12 L13 18" stroke={c[btnFg]} strokeWidth="2.6" fill="none" strokeLinecap="round" strokeLinejoin="round" />
          </svg>
        </div>
      </div>
    </div>
  );
}
