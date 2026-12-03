export const meta = {
  name: 'outfit-builder',
  description: 'A 4:5 outfit builder: the pieces of an outfit drop onto a mood board one at a time, each landing with a little tilt and its name and price tag, while the running total in the corner counts up with every piece; then Shop the outfit appears, it holds and fades back to the start for a seamless loop. Colours come from loopwind.json: background, foreground, card, card-foreground, muted-foreground, primary and primary-foreground',
  type: 'video',
  size: { width: 1080, height: 1350 },
  video: { fps: 30, duration: 8 },
  props: {
    brand: 'string?',
    headline: 'string?',
    items: { type: 'list', label: 'Pieces', optional: true, min: 2, max: 4, item: { name: 'string', price: { type: 'number' }, image: 'string' } },
    note: 'string?',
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
const DURATION = 8000;
const clamp = (x) => Math.max(0, Math.min(1, x));
const easeOut = (t) => 1 - Math.pow(1 - clamp(t), 3);
// Drop with a soft bounce on landing
const drop = (t) => {
  const x = clamp(t);
  if (x < 0.7) return Math.pow(x / 0.7, 2);
  const b = (x - 0.7) / 0.3;
  return 1 - 0.06 * Math.sin(b * Math.PI);
};
const money = (n) => '$' + (Number.isInteger(n) ? n : n.toFixed(2));

// Mood board: where each piece lands (top, bottom, shoes, accessory)
const BOARD = { x: 56, y: 250, w: W - 112, h: 880 };
const SPOTS = [
  { x: 96, y: 290, w: 350, h: 438, r: -4 },
  { x: 500, y: 300, w: 380, h: 475, r: 3 },
  { x: 120, y: 720, w: 300, h: 375, r: 5 },
  { x: 650, y: 790, w: 270, h: 338, r: -6 },
];
const FIRST = 700;
const STEP = 950;
const FALL = 650;
const OUT = 7400;

export default function OutfitBuilder({
  tw,
  fit,
  image,
  count,
  config,
  frame,
  brand = 'Maison Avery',
  headline = 'Build your weekend fit',
  items = [
    { name: 'Striped Knit Tee', price: 39, image: 'tee.jpg' },
    { name: 'High Rise Skinny Jeans', price: 59, image: 'jeans.jpg' },
    { name: 'Everyday Court Sneaker', price: 79, image: 'sneaker.jpg' },
    { name: 'Classic Cap', price: 25, image: 'cap.jpg' },
  ],
  note = 'Free returns on the whole outfit',
  cta = 'Shop the outfit',
}) {
  const c = config.colors;
  const fs = (text, width, max, min, className, lines = 1) => fit(text, { width, lines, max, min, className }).fontSize;
  const f = frame % Math.round((DURATION / 1000) * FPS);
  const ms = (f / FPS) * 1000;
  const list = items.slice(0, 4);
  const hl = Math.abs(brightness(c.primary) - brightness(c.background)) > 0.25 ? 'primary' : 'foreground';
  const hlFg = hl === 'primary' ? 'primary-foreground' : 'background';
  const out = 1 - easeOut((ms - OUT) / 600);

  // Running total: counts from the previous total to the new one as each piece lands
  const lands = list.map((_, i) => FIRST + i * STEP + FALL * 0.7);
  const cum = list.map((_, i) => list.slice(0, i + 1).reduce((s, it) => s + it.price, 0));
  let k = -1;
  lands.forEach((t, i) => {
    if (ms >= t) k = i;
  });
  const ctaAt = FIRST + list.length * STEP + 300;
  const tagSize = Math.min(...list.map((it) => fs(it.name, 236, 26, 15, 'font-bold')));

  return (
    <div style={tw('flex w-full h-full relative overflow-hidden bg-background')}>
      <div style={{ ...tw('flex absolute inset-0'), opacity: out }}>
        {/* Header: headline left, running total right */}
        <div style={{ ...tw('flex items-end justify-between absolute'), left: 64, top: 64, width: W - 128, height: 150, opacity: easeOut(ms / 500) }}>
          <div style={tw('flex flex-col')}>
            <span style={{ ...tw('font-bold tracking-tight text-muted-foreground'), fontSize: fs(brand, 600, 26, 16, 'font-bold tracking-tight') }}>{brand}</span>
            <span style={{ ...fit(headline, { width: 640, lines: 2, max: 66, min: 34, className: 'font-bold tracking-tighter text-foreground leading-none mt-2 text-balance' }), width: 640 }}>{headline}</span>
          </div>
          <div style={tw('flex flex-col items-end')}>
            <span style={tw('text-2xl text-muted-foreground')}>Total</span>
            <span style={tw(`text-6xl font-bold tracking-tight text-${hl}`)}>
              {k < 0 ? '$0' : count(cum[k], { from: k === 0 ? 0 : cum[k - 1], prefix: '$', start: lands[k], duration: 500, frame: f })}
            </span>
          </div>
        </div>

        {/* Board */}
        <div style={{ ...tw('flex absolute rounded-[40px] bg-card'), left: BOARD.x, top: BOARD.y, width: BOARD.w, height: BOARD.h, opacity: easeOut((ms - 150) / 500) }} />

        {/* Pieces drop onto the board one at a time */}
        {list.map((it, i) => {
          const s = SPOTS[i];
          const t = drop((ms - FIRST - i * STEP) / FALL);
          const started = ms >= FIRST + i * STEP;
          const tag = easeOut((ms - lands[i] - 100) / 400);
          return (
            <div
              key={i}
              style={{
                ...tw('flex absolute'),
                left: s.x,
                top: s.y,
                width: s.w,
                height: s.h,
                opacity: started ? clamp(t * 3) : 0,
                transform: `translateY(${(1 - t) * -260}px) rotate(${s.r + (1 - t) * (i % 2 ? 10 : -10)}deg)`,
              }}
            >
              <div style={{ ...tw('flex rounded-3xl overflow-hidden'), width: s.w, height: s.h, boxShadow: '0 22px 46px rgba(0,0,0,0.18)' }}>
                <img src={image(it.image)} style={{ width: s.w, height: s.h, objectFit: 'cover' }} />
              </div>
              {/* name and price tag */}
              <div
                style={{
                  ...tw('flex flex-col absolute rounded-2xl bg-background px-4 py-3'),
                  left: 14,
                  bottom: 14,
                  maxWidth: s.w - 28,
                  opacity: tag,
                  transform: `translateY(${(1 - tag) * 12}px)`,
                  boxShadow: '0 8px 20px rgba(0,0,0,0.12)',
                }}
              >
                <span style={{ ...tw('font-bold text-foreground'), fontSize: tagSize }}>{it.name}</span>
                <span style={{ ...tw('text-muted-foreground'), fontSize: Math.round(tagSize * 0.9) }}>{money(it.price)}</span>
              </div>
            </div>
          );
        })}

        {/* Footer: note and CTA */}
        <div
          style={{
            ...tw('flex items-center justify-between absolute'),
            left: 64,
            width: W - 128,
            top: BOARD.y + BOARD.h + 50,
            opacity: easeOut((ms - ctaAt) / 500),
            transform: `translateY(${(1 - easeOut((ms - ctaAt) / 500)) * 24}px)`,
          }}
        >
          <span style={{ ...tw('text-muted-foreground'), fontSize: fs(note, 500, 28, 18, '') }}>{note}</span>
          <div style={{ ...tw(`flex items-center gap-3 px-10 py-6 rounded-full bg-${hl}`), flexShrink: 0 }}>
            <span style={{ ...tw(`font-bold text-${hlFg}`), fontSize: fs(cta, 300, 34, 20, 'font-bold') }}>{cta}</span>
            <svg width="28" height="28" viewBox="0 0 24 24">
              <path d="M5 12 H18 M13 6 L19 12 L13 18" stroke={c[hlFg]} strokeWidth="2.6" fill="none" strokeLinecap="round" strokeLinejoin="round" />
            </svg>
          </div>
        </div>
      </div>
    </div>
  );
}
