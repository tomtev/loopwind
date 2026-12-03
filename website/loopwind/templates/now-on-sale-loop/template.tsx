export const meta = {
  name: 'now-on-sale-loop',
  description: 'A seamless square sale loop: under a full-bleed product photo and a big headline, a line strikes through the old price, the old price dims and the new price drops into place, then the new price leaves, the line retracts and it repeats. The headline is a prop. Colours come from loopwind.json: background, foreground, primary, primary-foreground, muted and muted-foreground',
  type: 'video',
  size: { width: 1080, height: 1080 },
  // Strike 600–1050ms, new price lands 1250–1750ms, hold, reverse 4000–4550ms, rest until 5000ms = frame 0
  video: { fps: 30, duration: 5 },
  props: {
    headline: 'string?',
    price: 'number?',
    oldPrice: 'number?',
    cta: 'string?',
    photo: 'string?',
  },
};

const W = 1080;
const PAD = 72;
const PHOTO_H = 580;
const DUR = 5000;

const clamp = (x) => Math.max(0, Math.min(1, x));
const seg = (ms, a, b) => clamp((ms - a) / (b - a));
const outQuart = (t) => 1 - Math.pow(1 - t, 4);
const inCubic = (t) => t * t * t;
const inOut = (t) => (t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2);
const money = (n) => '$' + (Number.isInteger(n) ? n : n.toFixed(2));

function brightness(color) {
  const h = String(color || '').replace('#', '');
  if (!/^[0-9a-f]{3}([0-9a-f]{3})?$/i.test(h)) return 1;
  const f = h.length === 3 ? h.split('').map((x) => x + x).join('') : h;
  const [r, g, b] = [0, 2, 4].map((i) => parseInt(f.slice(i, i + 2), 16) / 255);
  return 0.299 * r + 0.587 * g + 0.114 * b;
}

export default function NowOnSaleLoop({
  tw,
  fit,
  image,
  config,
  frame,
  headline = 'Now on sale.',
  price = 249,
  oldPrice = 349,
  cta = 'Shop the sale',
  photo = 'halo-monitor.jpg',
}) {
  const c = config.colors;
  const src = image(photo);
  const ms = (frame / 30) * 1000;
  const hl = Math.abs(brightness(c.primary) - brightness(c.background)) > 0.25 ? 'primary' : 'foreground';

  // Strike draws on, then retracts towards the right at the end
  const strikeIn = outQuart(seg(ms, 600, 1050));
  const strikeOut = inOut(seg(ms, 4150, 4550));
  const dim = inOut(seg(ms, 1000, 1300)) * (1 - inOut(seg(ms, 4200, 4550)));
  const land = outQuart(seg(ms, 1250, 1750));
  const leave = inCubic(seg(ms, 4000, 4400));
  // The photo breathes once per loop (1 at frame 0 and at the end)
  const zoom = 1.03 - 0.03 * Math.cos((2 * Math.PI * ms) / DUR);

  return (
    <div style={tw('flex w-full h-full relative bg-background')}>
      <div style={{ ...tw('flex absolute overflow-hidden bg-muted'), left: 0, top: 0, width: W, height: PHOTO_H }}>
        <img src={src} style={{ width: W, height: PHOTO_H, objectFit: 'cover', objectPosition: '50% 75%', transform: `scale(${zoom})` }} />
      </div>

      <div style={{ ...tw('flex absolute'), left: PAD, top: PHOTO_H + 44, width: W - PAD * 2, height: 160 }}>
        <span style={fit(headline, { width: W - PAD * 2, height: 160, lines: 1, max: 170, min: 70, className: 'font-bold tracking-tighter leading-none text-foreground' })}>{headline}</span>
      </div>

      {/* Prices */}
      <div style={{ ...tw('flex absolute items-end'), left: PAD, top: PHOTO_H + 250, height: 140, gap: 34 }}>
        <div style={tw('flex relative mb-3')}>
          <span style={{ ...fit(money(oldPrice), { width: 250, lines: 1, max: 72, min: 36, className: 'font-bold tracking-tight text-foreground leading-none' }), opacity: 1 - dim * 0.55 }}>{money(oldPrice)}</span>
          <div
            style={{
              ...tw(`flex absolute h-2 rounded-full bg-${hl}`),
              top: 38,
              left: `${strikeOut * 104 - 2}%`,
              width: `${Math.max(0, strikeIn - strikeOut) * 104}%`,
            }}
          />
        </div>
        <span
          style={{
            ...fit(money(price), { width: 330, lines: 1, max: 120, min: 56, className: `font-bold tracking-tighter leading-none text-${hl}` }),
            opacity: clamp(land * 3) * (1 - leave),
            transform: `translateY(${-80 * (1 - land) + 40 * leave}px) scale(${1.15 - 0.15 * land})`,
          }}
        >
          {money(price)}
        </span>
      </div>

      <div style={{ ...tw('flex absolute items-center gap-3 px-9 py-5 rounded-full bg-primary'), right: PAD, top: PHOTO_H + 300 }}>
        <span style={fit(cta, { width: 300, lines: 1, max: 30, min: 20, className: 'font-bold text-primary-foreground' })}>{cta}</span>
        <svg width="26" height="26" viewBox="0 0 24 24">
          <path d="M5 12 H18 M13 6 L19 12 L13 18" stroke={c['primary-foreground']} strokeWidth="2.6" fill="none" strokeLinecap="round" strokeLinejoin="round" />
        </svg>
      </div>

    </div>
  );
}
