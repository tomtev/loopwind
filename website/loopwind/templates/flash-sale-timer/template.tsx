export const meta = {
  name: 'flash-sale-timer',
  description: "A seamless square flash-sale loop around a big split-flap clock: hours, minutes and seconds sit on flip cards and the seconds card folds every second with a small shake of the board, while the product gently breathes, a shine passes over the sale price and the button pulses in time.",
  type: 'video',
  size: { width: 1080, height: 1080 },
  // 6 ticks of 1s; the loop point is a tick too, so the seam looks like any other second
  video: { fps: 30, duration: 6 },
  props: {
    brand: 'string?',
    headline: 'string?',
    hours: 'number?',
    minutes: 'number?',
    seconds: 'number?',
    labels: 'string[]?',
    name: 'string?',
    price: 'string?',
    was: 'string?',
    off: 'string?',
    cta: 'string?',
    note: 'string?',
    photo: 'string?',
  },
};

const W = 1080;
const PAD = 72;
const TICKS = 6;
const CARD = { w: 132, h: 190 };
const GAP = 10;
const COLON = 56;

function brightness(color) {
  const h = String(color || '').replace('#', '');
  if (!/^[0-9a-f]{3}([0-9a-f]{3})?$/i.test(h)) return 1;
  const f = h.length === 3 ? h.split('').map((x) => x + x).join('') : h;
  const [r, g, b] = [0, 2, 4].map((i) => parseInt(f.slice(i, i + 2), 16) / 255);
  return 0.299 * r + 0.587 * g + 0.114 * b;
}
const clamp = (x) => Math.max(0, Math.min(1, x));
const easeOut = (t) => 1 - Math.pow(1 - t, 3);
const easeIn = (t) => t * t;

export default function FlashSaleTimer({
  tw,
  fit,
  image,
  config,
  frame,
  brand = 'Petalwick',
  headline = 'Sale closes in',
  hours = 4,
  minutes = 12,
  seconds = 59,
  labels = ['hours', 'min', 'sec'],
  name = 'Glow Fix Spray',
  price = '$18',
  was = '$30',
  off = '40% off',
  cta = 'Shop before it ends',
  note = 'Today only, while supplies last',
  photo = 'spray.jpg',
}) {
  const c = config.colors;
  const src = image(photo);
  const ms = (frame / 30) * 1000;
  const loopMs = TICKS * 1000;
  const t = ms % loopMs;
  const hl = Math.abs(brightness(c.primary) - brightness(c.background)) > 0.25 ? 'primary' : 'foreground';
  const hlFg = hl === 'primary' ? 'primary-foreground' : 'background';

  // Time shown at tick k (counting down); tick 0's "previous" is the last tick, so the loop point flips too
  const start = hours * 3600 + minutes * 60 + seconds;
  const valueAt = (k) => start - (((k % TICKS) + TICKS) % TICKS);
  const tick = Math.floor(t / 1000);
  const within = t - tick * 1000;
  const cur = valueAt(tick);
  const prev = valueAt(tick - 1);
  const digits = (v) => {
    const hh = Math.floor(v / 3600);
    const mm = Math.floor((v % 3600) / 60);
    const ss = v % 60;
    return [hh, mm, ss].map((n) => String(n).padStart(2, '0')).join('').split('');
  };
  const dNow = digits(cur);
  const dPrev = digits(prev);
  const FLIP = 420;
  const f = clamp(within / FLIP);
  const t1 = clamp(f / 0.5);
  const t2 = clamp((f - 0.5) / 0.5);
  // Each tick jolts the board a little and the CTA beats with it
  const jolt = Math.exp(-within / 90) * Math.sin(within / 22) * 4;
  const beat = Math.exp(-Math.pow((within - 120) / 70, 2));

  const fontSize = 156;
  const Half = ({ ch, bottom, dark, style = {} }) => (
    <div style={{ display: 'flex', position: 'absolute', left: 0, top: bottom ? CARD.h / 2 : 0, width: CARD.w, height: CARD.h / 2, overflow: 'hidden', ...style }}>
      <div style={{ ...tw(`flex items-center justify-center rounded-2xl ${dark}`), position: 'absolute', left: 0, top: bottom ? -CARD.h / 2 : 0, width: CARD.w, height: CARD.h }}>
        <span style={{ fontSize, fontWeight: 700, lineHeight: 1, letterSpacing: -4 }}>{ch}</span>
      </div>
    </div>
  );
  const Digit = ({ i }) => {
    const isSec = i >= 4;
    const dark = isSec ? `bg-${hl} text-${hlFg}` : 'bg-foreground text-background';
    const a = dPrev[i];
    const b = dNow[i];
    const flipping = a !== b && f < 1;
    return (
      <div style={{ display: 'flex', position: 'relative', width: CARD.w, height: CARD.h, borderRadius: 16, boxShadow: '0 16px 34px rgba(0,0,0,0.18)' }}>
        <Half ch={flipping ? b : b} dark={dark} />
        <Half ch={flipping ? a : b} bottom dark={dark} />
        {flipping && t1 < 1 && <Half ch={a} dark={dark} style={{ transform: `scaleY(${1 - easeIn(t1)})`, transformOrigin: `50% ${CARD.h / 2}px` }} />}
        {flipping && f >= 0.5 && <Half ch={b} bottom dark={dark} style={{ transform: `scaleY(${easeOut(t2)})`, transformOrigin: '50% 0px' }} />}
        <div style={{ ...tw('flex absolute bg-background'), left: 0, top: CARD.h / 2 - 2, width: CARD.w, height: 4, opacity: 0.9 }} />
      </div>
    );
  };
  const clockW = CARD.w * 6 + GAP * 3 + COLON * 2;
  const groupW = CARD.w * 2 + GAP;

  // Seamless motion: everything else repeats in whole cycles of the 6s loop
  const breathe = 1 + 0.022 * Math.sin((t / 3000) * Math.PI * 2);
  const sheen = (t % 3000) / 3000;

  return (
    <div style={tw('flex w-full h-full relative bg-background overflow-hidden')}>
      <span style={{ ...fit(brand, { width: 600, lines: 1, max: 32, min: 20, className: 'absolute font-bold tracking-tight text-foreground' }), left: PAD, top: 60 }}>{brand}</span>
      <div style={{ ...tw('flex absolute'), left: PAD, top: 104, width: W - PAD * 2 }}>
        <span style={fit(headline, { width: W - PAD * 2, lines: 1, max: 76, min: 40, className: 'font-bold tracking-tighter text-foreground' })}>{headline}</span>
      </div>

      {/* The clock */}
      <div style={{ ...tw('flex absolute items-center'), left: (W - clockW) / 2, top: 224, width: clockW, height: CARD.h, transform: `translateY(${jolt}px)` }}>
        {[0, 1, 2].map((g) => (
          <div key={g} style={{ display: 'flex', alignItems: 'center' }}>
            <div style={{ display: 'flex', gap: GAP }}>
              <Digit i={g * 2} />
              <Digit i={g * 2 + 1} />
            </div>
            {g < 2 && (
              <div style={{ ...tw('flex flex-col items-center justify-center'), width: COLON, height: CARD.h, gap: 26 }}>
                <div style={tw('flex w-3 h-3 rounded-full bg-foreground')} />
                <div style={tw('flex w-3 h-3 rounded-full bg-foreground')} />
              </div>
            )}
          </div>
        ))}
      </div>
      <div style={{ ...tw('flex absolute'), left: (W - clockW) / 2, top: 224 + CARD.h + 12, width: clockW }}>
        {labels.slice(0, 3).map((l, g) => (
          <div key={g} style={{ ...tw('flex justify-center'), width: groupW, marginRight: g < 2 ? COLON : 0 }}>
            <span style={fit(l, { width: groupW, lines: 1, max: 26, min: 16, className: `font-bold ${g === 2 ? `text-${hl}` : 'text-muted-foreground'}` })}>{l}</span>
          </div>
        ))}
      </div>

      {/* Product */}
      <div style={{ ...tw('flex absolute rounded-[40px] overflow-hidden bg-muted'), left: PAD, top: 520, width: 480, height: 480, boxShadow: '0 26px 60px rgba(0,0,0,0.14)' }}>
        <img src={src} style={{ width: 480, height: 480, objectFit: 'cover', transform: `scale(${breathe})` }} />
      </div>

      {/* Price + CTA */}
      <div style={{ ...tw('flex flex-col absolute'), left: 600, top: 540, width: W - PAD - 600 }}>
        <span style={fit(name, { width: W - PAD - 600, lines: 2, max: 46, min: 26, className: 'font-bold tracking-tight text-foreground leading-tight' })}>{name}</span>
        <div style={{ ...tw('flex relative items-end gap-4 mt-6 overflow-hidden') }}>
          <span style={{ ...fit(price, { width: 260, lines: 1, max: 150, min: 70, className: `font-bold tracking-tighter text-${hl}` }), lineHeight: 0.9 }}>{price}</span>
          <div style={{ display: 'flex', position: 'absolute', top: -40, left: -200 + sheen * 700, width: 90, height: 240, transform: 'rotate(20deg)', backgroundImage: `linear-gradient(90deg, ${c.background}00, ${c.background}aa, ${c.background}00)` }} />
        </div>
        <div style={tw('flex items-center gap-4 mt-3')}>
          <span style={{ ...tw('text-muted-foreground line-through'), fontSize: 34 }}>{was}</span>
          <span style={fit(off, { width: 220, lines: 1, max: 34, min: 20, className: 'font-bold text-foreground' })}>{off}</span>
        </div>
        <div style={{ ...tw(`flex items-center justify-center gap-3 rounded-full bg-${hl} mt-8`), height: 100, width: W - PAD - 600, transform: `scale(${1 + beat * 0.035})` }}>
          <span style={fit(cta, { width: W - PAD - 600 - 110, lines: 1, max: 32, min: 18, className: `font-bold text-${hlFg}` })}>{cta}</span>
          <svg width="28" height="28" viewBox="0 0 24 24">
            <path d="M5 12 H18 M13 6 L19 12 L13 18" stroke={c[hlFg]} strokeWidth="2.6" fill="none" strokeLinecap="round" strokeLinejoin="round" />
          </svg>
        </div>
        <span style={fit(note, { width: W - PAD - 600, lines: 1, max: 24, min: 16, className: 'text-muted-foreground mt-5' })}>{note}</span>
      </div>
    </div>
  );
}
