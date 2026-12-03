export const meta = {
  name: 'shop-the-look-carousel',
  description: 'A square swipe carousel: a finger swipes through the look photo and then each of its pieces as cards (photo, name, price) with the neighbours peeking in at the sides and page dots below, ending on a Shop all card in your brand colour with the total, which gets a tap; it holds and fades back to the start for a seamless loop. Colours come from loopwind.json: background, foreground, card, card-foreground, muted, muted-foreground, primary and primary-foreground',
  type: 'video',
  size: { width: 1080, height: 1080 },
  video: { fps: 30, duration: 9 },
  props: {
    brand: 'string?',
    headline: 'string?',
    look: 'string?',
    lookCaption: 'string?',
    items: { type: 'list', label: 'Pieces', optional: true, min: 2, max: 4, item: { name: 'string', price: { type: 'number' }, image: 'string' } },
    shopAll: 'string?',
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
const DURATION = 9000;
const clamp = (x) => Math.max(0, Math.min(1, x));
const easeOut = (t) => 1 - Math.pow(1 - clamp(t), 3);
const easeInOut = (t) => {
  const x = clamp(t);
  return x < 0.5 ? 4 * x * x * x : 1 - Math.pow(-2 * x + 2, 3) / 2;
};
const lerp = (a, b, t) => a + (b - a) * t;
const money = (n) => '$' + (Number.isInteger(n) ? n : n.toFixed(2));

const CARD_W = 600;
const CARD_H = 750;
const GAP = 36;
const CARD_Y = 176;
const FIRST_SWIPE = 1000;
const STEP = 1250;
const SWIPE = 480;
const OUT = 8400;

export default function ShopTheLookCarousel({
  tw,
  fit,
  image,
  config,
  frame,
  brand = 'Maison Avery',
  headline = 'Shop the look',
  look = 'look.jpg',
  lookCaption = 'Stripes and light denim',
  items = [
    { name: 'Striped Knit Tee', price: 39, image: 'tee.jpg' },
    { name: 'High Rise Skinny Jeans', price: 59, image: 'jeans.jpg' },
    { name: 'Everyday Court Sneaker', price: 79, image: 'sneaker.jpg' },
    { name: 'Structured Tote', price: 129, image: 'tote.jpg' },
  ],
  shopAll = 'Shop all',
}) {
  const c = config.colors;
  const fs = (text, width, max, min, className, lines = 1) => fit(text, { width, lines, max, min, className }).fontSize;
  const f = frame % Math.round((DURATION / 1000) * FPS);
  const ms = (f / FPS) * 1000;
  const list = items.slice(0, 4);
  const total = list.reduce((s, it) => s + it.price, 0);
  // The Shop all card is filled with the brand colour when it stands out on the background
  const hl = Math.abs(brightness(c.primary) - brightness(c.background)) > 0.25 ? 'primary' : 'foreground';
  const hlFg = hl === 'primary' ? 'primary-foreground' : 'background';
  const out = 1 - easeOut((ms - OUT) / 600);

  // Cards: the look, each piece, then Shop all
  const cards = [{ kind: 'look' }, ...list.map((it) => ({ kind: 'item', it })), { kind: 'all' }];
  const swipes = cards.length - 1;
  // Track position: how many cards have been swiped past (eased within each swipe)
  let pos = 0;
  let dragging = -1;
  for (let k = 0; k < swipes; k++) {
    const t0 = FIRST_SWIPE + k * STEP;
    pos += easeInOut((ms - t0) / SWIPE);
    if (ms >= t0 - 220 && ms < t0 + SWIPE + 120) dragging = k;
  }
  const lastSwipeEnd = FIRST_SWIPE + (swipes - 1) * STEP + SWIPE;
  const tapAt = lastSwipeEnd + 700;
  const tap = ms >= tapAt && ms < tapAt + 260;

  // Finger: lands right of centre, drags left with the swipe, lifts off; then taps the Shop all card
  let finger = null;
  if (dragging >= 0) {
    const t0 = FIRST_SWIPE + dragging * STEP;
    const press = easeOut((ms - (t0 - 220)) / 200);
    const lift = 1 - easeOut((ms - (t0 + SWIPE)) / 120);
    const x = lerp(760, 330, easeInOut((ms - t0) / SWIPE));
    finger = { x, y: CARD_Y + CARD_H * 0.55, o: press * lift, s: 1 - 0.12 * press };
  } else if (ms >= tapAt - 350 && ms < tapAt + 450) {
    const inT = easeOut((ms - (tapAt - 350)) / 300);
    const outT = 1 - easeOut((ms - (tapAt + 260)) / 180);
    finger = { x: W / 2 + 120, y: CARD_Y + CARD_H - 130, o: inT * outT, s: tap ? 0.82 : 1 };
  }

  const nameSize = Math.min(...list.map((it) => fs(it.name, CARD_W - 64, 46, 26, 'font-bold tracking-tight')));

  return (
    <div style={tw('flex w-full h-full relative overflow-hidden bg-background')}>
      <div style={{ ...tw('flex absolute inset-0'), opacity: out }}>
        {/* Header */}
        <div style={{ ...tw('flex items-baseline justify-between absolute'), left: (W - CARD_W) / 2, top: 64, width: CARD_W, opacity: easeOut(ms / 500) }}>
          <span style={fit(headline, { width: CARD_W - 200, lines: 1, max: 60, min: 32, className: 'font-bold tracking-tighter text-foreground leading-none' })}>{headline}</span>
          <span style={{ ...tw('font-bold tracking-tight text-muted-foreground'), fontSize: fs(brand, 220, 26, 16, 'font-bold tracking-tight') }}>{brand}</span>
        </div>

        {/* Cards */}
        {cards.map((card, i) => {
          const d = i - pos;
          const near = Math.min(1, Math.abs(d));
          const x = (W - CARD_W) / 2 + d * (CARD_W + GAP);
          if (x > W + 40 || x + CARD_W < -40) return null;
          const enter = easeOut((ms - 100 - i * 90) / 600);
          const pressed = card.kind === 'all' && tap ? 0.97 : 1;
          return (
            <div
              key={i}
              style={{
                ...tw(`flex flex-col absolute rounded-[36px] overflow-hidden ${card.kind === 'all' ? `bg-${hl}` : 'bg-card'}`),
                left: x,
                top: CARD_Y,
                width: CARD_W,
                height: CARD_H,
                opacity: (1 - 0.45 * near) * enter,
                transform: `translateY(${(1 - enter) * 40}px) scale(${(1 - 0.07 * near) * pressed})`,
                boxShadow: '0 24px 56px rgba(0,0,0,0.14)',
              }}
            >
              {card.kind === 'look' && (
                <>
                  <img src={image(look)} style={{ width: CARD_W, height: CARD_H, objectFit: 'cover' }} />
                  <div style={{ ...tw('flex flex-col absolute rounded-2xl bg-card px-6 py-4'), left: 24, bottom: 24, maxWidth: CARD_W - 48 }}>
                    <span style={{ ...tw('font-bold text-card-foreground'), fontSize: fs(lookCaption, CARD_W - 96, 34, 20, 'font-bold') }}>{lookCaption}</span>
                    <span style={tw('text-2xl text-muted-foreground mt-1')}>
                      {list.length} pieces · swipe to shop
                    </span>
                  </div>
                </>
              )}
              {card.kind === 'item' && (
                <>
                  <img src={image(card.it.image)} style={{ width: CARD_W, height: 560, objectFit: 'cover' }} />
                  <div style={tw('flex flex-col flex-1 justify-center px-8')}>
                    <span style={{ ...tw('font-bold tracking-tight text-card-foreground'), fontSize: nameSize }}>{card.it.name}</span>
                    <div style={tw('flex items-center justify-between mt-2')}>
                      <span style={tw('text-4xl text-muted-foreground')}>{money(card.it.price)}</span>
                      <span style={tw('text-2xl text-muted-foreground')}>
                        {i} / {list.length}
                      </span>
                    </div>
                  </div>
                </>
              )}
              {card.kind === 'all' && (
                <div style={tw('flex flex-col flex-1 justify-between p-12')}>
                  <div style={tw('flex flex-col')}>
                    <span style={tw(`text-3xl text-${hlFg}/80`)}>The whole look</span>
                    <span style={tw(`text-8xl font-bold tracking-tighter text-${hlFg} mt-3`)}>{money(total)}</span>
                    <span style={tw(`text-3xl text-${hlFg}/80 mt-3`)}>{list.length} pieces, free returns</span>
                  </div>
                  {/* thumbnails of every piece */}
                  <div style={tw('flex gap-3')}>
                    {list.map((it, j) => (
                      <div key={j} style={{ ...tw('flex rounded-2xl overflow-hidden'), width: 112, height: 140 }}>
                        <img src={image(it.image)} style={{ width: 112, height: 140, objectFit: 'cover' }} />
                      </div>
                    ))}
                  </div>
                  <div style={tw(`flex items-center justify-between rounded-full bg-${hlFg} px-10 py-6`)}>
                    <span style={{ ...tw(`font-bold text-${hl}`), fontSize: fs(shopAll, CARD_W - 220, 40, 24, 'font-bold') }}>{shopAll}</span>
                    <svg width="34" height="34" viewBox="0 0 24 24">
                      <path d="M5 12 H18 M13 6 L19 12 L13 18" stroke={c[hl]} strokeWidth="2.6" fill="none" strokeLinecap="round" strokeLinejoin="round" />
                    </svg>
                  </div>
                </div>
              )}
            </div>
          );
        })}

        {/* Page dots: the active one stretches */}
        <div style={{ ...tw('flex items-center justify-center gap-3 absolute'), left: 0, top: CARD_Y + CARD_H + 48, width: W, opacity: easeOut((ms - 300) / 500) }}>
          {cards.map((_, i) => {
            const a = 1 - Math.min(1, Math.abs(i - pos));
            return <div key={i} style={{ ...tw(`flex rounded-full bg-${hl}`), width: 14 + 30 * a, height: 14, opacity: 0.25 + 0.75 * a }} />;
          })}
        </div>

        {/* Finger */}
        {finger && finger.o > 0 && (
          <div
            style={{
              ...tw('flex absolute rounded-full bg-foreground'),
              left: finger.x - 46,
              top: finger.y - 46,
              width: 92,
              height: 92,
              opacity: 0.28 * finger.o,
              transform: `scale(${finger.s})`,
              boxShadow: '0 10px 24px rgba(0,0,0,0.25)',
            }}
          />
        )}
      </div>
    </div>
  );
}
