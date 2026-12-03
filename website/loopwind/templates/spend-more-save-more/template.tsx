export const meta = {
  name: 'spend-more-save-more',
  description: 'A 4:5 tiered discount ad: products fall in and stack into a tower as tall as the cart total, and each spend threshold is a line that lights up as the tower reaches it while the total counts up, the discount steps up and a hint says how much more unlocks the next tier.',
  type: 'video',
  size: { width: 1080, height: 1350 },
  video: { fps: 30, duration: 7.5 },
  props: {
    brand: 'string?',
    headline: 'string?',
    cartLabel: 'string?',
    saveLabel: 'string?',
    moreLabel: 'string?',
    tiers: { type: 'list', label: 'Tiers', optional: true, min: 2, max: 4, item: { spend: { type: 'number' }, off: { type: 'number' } } },
    items: { type: 'list', label: 'Items', optional: true, min: 3, max: 6, item: { price: { type: 'number' }, image: 'string' } },
    currency: 'string?',
    cta: 'string?',
  },
};

const W = 1080;
const PAD = 72;
const DUR = 7500;
const FLOOR = 1170;
const TOP = 330;
const TILE_W = 280;
const TOWER_X = PAD + 30;

function brightness(color) {
  const h = String(color || '').replace('#', '');
  if (!/^[0-9a-f]{3}([0-9a-f]{3})?$/i.test(h)) return 1;
  const f = h.length === 3 ? h.split('').map((x) => x + x).join('') : h;
  const [r, g, b] = [0, 2, 4].map((i) => parseInt(f.slice(i, i + 2), 16) / 255);
  return 0.299 * r + 0.587 * g + 0.114 * b;
}
const clamp = (x) => Math.max(0, Math.min(1, x));
const seg = (ms, start, dur) => clamp((ms - start) / dur);
const easeOut = (t) => 1 - Math.pow(1 - t, 3);
const easeInOut = (t) => (t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2);
const backOut = (t) => 1 + 2.4 * Math.pow(t - 1, 3) + 1.4 * Math.pow(t - 1, 2);
const squash = (t) => (t <= 0 || t >= 1 ? 0 : Math.sin(t * Math.PI * 2) * Math.exp(-t * 4));

export default function SpendMoreSaveMore({
  tw,
  fit,
  image,
  config,
  frame,
  brand = 'Velvet Glow',
  headline = 'The more you add, the more you save.',
  cartLabel = 'Bag total',
  saveLabel = '{off}% off your order',
  moreLabel = '{amount} more unlocks {off}% off',
  tiers = [
    { spend: 50, off: 10 },
    { spend: 100, off: 15 },
    { spend: 150, off: 20 },
  ],
  items = [
    { price: 28, image: 'concealer.jpg' },
    { price: 24, image: 'mascara.jpg' },
    { price: 32, image: 'palette.jpg' },
    { price: 18, image: 'gloss.jpg' },
    { price: 26, image: 'spray.jpg' },
  ],
  currency = '$',
  cta = 'Start your bag',
}) {
  const c = config.colors;
  const ms = (frame / 30) * 1000;
  const list = items.slice(0, 6);
  const shots = list.map((it) => image(it.image));
  const hl = Math.abs(brightness(c.primary) - brightness(c.background)) > 0.25 ? 'primary' : 'foreground';
  const hlFg = hl === 'primary' ? 'primary-foreground' : 'background';
  const money = (n) => currency + Math.round(n);

  // Money → height: the top tier sits near the top of the frame
  const maxSpend = Math.max(...tiers.map((t) => t.spend), list.reduce((s, it) => s + it.price, 0));
  const k = (FLOOR - TOP) / maxSpend;
  const cum = list.reduce((a, it) => [...a, (a.length ? a[a.length - 1] : 0) + it.price], []);

  // Each item drops at its time, falls with gravity and squashes on landing
  const DROP = list.map((_, i) => 1000 + i * 700);
  const FALL = 420;
  const landed = (i) => ms >= DROP[i] + FALL;
  const total = list.reduce((s, it, i) => s + it.price * easeOut(seg(ms, DROP[i] + FALL, 350)), 0);
  const reached = tiers.filter((t) => total >= t.spend - 0.01);
  const current = reached[reached.length - 1];
  const next = tiers.find((t) => total < t.spend - 0.01);

  const enter = easeOut(seg(ms, 0, 700));
  const out = 1 - easeInOut(seg(ms, DUR - 650, 550));
  const endIn = easeOut(seg(ms, DROP[list.length - 1] + FALL + 400, 600));

  const fill = (tpl, vars) => Object.entries(vars).reduce((s, [key, v]) => s.split(`{${key}}`).join(String(v)), tpl);

  return (
    <div style={tw('flex w-full h-full relative bg-background overflow-hidden')}>
      <div style={{ ...tw('flex w-full h-full relative'), opacity: out }}>
        <span style={{ ...fit(brand, { width: 600, lines: 1, max: 32, min: 20, className: 'absolute font-bold tracking-tight text-foreground' }), left: PAD, top: 60, opacity: enter }}>{brand}</span>
        <div style={{ ...tw('flex absolute'), left: PAD, top: 108, width: W - PAD * 2, opacity: enter, transform: `translateY(${(1 - enter) * 24}px)` }}>
          <span style={fit(headline, { width: W - PAD * 2, lines: 1, max: 100, min: 44, className: 'font-bold tracking-tighter text-foreground' })}>{headline}</span>
        </div>

        {/* Tier lines across the frame; they light up when the stack passes them */}
        {tiers.map((t, i) => {
          const y = FLOOR - t.spend * k;
          const on = total >= t.spend - 0.01;
          const pop = on && cum.some((v) => v >= t.spend) ? squash(seg(ms, DROP[cum.findIndex((v) => v >= t.spend)] + FALL, 500)) : 0;
          const lineIn = easeOut(seg(ms, 400 + i * 120, 600));
          return (
            <div key={i} style={{ display: 'flex', position: 'absolute', left: PAD, top: y, width: W - PAD * 2, height: 4 }}>
              <svg width={W - PAD * 2} height={4} style={{ position: 'absolute', left: 0, top: 0 }}>
                 <line x1="0" y1="2" x2={(W - PAD * 2) * lineIn} y2="2" stroke={on ? c[hl] : c['muted-foreground']} strokeOpacity={on ? 1 : 0.45} strokeWidth={on ? 4 : 3} strokeDasharray={on ? '0' : '4 12'} strokeLinecap="round" />
              </svg>
              <div style={{ ...tw('flex absolute items-baseline gap-3'), left: TOWER_X + TILE_W + 40 - PAD, top: -58, opacity: lineIn, whiteSpace: 'nowrap', transform: `scale(${1 + pop * 0.18})`, transformOrigin: '0% 100%' }}>
                <span style={{ ...tw(`font-bold ${on ? `text-${hl}` : 'text-muted-foreground'}`), fontSize: 30 }}>{money(t.spend)}+</span>
                <span style={{ ...tw(`font-bold tracking-tight ${on ? `text-${hl}` : 'text-muted-foreground'}`), fontSize: 46 }}>{t.off}% off</span>
              </div>
            </div>
          );
        })}

        {/* Floor */}
        <div style={{ ...tw('flex absolute bg-foreground rounded-full'), left: PAD, top: FLOOR, width: (W - PAD * 2) * enter, height: 4 }} />

        {/* The tower: each tile's height is its price */}
        {list.map((it, i) => {
          const h = it.price * k;
          const restTop = FLOOR - cum[i] * k;
          const t = seg(ms, DROP[i], FALL);
          if (t <= 0) return null;
          const y = -h - 60 + (restTop + h + 60) * (t * t);
          const sq = squash(seg(ms, DROP[i] + FALL, 600));
          const tilt = (i % 2 ? 1 : -1) * (2 + (i % 3));
          return (
            <div
              key={i}
              style={{
                ...tw('flex absolute rounded-3xl overflow-hidden bg-muted'),
                left: TOWER_X + (i % 2 ? 10 : -6),
                top: landed(i) ? restTop : y,
                width: TILE_W,
                height: h - 6,
                transform: `rotate(${landed(i) ? tilt * 0.4 : tilt}deg) scale(${1 + sq * 0.08}, ${1 - sq * 0.08})`,
                transformOrigin: '50% 100%',
                boxShadow: '0 12px 26px rgba(0,0,0,0.16)',
              }}
            >
              <img src={shots[i]} style={{ width: TILE_W, height: TILE_W, objectFit: 'cover', marginTop: (h - 6 - TILE_W) / 2 }} />
              <div style={{ ...tw('flex absolute rounded-full bg-background items-center'), right: 10, bottom: 10, paddingLeft: 12, paddingRight: 12, height: 40 }}>
                <span style={{ ...tw('font-bold text-foreground'), fontSize: 22 }}>{money(it.price)}</span>
              </div>
            </div>
          );
        })}

        {/* Bag total and unlocked discount */}
        <div style={{ ...tw('flex flex-col absolute items-end'), right: PAD, top: FLOOR - 250, width: 400, opacity: easeOut(seg(ms, DROP[0] + FALL - 100, 400)) }}>
          <span style={fit(cartLabel, { width: 400, lines: 1, max: 30, min: 18, className: 'text-muted-foreground' })}>{cartLabel}</span>
          <span style={{ ...tw('font-bold tracking-tighter text-foreground'), fontSize: 120, lineHeight: 1 }}>{money(total)}</span>
          <span style={{ ...fit(current ? fill(saveLabel, { off: current.off }) : ' ', { width: 500, lines: 1, max: 34, min: 20, className: `font-bold text-${hl} mt-2` }), opacity: current ? 1 : 0 }}>{current ? fill(saveLabel, { off: current.off }) : ' '}</span>
        </div>

        {/* End: teaser for the next tier + CTA */}
        <div style={{ ...tw('flex absolute items-center justify-between'), left: PAD, top: FLOOR + 40, width: W - PAD * 2, height: 110, opacity: endIn, transform: `translateY(${(1 - endIn) * 20}px)` }}>
          <span style={fit(next ? fill(moreLabel, { amount: money(next.spend - total), off: next.off }) : ' ', { width: 500, lines: 2, max: 32, min: 18, className: 'font-bold text-foreground leading-tight' })}>{next ? fill(moreLabel, { amount: money(next.spend - total), off: next.off }) : ''}</span>
          <div style={{ ...tw(`flex items-center justify-center gap-3 rounded-full bg-${hl}`), height: 100, paddingLeft: 44, paddingRight: 40, transform: `scale(${ms > 6200 && ms < 6380 ? 0.95 : 1})` }}>
            <span style={fit(cta, { width: 320, lines: 1, max: 34, min: 20, className: `font-bold text-${hlFg}` })}>{cta}</span>
            <svg width="30" height="30" viewBox="0 0 24 24">
              <path d="M5 12 H18 M13 6 L19 12 L13 18" stroke={c[hlFg]} strokeWidth="2.6" fill="none" strokeLinecap="round" strokeLinejoin="round" />
            </svg>
          </div>
        </div>
      </div>
    </div>
  );
}
