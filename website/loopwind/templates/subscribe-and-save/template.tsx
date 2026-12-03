export const meta = {
  name: 'subscribe-and-save',
  description: 'A 4:5 subscription ad: a large toggle flips from one-off to subscription, the price turns over split-flap style to the member price, a row of monthly boxes rolls in under the product with their dates, the yearly saving counts up and a delivery frequency is selected.',
  type: 'video',
  size: { width: 1080, height: 1350 },
  video: { fps: 30, duration: 7 },
  props: {
    brand: 'string?',
    headline: 'string?',
    name: 'string?',
    price: 'number?',
    discount: 'number?',
    oneTime: 'string?',
    subscribe: 'string?',
    cadences: 'string[]?',
    cadence: 'number?',
    perYear: 'number?',
    savingLabel: 'string?',
    dates: 'string[]?',
    cta: 'string?',
    currency: 'string?',
    photo: 'string?',
  },
};

const W = 1080;
const PAD = 72;
const DUR = 7000;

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

export default function SubscribeAndSave({
  tw,
  fit,
  image,
  config,
  frame,
  brand = 'Liquidize',
  headline = 'Always stocked. Always cheaper.',
  name = 'Electrolyte Kit',
  price = 46,
  discount = 15,
  oneTime = 'Buy once',
  subscribe = 'Subscribe',
  cadences = ['Every 2 weeks', 'Every month', 'Every 2 months'],
  cadence = 1,
  perYear = 12,
  savingLabel = 'saved per year',
  dates = ['Jan 4', 'Feb 4', 'Mar 4', 'Apr 4', 'May 4', 'Jun 4', 'Jul 4'],
  cta = 'Subscribe and save',
  currency = '$',
  photo = 'bundle.jpg',
}) {
  const c = config.colors;
  const src = image(photo);
  const ms = (frame / 30) * 1000;
  const money = (n) => currency + (Math.round(n * 100) % 100 === 0 ? Math.round(n) : n.toFixed(2));
  const sub = price * (1 - discount / 100);
  const yearly = (price - sub) * perYear;

  // Highlight colour: primary where it stands out on the canvas, else the text colour
  const hl = Math.abs(brightness(c.primary) - brightness(c.background)) > 0.25 ? 'primary' : 'foreground';
  const hlFg = hl === 'primary' ? 'primary-foreground' : 'background';

  // Timeline
  const enter = easeOut(seg(ms, 0, 700));
  const flick = seg(ms, 1500, 380); // the switch
  const flip = seg(ms, 1650, 600); // the price board
  const train = seg(ms, 2000, 2600); // deliveries roll in
  const pick = easeInOut(seg(ms, 3200, 600)); // cadence marker
  const save = easeOut(seg(ms, 2300, 1400)); // yearly saving counts
  const ctaIn = backOut(seg(ms, 3600, 600));
  const press = ms > 4700 && ms < 4880 ? 0.95 : 1;
  const out = 1 - easeInOut(seg(ms, DUR - 650, 550));

  // Split-flap price: top half of the old value folds down, then the new value's bottom half folds open
  const FLAP_W = 380;
  const FLAP_H = 150;
  const priceSize = Math.min(
    fit(money(price), { width: FLAP_W - 40, lines: 1, max: 108, min: 48, className: 'font-bold tracking-tighter' }).fontSize,
    fit(money(sub), { width: FLAP_W - 40, lines: 1, max: 108, min: 48, className: 'font-bold tracking-tighter' }).fontSize
  );
  const Half = ({ text, bottom, style = {} }) => (
    <div style={{ display: 'flex', position: 'absolute', left: 0, top: bottom ? FLAP_H / 2 : 0, width: FLAP_W, height: FLAP_H / 2, overflow: 'hidden', ...style }}>
      <div style={{ ...tw('flex items-center justify-center bg-card rounded-3xl'), position: 'absolute', left: 0, top: bottom ? -FLAP_H / 2 : 0, width: FLAP_W, height: FLAP_H }}>
        <span style={{ ...tw('font-bold tracking-tighter text-card-foreground'), fontSize: priceSize, lineHeight: 1 }}>{text}</span>
      </div>
    </div>
  );
  const now = flip <= 0 ? money(price) : money(sub);
  const before = money(price);
  const t1 = clamp(flip / 0.5);
  const t2 = clamp((flip - 0.5) / 0.5);

  // Switch geometry
  const SW = { w: 440, h: 116, knob: 96 };
  const knobX = 10 + backOut(flick) * (SW.w - SW.knob - 20);
  const on = flick > 0.5;

  // Delivery train under the product
  const TH = 128;
  const GAP = 22;
  // Rolls in fast, then keeps creeping like a conveyor and settles on the margin
  const trainX = W + 40 - easeOut(train) * (W + 40 - PAD - 60) - train * 60;

  const cadW = (W - PAD * 2) / cadences.length;
  const cadSize = Math.min(...cadences.map((t) => fit(t, { width: cadW - 24, lines: 1, max: 32, min: 18, className: 'font-bold' }).fontSize));

  return (
    <div style={tw('flex w-full h-full relative bg-background overflow-hidden')}>
      <div style={{ ...tw('flex w-full h-full relative'), opacity: out }}>
        <span style={{ ...fit(brand, { width: 600, lines: 1, max: 32, min: 20, className: 'absolute font-bold tracking-tight text-foreground' }), left: PAD, top: 64, opacity: enter }}>{brand}</span>
        <div style={{ ...tw('flex absolute'), left: PAD, top: 116, width: W - PAD * 2, height: 190, opacity: enter, transform: `translateY(${(1 - enter) * 30}px)` }}>
          <span style={fit(headline, { width: W - PAD * 2, height: 190, lines: 2, max: 92, min: 44, className: 'font-bold tracking-tighter leading-none text-foreground text-balance' })}>{headline}</span>
        </div>

        {/* Product */}
        <div style={{ ...tw('flex absolute rounded-[44px] overflow-hidden bg-muted'), left: PAD, top: 330, width: 470, height: 470, opacity: enter, transform: `scale(${0.94 + 0.06 * enter})`, boxShadow: '0 30px 60px rgba(0,0,0,0.12)' }}>
          <img src={src} style={{ width: 470, height: 470, objectFit: 'cover', transform: `scale(${1.04 + ms / 120000})` }} />
        </div>

        {/* Price board + switch, right column */}
        <div style={{ ...tw('flex flex-col absolute'), left: 590, top: 330, width: 418, opacity: enter }}>
          <span style={fit(name, { width: 418, lines: 2, max: 44, min: 26, className: 'font-bold tracking-tight text-foreground leading-tight' })}>{name}</span>
          <div style={{ display: 'flex', position: 'relative', width: FLAP_W, height: FLAP_H, marginTop: 26, boxShadow: '0 18px 40px rgba(0,0,0,0.12)', borderRadius: 24 }}>
            {/* Static halves: top shows the new value once the flip starts, bottom the old until it's covered */}
            <Half text={flip > 0 ? money(sub) : before} />
            <Half text={before} bottom />
            {flip > 0 && flip < 1 && t1 < 1 && <Half text={before} style={{ transform: `scaleY(${1 - easeInOut(t1)})`, transformOrigin: `50% ${FLAP_H / 2}px` }} />}
            {flip >= 0.5 && <Half text={now} bottom style={{ transform: `scaleY(${easeOut(t2)})`, transformOrigin: '50% 0px' }} />}
            <div style={{ ...tw('flex absolute bg-background'), left: 0, top: FLAP_H / 2 - 2, width: FLAP_W, height: 4 }} />
          </div>
          <div style={{ ...tw('flex items-center gap-3'), marginTop: 18, height: 44 }}>
            <span style={{ ...tw('text-muted-foreground line-through'), fontSize: 32, opacity: flip >= 1 ? 1 : 0 }}>{money(price)}</span>
            <span style={{ ...fit(`${discount}% off`, { width: 220, lines: 1, max: 32, min: 20, className: `font-bold text-${hl}` }), opacity: flip >= 1 ? 1 : 0 }}>{discount}% off</span>
          </div>

          {/* The switch */}
          <div style={{ ...tw(`flex relative rounded-full ${on ? `bg-${hl}` : 'bg-muted'}`), width: SW.w, height: SW.h, marginTop: 34 }}>
            <div style={{ ...tw('flex absolute w-full h-full items-center justify-between'), paddingLeft: SW.knob + 28, paddingRight: 30, opacity: on ? 0 : 1 }}>
              <span style={fit(subscribe, { width: SW.w - SW.knob - 70, lines: 1, max: 32, min: 18, className: 'font-bold text-muted-foreground' })}>{subscribe}</span>
            </div>
            <div style={{ ...tw('flex absolute w-full h-full items-center'), paddingLeft: 30, opacity: on ? 1 : 0 }}>
              <span style={fit(subscribe, { width: SW.w - SW.knob - 70, lines: 1, max: 32, min: 18, className: `font-bold text-${hlFg}` })}>{subscribe}</span>
            </div>
            <div style={{ ...tw('flex absolute rounded-full bg-card items-center justify-center'), left: knobX, top: (SW.h - SW.knob) / 2, width: SW.knob, height: SW.knob, boxShadow: '0 6px 16px rgba(0,0,0,0.2)', transform: `scaleX(${1 + Math.sin(flick * Math.PI) * 0.25})` }}>
              <svg width="40" height="40" viewBox="0 0 24 24">
                {on ? (
                  <path d="M4 12a8 8 0 0 1 14-5.3M20 12a8 8 0 0 1-14 5.3M18 3v4h-4M6 21v-4h4" stroke={c[hl]} strokeWidth="2.2" fill="none" strokeLinecap="round" strokeLinejoin="round" />
                ) : (
                  <circle cx="12" cy="12" r="4" fill={c['muted-foreground']} />
                )}
              </svg>
            </div>
          </div>
          <span style={{ ...fit(oneTime, { width: SW.w, lines: 1, max: 26, min: 16, className: 'text-muted-foreground mt-3' }), opacity: on ? 0.5 : 1 }}>{on ? `${oneTime}: ${money(price)}` : oneTime}</span>
        </div>

        {/* Deliveries rolling in, one per month */}
        <div style={{ ...tw('flex absolute'), left: 0, top: 830, width: W, height: 190 }}>
          <div style={{ display: 'flex', position: 'absolute', left: trainX, top: 0, gap: GAP, opacity: clamp(train * 4) }}>
            {dates.map((d, i) => {
              const bob = Math.sin(ms / 260 + i * 1.3) * 4 * (1 - easeOut(train));
              return (
                <div key={i} style={{ ...tw('flex flex-col items-center'), width: TH, transform: `translateY(${bob}px)` }}>
                  <div style={{ ...tw('flex rounded-2xl overflow-hidden bg-muted'), width: TH, height: TH, boxShadow: '0 10px 24px rgba(0,0,0,0.12)' }}>
                    <img src={src} style={{ width: TH, height: TH, objectFit: 'cover' }} />
                  </div>
                  <span style={fit(d, { width: TH, lines: 1, max: 26, min: 16, className: `mt-3 font-bold ${i === 0 ? `text-${hl}` : 'text-muted-foreground'}` })}>{d}</span>
                </div>
              );
            })}
          </div>
        </div>

        {/* Cadence: plain text, a bar slides under the chosen one */}
        <div style={{ ...tw('flex absolute'), left: PAD, top: 1046, width: W - PAD * 2, height: 60, opacity: seg(ms, 2900, 400) }}>
          {cadences.map((t, i) => (
            <div key={i} style={{ ...tw('flex justify-center'), width: cadW }}>
              <span style={{ ...tw(`font-bold ${i === cadence && pick > 0.5 ? 'text-foreground' : 'text-muted-foreground'}`), fontSize: cadSize, whiteSpace: 'nowrap' }}>{t}</span>
            </div>
          ))}
          <div style={{ ...tw(`flex absolute rounded-full bg-${hl}`), top: 52, height: 6, width: cadW * 0.6, left: cadW * 0.2 + cadW * cadence * pick }} />
        </div>

        {/* Yearly saving + CTA */}
        <div style={{ ...tw('flex absolute items-center justify-between'), left: PAD, top: 1156, width: W - PAD * 2, height: 120 }}>
          <div style={{ ...tw('flex flex-col'), opacity: seg(ms, 2300, 300) }}>
            <span style={{ ...tw(`font-bold tracking-tighter text-${hl}`), fontSize: 64, lineHeight: 1 }}>{money(yearly * save)}</span>
            <span style={fit(savingLabel, { width: 380, lines: 1, max: 28, min: 16, className: 'text-muted-foreground mt-1' })}>{savingLabel}</span>
          </div>
          <div style={{ ...tw(`flex items-center justify-center gap-3 rounded-full bg-${hl}`), width: 480, height: 110, opacity: clamp(ctaIn * 2), transform: `scale(${(0.7 + 0.3 * ctaIn) * press})` }}>
            <span style={fit(cta, { width: 380, lines: 1, max: 34, min: 20, className: `font-bold text-${hlFg}` })}>{cta}</span>
            <svg width="30" height="30" viewBox="0 0 24 24">
              <path d="M5 12 H18 M13 6 L19 12 L13 18" stroke={c[hlFg]} strokeWidth="2.6" fill="none" strokeLinecap="round" strokeLinejoin="round" />
            </svg>
          </div>
        </div>
      </div>
    </div>
  );
}
