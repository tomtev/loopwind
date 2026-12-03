export const meta = {
  name: 'new-year-sale-countdown',
  description: "A 1:1 New Year sale video: a split-flap clock counts from 23:59:55 to midnight, every card flips to 00:00:00 together, fireworks burst, then the clock tucks into the corner as the greeting, the offer, three products and the CTA pop in. Set on the brand's darkest colour and fades back to it to loop.",
  type: 'video',
  size: { width: 1080, height: 1080 },
  video: { fps: 30, duration: 9 },
  props: {
    brand: 'string?',
    label: 'string?',
    greeting: 'string?',
    headline: 'string?',
    products: { type: 'list', label: 'Products', optional: true, min: 3, max: 3, item: { name: 'string', price: 'string', image: 'string' } },
    cta: 'string?',
    note: 'string?',
  },
};

const W = 1080;
const FPS = 30;
const D = 9000;
const CW = 140;
const CH = 210;
const PAIR = 12;
const COLON = 60;
const CLOCK_W = 6 * CW + 3 * PAIR + 2 * COLON;
const T0 = 600;
const TICK = 550;
const MIDNIGHT = T0 + 5 * TICK;
const FLIP = 320;

function brightness(color) {
  const h = String(color || '').replace('#', '');
  if (!/^[0-9a-f]{3}([0-9a-f]{3})?$/i.test(h)) return 1;
  const f = h.length === 3 ? h.split('').map((x) => x + x).join('') : h;
  const [r, g, b] = [0, 2, 4].map((i) => parseInt(f.slice(i, i + 2), 16) / 255);
  return 0.299 * r + 0.587 * g + 0.114 * b;
}
const clamp = (x) => Math.max(0, Math.min(1, x));
const easeOut = (t) => 1 - Math.pow(1 - clamp(t), 3);
const easeInOut = (t) => {
  const x = clamp(t);
  return x < 0.5 ? 4 * x * x * x : 1 - Math.pow(-2 * x + 2, 3) / 2;
};
const easeBack = (t) => {
  const x = clamp(t);
  return 1 + 2.70158 * Math.pow(x - 1, 3) + 1.70158 * Math.pow(x - 1, 2);
};
const pad = (n) => String(n).padStart(2, '0');
// The clock's six digits, `ticks` seconds after 23:59:55
const digits = (ticks) => {
  const s = (86395 + Math.max(0, ticks)) % 86400;
  return (pad(Math.floor(s / 3600)) + pad(Math.floor(s / 60) % 60) + pad(s % 60)).split('');
};
// x of each card inside the clock
const CARD_X = [0, 1, 2, 3, 4, 5].map((i) => i * CW + Math.ceil(i / 2) * PAIR + Math.floor(i / 2) * (COLON - PAIR));

export default function NewYearSaleCountdown({
  tw,
  fit,
  image,
  config,
  frame,
  brand = 'Trail & Co.',
  label = 'Last seconds of 2026',
  greeting = 'Hello, 2027',
  headline = '25% off sitewide through January 4',
  products = [
    { name: 'Overnight Duffel', price: '$112', image: 'duffel.jpg' },
    { name: 'Daily Sling Bag', price: '$54', image: 'sling-bag.jpg' },
    { name: 'Clear Touch Pad', price: '$89', image: 'trackpad.jpg' },
  ],
  cta = 'Start the year saving',
  note = 'Use code HELLO27 at checkout',
}) {
  const c = config.colors;
  const fs = (text, width, max, min, className, lines = 1) => fit(text, { width, lines, max, min, className }).fontSize;
  // Midnight: the darker of background/foreground is the sky
  const darkBg = brightness(c.background) < brightness(c.foreground);
  const bg = darkBg ? 'background' : 'foreground';
  const ink = darkBg ? 'foreground' : 'background';
  const hl = Math.abs(brightness(c.primary) - brightness(c[bg])) > 0.25 ? 'primary' : ink;
  const hlFg = hl === 'primary' ? 'primary-foreground' : bg;
  const ms = (frame / FPS) * 1000;
  const out = 1 - clamp((ms - (D - 600)) / 533);

  const ticks = ms < T0 ? 0 : Math.min(5, Math.floor((ms - T0) / TICK));
  const tickAt = T0 + ticks * TICK;
  const cur = digits(ticks);
  const prev = digits(ticks - 1);
  const flipP = ticks > 0 ? clamp((ms - tickAt) / FLIP) : 1;

  // Clock: appears, pops at midnight, then shrinks into the top-right corner
  const appear = easeOut(ms / 500);
  const pop = ms > MIDNIGHT ? Math.sin(clamp((ms - MIDNIGHT - 250) / 350) * Math.PI) * 0.07 : 0;
  const dock = easeInOut((ms - MIDNIGHT - 650) / 700);
  const S1 = 0.36;
  const cx0 = (W - CLOCK_W) / 2;
  const cy0 = 450;
  const cx1 = W - 60 - CLOCK_W * S1;
  const cy1 = 58;
  const clockX = cx0 + (cx1 - cx0) * dock;
  const clockY = cy0 + (cy1 - cy0) * dock;
  const clockS = (1 + pop) * (1 + (S1 - 1) * dock);
  const digitSize = 168;

  const Half = ({ ch, bottom, shade = 0 }) => (
    <div style={{ ...tw('flex absolute overflow-hidden bg-card'), left: 0, top: bottom ? CH / 2 : 0, width: CW, height: CH / 2 }}>
      <div style={{ ...tw('flex absolute items-center justify-center'), left: 0, top: bottom ? -CH / 2 : 0, width: CW, height: CH }}>
        <span style={{ ...tw('font-bold text-card-foreground tracking-tighter'), fontSize: digitSize, lineHeight: 1 }}>{ch}</span>
      </div>
      {shade > 0 && <div style={{ display: 'flex', position: 'absolute', left: 0, top: 0, width: CW, height: CH / 2, backgroundColor: `rgba(0,0,0,${shade})` }} />}
    </div>
  );

  const Card = ({ i }) => {
    const changing = ticks > 0 && cur[i] !== prev[i] && flipP < 1;
    const a = prev[i];
    const b = cur[i];
    return (
      <div style={{ ...tw('flex absolute rounded-2xl overflow-hidden'), left: CARD_X[i], top: 0, width: CW, height: CH, boxShadow: '0 16px 30px rgba(0,0,0,0.35)' }}>
        <Half ch={b} />
        <Half ch={changing ? a : b} bottom shade={changing && flipP < 0.5 ? 0.25 * (1 - flipP * 2) : 0} />
        {changing && flipP < 0.5 && (
          <div style={{ display: 'flex', position: 'absolute', left: 0, top: 0, width: CW, height: CH / 2, transformOrigin: '50% 100%', transform: `scaleY(${1 - flipP * 2})` }}>
            <Half ch={a} shade={flipP * 0.6} />
          </div>
        )}
        {changing && flipP >= 0.5 && (
          <div style={{ display: 'flex', position: 'absolute', left: 0, top: CH / 2, width: CW, height: CH / 2, transformOrigin: '50% 0%', transform: `scaleY(${(flipP - 0.5) * 2})` }}>
            <div style={{ display: 'flex', position: 'absolute', left: 0, top: -CH / 2, width: CW, height: CH }}>
              <Half ch={b} bottom shade={(1 - flipP) * 0.5} />
            </div>
          </div>
        )}
        {/* The split line */}
        <div style={{ ...tw(`flex absolute bg-${bg}`), left: 0, top: CH / 2 - 2, width: CW, height: 4, opacity: 0.8 }} />
      </div>
    );
  };

  // Fireworks: a rocket climbs, then a ring of streaks bursts and falls
  const BURSTS = [
    { t: MIDNIGHT - 250, x: 210, y: 250, col: hl, r: 230 },
    { t: MIDNIGHT + 50, x: 860, y: 230, col: 'accent', r: 260 },
    { t: MIDNIGHT + 350, x: 540, y: 170, col: ink, r: 200 },
    { t: MIDNIGHT + 800, x: 140, y: 560, col: 'accent', r: 180 },
    { t: MIDNIGHT + 1100, x: 940, y: 600, col: hl, r: 190 },
  ];
  const fw = [];
  BURSTS.forEach((b, k) => {
    const climb = (ms - (b.t - 400)) / 400;
    if (climb > 0 && climb < 1) {
      const y = 1080 - (1080 - b.y) * easeOut(climb);
      fw.push(<line key={`r${k}`} x1={b.x} y1={y} x2={b.x} y2={y + 70} stroke={c[b.col]} strokeWidth="4" strokeLinecap="round" opacity={0.8} />);
    }
    const a = (ms - b.t) / 1400;
    if (a <= 0 || a >= 1) return;
    if (a < 0.12) fw.push(<circle key={`f${k}`} cx={b.x} cy={b.y} r={40 * (1 - a / 0.12) + 10} fill={c[b.col]} opacity={0.5} />);
    const N = 22;
    for (let j = 0; j < N; j++) {
      const ang = (j / N) * Math.PI * 2 + k;
      const rr = b.r * (j % 2 ? 0.75 : 1);
      const at = (q) => [b.x + Math.cos(ang) * rr * easeOut(q), b.y + Math.sin(ang) * rr * easeOut(q) + 140 * q * q];
      const [x2, y2] = at(a);
      const [x1, y1] = at(Math.max(0, a - 0.1));
      fw.push(<line key={`${k}-${j}`} x1={x1} y1={y1} x2={x2} y2={y2} stroke={c[b.col]} strokeWidth={5 * (1 - a) + 1.5} strokeLinecap="round" opacity={1 - a * a} />);
    }
  });

  const after = (d) => ms - (MIDNIGHT + d);
  const greetIn = easeBack(after(900) / 600);
  const greetSize = fs(greeting, 960, 120, 56, 'font-bold tracking-tighter');
  const words = greeting.split(' ');
  const PW = 290;
  const PH = 300;
  const PGAP = (960 - 3 * PW) / 2;

  return (
    <div style={tw(`flex w-full h-full relative overflow-hidden bg-${bg}`)}>
      <div style={{ display: 'flex', position: 'absolute', left: 0, top: 0, width: W, height: 1080, opacity: out }}>
        <svg width={W} height={1080} viewBox={`0 0 ${W} 1080`} style={{ position: 'absolute', left: 0, top: 0 }}>
          {fw}
        </svg>

        <span style={{ ...tw(`absolute font-bold tracking-tight text-${ink}`), left: 60, top: 64, fontSize: fs(brand, 500, 30, 18, 'font-bold tracking-tight'), opacity: appear }}>{brand}</span>
        <div style={{ ...tw('flex absolute justify-center'), left: 60, top: 360, width: 960, opacity: appear * (1 - easeOut((ms - MIDNIGHT) / 300)) }}>
          <span style={{ ...tw(`font-bold text-${ink}`), fontSize: fs(label, 900, 44, 24, 'font-bold'), opacity: 0.7 }}>{label}</span>
        </div>

        {/* The clock */}
        <div style={{ display: 'flex', position: 'absolute', left: clockX, top: clockY, width: CLOCK_W, height: CH, opacity: appear, transformOrigin: '0px 0px', transform: `scale(${clockS})` }}>
          {[0, 1, 2, 3, 4, 5].map((i) => (
            <Card key={i} i={i} />
          ))}
          {[0, 1].map((k) => (
            <div key={k} style={{ ...tw('flex flex-col absolute gap-7'), left: CARD_X[2 * k + 1] + CW + (COLON - 18) / 2, top: CH / 2 - 28 }}>
              <div style={{ ...tw(`flex rounded-full bg-${ink}`), width: 18, height: 18 }} />
              <div style={{ ...tw(`flex rounded-full bg-${ink}`), width: 18, height: 18 }} />
            </div>
          ))}
        </div>

        {/* Happy New Year */}
        <div style={{ ...tw('flex absolute justify-center'), left: 60, top: 170, width: 960, columnGap: greetSize * 0.25 }}>
          {words.map((w, i) => {
            const t = easeBack((after(900) - i * 110) / 600);
            return (
              <span key={i} style={{ ...tw(`font-bold tracking-tighter text-${ink}`), fontSize: greetSize, lineHeight: 1, opacity: clamp(t * 2), transform: `translateY(${(1 - t) * 60}px) scale(${0.6 + 0.4 * t})` }}>{w}</span>
            );
          })}
        </div>
        <div style={{ ...tw('flex absolute justify-center'), left: 60, top: 310, width: 960, opacity: easeOut(after(1350) / 500), transform: `translateY(${(1 - easeOut(after(1350) / 500)) * 20}px)` }}>
          <span style={{ ...tw(`font-bold tracking-tight text-${hl}`), fontSize: fs(headline, 960, 48, 26, 'font-bold tracking-tight') }}>{headline}</span>
        </div>

        {/* Products */}
        {products.slice(0, 3).map((p, i) => {
          const t = easeBack((after(1600) - i * 130) / 600);
          return (
            <div key={i} style={{ ...tw('flex flex-col absolute items-center'), left: 60 + i * (PW + PGAP), top: 420, width: PW, opacity: clamp(t * 2), transform: `translateY(${(1 - t) * 120}px) rotate(${(1 - t) * (i - 1) * 8}deg)` }}>
              <div style={{ ...tw('flex rounded-3xl overflow-hidden bg-card'), width: PW, height: PH, boxShadow: '0 20px 40px rgba(0,0,0,0.35)' }}>
                <img src={image(p.image)} style={{ width: PW, height: PH, objectFit: 'cover' }} />
              </div>
              <span style={{ ...tw(`font-bold text-${ink} mt-4`), fontSize: fs(p.name, PW, 30, 18, 'font-bold') }}>{p.name}</span>
              <span style={{ ...tw(`font-bold text-${hl}`), fontSize: 32 }}>{p.price}</span>
            </div>
          );
        })}

        {/* CTA */}
        <div style={{ ...tw('flex absolute items-center justify-between'), left: 60, top: 930, width: 960, opacity: clamp(easeBack(after(2200) / 600)) }}>
          <div style={{ ...tw(`flex items-center gap-3 px-10 py-5 rounded-full bg-${hl}`), transform: `scale(${0.85 + 0.15 * easeBack(after(2200) / 600)})` }}>
            <span style={{ ...tw(`font-bold text-${hlFg}`), fontSize: fs(cta, 460, 32, 20, 'font-bold') }}>{cta}</span>
            <svg width="26" height="26" viewBox="0 0 24 24">
              <path d="M5 12 H18 M13 6 L19 12 L13 18" stroke={c[hlFg]} strokeWidth="2.8" fill="none" strokeLinecap="round" strokeLinejoin="round" />
            </svg>
          </div>
          <span style={{ ...tw(`text-${ink} text-right`), fontSize: fs(note, 380, 26, 16, ''), opacity: 0.7 }}>{note}</span>
        </div>
      </div>
    </div>
  );
}
