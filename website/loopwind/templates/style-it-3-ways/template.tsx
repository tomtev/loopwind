export const meta = {
  name: 'style-it-3-ways',
  description: 'A 9:16 styling story: one key product arrives big under "1 sneaker. 3 ways.", then settles into the corner of a mood board while three outfits swap in around it, each with its number, name, piece tags and outfit total; at the end the product grows back to the centre with its price and Shop now, then it fades back to the start for a seamless loop. Kept clear of TikTok and Reels UI. Colours come from loopwind.json: background, foreground, muted-foreground, primary and primary-foreground',
  type: 'video',
  size: { width: 1080, height: 1920 },
  video: { fps: 30, duration: 11 },
  props: {
    brand: 'string?',
    headline: 'string?',
    product: { type: 'object', optional: true, fields: { name: 'string', price: { type: 'number' }, image: 'string' } },
    ways: {
      type: 'list',
      label: 'Ways to wear it',
      optional: true,
      min: 3,
      max: 3,
      item: { title: 'string', first: 'string', firstPrice: { type: 'number' }, firstImage: 'string', second: 'string', secondPrice: { type: 'number' }, secondImage: 'string' },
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

const W = 1080;
const FPS = 30;
const DURATION = 11000;
const clamp = (x) => Math.max(0, Math.min(1, x));
const easeOut = (t) => 1 - Math.pow(1 - clamp(t), 3);
const easeInOut = (t) => {
  const x = clamp(t);
  return x < 0.5 ? 4 * x * x * x : 1 - Math.pow(-2 * x + 2, 3) / 2;
};
const backOut = (t) => {
  const x = clamp(t);
  const k = 1.5;
  return 1 + (k + 1) * Math.pow(x - 1, 3) + k * Math.pow(x - 1, 2);
};
const lerp = (a, b, t) => a + (b - a) * t;
const money = (n) => '$' + (Number.isInteger(n) ? n : n.toFixed(2));

// Safe zones: top 200, bottom 340, right 140
const X = 64;
const RIGHT = W - 140;
const WAY0 = 2000;
const WAY = 2300;
const END = WAY0 + 3 * WAY;
const OUT = 10400;
// Mood board spots: first piece (top), second piece (bottom), the key product (corner)
const A = { x: 64, y: 430, w: 470, h: 588, r: -3 };
const B = { x: 470, y: 640, w: 440, h: 550, r: 3 };
const C = { x: 100, y: 1080, w: 380, h: 475, r: 4 };
const BIG = { x: 190, y: 560, w: 700, h: 875, r: 0 };

export default function StyleIt3Ways({
  tw,
  fit,
  image,
  count,
  config,
  frame,
  brand = 'Maison Avery',
  headline = '1 sneaker. 3 ways.',
  product = { name: 'Everyday Court Sneaker', price: 79, image: 'sneaker.jpg' },
  ways = [
    { title: 'Weekend casual', first: 'Striped Knit Tee', firstPrice: 39, firstImage: 'tee.jpg', second: 'High Rise Skinny Jeans', secondPrice: 59, secondImage: 'jeans.jpg' },
    { title: 'Smart, not stiff', first: 'Boatneck Knit Jumper', firstPrice: 59, firstImage: 'jumper.jpg', second: 'Tailored Trousers', secondPrice: 79, secondImage: 'trousers.jpg' },
    { title: 'Off-duty cosy', first: 'Classic Fleece Hoodie', firstPrice: 65, firstImage: 'hoodie.jpg', second: 'City Drawstring Trousers', secondPrice: 69, secondImage: 'joggers.jpg' },
  ],
  cta = 'Shop now',
}) {
  const c = config.colors;
  const fs = (text, width, max, min, className, lines = 1) => fit(text, { width, lines, max, min, className }).fontSize;
  const f = frame % Math.round((DURATION / 1000) * FPS);
  const ms = (f / FPS) * 1000;
  const list = ways.slice(0, 3);
  const hl = Math.abs(brightness(c.primary) - brightness(c.background)) > 0.25 ? 'primary' : 'foreground';
  const hlFg = hl === 'primary' ? 'primary-foreground' : 'background';
  const out = 1 - easeOut((ms - OUT) / 600);
  const titleSize = Math.min(...list.map((w) => fs(w.title, RIGHT - X - 140, 76, 40, 'font-bold tracking-tighter')));
  const tagSize = Math.min(...list.flatMap((w) => [fs(w.first, 330, 30, 16, 'font-bold'), fs(w.second, 330, 30, 16, 'font-bold')]), fs(product.name, 330, 30, 16, 'font-bold'));

  // The key product: big in the intro and at the end, in the corner of the board in between
  const toCorner = easeInOut((ms - 1700) / 650);
  const toEnd = easeInOut((ms - END) / 650);
  const m = toCorner * (1 - toEnd);
  const keyIn = backOut(ms / 800);
  const key = { x: lerp(BIG.x, C.x, m), y: lerp(BIG.y, C.y, m), w: lerp(BIG.w, C.w, m), h: lerp(BIG.h, C.h, m), r: lerp(BIG.r, C.r, m) };

  const Tile = ({ spot, src, name, price, t, exit, delayTag }) => {
    const tag = easeOut(delayTag);
    return (
      <div
        style={{
          ...tw('flex absolute'),
          left: spot.x,
          top: spot.y,
          width: spot.w,
          height: spot.h,
          opacity: clamp(t * 2) * (1 - exit),
          transform: `translateX(${-exit * 120}px) scale(${0.86 + 0.14 * t}) rotate(${spot.r * t}deg)`,
        }}
      >
        <div style={{ ...tw('flex rounded-3xl overflow-hidden'), width: spot.w, height: spot.h, boxShadow: '0 24px 50px rgba(0,0,0,0.18)' }}>
          <img src={image(src)} style={{ width: spot.w, height: spot.h, objectFit: 'cover' }} />
        </div>
        <div style={{ ...tw('flex flex-col absolute rounded-2xl bg-background px-4 py-3'), left: 16, bottom: 16, opacity: tag, transform: `translateY(${(1 - tag) * 12}px)`, boxShadow: '0 8px 20px rgba(0,0,0,0.12)' }}>
          <span style={{ ...tw('font-bold text-foreground'), fontSize: tagSize }}>{name}</span>
          <span style={{ ...tw('text-muted-foreground'), fontSize: Math.round(tagSize * 0.9) }}>{money(price)}</span>
        </div>
      </div>
    );
  };

  const introOut = easeOut((ms - 1600) / 350);

  return (
    <div style={tw('flex w-full h-full relative overflow-hidden bg-background')}>
      <div style={{ ...tw('flex absolute inset-0'), opacity: out }}>
        {/* Intro headline */}
        <div style={{ ...tw('flex flex-col absolute'), left: X, top: 230, width: RIGHT - X, opacity: easeOut((ms - 150) / 500) * (1 - introOut), transform: `translateY(${(1 - easeOut((ms - 150) / 500)) * 30}px)` }}>
          <span style={{ ...tw('font-bold tracking-tight text-muted-foreground'), fontSize: fs(brand, 600, 30, 18, 'font-bold tracking-tight') }}>{brand}</span>
          <span style={fit(headline, { width: RIGHT - X, lines: 2, max: 120, min: 56, className: 'font-bold tracking-tighter text-foreground leading-none mt-3 text-balance' })}>{headline}</span>
        </div>

        {/* The three ways */}
        {list.map((w, i) => {
          const t0 = WAY0 + i * WAY;
          const visible = ms >= t0 - 50 && ms < t0 + WAY;
          if (!visible) return null;
          const exit = easeOut((ms - (t0 + WAY - 320)) / 320);
          const total = w.firstPrice + w.secondPrice + product.price;
          const head = easeOut((ms - t0) / 450);
          return (
            <div key={i} style={tw('flex absolute inset-0')}>
              {/* number and title */}
              <div style={{ ...tw('flex items-baseline gap-5 absolute'), left: X, top: 250, width: RIGHT - X, opacity: head * (1 - exit), transform: `translateY(${(1 - head) * 30}px)` }}>
                <span style={{ ...tw(`font-bold tracking-tighter text-${hl} leading-none`), fontSize: titleSize }}>{String(i + 1).padStart(2, '0')}</span>
                <span style={{ ...tw('font-bold tracking-tighter text-foreground leading-none'), fontSize: titleSize }}>{w.title}</span>
              </div>
              <Tile spot={A} src={w.firstImage} name={w.first} price={w.firstPrice} t={backOut((ms - t0 - 80) / 550)} exit={exit} delayTag={(ms - t0 - 650) / 400} />
              <Tile spot={B} src={w.secondImage} name={w.second} price={w.secondPrice} t={backOut((ms - t0 - 220) / 550)} exit={exit} delayTag={(ms - t0 - 780) / 400} />
              {/* outfit total, beside the key product */}
              <div style={{ ...tw('flex flex-col absolute'), left: C.x + C.w + 70, top: 1310, opacity: easeOut((ms - t0 - 900) / 400) * (1 - exit) }}>
                <span style={tw('text-3xl text-muted-foreground')}>Outfit total</span>
                <span style={tw('text-7xl font-bold tracking-tight text-foreground')}>{money(total)}</span>
              </div>
            </div>
          );
        })}

        {/* Key product */}
        <div style={{ ...tw('flex absolute'), left: key.x, top: key.y, width: key.w, height: key.h, opacity: clamp(keyIn * 1.5), transform: `scale(${0.85 + 0.15 * keyIn}) rotate(${key.r}deg)` }}>
          <div style={{ ...tw('flex rounded-3xl overflow-hidden'), width: key.w, height: key.h, boxShadow: '0 28px 60px rgba(0,0,0,0.2)' }}>
            <img src={image(product.image)} style={{ width: key.w, height: key.h, objectFit: 'cover' }} />
          </div>
          {/* its tag on the board */}
          <div
            style={{
              ...tw('flex flex-col absolute rounded-2xl bg-background px-4 py-3'),
              left: 16,
              bottom: 16,
              opacity: easeOut((ms - WAY0 - 500) / 400) * (1 - easeOut((ms - END) / 250)),
              boxShadow: '0 8px 20px rgba(0,0,0,0.12)',
            }}
          >
            <span style={{ ...tw('font-bold text-foreground'), fontSize: tagSize }}>{product.name}</span>
            <span style={{ ...tw('text-muted-foreground'), fontSize: Math.round(tagSize * 0.9) }}>{money(product.price)}</span>
          </div>
        </div>

        {/* End: name, price and CTA */}
        <div style={{ ...tw('flex flex-col absolute'), left: X, top: 230, width: RIGHT - X, opacity: easeOut((ms - END - 300) / 500), transform: `translateY(${(1 - easeOut((ms - END - 300) / 500)) * 30}px)` }}>
          <span style={{ ...tw('font-bold tracking-tight text-muted-foreground'), fontSize: fs(brand, 600, 30, 18, 'font-bold tracking-tight') }}>{brand}</span>
          <span style={fit(product.name, { width: RIGHT - X, lines: 2, max: 96, min: 48, className: 'font-bold tracking-tighter text-foreground leading-none mt-3 text-balance' })}>{product.name}</span>
        </div>
        <div
          style={{
            ...tw('flex items-center justify-between absolute'),
            left: X,
            top: BIG.y + BIG.h + 50,
            width: RIGHT - X,
            opacity: easeOut((ms - END - 500) / 500),
            transform: `translateY(${(1 - easeOut((ms - END - 500) / 500)) * 24}px)`,
          }}
        >
          <span style={tw('text-7xl font-bold tracking-tight text-foreground')}>{money(product.price)}</span>
          <div style={{ ...tw(`flex items-center gap-4 px-12 py-7 rounded-full bg-${hl}`), flexShrink: 0 }}>
            <span style={{ ...tw(`font-bold text-${hlFg}`), fontSize: fs(cta, 320, 40, 24, 'font-bold') }}>{cta}</span>
            <svg width="32" height="32" viewBox="0 0 24 24">
              <path d="M5 12 H18 M13 6 L19 12 L13 18" stroke={c[hlFg]} strokeWidth="2.6" fill="none" strokeLinecap="round" strokeLinejoin="round" />
            </svg>
          </div>
        </div>
      </div>
    </div>
  );
}
