export const meta = {
  name: 'stacked-cards-loop',
  description: 'A seamless 4:5 loop of a stack of product cards: every two seconds the front card swings out to the side and tucks in behind the stack while the others step forward, each card showing the product photo, name and price, under a headline and above a Shop button. Colours come from loopwind.json: background, foreground, card, card-foreground, muted-foreground, primary and primary-foreground',
  type: 'video',
  size: { width: 1080, height: 1350 },
  // 2 seconds per card: 1.1s hold + 0.9s move
  video: { fps: 30, duration: 8 },
  props: {
    brand: 'string?',
    headline: 'string?',
    products: { type: 'list', label: 'Products', optional: true, min: 2, max: 6, item: { name: 'string', price: 'string', photo: 'string' } },
    cta: 'string?',
  },
};

const FRAMES = 30 * 8;
const CARD_W = 620;
const PHOTO_H = 620;
const CARD_H = PHOTO_H + 140;
const FRONT_TOP = 400;
const STEP_Y = 46;
const STEP_SCALE = 0.065;

function brightness(color) {
  const h = String(color || '').replace('#', '');
  if (!/^[0-9a-f]{6}/i.test(h)) return 1;
  const [r, g, b] = [0, 2, 4].map((i) => parseInt(h.slice(i, i + 2), 16) / 255);
  return 0.299 * r + 0.587 * g + 0.114 * b;
}
const easeInOut = (t) => (t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2);

export default function StackedCardsLoop({
  tw,
  fit,
  image,
  config,
  frame,
  brand = 'Studio Desk',
  headline = 'Fresh on the desk this week.',
  products = [
    { name: 'Lilac Pen Tablet', price: '$129', photo: 'pen-tablet.jpg' },
    { name: 'Soda Pop Headset Stand', price: '$39', photo: 'headset-stand.jpg' },
    { name: 'Starfruit Click Mouse', price: '$49', photo: 'mouse.jpg' },
    { name: 'Crystal Cable Coil', price: '$24', photo: 'cable-coil.jpg' },
  ],
  cta = 'Shop new in',
}) {
  const c = config.colors;
  const shots = products.map((pr) => image(pr.photo));
  const n = products.length;
  const p = (frame % FRAMES) / FRAMES;
  const s = p * n;
  const step = Math.floor(s);
  const t = easeInOut(Math.max(0, (s - step - 0.55) / 0.45));
  const btn = Math.abs(brightness(c.primary) - brightness(c.background)) > 0.25 ? 'primary' : 'foreground';
  const btnFg = btn === 'primary' ? 'primary-foreground' : 'background';

  // Slot geometry: 0 = front, n-1 = back
  const slot = (u) => ({ y: FRONT_TOP - u * STEP_Y, scale: 1 - u * STEP_SCALE });

  const cards = products.map((prod, i) => {
    const u0 = (((i - step) % n) + n) % n; // slot at the start of this step
    let y;
    let scale;
    let x = 0;
    let rot = 0;
    let z;
    if (u0 === 0 && t > 0) {
      // Leaving card: swings out to the left, then tucks in at the back
      const a = slot(0);
      const b = slot(n - 1);
      y = a.y + (b.y - a.y) * t;
      scale = a.scale + (b.scale - a.scale) * t;
      x = -Math.sin(t * Math.PI) * 640;
      rot = -Math.sin(t * Math.PI) * 14;
      z = t < 0.5 ? 100 : 0;
    } else {
      const u = u0 === 0 ? 0 : u0 - t; // the others step forward
      const g = slot(u);
      y = g.y;
      scale = g.scale;
      z = 50 - Math.round(u * 10);
    }
    return { prod, src: shots[i], x, y, scale, rot, z, key: i };
  });

  return (
    <div style={tw('flex flex-col w-full h-full bg-background relative overflow-hidden')}>
      <div style={tw('flex px-20 pt-16')}>
        <span style={{ ...fit(brand, { width: 520, lines: 1, max: 40, min: 24, className: 'font-bold tracking-tight text-foreground' }), whiteSpace: 'nowrap', flexShrink: 0 }}>{brand}</span>
      </div>
      <div style={{ ...tw('flex px-20 mt-5'), width: 1080, height: 150 }}>
        <span style={fit(headline, { width: 920, height: 150, lines: 2, max: 76, min: 44, className: 'font-bold tracking-tight text-foreground leading-tight' })}>{headline}</span>
      </div>

      {cards.map((cd) => (
        <div
          key={cd.key}
          style={{
            ...tw('flex flex-col absolute rounded-[44px] bg-card overflow-hidden'),
            left: 540 - CARD_W / 2 + cd.x,
            top: cd.y,
            width: CARD_W,
            height: CARD_H,
            zIndex: cd.z,
            transformOrigin: '50% 0%',
            transform: `scale(${cd.scale}) rotate(${cd.rot}deg)`,
            boxShadow: '0 24px 60px rgba(0,0,0,0.16)',
          }}
        >
          <img src={cd.src} style={{ width: CARD_W, height: PHOTO_H, objectFit: 'cover' }} />
          <div style={{ ...tw('flex items-center justify-between px-10'), height: CARD_H - PHOTO_H }}>
            <div style={{ ...tw('flex'), width: CARD_W - 220 }}>
              <span style={{ ...fit(cd.prod.name, { width: CARD_W - 220, lines: 1, max: 38, min: 24, className: 'font-bold text-card-foreground' }), whiteSpace: 'nowrap', flexShrink: 0 }}>{cd.prod.name}</span>
            </div>
            <span style={{ ...fit(cd.prod.price, { width: 170, lines: 1, max: 48, min: 26, className: 'font-bold text-card-foreground text-right' }), whiteSpace: 'nowrap', flexShrink: 0 }}>{cd.prod.price}</span>
          </div>
        </div>
      ))}

      <div style={{ ...tw('flex absolute items-center justify-center'), left: 0, right: 0, top: 1200, zIndex: 200 }}>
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
