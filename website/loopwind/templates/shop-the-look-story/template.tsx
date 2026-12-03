export const meta = {
  name: 'shop-the-look-story',
  description: 'A 9:16 shop-the-look story: the outfit photo plays full-bleed with a slow zoom under a caption, then shrinks into a card at the top while every piece of the look slides up as a row with its photo, name and price, the total counts up and Get the look appears; it holds and fades back to the start for a seamless loop. Kept clear of TikTok and Reels UI. Colours come from loopwind.json: background, foreground, card, card-foreground, muted-foreground, primary and primary-foreground',
  type: 'video',
  size: { width: 1080, height: 1920 },
  video: { fps: 30, duration: 8.5 },
  props: {
    brand: 'string?',
    caption: 'string?',
    headline: 'string?',
    look: 'string?',
    items: { type: 'list', label: 'Pieces', optional: true, min: 2, max: 4, item: { name: 'string', detail: 'string', price: { type: 'number' }, image: 'string' } },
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
const H = 1920;
const FPS = 30;
const DURATION = 8500;
const clamp = (x) => Math.max(0, Math.min(1, x));
const easeOut = (t) => 1 - Math.pow(1 - clamp(t), 3);
const easeInOut = (t) => {
  const x = clamp(t);
  return x < 0.5 ? 4 * x * x * x : 1 - Math.pow(-2 * x + 2, 3) / 2;
};
const lerp = (a, b, t) => a + (b - a) * t;
const money = (n) => '$' + (Number.isInteger(n) ? n : n.toFixed(2));

// Layout: safe zones keep clear of the story UI (top 200, bottom 340, right 140)
const X = 64;
const RIGHT = W - 140;
const CARD = { x: X, y: 210, w: 420, h: 525 };
const SHRINK = [2300, 3200];
const ROWS_Y = 790;
const ROW_H = 150;
const ROW_GAP = 16;
const OUT = 7800;

export default function ShopTheLookStory({
  tw,
  fit,
  image,
  count,
  config,
  frame,
  brand = 'Maison Avery',
  caption = 'Weekend in the city, sorted',
  headline = 'Get the look',
  look = 'look.jpg',
  items = [
    { name: 'Utility Zip Jacket', detail: 'Camel · Relaxed fit', price: 119, image: 'jacket.jpg' },
    { name: 'Ribbed Crop Sweater', detail: 'Cloud white', price: 45, image: 'sweater.jpg' },
    { name: 'Block Heel Ankle Boot', detail: 'Cognac leather', price: 139, image: 'boots.jpg' },
    { name: 'Structured Tote', detail: 'Cognac', price: 129, image: 'tote.jpg' },
  ],
  cta = 'Shop the look',
}) {
  const c = config.colors;
  const fs = (text, width, max, min, className, lines = 1) => fit(text, { width, lines, max, min, className }).fontSize;
  const f = frame % Math.round((DURATION / 1000) * FPS);
  const ms = (f / FPS) * 1000;
  const list = items.slice(0, 4);
  const total = list.reduce((s, it) => s + it.price, 0);
  const hl = Math.abs(brightness(c.primary) - brightness(c.background)) > 0.25 ? 'primary' : 'foreground';
  const hlFg = hl === 'primary' ? 'primary-foreground' : 'background';

  const out = 1 - easeOut((ms - OUT) / 600);
  const photoIn = easeOut(ms / 700);
  const s = easeInOut((ms - SHRINK[0]) / (SHRINK[1] - SHRINK[0]));
  const box = { x: lerp(0, CARD.x, s), y: lerp(0, CARD.y, s), w: lerp(W, CARD.w, s), h: lerp(H, CARD.h, s), r: lerp(0, 36, s) };
  const zoom = 1.12 - 0.12 * easeOut(ms / SHRINK[1]);
  const captionOut = 1 - easeOut((ms - 1900) / 400);
  const rowsDone = 3500 + list.length * 220 + 500;

  return (
    <div style={tw('flex w-full h-full relative overflow-hidden bg-background')}>
      <div style={{ ...tw('flex absolute inset-0'), opacity: out }}>
        {/* The look: full-bleed, then it shrinks into a card */}
        <div
          style={{
            ...tw('flex absolute overflow-hidden'),
            left: box.x,
            top: box.y,
            width: box.w,
            height: box.h,
            borderRadius: box.r,
            opacity: photoIn,
            boxShadow: s > 0 ? `0 24px 60px rgba(0,0,0,${0.18 * s})` : 'none',
          }}
        >
          <img src={image(look)} style={{ width: box.w, height: box.h, objectFit: 'cover', transform: `scale(${zoom})` }} />
        </div>

        {/* Opening caption, TikTok style, over the full-bleed photo */}
        <div style={{ ...tw('flex flex-col absolute items-start'), left: X, top: 1220, width: RIGHT - X, opacity: captionOut }}>
          <div
            style={{
              ...tw('flex flex-col px-7 py-5 rounded-2xl bg-background'),
              maxWidth: RIGHT - X,
              opacity: easeOut((ms - 350) / 500),
              transform: `translateY(${(1 - easeOut((ms - 350) / 500)) * 24}px)`,
            }}
          >
            <span style={{ ...tw('font-bold tracking-tight text-muted-foreground mb-2'), fontSize: fs(brand, 600, 28, 18, 'font-bold tracking-tight') }}>{brand}</span>
            <span style={fit(caption, { width: RIGHT - X - 56, lines: 2, max: 72, min: 36, className: 'font-bold tracking-tight text-foreground leading-tight' })}>{caption}</span>
          </div>
        </div>

        {/* Headline beside the card */}
        <div style={{ ...tw('flex flex-col absolute justify-end'), left: CARD.x + CARD.w + 40, top: CARD.y, width: RIGHT - (CARD.x + CARD.w + 40), height: CARD.h }}>
          <div style={{ display: 'flex', opacity: easeOut((ms - 3050) / 500), transform: `translateY(${(1 - easeOut((ms - 3050) / 500)) * 30}px)` }}>
            <span style={fit(headline, { width: RIGHT - (CARD.x + CARD.w + 40), lines: 3, max: 96, min: 44, className: 'font-bold tracking-tighter text-foreground leading-none' })}>{headline}</span>
          </div>
          <span style={{ ...tw('text-3xl text-muted-foreground mt-5'), opacity: easeOut((ms - 3300) / 500) }}>{list.length} pieces</span>
        </div>

        {/* The pieces slide up one by one */}
        {list.map((it, i) => {
          const t = easeOut((ms - 3350 - i * 220) / 650);
          const y = ROWS_Y + i * (ROW_H + ROW_GAP);
          return (
            <div
              key={i}
              style={{
                ...tw('flex items-center gap-6 absolute rounded-3xl bg-card px-4'),
                left: X,
                top: y,
                width: RIGHT - X,
                height: ROW_H,
                opacity: t,
                transform: `translateY(${(1 - t) * 90}px)`,
                boxShadow: '0 10px 28px rgba(0,0,0,0.08)',
              }}
            >
              <div style={{ ...tw('flex rounded-2xl overflow-hidden'), width: 100, height: 122, flexShrink: 0 }}>
                <img src={image(it.image)} style={{ width: 100, height: 122, objectFit: 'cover' }} />
              </div>
              <div style={{ ...tw('flex flex-col flex-1'), minWidth: 0 }}>
                <span style={{ ...tw('font-bold text-card-foreground'), fontSize: fs(it.name, 470, 36, 22, 'font-bold') }}>{it.name}</span>
                <span style={{ ...tw('text-muted-foreground mt-1'), fontSize: fs(it.detail, 470, 26, 16, '') }}>{it.detail}</span>
              </div>
              <span style={{ ...tw('font-bold text-card-foreground pr-4'), fontSize: 38 }}>{money(it.price)}</span>
            </div>
          );
        })}

        {/* Total and CTA */}
        <div
          style={{
            ...tw('flex items-center justify-between absolute'),
            left: X,
            top: ROWS_Y + list.length * (ROW_H + ROW_GAP) + 28,
            width: RIGHT - X,
            opacity: easeOut((ms - rowsDone) / 500),
            transform: `translateY(${(1 - easeOut((ms - rowsDone) / 500)) * 30}px)`,
          }}
        >
          <div style={tw('flex flex-col')}>
            <span style={tw('text-2xl text-muted-foreground')}>Total</span>
            <span style={tw('text-6xl font-bold tracking-tight text-foreground')}>{count(total, { from: 0, prefix: '$', start: rowsDone, duration: 900, frame: f })}</span>
          </div>
          <div style={{ ...tw(`flex items-center gap-4 px-12 py-7 rounded-full bg-${hl}`), flexShrink: 0 }}>
            <span style={{ ...tw(`font-bold text-${hlFg}`), fontSize: fs(cta, 380, 40, 24, 'font-bold') }}>{cta}</span>
            <svg width="32" height="32" viewBox="0 0 24 24">
              <path d="M5 12 H18 M13 6 L19 12 L13 18" stroke={c[hlFg]} strokeWidth="2.6" fill="none" strokeLinecap="round" strokeLinejoin="round" />
            </svg>
          </div>
        </div>
      </div>
    </div>
  );
}
