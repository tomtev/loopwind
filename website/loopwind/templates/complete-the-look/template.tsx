export const meta = {
  name: 'complete-the-look',
  description: 'A square cross-sell ad: the hero product arrives big with its name and price, "Complete the look" rises in, then the hero slides into a row as the matching pieces slide in beside it with a + between each, and the bundle price lands under the struck-through total with the saving and a CTA; it holds and fades back to the start for a seamless loop. Colours come from loopwind.json: background, foreground, card, muted-foreground, primary and primary-foreground',
  type: 'video',
  size: { width: 1080, height: 1080 },
  video: { fps: 30, duration: 7.5 },
  props: {
    brand: 'string?',
    headline: 'string?',
    hero: { type: 'object', optional: true, fields: { name: 'string', price: { type: 'number' }, image: 'string' } },
    items: { type: 'list', label: 'Matching pieces', optional: true, min: 1, max: 3, item: { name: 'string', price: { type: 'number' }, image: 'string' } },
    bundlePrice: 'number?',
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
const DURATION = 7500;
const clamp = (x) => Math.max(0, Math.min(1, x));
const easeOut = (t) => 1 - Math.pow(1 - clamp(t), 3);
const easeInOut = (t) => {
  const x = clamp(t);
  return x < 0.5 ? 4 * x * x * x : 1 - Math.pow(-2 * x + 2, 3) / 2;
};
const backOut = (t) => {
  const x = clamp(t);
  const k = 1.70158;
  return 1 + (k + 1) * Math.pow(x - 1, 3) + k * Math.pow(x - 1, 2);
};
const lerp = (a, b, t) => a + (b - a) * t;
const money = (n) => '$' + (Number.isInteger(n) ? n : n.toFixed(2));

const MOVE = [1900, 2700];
const OUT = 6800;

export default function CompleteTheLook({
  tw,
  fit,
  image,
  count,
  config,
  frame,
  brand = 'Maison Avery',
  headline = 'Complete the look',
  hero = { name: 'Lightweight Trench Coat', price: 169, image: 'coat.jpg' },
  items = [
    { name: 'Boatneck Knit Jumper', price: 59, image: 'jumper.jpg' },
    { name: 'Tailored Trousers', price: 79, image: 'trousers.jpg' },
    { name: 'Block Heel Ankle Boot', price: 139, image: 'boots.jpg' },
  ],
  bundlePrice = 369,
  cta = 'Shop the set',
}) {
  const c = config.colors;
  const fs = (text, width, max, min, className, lines = 1) => fit(text, { width, lines, max, min, className }).fontSize;
  const f = frame % Math.round((DURATION / 1000) * FPS);
  const ms = (f / FPS) * 1000;
  const all = [hero, ...items.slice(0, 3)];
  const n = all.length;
  const total = all.reduce((s, it) => s + it.price, 0);
  const save = Math.max(0, total - bundlePrice);
  const hl = Math.abs(brightness(c.primary) - brightness(c.background)) > 0.25 ? 'primary' : 'foreground';
  const hlFg = hl === 'primary' ? 'primary-foreground' : 'background';

  // Row geometry: n tiles with a + between each, centred
  const PLUS = 60;
  const TILE_W = Math.min(210, Math.floor((W - 112 - (n - 1) * PLUS) / n));
  const TILE_H = Math.round(TILE_W * 1.25);
  const rowW = n * TILE_W + (n - 1) * PLUS;
  const rowX = (W - rowW) / 2;
  const ROW_Y = 330;
  const tileX = (i) => rowX + i * (TILE_W + PLUS);

  // The hero starts big in the middle, then moves into the first tile
  const BIG = { w: 420, h: 525 };
  const m = easeInOut((ms - MOVE[0]) / (MOVE[1] - MOVE[0]));
  const heroIn = backOut((ms - 100) / 800);
  const hb = {
    x: lerp((W - BIG.w) / 2, tileX(0), m),
    y: lerp(250, ROW_Y, m),
    w: lerp(BIG.w, TILE_W, m),
    h: lerp(BIG.h, TILE_H, m),
  };
  const out = 1 - easeOut((ms - OUT) / 600);
  const priceAt = 2700 + (n - 1) * 260 + 500;
  const tileName = Math.min(...all.map((it) => fs(it.name, TILE_W, 24, 15, 'font-bold', 2)));

  const Tile = ({ src, w, h }) => (
    <div style={{ ...tw('flex rounded-3xl overflow-hidden bg-card'), width: w, height: h, boxShadow: '0 18px 40px rgba(0,0,0,0.12)' }}>
      <img src={image(src)} style={{ width: w, height: h, objectFit: 'cover' }} />
    </div>
  );

  return (
    <div style={tw('flex w-full h-full relative overflow-hidden bg-background')}>
      <div style={{ ...tw('flex absolute inset-0'), opacity: out }}>
        {/* Brand and headline */}
        <div style={{ ...tw('flex flex-col absolute items-center'), left: 0, top: 84, width: W }}>
          <span style={{ ...tw('font-bold tracking-tight text-muted-foreground'), fontSize: fs(brand, 600, 28, 18, 'font-bold tracking-tight'), opacity: easeOut(ms / 500) }}>{brand}</span>
          <div style={{ display: 'flex', marginTop: 10, opacity: easeOut((ms - 1300) / 500), transform: `translateY(${(1 - easeOut((ms - 1300) / 500)) * 30}px)` }}>
            <span style={fit(headline, { width: 940, lines: 1, max: 88, min: 44, className: 'font-bold tracking-tighter text-foreground leading-none' })}>{headline}</span>
          </div>
        </div>

        {/* Hero: big first, then the first tile of the row */}
        <div style={{ ...tw('flex absolute'), left: hb.x, top: hb.y, opacity: clamp(heroIn * 1.4), transform: `scale(${0.85 + 0.15 * heroIn})` }}>
          <Tile src={hero.image} w={hb.w} h={hb.h} />
        </div>
        {/* Hero name and price under the big photo, handing over to the row labels */}
        <div style={{ ...tw('flex flex-col absolute items-center'), left: 0, top: 250 + BIG.h + 24, width: W, opacity: easeOut((ms - 500) / 500) * (1 - easeOut((ms - MOVE[0]) / 300)) }}>
          <span style={{ ...tw('font-bold text-foreground'), fontSize: fs(hero.name, 800, 44, 24, 'font-bold') }}>{hero.name}</span>
          <span style={tw('text-3xl text-muted-foreground mt-1')}>{money(hero.price)}</span>
        </div>

        {/* Matching pieces slide in from the right, with a + before each */}
        {all.map((it, i) => {
          const t = i === 0 ? 0 : easeOut((ms - 2600 - (i - 1) * 260) / 650);
          const plus = i === 0 ? 0 : backOut((ms - 2500 - (i - 1) * 260) / 450);
          return (
            <div key={i} style={tw('flex absolute inset-0')}>
              {i > 0 && (
                <>
                  <div style={{ ...tw('flex absolute items-center justify-center'), left: tileX(i) - PLUS, top: ROW_Y, width: PLUS, height: TILE_H, opacity: clamp(plus), transform: `scale(${plus})` }}>
                    <svg width="34" height="34" viewBox="0 0 24 24">
                      <path d="M12 4 V20 M4 12 H20" stroke={c[hl]} strokeWidth="3" strokeLinecap="round" />
                    </svg>
                  </div>
                  <div style={{ ...tw('flex absolute'), left: tileX(i), top: ROW_Y, opacity: t, transform: `translateX(${(1 - t) * 140}px)` }}>
                    <Tile src={it.image} w={TILE_W} h={TILE_H} />
                  </div>
                </>
              )}
              {/* label under each tile */}
              <div style={{ ...tw('flex flex-col absolute'), left: tileX(i), top: ROW_Y + TILE_H + 18, width: TILE_W, opacity: i === 0 ? easeOut((ms - MOVE[1] + 200) / 400) : t }}>
                <span style={{ ...tw('font-bold text-foreground leading-tight'), fontSize: tileName, width: TILE_W }}>{it.name}</span>
                <span style={tw('text-2xl text-muted-foreground mt-1')}>{money(it.price)}</span>
              </div>
            </div>
          );
        })}

        {/* Bundle price and CTA */}
        <div
          style={{
            ...tw('flex items-end justify-between absolute'),
            left: rowX,
            width: rowW,
            top: 820,
            opacity: easeOut((ms - priceAt) / 500),
            transform: `translateY(${(1 - easeOut((ms - priceAt) / 500)) * 30}px)`,
          }}
        >
          <div style={tw('flex flex-col')}>
            <div style={tw('flex items-baseline gap-3')}>
              <span style={tw('text-3xl text-muted-foreground')}>All {n} for</span>
              <span style={{ ...tw('text-3xl text-muted-foreground'), textDecoration: 'line-through' }}>{money(total)}</span>
            </div>
            <div style={tw('flex items-baseline gap-5 mt-1')}>
              <span style={tw('text-8xl font-bold tracking-tighter text-foreground leading-none')}>{count(bundlePrice, { from: total, prefix: '$', start: priceAt + 200, duration: 900, frame: f })}</span>
              {save > 0 && <span style={tw(`text-3xl font-bold text-${hl}`)}>Save {money(save)}</span>}
            </div>
          </div>
          <div style={{ ...tw(`flex items-center gap-3 px-10 py-6 rounded-full bg-${hl}`), flexShrink: 0 }}>
            <span style={{ ...tw(`font-bold text-${hlFg}`), fontSize: fs(cta, 280, 34, 20, 'font-bold') }}>{cta}</span>
            <svg width="28" height="28" viewBox="0 0 24 24">
              <path d="M5 12 H18 M13 6 L19 12 L13 18" stroke={c[hlFg]} strokeWidth="2.6" fill="none" strokeLinecap="round" strokeLinejoin="round" />
            </svg>
          </div>
        </div>
      </div>
    </div>
  );
}
