export const meta = {
  name: 'price-tag-swing-loop',
  description: 'A seamless square sale loop: a price tag hangs on a string from the corner of the product photo and swings like a pendulum, showing the discount and the sale price, with the product name, the struck original price and a Shop button below. Colours come from loopwind.json: background, foreground, primary, primary-foreground and muted-foreground',
  type: 'video',
  size: { width: 1080, height: 1080 },
  video: { fps: 30, duration: 3 },
  props: {
    brand: 'string?',
    name: 'string?',
    price: 'number?',
    oldPrice: 'number?',
    photo: 'string?',
    cta: 'string?',
    note: 'string?',
  },
};

const FRAMES = 30 * 3;
const PHOTO = { x: 80, y: 160, size: 660 };
const PIN = { x: PHOTO.x + PHOTO.size - 90, y: PHOTO.y + 40 };
const STRING = 110;
const TAG_W = 250;
const TAG_H = 300;

function brightness(color) {
  const h = String(color || '').replace('#', '');
  if (!/^[0-9a-f]{6}/i.test(h)) return 1;
  const [r, g, b] = [0, 2, 4].map((i) => parseInt(h.slice(i, i + 2), 16) / 255);
  return 0.299 * r + 0.587 * g + 0.114 * b;
}
const money = (n) => '$' + (Number.isInteger(n) ? n : n.toFixed(2));

export default function PriceTagSwingLoop({
  tw,
  fit,
  image,
  config,
  frame,
  brand = 'Orbit Supply',
  name = 'Orbit Macro Pad',
  price = 62,
  oldPrice = 89,
  photo = 'macro-pad.jpg',
  cta = 'Shop the sale',
  note = 'Sale ends Sunday',
}) {
  const c = config.colors;
  const src = image(photo);
  const p = (frame % FRAMES) / FRAMES;
  // Pendulum: swings right and back over one loop, with a little secondary wobble on the tag
  const swing = Math.sin(p * Math.PI * 2) * 12;
  const wobble = Math.sin(p * Math.PI * 2 - 0.8) * 4;
  const pct = Math.round((1 - price / oldPrice) * 100);
  const btn = Math.abs(brightness(c.primary) - brightness(c.background)) > 0.25 ? 'primary' : 'foreground';
  const btnFg = btn === 'primary' ? 'primary-foreground' : 'background';
  // Pin and string sit on the (light) product photo: draw them in the darker of the brand's two base colours
  const ink = brightness(c.foreground) < brightness(c.background) ? 'foreground' : 'background';

  return (
    <div style={tw('flex flex-col w-full h-full bg-background relative overflow-hidden')}>
      <div style={tw('flex items-center justify-between px-20 pt-16')}>
        <span style={{ ...fit(brand, { width: 460, lines: 1, max: 40, min: 24, className: 'font-bold tracking-tight text-foreground' }), whiteSpace: 'nowrap', flexShrink: 0 }}>{brand}</span>
        <span style={{ ...fit(note, { width: 400, lines: 1, max: 30, min: 20, className: 'text-muted-foreground text-right' }), whiteSpace: 'nowrap', flexShrink: 0 }}>{note}</span>
      </div>

      <div
        style={{
          ...tw('flex absolute rounded-[48px] overflow-hidden'),
          left: PHOTO.x,
          top: PHOTO.y,
          width: PHOTO.size,
          height: PHOTO.size,
          boxShadow: '0 30px 70px rgba(0,0,0,0.14)',
        }}
      >
        <img src={src} style={{ width: PHOTO.size, height: PHOTO.size, objectFit: 'cover' }} />
      </div>

      {/* Pin */}
      <div style={{ ...tw(`flex absolute rounded-full bg-${ink}`), left: PIN.x - 9, top: PIN.y - 9, width: 18, height: 18, zIndex: 6 }} />

      {/* String + tag, rotating around the pin */}
      <div
        style={{
          ...tw('flex flex-col items-center absolute'),
          left: PIN.x - TAG_W / 2,
          top: PIN.y,
          width: TAG_W,
          height: STRING + TAG_H,
          transformOrigin: '50% 0%',
          transform: `rotate(${swing}deg)`,
          zIndex: 5,
        }}
      >
        <div style={{ ...tw(`flex bg-${ink}`), width: 3, height: STRING }} />
        <div
          style={{
            ...tw('flex flex-col items-center justify-center rounded-[36px] bg-primary relative'),
            width: TAG_W,
            height: TAG_H,
            transformOrigin: '50% 0%',
            transform: `rotate(${wobble}deg)`,
            boxShadow: '0 24px 50px rgba(0,0,0,0.25)',
          }}
        >
          <div style={{ ...tw('flex absolute rounded-full bg-background'), top: 22, left: TAG_W / 2 - 14, width: 28, height: 28 }} />
          <span style={{ ...fit(`-${pct}%`, { width: TAG_W - 40, lines: 1, max: 84, min: 40, className: 'font-bold text-primary-foreground tracking-tighter' }), lineHeight: 1, marginTop: 30 }}>-{pct}%</span>
          <span style={{ ...fit(money(price), { width: TAG_W - 60, lines: 1, max: 52, min: 28, className: 'font-bold text-primary-foreground' }), whiteSpace: 'nowrap', lineHeight: 1.1, marginTop: 10 }}>{money(price)}</span>
        </div>
      </div>

      <div style={{ ...tw('flex items-end justify-between absolute px-20'), left: 0, right: 0, top: 870 }}>
        <div style={tw('flex flex-col')}>
          <div style={{ ...tw('flex'), width: 440 }}>
            <span style={{ ...fit(name, { width: 440, lines: 1, max: 60, min: 36, className: 'font-bold tracking-tight text-foreground leading-tight' }), whiteSpace: 'nowrap', flexShrink: 0 }}>{name}</span>
          </div>
          <div style={tw('flex items-end gap-4 mt-2')}>
            <span style={{ ...fit(money(price), { width: 220, lines: 1, max: 48, min: 28, className: 'font-bold text-foreground' }), whiteSpace: 'nowrap', flexShrink: 0 }}>{money(price)}</span>
            <span style={{ ...fit(money(oldPrice), { width: 160, lines: 1, max: 30, min: 20, className: 'text-muted-foreground mb-1' }), whiteSpace: 'nowrap', textDecoration: 'line-through' }}>{money(oldPrice)}</span>
          </div>
        </div>
        <div style={tw(`flex items-center gap-3 px-10 py-5 rounded-full bg-${btn}`)}>
          <span style={{ ...fit(cta, { width: 300, lines: 1, max: 30, min: 20, className: `font-bold text-${btnFg}` }), whiteSpace: 'nowrap', flexShrink: 0 }}>{cta}</span>
          <svg width="28" height="28" viewBox="0 0 24 24">
            <path d="M5 12 H18 M13 6 L19 12 L13 18" stroke={c[btnFg]} strokeWidth="2.6" fill="none" strokeLinecap="round" strokeLinejoin="round" />
          </svg>
        </div>
      </div>
    </div>
  );
}
