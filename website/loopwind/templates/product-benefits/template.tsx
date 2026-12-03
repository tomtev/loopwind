export const meta = {
  name: 'product-benefits',
  description: 'A 4:5 feature callout video: the headline rises in word by word, the product circle springs in and slowly pushes in, then one by one a dot pops on the product and a line draws out to each benefit callout as it fades in, and the price bar slides up before Shop now is pressed. Holds, then fades out so the loop restarts. Colours come from loopwind.json: background, foreground, card, primary, muted, muted-foreground and border',
  type: 'video',
  size: { width: 1080, height: 1350 },
  // callouts arrive 1.3–3.1s, the price bar ~3.3s, Shop now is pressed at 4.4s, fade out from 6.4s
  video: { fps: 30, duration: 7 },
  props: {
    priceNote: 'string?',
    brand: 'string?',
    headline: 'string?',
    benefits: {
      type: 'list',
      label: 'Benefits',
      optional: true,
      min: 4,
      max: 4,
      item: { label: 'string', detail: 'string', icon: { type: 'select', options: ['drop', 'battery', 'shield', 'heart', 'bolt', 'leaf', 'star', 'clock'] } },
    },
    product: 'string?',
    price: 'number?',
    photo: 'string?',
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

// Icon paths on a 24x24 grid, drawn as strokes
const ICONS = {
  drop: 'M12 3c3.5 4.5 6 7.8 6 11a6 6 0 0 1-12 0c0-3.2 2.5-6.5 6-11z',
  battery: 'M4 8h13a1 1 0 0 1 1 1v6a1 1 0 0 1-1 1H4a1 1 0 0 1-1-1V9a1 1 0 0 1 1-1zM21 10.5v3M6.5 11v2M9.5 11v2M12.5 11v2',
  shield: 'M12 3l7 3v5.5c0 4.5-3 8-7 9.5-4-1.5-7-5-7-9.5V6zM9 12l2 2 4-4',
  heart: 'M12 20s-7-4.4-7-10a4 4 0 0 1 7-2.6A4 4 0 0 1 19 10c0 5.6-7 10-7 10z',
  bolt: 'M13 3L5 13.5h6L10 21l8-10.5h-6z',
  leaf: 'M5 19c0-8 5-13 14-14 0 9-5 14-13 14M5 19l7-7',
  star: 'M12 3.5l2.6 5.4 5.9.8-4.3 4.1 1 5.8L12 16.8l-5.2 2.8 1-5.8-4.3-4.1 5.9-.8z',
  clock: 'M12 3.5a8.5 8.5 0 1 1 0 17 8.5 8.5 0 0 1 0-17zM12 7.5V12l3 2',
};

const clamp = (t) => Math.min(1, Math.max(0, t));
const easeOut = (t) => 1 - Math.pow(1 - clamp(t), 3);
// Overshoots a little past 1 and settles (back-out)
const backOut = (t) => {
  const x = clamp(t) - 1;
  return 1 + 2.4 * x * x * x + 1.4 * x * x;
};

const W = 1080;
const CX = 540;
const CY = 745;
const R = 275;
const CARD_W = 262;
const CARD_H = 180;
// Card top-left corners, and the point on the product each card points at
const SPOTS = [
  { x: 40, y: 500, to: { x: 425, y: 640 } },
  { x: W - 40 - CARD_W, y: 500, to: { x: 655, y: 640 } },
  { x: 40, y: 800, to: { x: 435, y: 850 } },
  { x: W - 40 - CARD_W, y: 800, to: { x: 645, y: 850 } },
];

export default function ProductBenefits({
  tw,
  fit,
  image,
  config,
  split,
  frame,
  priceNote = 'Free shipping',
  brand = 'Field & Co.',
  headline = 'Built for every day. And every adventure.',
  benefits = [
    { label: 'Water resistant', detail: 'Swim-proof to 100 m', icon: 'drop' },
    { label: '14-day battery', detail: 'Charge twice a month', icon: 'battery' },
    { label: 'Sapphire glass', detail: 'Scratch-proof screen', icon: 'shield' },
    { label: 'Health tracking', detail: 'Heart rate and sleep', icon: 'heart' },
  ],
  product = 'Field Watch S2',
  price = 299,
  photo = 'watch.jpg',
  cta = 'Shop now',
}) {
  const c = config.colors;
  // Text from props is sized with fit(), so longer languages shrink instead of overflowing
  const fs = (text, width, max, min, className, lines = 1) => fit(text, { width, lines, max, min, className }).fontSize;
  const src = image(photo);
  const items = benefits.slice(0, 4);
  // The button sits on the foreground-coloured bar: primary if it stands out there, else the background colour
  // Icons sit on the background: primary when it stands out there, else the text colour
  const hl = Math.abs(brightness(c.primary) - brightness(c.background)) > 0.25 ? 'primary' : 'foreground';
  const btn = Math.abs(brightness(c.primary) - brightness(c.foreground)) > 0.25 ? 'primary' : 'background';
  const btnFg = btn === 'primary' ? 'primary-foreground' : 'foreground';
  const ms = (frame / 30) * 1000;
  // Callout i: its dot pops, then its line draws out, then the text fades in
  const at = (i) => 1300 + i * 450;
  const PRESS = 4400;
  const pressed = ms > PRESS - 80 && ms < PRESS + 160;
  const headStyle = fit(headline, { width: 900, lines: 2, max: 78, min: 44, className: 'font-bold tracking-tight text-foreground leading-tight text-center' });
  const note = `$${price} · ${priceNote}`;

  return (
    <div style={tw('flex w-full h-full bg-background')}>
    <div style={tw('flex flex-col w-full h-full relative exit-fade-out/6400/500')}>
      {/* Headline */}
      <div style={tw('flex flex-col items-center px-16 pt-16')}>
        <span style={{ ...tw('font-bold tracking-tight text-foreground ease-out enter-fade-in/0/600'), fontSize: fs(brand, 700, 24, 16, 'font-bold tracking-tight') }}>{brand}</span>
        <div style={{ ...tw('flex justify-center mt-5'), width: 900, height: 200 }}>
          <div style={{ ...headStyle, display: 'flex', flexWrap: 'wrap', justifyContent: 'center', alignContent: 'flex-start', whiteSpace: 'normal' }}>
            {split(headline, { by: 'words', preset: 'rise', start: 150, stagger: 70, align: 'center' })}
          </div>
        </div>
      </div>

      {/* Product circle */}
      <div style={{ ...tw('flex absolute ease-spring enter-zoom-in/600/900'), left: CX - R, top: CY - R }}>
        <div style={{ ...tw('flex rounded-full bg-muted overflow-hidden'), width: R * 2, height: R * 2 }}>
          <img src={src} style={{ width: R * 2, height: R * 2, objectFit: 'cover', transform: `scale(${1 + 0.06 * (ms / 7000)})` }} />
        </div>
      </div>

      {/* Connector lines and dots */}
      <svg width={W} height={1350} viewBox={`0 0 ${W} 1350`} style={{ position: 'absolute', left: 0, top: 0 }}>
        {SPOTS.map((s, i) => {
          const left = s.x < CX;
          const fx = left ? s.x + CARD_W : s.x;
          const fy = s.y + CARD_H / 2;
          // The line draws from the product out to the callout
          const len = Math.hypot(fx - s.to.x, fy - s.to.y);
          const drawn = len * easeOut((ms - at(i) - 150) / 500);
          const pop = backOut((ms - at(i)) / 350);
          return (
            <g key={i}>
              <path d={`M${s.to.x} ${s.to.y} L${fx} ${fy}`} stroke={c.foreground} strokeOpacity="0.55" strokeWidth="2" fill="none" strokeDasharray={`${len}`} strokeDashoffset={len - drawn} />
              <circle cx={s.to.x} cy={s.to.y} r={11 * pop} fill={c.primary} stroke={c.background} strokeWidth={4 * pop} />
            </g>
          );
        })}
      </svg>

      {/* Benefit cards */}
      {items.map((b, i) => {
        const s = SPOTS[i];
        return (
          <div
            key={i}
            style={{
              ...tw(`flex flex-col absolute py-4 px-4 ease-out ${s.x < CX ? 'enter-fade-in-right' : 'enter-fade-in-left'}/${at(i) + 450}/600`),
              left: s.x,
              top: s.y,
              width: CARD_W,
              height: CARD_H,
            }}
          >
            <div style={{ ...tw('flex'), flexShrink: 0 }}>
              <svg width="40" height="40" viewBox="0 0 24 24">
                <path d={ICONS[b.icon] || ICONS.star} stroke={c[hl]} strokeWidth="2" fill="none" strokeLinecap="round" strokeLinejoin="round" />
              </svg>
            </div>
            <span style={fit(b.label, { width: CARD_W - 56, lines: 1, max: 32, min: 18, className: 'font-bold text-foreground mt-3' })}>{b.label}</span>
            <span style={fit(b.detail, { width: CARD_W - 48, lines: 2, max: 23, min: 16, className: 'text-muted-foreground mt-1 leading-snug' })}>{b.detail}</span>
          </div>
        );
      })}

      {/* Price bar */}
      <div style={{ ...tw('flex items-center justify-between absolute px-10 rounded-full bg-foreground ease-out enter-fade-in-up/3300/800'), left: 64, right: 64, bottom: 64, height: 132 }}>
        <div style={tw('flex flex-col')}>
          <span style={fit(product, { width: 460, lines: 1, max: 34, min: 22, className: 'font-bold text-background' })}>{product}</span>
          <span style={{ ...tw('text-background/70 mt-1'), fontSize: fs(note, 460, 24, 16, '') }}>{note}</span>
        </div>
        <div style={{ ...tw(`flex items-center gap-3 px-10 py-5 rounded-full bg-${btn}`), transform: pressed ? 'scale(0.94)' : 'none' }}>
          <span style={{ ...tw(`font-bold text-${btnFg}`), fontSize: fs(cta, 380, 30, 18, 'font-bold') }}>{cta}</span>
          <svg width="28" height="28" viewBox="0 0 24 24">
            <path d="M5 12 H18 M13 6 L19 12 L13 18" stroke={c[btnFg]} strokeWidth="2.6" fill="none" strokeLinecap="round" strokeLinejoin="round" />
          </svg>
        </div>
      </div>
    </div>
    </div>
  );
}
