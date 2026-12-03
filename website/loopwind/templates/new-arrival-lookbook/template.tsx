export const meta = {
  name: 'new-arrival-lookbook',
  description: 'A square, seamlessly looping new-arrivals lookbook in your brand colours: full-bleed product photos crossfade one into the next, each slowly zooming, while a caption card names the current product and its price and a ticker of every new arrival runs along the bottom on the brand colour. Colours come from loopwind.json: background, foreground, primary, primary-foreground and muted-foreground',
  type: 'video',
  size: { width: 1080, height: 1080 },
  // 2000ms per product (4 by default)
  video: { fps: 30, duration: 8 },
  props: {
    brand: 'string?',
    tag: 'string?',
    products: {
      type: 'list',
      label: 'Products',
      optional: true,
      min: 4,
      max: 4,
      item: { name: 'string', price: { type: 'number' }, image: 'string' },
    },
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

const FPS = 30;
const PER = 2000;
const FADE = 700;
const BAND = 112; // ticker height
const ITEM_W = 460; // ticker: every entry is the same width, so one full set scrolls past per loop
// Where each photo drifts while it zooms (alternating), as a fraction of the overflow
const DRIFT = [
  { x: 0.3, y: 0.2 },
  { x: -0.3, y: 0.1 },
  { x: 0.2, y: -0.2 },
  { x: -0.2, y: -0.1 },
];

export default function NewArrivalLookbook({
  tw,
  fit,
  image,
  config,
  frame,
  brand = 'Pastel Desk Co.',
  tag = 'New in',
  products = [
    { name: 'Crystal USB Hub', price: 39, image: 'hub.jpg' },
    { name: 'Frosted Gaming Mouse', price: 69, image: 'mouse.jpg' },
    { name: 'Retro Webcam Cube', price: 79, image: 'webcam.jpg' },
    { name: 'Lavender Split Keyboard', price: 159, image: 'keyboard.jpg' },
  ],
}) {
  const c = config.colors;
  const items = products.slice(0, 4);
  const shots = items.map((p) => image(p.image));
  const n = items.length;
  const total = PER * n;
  // Seamless: time wraps, and every photo's fade and zoom are computed from its age in the loop
  const ms = ((frame / FPS) * 1000) % total;
  const cur = Math.floor(ms / PER);
  const local = ms - cur * PER;
  const hl = Math.abs(brightness(c.primary) - brightness(c.background)) > 0.25 ? 'primary' : 'foreground';

  const PH = 1080 - BAND;
  const photos = items
    .map((_, i) => ({ i, age: (ms - i * PER + total) % total }))
    .filter((p) => p.age < PER + FADE)
    .sort((a, b) => b.age - a.age); // the newest is drawn last, on top

  // Caption: the current product's text fades out at the end of its turn and the next one fades in
  const capIn = easeOut(clamp((local - 150) / 500));
  const capOut = clamp((local - (PER - 250)) / 200);
  const cap = capIn * (1 - capOut);

  const tickerX = -(ms / total) * ITEM_W * n;

  return (
    <div style={tw('flex w-full h-full bg-background relative overflow-hidden')}>
      {/* Photos */}
      <div style={{ ...tw('flex absolute overflow-hidden bg-card'), left: 0, top: 0, width: 1080, height: PH }}>
        {photos.map(({ i, age }) => {
          const t = clamp(age / (PER + FADE));
          const s = 1.04 + 0.1 * t;
          const w = 1080 * s;
          const h = w * 1.25;
          const d = DRIFT[i % DRIFT.length];
          const left = (1080 - w) / 2 + d.x * (w - 1080) * (t - 0.5);
          const top = (PH - h) / 2 + d.y * (h - PH) * (t - 0.5);
          return (
            <img
              key={i}
              src={shots[i]}
              style={{ position: 'absolute', left, top, width: w, height: h, objectFit: 'cover', opacity: easeInOut(clamp(age / FADE)) }}
            />
          );
        })}
      </div>

      {/* Caption card */}
      <div style={{ ...tw('flex flex-col absolute rounded-3xl bg-background px-10 py-8'), left: 48, bottom: BAND + 48, width: 560, boxShadow: '0 20px 50px rgba(0,0,0,0.12)' }}>
        <div style={tw('flex items-center gap-3')}>
          <div style={tw('flex w-8 h-8 rounded-full items-center justify-center bg-primary')}>
            <div style={tw('flex w-2.5 h-2.5 rounded-full bg-primary-foreground')} />
          </div>
          <span style={fit(brand, { width: 440, lines: 1, max: 26, min: 16, className: 'font-bold tracking-tight text-foreground' })}>{brand}</span>
        </div>
        <div style={{ ...tw('flex flex-col mt-5'), opacity: cap, transform: `translateY(${(1 - capIn) * 16}px)` }}>
          <span style={fit(`${tag} · ${String(cur + 1).padStart(2, '0')}`, { width: 480, lines: 1, max: 26, min: 16, className: `font-bold text-${hl}` })}>
            {tag} · {String(cur + 1).padStart(2, '0')}
          </span>
          <div style={{ ...tw('flex items-start justify-between mt-1'), width: 480, height: 112 }}>
            <span style={fit(items[cur].name, { width: 340, lines: 2, max: 44, min: 24, className: 'font-bold tracking-tight text-foreground leading-tight' })}>{items[cur].name}</span>
            <span style={tw('text-4xl font-bold text-foreground self-end')}>{money(items[cur].price)}</span>
          </div>
        </div>
      </div>

      {/* Ticker of every new arrival */}
      <div style={{ ...tw('flex absolute left-0 w-full bg-primary overflow-hidden items-center'), top: PH, height: BAND }}>
        <div style={{ ...tw('flex items-center'), transform: `translateX(${tickerX}px)` }}>
          {[0, 1, 2].flatMap((k) =>
            items.map((p, i) => (
              <div key={`${k}-${i}`} style={{ ...tw('flex items-center gap-5'), width: ITEM_W, flexShrink: 0 }}>
                <div style={tw('flex w-3 h-3 rounded-full bg-primary-foreground/60')} />
                <span style={fit(p.name, { width: ITEM_W - 60, lines: 1, max: 38, min: 20, className: 'font-bold tracking-tight text-primary-foreground' })}>{p.name}</span>
              </div>
            ))
          )}
        </div>
      </div>
    </div>
  );
}
