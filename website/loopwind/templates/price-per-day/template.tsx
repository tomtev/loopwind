export const meta = {
  name: 'price-per-day',
  description: "A square price-per-day ad: the full price sits large next to the product, then a calendar strip speeds through the year and slows at the end while the price keeps dividing until it lands on the daily cost (\"$229\" → \"63¢ a day\"), followed by a line and a CTA.",
  type: 'video',
  size: { width: 1080, height: 1080 },
  video: { fps: 30, duration: 8 },
  props: {
    brand: 'string?',
    name: 'string?',
    total: 'number?',
    days: 'number?',
    currency: 'string?',
    cents: 'string?',
    once: 'string?',
    perDay: 'string?',
    line: 'string?',
    cta: 'string?',
    months: 'string[]?',
    photo: 'string?',
  },
};

const W = 1080;
const STRIP_Y = 600;
const TILE_W = 116;
const TILE_H = 140;
const STEP = 132;
const RUN = [1700, 5200];
const OUT = 7300;
const MONTH_DAYS = [31, 28, 31, 30, 31, 30, 31, 31, 30, 31, 30, 31];

function brightness(color) {
  const h = String(color || '').replace('#', '');
  if (!/^[0-9a-f]{6}/i.test(h)) return 1;
  const [r, g, b] = [0, 2, 4].map((i) => parseInt(h.slice(i, i + 2), 16) / 255);
  return 0.299 * r + 0.587 * g + 0.114 * b;
}
const clamp = (x) => Math.max(0, Math.min(1, x));
const easeOut = (t) => 1 - Math.pow(1 - clamp(t), 3);
const easeInOut = (t) => {
  const x = clamp(t);
  return x < 0.5 ? 4 * x * x * x : 1 - Math.pow(-2 * x + 2, 3) / 2;
};
const back = (t) => {
  const x = clamp(t);
  const c1 = 2;
  return 1 + (c1 + 1) * Math.pow(x - 1, 3) + c1 * Math.pow(x - 1, 2);
};
// Day of the year (1-based) → [month index, day of month]
const dateOf = (n) => {
  let d = ((n - 1) % 365) + 1;
  for (let m = 0; m < 12; m++) {
    if (d <= MONTH_DAYS[m]) return [m, d];
    d -= MONTH_DAYS[m];
  }
  return [11, 31];
};

export default function PricePerDay({
  tw,
  fit,
  image,
  config,
  frame,
  brand = 'Typeworks',
  name = 'Seafoam 75 Keyboard',
  total = 229,
  days = 365,
  currency = '$',
  cents = '¢',
  once = 'one time.',
  perDay = 'a day, for a whole year of use.',
  line = 'Cheaper than a daily coffee.',
  cta = 'Get yours',
  months = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'],
  photo = 'mint-keyboard.jpg',
}) {
  const c = config.colors;
  const ms = (frame / 30) * 1000;
  const hl = Math.abs(brightness(c.primary) - brightness(c.background)) > 0.25 ? 'primary' : 'foreground';
  const hlFg = hl === 'primary' ? 'primary-foreground' : 'background';
  const N = Math.max(2, Math.round(days));
  const out = 1 - easeOut((ms - OUT) / 600);
  const intro = easeOut((ms - 100) / 700);

  // The day counter grows geometrically, so the price falls at an even pace:
  // the first days divide it visibly (½, ⅓…), the rest of the year rushes past and brakes at the end
  const run = easeInOut((ms - RUN[0]) / (RUN[1] - RUN[0]));
  const dayF = Math.pow(N, run);
  const day = Math.max(1, Math.min(N, Math.floor(dayF + 1e-6)));
  const landed = ms >= RUN[1];
  const v = total / day;
  const fmt = (x) => (x < 1 ? `${Math.round(x * 100)}${cents}` : Number.isInteger(x) ? `${currency}${x}` : `${currency}${x.toFixed(2)}`);
  const shown = fmt(v);

  // One size for the big number, from its widest form
  const numSize = Math.min(
    fit(fmt(total), { width: 560, lines: 1, max: 230, min: 80, className: 'font-bold tracking-tighter' }).fontSize,
    fit(fmt(total / 2), { width: 560, lines: 1, max: 230, min: 80, className: 'font-bold tracking-tighter' }).fontSize,
    fit(fmt(total / N), { width: 560, lines: 1, max: 230, min: 80, className: 'font-bold tracking-tighter' }).fontSize
  );
  const pop = landed ? 1 + 0.12 * Math.sin(clamp((ms - RUN[1]) / 420) * Math.PI) : 1;
  const sub = landed ? perDay : ms >= RUN[0] ? `÷ ${day}` : once;
  const subSize = fit(perDay, { width: 560, lines: 1, max: 40, min: 22, className: 'font-bold' }).fontSize;

  // Strip: today's tile sits at the centre
  const offset = W / 2 - TILE_W / 2 - (dayF - 1) * STEP;
  const first = Math.max(1, Math.floor(dayF) - 5);
  const last = Math.ceil(dayF) + 5;
  const strip = easeOut((ms - 700) / 700);
  const speed = ms > RUN[0] && ms < RUN[1] ? Math.abs(Math.pow(N, easeInOut((ms + 33 - RUN[0]) / (RUN[1] - RUN[0]))) - dayF) : 0;
  const blur = Math.min(6, speed / 3);

  const end = easeOut((ms - RUN[1] - 300) / 600);

  return (
    <div style={tw('flex w-full h-full bg-background relative overflow-hidden')}>
      <div style={{ display: 'flex', position: 'absolute', left: 0, top: 0, width: W, height: W, opacity: out }}>
        {/* Name and the big number */}
        <div style={{ ...tw('flex flex-col absolute'), left: 70, top: 90, width: 560, opacity: intro, transform: `translateY(${(1 - intro) * 20}px)` }}>
          <span style={fit(brand, { width: 520, lines: 1, max: 28, min: 18, className: 'font-bold tracking-tight text-muted-foreground' })}>{brand}</span>
          <span style={fit(name, { width: 540, lines: 1, max: 44, min: 24, className: 'font-bold tracking-tight text-foreground mt-1' })}>{name}</span>
        </div>
        <div style={{ ...tw('flex flex-col absolute'), left: 64, top: 250, width: 580, opacity: intro }}>
          <span
            style={{
              ...tw(`font-bold tracking-tighter ${landed ? `text-${hl}` : 'text-foreground'}`),
              fontSize: numSize,
              lineHeight: 1,
              whiteSpace: 'nowrap',
              transform: `scale(${pop})`,
              transformOrigin: 'left center',
            }}
          >
            {shown}
          </span>
          <span style={{ ...tw('font-bold text-muted-foreground mt-3'), fontSize: subSize, whiteSpace: 'nowrap' }}>{sub}</span>
        </div>

        {/* Product */}
        <div
          style={{
            ...tw('flex absolute rounded-[40px] overflow-hidden'),
            left: 660,
            top: 80,
            width: 360,
            height: 450,
            opacity: intro,
            transform: `translateY(${(1 - intro) * 40}px) rotate(${(1 - intro) * 4}deg)`,
            boxShadow: '0 30px 60px rgba(0,0,0,0.14)',
          }}
        >
          <img src={image(photo)} style={{ width: 360, height: 450, objectFit: 'cover' }} />
        </div>

        {/* Calendar strip */}
        <div style={{ display: 'flex', position: 'absolute', left: 0, top: STRIP_Y, width: W, height: TILE_H, opacity: strip, transform: `translateY(${(1 - strip) * 40}px)` }}>
          {Array.from({ length: last - first + 1 }, (_, k) => {
            const n = first + k;
            const [m, d] = dateOf(n);
            const isNow = n === day;
            const past = n < day;
            const x = offset + (n - 1) * STEP;
            const dist = Math.abs(x + TILE_W / 2 - W / 2) / (W / 2);
            const bg = isNow ? `bg-${hl}` : past ? 'bg-foreground' : 'bg-card';
            const fg = isNow ? `text-${hlFg}` : past ? 'text-background' : 'text-card-foreground';
            const lift = isNow && landed ? back((ms - RUN[1]) / 500) * 18 : 0;
            return (
              <div
                key={n}
                style={{
                  ...tw(`flex flex-col items-center justify-center absolute rounded-3xl ${bg}`),
                  left: x,
                  top: -lift,
                  width: TILE_W,
                  height: TILE_H,
                  opacity: Math.max(0, 1 - dist * 0.75) * (past ? 0.85 : 1),
                  filter: blur > 0.5 ? `blur(${blur}px)` : 'none',
                  boxShadow: isNow ? '0 18px 36px rgba(0,0,0,0.18)' : 'none',
                }}
              >
                <span style={{ ...tw(`font-bold ${fg}`), fontSize: 22, opacity: 0.7 }}>{months[m] ?? ''}</span>
                <span style={{ ...tw(`font-bold tracking-tighter ${fg}`), fontSize: 56, lineHeight: 1 }}>{d}</span>
              </div>
            );
          })}
        </div>

        {/* Line and CTA */}
        <div style={{ ...tw('flex items-center justify-between absolute'), left: 70, top: 850, width: 940, opacity: end, transform: `translateY(${(1 - end) * 24}px)` }}>
          <span style={fit(line, { width: 560, lines: 2, max: 44, min: 24, className: 'font-bold tracking-tight text-foreground leading-tight' })}>{line}</span>
          <div style={tw(`flex items-center gap-3 px-10 py-5 rounded-full bg-${hl}`)}>
            <span style={fit(cta, { width: 260, lines: 1, max: 30, min: 20, className: `font-bold text-${hlFg}` })}>{cta}</span>
            <svg width="26" height="26" viewBox="0 0 24 24">
              <path d="M5 12 H18 M13 6 L19 12 L13 18" stroke={c[hlFg]} strokeWidth="2.6" fill="none" strokeLinecap="round" strokeLinejoin="round" />
            </svg>
          </div>
        </div>
      </div>
    </div>
  );
}
