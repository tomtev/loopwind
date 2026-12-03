export const meta = {
  name: 'shop-the-look-hotspots',
  description: 'A 4:5 shoppable look: a full-bleed outfit photo slowly zooms in while numbered hotspot dots pop onto each piece one by one, each opening a product card (photo, name, price) on a short leader line; then a card rises with the headline, the piece count, the total counting up and Shop now, holds, and fades back to the start for a seamless loop. Hotspot positions are props (x/y as a fraction of the photo). Colours come from loopwind.json: background, card, card-foreground, muted-foreground, primary and primary-foreground',
  type: 'video',
  size: { width: 1080, height: 1350 },
  video: { fps: 30, duration: 7 },
  props: {
    brand: 'string?',
    headline: 'string?',
    look: 'string?',
    items: {
      type: 'list',
      label: 'Pieces',
      optional: true,
      min: 2,
      max: 4,
      item: { name: 'string', price: { type: 'number' }, image: 'string', x: { type: 'number' }, y: { type: 'number' }, side: { type: 'select', options: ['left', 'right'] } },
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
const H = 1350;
const FPS = 30;
const clamp = (x) => Math.max(0, Math.min(1, x));
const easeOut = (t) => 1 - Math.pow(1 - clamp(t), 3);
// Spring-ish pop: overshoots a little, then settles
const pop = (t) => {
  const x = clamp(t);
  return x === 0 ? 0 : 1 + 0.12 * Math.sin(x * Math.PI * 1.6) * (1 - x) + (1 - Math.pow(1 - x, 3)) - 1;
};
const money = (n) => '$' + (Number.isInteger(n) ? n : n.toFixed(2));

const FIRST = 1100;
const STEP = 850;
const OUT = 6300;

export default function ShopTheLookHotspots({
  tw,
  fit,
  image,
  count,
  config,
  frame,
  brand = 'Maison Avery',
  headline = 'Shop the look',
  look = 'look.jpg',
  items = [
    { name: 'Lace Sleeve Turtleneck', price: 49, image: 'lace-top.jpg', x: 0.47, y: 0.3, side: 'right' },
    { name: 'Structured Tote', price: 129, image: 'tote.jpg', x: 0.43, y: 0.66, side: 'left' },
    { name: 'Tailored Trousers', price: 79, image: 'trousers.jpg', x: 0.76, y: 0.77, side: 'left' },
  ],
  cta = 'Shop now',
}) {
  const c = config.colors;
  const fs = (text, width, max, min, className, lines = 1) => fit(text, { width, lines, max, min, className }).fontSize;
  const ms = ((frame % (7 * FPS)) / FPS) * 1000;
  const list = items.slice(0, 4);
  const total = list.reduce((s, it) => s + it.price, 0);
  // The CTA sits on the card: primary when it stands out there, else the card's text colour
  const hl = Math.abs(brightness(c.primary) - brightness(c.card)) > 0.25 ? 'primary' : 'card-foreground';
  const hlFg = hl === 'primary' ? 'primary-foreground' : 'card';

  // Everything fades out together at the end so the loop starts from the empty background again
  const out = 1 - easeOut((ms - OUT) / 600);
  const photoIn = easeOut(ms / 900);
  const zoom = 1.08 - 0.08 * easeOut(ms / 6500);

  const CARD_W = 370;
  const CARD_H = 132;
  const GAP = 70;

  const panelT = easeOut((ms - (FIRST + list.length * STEP + 150)) / 700);
  const ctaPulse = 1 + 0.03 * Math.max(0, Math.sin(((ms - 5200) / 900) * Math.PI * 2)) * (ms > 5200 ? 1 : 0);

  return (
    <div style={tw('flex w-full h-full relative overflow-hidden bg-background')}>
      <div style={{ ...tw('flex absolute inset-0'), opacity: out }}>
        {/* The look: slow push-in */}
        <div style={{ ...tw('flex absolute inset-0 overflow-hidden'), opacity: photoIn }}>
          <img src={image(look)} style={{ width: W, height: H, objectFit: 'cover', transform: `scale(${zoom})`, transformOrigin: '50% 40%' }} />
        </div>

        {/* Hotspots and their product cards */}
        {list.map((it, i) => {
          const t0 = FIRST + i * STEP;
          const dot = pop((ms - t0) / 450);
          const cardT = easeOut((ms - t0 - 220) / 550);
          const px = it.x * W;
          const py = it.y * H;
          const right = it.side !== 'left';
          const cardLeft = Math.max(28, Math.min(W - 28 - CARD_W, right ? px + GAP : px - GAP - CARD_W));
          const cardTop = Math.max(28, py - CARD_H / 2);
          const lineFrom = right ? px + 26 : px - 26;
          const lineTo = right ? cardLeft : cardLeft + CARD_W;
          return (
            <div key={i} style={tw('flex absolute inset-0')}>
              {/* leader line */}
              <svg width={W} height={H} style={{ position: 'absolute', left: 0, top: 0 }}>
                <line
                  x1={lineFrom}
                  y1={py}
                  x2={lineFrom + (lineTo - lineFrom) * cardT}
                  y2={py + (cardTop + CARD_H / 2 - py) * cardT}
                  stroke={c.card}
                  strokeWidth="3"
                  strokeLinecap="round"
                  opacity={cardT > 0 ? 0.95 : 0}
                />
              </svg>
              {/* soft pulse behind the dot (filled, not a ring) */}
              <div
                style={{
                  ...tw('flex absolute rounded-full bg-primary'),
                  left: px - 38,
                  top: py - 38,
                  width: 76,
                  height: 76,
                  opacity: dot > 0 ? 0.28 * (1 - ((ms - t0) % 1400) / 1400) : 0,
                  transform: `scale(${0.6 + 0.9 * (((ms - t0) % 1400) / 1400)})`,
                }}
              />
              <div
                style={{
                  ...tw('flex absolute items-center justify-center rounded-full bg-primary'),
                  left: px - 27,
                  top: py - 27,
                  width: 54,
                  height: 54,
                  transform: `scale(${dot})`,
                  boxShadow: '0 6px 16px rgba(0,0,0,0.25)',
                }}
              >
                <span style={tw('text-2xl font-bold text-primary-foreground')}>{i + 1}</span>
              </div>
              {/* product card */}
              <div
                style={{
                  ...tw('flex items-center gap-4 absolute rounded-2xl bg-card p-3'),
                  left: cardLeft,
                  top: cardTop,
                  width: CARD_W,
                  height: CARD_H,
                  opacity: cardT,
                  transform: `translateX(${(1 - cardT) * (right ? -16 : 16)}px)`,
                  boxShadow: '0 14px 34px rgba(0,0,0,0.18)',
                }}
              >
                <div style={{ ...tw('flex rounded-xl overflow-hidden'), width: 90, height: 108, flexShrink: 0 }}>
                  <img src={image(it.image)} style={{ width: 90, height: 108, objectFit: 'cover' }} />
                </div>
                <div style={tw('flex flex-col')}>
                  <span style={{ ...tw('font-bold text-card-foreground leading-tight'), fontSize: fs(it.name, CARD_W - 150, 28, 16, 'font-bold leading-tight', 2), width: CARD_W - 140 }}>{it.name}</span>
                  <span style={tw('text-2xl text-muted-foreground mt-1')}>{money(it.price)}</span>
                </div>
              </div>
            </div>
          );
        })}

        {/* Headline card: the total counts up, then the CTA */}
        <div
          style={{
            ...tw('flex items-center justify-between absolute rounded-3xl bg-card px-10'),
            left: 40,
            right: 40,
            bottom: 40,
            height: 196,
            opacity: panelT,
            transform: `translateY(${(1 - panelT) * 60}px)`,
            boxShadow: '0 24px 60px rgba(0,0,0,0.22)',
          }}
        >
          <div style={tw('flex flex-col')}>
            <span style={{ ...tw('text-muted-foreground'), fontSize: fs(brand, 520, 26, 16, '') }}>{brand}</span>
            <span style={{ ...tw('font-bold tracking-tight text-card-foreground leading-none mt-2'), fontSize: fs(headline, 540, 64, 32, 'font-bold tracking-tight') }}>{headline}</span>
            <div style={tw('flex items-baseline gap-3 mt-3 text-card-foreground')}>
              <span style={tw('text-2xl text-muted-foreground')}>{list.length} pieces</span>
              <span style={tw('text-3xl font-bold')}>{count(total, { from: 0, prefix: '$', start: FIRST + list.length * STEP + 350, duration: 900, frame: Math.round((ms / 1000) * FPS) })}</span>
            </div>
          </div>
          <div style={{ ...tw(`flex items-center gap-3 px-9 py-5 rounded-full bg-${hl}`), transform: `scale(${ctaPulse})`, flexShrink: 0 }}>
            <span style={{ ...tw(`font-bold text-${hlFg}`), fontSize: fs(cta, 260, 30, 18, 'font-bold') }}>{cta}</span>
            <svg width="26" height="26" viewBox="0 0 24 24">
              <path d="M5 12 H18 M13 6 L19 12 L13 18" stroke={c[hlFg]} strokeWidth="2.6" fill="none" strokeLinecap="round" strokeLinejoin="round" />
            </svg>
          </div>
        </div>
      </div>
    </div>
  );
}
