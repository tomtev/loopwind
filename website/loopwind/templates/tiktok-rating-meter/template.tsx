export const meta = {
  name: 'tiktok-rating-meter',
  description: 'A 9:16 social-proof ad: a big rating counts up while five stars fill like a gauge and the review total ticks up, the score punches and sparks as it lands, then customer quotes pop in around the product and the name, price and button rise.',
  type: 'video',
  size: { width: 1080, height: 1920 },
  video: { fps: 30, duration: 6.5 },
  props: {
    brand: 'string?',
    rating: { type: 'number', optional: true },
    reviews: { type: 'number', optional: true },
    reviewsLabel: 'string?',
    quotes: 'string[]?',
    name: 'string?',
    price: 'string?',
    cta: 'string?',
    photo: 'string?',
  },
};

const FRAMES = 195;
const X = 72;
const SAFE_W = 848;
const CX = X + SAFE_W / 2;
const COUNT = 44; // frames for the count-up
const STAR = 92;
const STAR_GAP = 14;
const STAR_PATH = 'M12 1.8 L15.1 8.3 L22.2 9.2 L17 14.1 L18.3 21.2 L12 17.8 L5.7 21.2 L7 14.1 L1.8 9.2 L8.9 8.3 Z';
const BUBBLES = [
  { x: X, y: 820, r: -4, from: -1 },
  { x: 500, y: 1010, r: 3, from: 1 },
  { x: X + 30, y: 1180, r: -2, from: -1 },
];

function brightness(color) {
  const h = String(color || '').replace('#', '');
  if (!/^[0-9a-f]{6}/i.test(h)) return 1;
  const [r, g, b] = [0, 2, 4].map((i) => parseInt(h.slice(i, i + 2), 16) / 255);
  return 0.299 * r + 0.587 * g + 0.114 * b;
}
const clamp = (x) => Math.max(0, Math.min(1, x));
const easeOut = (t) => 1 - Math.pow(1 - clamp(t), 3);
const easeIn = (t) => Math.pow(clamp(t), 2.4);
const spring = (t) => {
  t = Math.max(0, t);
  return 1 - Math.exp(-t * 6) * Math.cos(t * 10);
};

export default function TiktokRatingMeter({
  tw,
  fit,
  image,
  config,
  frame,
  brand = 'Echo Booth',
  rating = 4.9,
  reviews = 11960,
  reviewsLabel = '5-star ratings',
  quotes = ['Studio sound at my desk.', 'My show finally sounds polished.', 'Plug it in and press record.'],
  name = 'Echo USB Mic',
  price = '$119',
  cta = 'Hear the difference',
  photo = 'microphone.jpg',
}) {
  const c = config.colors;
  const f = frame % FRAMES;
  const hl = Math.abs(brightness(c.primary) - brightness(c.background)) > 0.25 ? 'primary' : 'foreground';
  const hlFg = hl === 'primary' ? 'primary-foreground' : 'background';
  const src = image(photo);
  const max = 5;
  const r = Math.max(0, Math.min(max, Number(rating) || 0));

  const C0 = 6;
  const ct = easeOut((f - C0) / COUNT);
  const value = r * ct;
  const count = Math.round((Number(reviews) || 0) * ct);
  const LAND = C0 + COUNT;
  const lk = f - LAND;
  const punch = lk >= 0 ? 1 + 0.16 * Math.exp(-lk / 4) * Math.cos(lk * 0.8) : 1;
  const spark = clamp(lk / 14);
  const photoIn = spring((f - 30) / 26);
  const rise = (d) => easeOut((f - 120 - d) / 12);
  const out = easeIn((f - (FRAMES - 14)) / 14);
  const starsW = max * STAR + (max - 1) * STAR_GAP;
  // Fill width: each whole star plus the gaps before it
  const fillW = Math.floor(value) * (STAR + STAR_GAP) + (value % 1) * STAR;

  const Stars = ({ color }) => (
    <div style={{ ...tw('flex'), gap: STAR_GAP }}>
      {Array.from({ length: max }, (_, k) => (
        <svg key={k} width={STAR} height={STAR} viewBox="0 0 24 24" style={{ flexShrink: 0 }}>
          <path d={STAR_PATH} fill={color} strokeLinejoin="round" />
        </svg>
      ))}
    </div>
  );

  return (
    <div style={tw('flex w-full h-full bg-background relative overflow-hidden')}>
      <div style={{ ...tw('flex absolute w-full h-full'), opacity: 1 - out }}>
        <span style={{ ...tw('absolute font-bold tracking-tight text-foreground'), left: X, top: 230, ...fit(brand, { width: 500, lines: 1, max: 36, min: 22, className: 'font-bold tracking-tight' }) }}>{brand}</span>

        {/* The rating */}
        <div style={{ ...tw('flex items-end absolute'), left: X, top: 270, opacity: easeOut(f / 8), transform: `scale(${punch})`, transformOrigin: '0% 100%' }}>
          <span style={{ ...tw(`font-bold tracking-tighter leading-none text-${hl}`), fontSize: 230 }}>{value.toFixed(1)}</span>
          <span style={{ ...tw('font-bold tracking-tighter leading-none text-muted-foreground'), fontSize: 80, marginBottom: 22, marginLeft: 14 }}>{`/${max}`}</span>
        </div>

        {/* Star meter */}
        <div style={{ ...tw('flex absolute'), left: X, top: 530, width: starsW, height: STAR }}>
          <div style={tw('flex absolute left-0 top-0')}>
            <Stars color={c.muted} />
          </div>
          <div style={{ ...tw('flex absolute left-0 top-0 overflow-hidden'), width: fillW, height: STAR }}>
            <Stars color={c[hl]} />
          </div>
          {/* Sparks when the count lands */}
          {spark > 0 && spark < 1 && (
            <svg width={starsW + 200} height={STAR + 200} style={{ position: 'absolute', left: -100, top: -100 }}>
              {Array.from({ length: 14 }, (_, k) => {
                const a = (k / 14) * Math.PI * 2;
                const cx = 100 + fillW - STAR / 2;
                const cy = 100 + STAR / 2;
                const r0 = 50 + spark * 60;
                const r1 = r0 + 26 * (1 - spark);
                return <line key={k} x1={cx + Math.cos(a) * r0} y1={cy + Math.sin(a) * r0} x2={cx + Math.cos(a) * r1} y2={cy + Math.sin(a) * r1} stroke={c[hl]} strokeWidth="7" strokeLinecap="round" opacity={1 - spark} />;
              })}
            </svg>
          )}
        </div>
        <div style={{ ...tw('flex absolute'), left: X, top: 650, width: SAFE_W, opacity: easeOut((f - C0) / 10) }}>
          <span style={fit(`${count.toLocaleString('en-US')} ${reviewsLabel}`, { width: SAFE_W, lines: 1, max: 40, min: 22, className: 'font-bold text-muted-foreground' })}>{`${count.toLocaleString('en-US')} ${reviewsLabel}`}</span>
        </div>

        {/* Product */}
        <div
          style={{
            ...tw('flex absolute rounded-[56px] overflow-hidden'),
            left: CX - 250,
            top: 760,
            width: 560,
            height: 590,
            opacity: clamp((f - 30) / 4),
            transform: `scale(${0.5 + 0.5 * photoIn}) rotate(${(1 - Math.min(1, photoIn)) * 8}deg)`,
            boxShadow: '0 40px 80px rgba(0,0,0,0.16)',
          }}
        >
          <img src={src} style={{ width: 560, height: 700, objectFit: 'cover', marginTop: -55 }} />
        </div>

        {/* Quotes */}
        {quotes.slice(0, 3).map((q, k) => {
          const b = BUBBLES[k];
          const t = spring((f - 64 - k * 14) / 20);
          if (f < 64 + k * 14) return null;
          return (
            <div
              key={k}
              style={{
                ...tw('flex flex-col absolute rounded-[32px] bg-card px-8 py-6'),
                left: b.x,
                top: b.y,
                width: 420,
                transform: `translateX(${(1 - Math.min(1, t)) * b.from * 300}px) scale(${0.6 + 0.4 * t}) rotate(${b.r}deg)`,
                opacity: clamp((f - 64 - k * 14) / 4),
                boxShadow: '0 20px 44px rgba(0,0,0,0.14)',
              }}
            >
              <div style={tw('flex gap-1 mb-2')}>
                {Array.from({ length: 5 }, (_, s) => (
                  <svg key={s} width="26" height="26" viewBox="0 0 24 24">
                    <path d={STAR_PATH} fill={c[Math.abs(brightness(c.primary) - brightness(c.card)) > 0.25 ? 'primary' : 'card-foreground']} />
                  </svg>
                ))}
              </div>
              <span style={fit(q, { width: 356, lines: 2, max: 34, min: 20, className: 'font-bold leading-tight text-card-foreground' })}>{q}</span>
            </div>
          );
        })}

        {/* Name, price, CTA */}
        <div style={{ ...tw('flex flex-col absolute'), left: X, top: 1390, width: SAFE_W, opacity: rise(0), transform: `translateY(${(1 - rise(0)) * 40}px)` }}>
          <span style={fit(name, { width: SAFE_W, lines: 1, max: 52, min: 28, className: 'font-bold tracking-tight text-foreground' })}>{name}</span>
        </div>
        <div style={{ ...tw('flex items-center justify-between absolute'), left: X, top: 1460, width: SAFE_W, opacity: rise(5), transform: `translateY(${(1 - rise(5)) * 40}px)` }}>
          <span style={fit(price, { width: 260, lines: 1, max: 68, min: 36, className: 'font-bold tracking-tighter text-foreground' })}>{price}</span>
          <div style={tw(`flex items-center gap-3 px-10 py-5 rounded-full bg-${hl}`)}>
            <span style={fit(cta, { width: 380, lines: 1, max: 34, min: 20, className: `font-bold text-${hlFg}` })}>{cta}</span>
            <svg width="28" height="28" viewBox="0 0 24 24">
              <path d="M5 12 H18 M13 6 L19 12 L13 18" stroke={c[hlFg]} strokeWidth="2.6" fill="none" strokeLinecap="round" strokeLinejoin="round" />
            </svg>
          </div>
        </div>
      </div>
    </div>
  );
}
