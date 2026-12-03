export const meta = {
  name: 'tiktok-receipt-haul',
  description: 'A 9:16 haul ad for TikTok and Reels: a receipt feeds out of a printer slot line by line, each item and price printing in turn down to the total and a barcode, then the receipt is torn off and tossed aside as the haul fans out in its place under the total and a CTA. The items are a list prop and the total adds itself up. Colours come from loopwind.json: background, foreground, card, card-foreground, primary, primary-foreground and muted-foreground',
  type: 'video',
  size: { width: 1080, height: 1920 },
  video: { fps: 30, duration: 7 },
  props: {
    brand: 'string?',
    headline: 'string?',
    items: { type: 'list', label: 'Items', optional: true, min: 2, max: 5, item: { name: 'string', price: { type: 'number' }, image: 'string' } },
    currency: 'string?',
    totalLabel: 'string?',
    thanks: 'string?',
    cta: 'string?',
  },
};

const FRAMES = 210;
const X = 72;
const SAFE_W = 848;
const CX = X + SAFE_W / 2;
const PAPER = { w: 760, top: 560 };
const LINE = 76;
const SLOT_Y = 530;

function brightness(color) {
  const h = String(color || '').replace('#', '');
  if (!/^[0-9a-f]{6}/i.test(h)) return 1;
  const [r, g, b] = [0, 2, 4].map((i) => parseInt(h.slice(i, i + 2), 16) / 255);
  return 0.299 * r + 0.587 * g + 0.114 * b;
}
const clamp = (x) => Math.max(0, Math.min(1, x));
const easeOut = (t) => 1 - Math.pow(1 - clamp(t), 3);
const easeIn = (t) => Math.pow(clamp(t), 2.4);
const easeBack = (t) => {
  t = clamp(t);
  return 1 + 2.4 * Math.pow(t - 1, 3) + 1.4 * Math.pow(t - 1, 2);
};

export default function TiktokReceiptHaul({
  tw,
  fit,
  image,
  config,
  frame,
  brand = 'Carry Co.',
  headline = 'The haul.',
  items = [
    { name: 'Slim card holder', price: 39, image: 'card-holder.jpg' },
    { name: 'Leather key fob', price: 24, image: 'key-fob.jpg' },
    { name: 'Zip coin pouch', price: 29, image: 'coin-pouch.jpg' },
    { name: 'Travel organizer', price: 48, image: 'organizer.jpg' },
  ],
  currency = '$',
  totalLabel = 'Total',
  thanks = 'Thank you for shopping small',
  cta = 'Shop the haul',
}) {
  const c = config.colors;
  const f = frame % FRAMES;
  const list = items.slice(0, 5);
  const n = list.length;
  const shots = list.map((it) => image(it.image));
  const total = list.reduce((s, it) => s + Number(it.price || 0), 0);
  const money = (v) => currency + (Number.isInteger(v) ? v : v.toFixed(2));
  const hl = Math.abs(brightness(c.primary) - brightness(c.background)) > 0.25 ? 'primary' : 'foreground';
  const hlFg = hl === 'primary' ? 'primary-foreground' : 'background';
  // The printer body is the darker of background/foreground
  const darkBg = brightness(c.background) < brightness(c.foreground);
  const ink = darkBg ? 'muted-foreground' : 'foreground';

  // Receipt lines, in print order
  const lines = [
    { kind: 'brand' },
    { kind: 'rule' },
    ...list.map((it, k) => ({ kind: 'item', k })),
    { kind: 'rule' },
    { kind: 'total' },
    { kind: 'thanks' },
    { kind: 'barcode' },
  ];
  const PRINT0 = 16;
  const PER = 8; // frames per printed line
  const printed = clamp((f - PRINT0) / (lines.length * PER)) * lines.length;
  const paperH = 40 + Math.min(printed, lines.length) * LINE + (printed >= lines.length ? 30 : 0);
  const TEAR = PRINT0 + lines.length * PER + 14;
  const toss = easeIn((f - TEAR) / 14);
  const fan = (k) => easeBack((f - TEAR - 8 - k * 4) / 16);
  const rise = (d) => easeOut((f - TEAR - d) / 12);
  const slotIn = easeOut(f / 14);
  const out = easeIn((f - (FRAMES - 14)) / 14);

  // Zig-zag tear along the bottom of the paper
  const teeth = 20;
  const zig = Array.from({ length: teeth + 1 }, (_, k) => `${(k / teeth) * PAPER.w},${k % 2 ? 0 : 16}`).join(' ');

  const Row = ({ line }) => {
    if (line.kind === 'brand')
      return (
        <div style={{ ...tw('flex justify-center items-center'), height: LINE }}>
          <span style={fit(brand, { width: PAPER.w - 120, lines: 1, max: 52, min: 28, className: 'font-bold tracking-tight text-card-foreground' })}>{brand}</span>
        </div>
      );
    if (line.kind === 'rule')
      return (
        <div style={{ ...tw('flex items-center'), height: LINE }}>
          <div style={{ ...tw('flex w-full'), borderTop: `3px dashed ${c['muted-foreground']}`, opacity: 0.5 }} />
        </div>
      );
    if (line.kind === 'item') {
      const it = list[line.k];
      return (
        <div style={{ ...tw('flex items-center justify-between'), height: LINE }}>
          <span style={fit(it.name, { width: 440, lines: 1, max: 40, min: 22, className: 'text-card-foreground' })}>{it.name}</span>
          <span style={tw('text-[40px] font-bold text-card-foreground')}>{money(Number(it.price))}</span>
        </div>
      );
    }
    if (line.kind === 'total')
      return (
        <div style={{ ...tw('flex items-center justify-between'), height: LINE }}>
          <span style={fit(totalLabel, { width: 300, lines: 1, max: 46, min: 26, className: 'font-bold text-card-foreground' })}>{totalLabel}</span>
          <span style={tw(`text-[54px] font-bold text-${hl}`)}>{money(total)}</span>
        </div>
      );
    if (line.kind === 'thanks')
      return (
        <div style={{ ...tw('flex justify-center items-center'), height: LINE }}>
          <span style={fit(thanks, { width: PAPER.w - 120, lines: 1, max: 32, min: 18, className: 'text-muted-foreground' })}>{thanks}</span>
        </div>
      );
    return (
      <div style={{ ...tw('flex justify-center items-center gap-[3px]'), height: LINE }}>
        {Array.from({ length: 44 }, (_, k) => (
          <div key={k} style={{ ...tw('flex bg-card-foreground'), width: [2, 4, 2, 6, 3][k % 5], height: 40, opacity: 0.85 }} />
        ))}
      </div>
    );
  };

  return (
    <div style={tw('flex w-full h-full bg-background relative overflow-hidden')}>
      <div style={{ ...tw('flex absolute w-full h-full'), opacity: 1 - out }}>
        {/* The receipt: grows down out of the slot, then gets torn off and tossed */}
        <div
          style={{
            ...tw('flex flex-col absolute overflow-hidden'),
            left: CX - PAPER.w / 2,
            top: PAPER.top,
            width: PAPER.w,
            height: paperH + 16,
            transform: `translate(${-toss * 900}px, ${toss * 300}px) rotate(${-toss * 32}deg)`,
            opacity: (f >= PRINT0 ? 1 : 0) * (1 - clamp((toss - 0.7) / 0.3)),
          }}
        >
          <div style={{ ...tw('flex flex-col bg-card px-12 pt-5'), width: PAPER.w, height: paperH, boxShadow: '0 30px 60px rgba(0,0,0,0.12)', justifyContent: 'flex-end' }}>
            {/* Printed lines push down from the slot, newest at the top like a real feed */}
            <div style={{ ...tw('flex flex-col'), transform: `translateY(0px)` }}>
              {lines.map((line, k) => (k < Math.floor(printed) ? <Row key={k} line={line} /> : null))}
            </div>
          </div>
          <svg width={PAPER.w} height="16" style={{ display: 'flex' }}>
            <polygon points={`0,0 ${zig} ${PAPER.w},0`} fill={c.card} />
          </svg>
        </div>

        {/* Printer slot */}
        <div style={{ ...tw(`flex absolute rounded-full bg-${ink}`), left: CX - PAPER.w / 2 - 50, top: SLOT_Y + (1 - slotIn) * -200, width: PAPER.w + 100, height: 40, opacity: 1 - toss, boxShadow: '0 10px 24px rgba(0,0,0,0.25)' }} />

        <span style={{ ...tw('absolute font-bold tracking-tight text-foreground'), left: X, top: 230, ...fit(brand, { width: 500, lines: 1, max: 36, min: 22, className: 'font-bold tracking-tight' }), opacity: slotIn }}>{brand}</span>

        {/* The haul: fans out where the receipt was */}
        <div style={{ ...tw('flex absolute'), left: X, top: 300, width: SAFE_W, opacity: rise(10), transform: `translateY(${(1 - rise(10)) * 40}px)` }}>
          <span style={fit(headline, { width: SAFE_W, lines: 1, max: 140, min: 64, className: 'font-bold tracking-tighter leading-none text-foreground' })}>{headline}</span>
        </div>
        {list.map((it, k) => {
          const t = fan(k);
          const mid = (n - 1) / 2;
          const ang = (k - mid) * 9;
          const x = CX + (k - mid) * 150 - 170;
          const y = 720 + Math.abs(k - mid) * 40;
          return (
            <div
              key={k}
              style={{
                ...tw('flex flex-col absolute rounded-[36px] overflow-hidden bg-card'),
                left: x,
                top: y,
                width: 340,
                height: 425,
                transform: `translateY(${(1 - t) * 1200}px) rotate(${ang * t}deg)`,
                transformOrigin: '50% 120%',
                boxShadow: '0 24px 50px rgba(0,0,0,0.18)',
              }}
            >
              <img src={shots[k]} style={{ width: 340, height: 425, objectFit: 'cover' }} />
            </div>
          );
        })}
        <div style={{ ...tw('flex items-center justify-between absolute'), left: X, top: 1400, width: SAFE_W, opacity: rise(14), transform: `translateY(${(1 - rise(14)) * 40}px)` }}>
          <div style={tw('flex flex-col')}>
            <span style={fit(`${n} items`, { width: 300, lines: 1, max: 32, min: 20, className: 'text-muted-foreground' })}>{`${n} items`}</span>
            <span style={tw(`text-[72px] font-bold tracking-tighter leading-none text-${hl}`)}>{money(total)}</span>
          </div>
          <div style={tw(`flex items-center gap-3 px-10 py-6 rounded-full bg-${hl}`)}>
            <span style={fit(cta, { width: 340, lines: 1, max: 36, min: 22, className: `font-bold text-${hlFg}` })}>{cta}</span>
            <svg width="30" height="30" viewBox="0 0 24 24">
              <path d="M5 12 H18 M13 6 L19 12 L13 18" stroke={c[hlFg]} strokeWidth="2.6" fill="none" strokeLinecap="round" strokeLinejoin="round" />
            </svg>
          </div>
        </div>
      </div>
    </div>
  );
}
