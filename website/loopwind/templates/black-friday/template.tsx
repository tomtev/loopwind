export const meta = {
  name: 'black-friday',
  description: 'A bold BLACK FRIDAY wordmark rises in and shrinks into a header, spend tiers deal in and the 40% tier morphs up big, sale products scroll past, and the wordmark morphs into a headline over a ticking countdown, promo code and CTA',
  type: 'video',
  size: { width: 1200, height: 630 },
  // 2000 + 2300 + 1900 + 2400 + 2900 - 4 x 600 (transition overlaps) = 9100ms
  video: { fps: 30, duration: 9.1 },
  props: {
    brand: 'string?',
    title: 'string[]?',
    dates: 'string?',
    tiers: { type: 'list', label: 'Tiers', optional: true, min: 1, max: 6, item: { spend: { type: 'number' }, off: { type: 'number' } } },
    highlight: 'number?',
    products: { type: 'list', label: 'Products', optional: true, min: 1, max: 8, item: { name: 'string', price: { type: 'number' }, oldPrice: { type: 'number' }, color: { type: 'color' }, kind: 'string' } },
    endsIn: 'string?',
    code: 'string?',
    cta: 'string?',
    url: 'string?',
    accent: 'string?',
  },
};

const W = 1200;
const H = 630;
const PAD = 64;
const T = 600;
const INK = '#0a0a0a';
const CARD = '#151515';
const LINE = '#262626';
const DIM = '#8a8a8a';

function hex(c) {
  const h = c.replace('#', '');
  const f = h.length === 3 ? h.split('').map((x) => x + x).join('') : h;
  return [0, 2, 4].map((i) => parseInt(f.slice(i, i + 2), 16));
}
function mix(a, b, t) {
  const A = hex(a);
  const B = hex(b);
  return '#' + A.map((v, i) => Math.round(v + (B[i] - v) * t).toString(16).padStart(2, '0')).join('');
}
const money = (n) => `$${Number(n).toFixed(2)}`;
const clamp01 = (x) => Math.max(0, Math.min(1, x));
const easeOutQuart = (x) => 1 - Math.pow(1 - clamp01(x), 4);
const easeInOut = (x) => (x < 0.5 ? 4 * x * x * x : 1 - Math.pow(-2 * x + 2, 3) / 2);

// ---------- product illustrations (240 x 240 viewBox; colour from props) ----------
function Product({ kind, color, accent, size = 200, id }) {
  const light = mix(color, '#ffffff', 0.4);
  const dark = mix(color, '#000000', 0.45);
  const g = `bf-${id}`;
  const defs = (
    <defs>
      <linearGradient id={g} x1="0" y1="0" x2="0.4" y2="1">
        <stop offset="0" stopColor={light} />
        <stop offset="0.6" stopColor={color} />
        <stop offset="1" stopColor={dark} />
      </linearGradient>
    </defs>
  );
  const shadow = <ellipse cx="120" cy="214" rx="78" ry="8" fill="#000000" opacity="0.55" />;
  if (kind === 'headphones') {
    return (
      <svg width={size} height={size} viewBox="0 0 240 240">
        {defs}
        {shadow}
        <path d="M54 136 C54 64 186 64 186 136" stroke={dark} strokeWidth="16" fill="none" strokeLinecap="round" />
        <path d="M54 136 C54 70 186 70 186 136" stroke={light} strokeWidth="4" fill="none" strokeLinecap="round" opacity="0.5" />
        <rect x="34" y="118" width="46" height="84" rx="20" fill={`url(#${g})`} />
        <rect x="160" y="118" width="46" height="84" rx="20" fill={`url(#${g})`} />
        <rect x="70" y="128" width="16" height="64" rx="8" fill={dark} />
        <rect x="154" y="128" width="16" height="64" rx="8" fill={dark} />
        <rect x="42" y="128" width="7" height="56" rx="3.5" fill="#ffffff" opacity="0.3" />
        <rect x="168" y="128" width="7" height="56" rx="3.5" fill="#ffffff" opacity="0.3" />
        <circle cx="183" cy="190" r="3" fill={accent} />
      </svg>
    );
  }
  if (kind === 'watch') {
    return (
      <svg width={size} height={size} viewBox="0 0 240 240">
        {defs}
        {shadow}
        <rect x="92" y="18" width="56" height="72" rx="10" fill={dark} />
        <rect x="92" y="150" width="56" height="62" rx="10" fill={dark} />
        <rect x="74" y="66" width="92" height="108" rx="30" fill={`url(#${g})`} />
        <rect x="84" y="76" width="72" height="88" rx="22" fill="#0b0b0b" />
        <rect x="166" y="104" width="8" height="22" rx="4" fill={light} />
        <path d="M120 120 L120 96" stroke="#ffffff" strokeWidth="5" strokeLinecap="round" />
        <path d="M120 120 L138 130" stroke={accent} strokeWidth="4" strokeLinecap="round" />
        <circle cx="120" cy="120" r="5" fill="#ffffff" />
        <rect x="80" y="74" width="6" height="40" rx="3" fill="#ffffff" opacity="0.25" />
      </svg>
    );
  }
  if (kind === 'sunglasses') {
    return (
      <svg width={size} height={size} viewBox="0 0 240 240">
        {defs}
        {shadow}
        <path d="M30 98 L18 92" stroke={dark} strokeWidth="8" strokeLinecap="round" />
        <path d="M210 98 L222 92" stroke={dark} strokeWidth="8" strokeLinecap="round" />
        <path d="M28 96 H212 V108 H28 Z" fill={`url(#${g})`} />
        <path d="M32 104 H110 C110 142 98 162 72 162 C44 162 32 140 32 104 Z" fill={`url(#${g})`} />
        <path d="M130 104 H208 C208 140 196 162 168 162 C142 162 130 142 130 104 Z" fill={`url(#${g})`} />
        <path d="M40 110 H102 C102 138 94 152 72 152 C50 152 40 136 40 110 Z" fill="#101010" />
        <path d="M138 110 H200 C200 136 190 152 168 152 C146 152 138 138 138 110 Z" fill="#101010" />
        <path d="M48 116 L66 116 L52 140 Z" fill="#ffffff" opacity="0.18" />
        <path d="M146 116 L164 116 L150 140 Z" fill="#ffffff" opacity="0.18" />
      </svg>
    );
  }
  // sneaker
  return (
    <svg width={size} height={size} viewBox="0 0 240 240">
      {defs}
      {shadow}
      <path d="M26 176 C26 150 38 116 62 106 L104 100 C122 98 132 80 150 82 C170 86 196 128 212 146 C222 158 222 170 216 178 Z" fill={`url(#${g})`} />
      <path d="M150 82 C162 84 170 96 176 106 L140 116 C134 104 138 90 150 82 Z" fill={dark} opacity="0.55" />
      <path d="M80 146 C110 128 150 140 182 150" stroke={accent} strokeWidth="9" fill="none" strokeLinecap="round" />
      <path d="M104 104 L112 120 M118 100 L126 116 M132 96 L140 112" stroke="#ffffff" strokeWidth="4" strokeLinecap="round" opacity="0.8" />
      <rect x="22" y="172" width="200" height="22" rx="11" fill="#f5f5f5" />
      <rect x="22" y="186" width="200" height="8" rx="4" fill="#bdbdbd" />
      <path d="M40 132 C46 118 56 110 70 108" stroke="#ffffff" strokeWidth="5" fill="none" strokeLinecap="round" opacity="0.35" />
    </svg>
  );
}

// The BLACK FRIDAY wordmark: two stacked words, drawn at any font size
function Wordmark({ title, size, accent, revealMs }) {
  return (
    <div style={{ display: 'flex', flexDirection: 'column' }}>
      {title.map((word, i) => (
        <div key={i} style={{ display: 'flex', overflow: 'hidden', height: size * 0.92 }}>
          <span
            style={{
              // Masked rise: each word slides up out of its own clip box
              ...(revealMs !== undefined
                ? { transform: `translateY(${(1 - easeOutQuart((revealMs - 120 - i * 160) / 750)) * size}px)` }
                : {}),
              fontSize: size,
              fontWeight: 700,
              color: i === 1 ? accent : '#ffffff',
              letterSpacing: -size * 0.055,
              lineHeight: 0.92,
            }}
          >
            {word}
          </span>
        </div>
      ))}
    </div>
  );
}

// Small header lockup (wordmark + dates); `name` lets one scene hand it to the next under another morph name
function Header({ tw, title, accent, dates, inner }) {
  return (
    <div style={{ display: 'flex', position: 'absolute', left: PAD, top: 40, alignItems: 'center', gap: 20 }}>
      <div style={tw('flex morph-[wm]')}>
        <div style={tw(`flex ${inner ? `morph-[${inner}]` : ''}`)}>
          <Wordmark title={title} size={30} accent={accent} />
        </div>
      </div>
      <div style={{ display: 'flex', width: 1, height: 44, backgroundColor: LINE }} />
      <span style={{ fontSize: 16, fontWeight: 700, color: DIM, letterSpacing: 2.5 }}>{dates.toUpperCase()}</span>
    </div>
  );
}

// A spend tier, designed at 634 x 480 and drawn at any scale k
function Tier({ tw, tier, index, k = 1, hot, accent, name }) {
  const px = (n) => n * k;
  const fg = hot ? INK : '#ffffff';
  if (k < 0.3) {
    // Sticker size: just the number
    return (
      <div
        style={{
          ...tw(`flex flex-col items-center justify-center ${name ? `morph-[${name}]` : ''}`),
          width: px(634),
          height: px(480),
          borderRadius: px(90),
          backgroundColor: accent,
        }}
      >
        <span style={{ fontSize: px(250), fontWeight: 700, color: INK, letterSpacing: px(-14), lineHeight: 0.9 }}>{`${tier.off}%`}</span>
        <span style={{ fontSize: px(84), fontWeight: 700, color: INK, letterSpacing: px(4), lineHeight: 1 }}>OFF</span>
      </div>
    );
  }
  return (
    <div
      style={{
        ...tw(`flex flex-col justify-between ${name ? `morph-[${name}]` : ''}`),
        width: px(634),
        height: px(480),
        padding: px(44),
        borderRadius: px(36),
        backgroundColor: hot ? accent : CARD,
        border: `${Math.max(1, px(2))}px solid ${hot ? accent : LINE}`,
      }}
    >
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
        <span style={{ fontSize: px(30), fontWeight: 700, color: hot ? INK : DIM, letterSpacing: px(4) }}>{`TIER 0${index + 1}`}</span>
        {hot ? (
          <div style={{ display: 'flex', padding: `${px(8)}px ${px(18)}px`, borderRadius: px(40), backgroundColor: INK }}>
            <span style={{ fontSize: px(24), fontWeight: 700, color: accent, letterSpacing: px(2) }}>BEST VALUE</span>
          </div>
        ) : null}
      </div>
      <div style={{ display: 'flex', alignItems: 'flex-end', gap: px(14) }}>
        <span style={{ fontSize: px(220), fontWeight: 700, color: fg, letterSpacing: px(-14), lineHeight: 0.8 }}>{`${tier.off}%`}</span>
        <span style={{ fontSize: px(64), fontWeight: 700, color: fg, letterSpacing: px(-2), lineHeight: 1, marginBottom: px(4) }}>OFF</span>
      </div>
      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', borderTop: `${Math.max(1, px(2))}px solid ${hot ? 'rgba(0,0,0,0.25)' : LINE}`, paddingTop: px(24) }}>
        <span style={{ fontSize: px(40), fontWeight: 700, color: fg, letterSpacing: px(-1) }}>{`Spend $${tier.spend}+`}</span>
        <svg width={px(40)} height={px(40)} viewBox="0 0 24 24" fill="none">
          <path d="M5 12h14M13 6l6 6-6 6" stroke={fg} strokeWidth="2.6" strokeLinecap="round" strokeLinejoin="round" />
        </svg>
      </div>
    </div>
  );
}

function ProductCard({ p, accent, i }) {
  const off = p.oldPrice ? Math.round((1 - p.price / p.oldPrice) * 100) : 0;
  return (
    <div
      style={{
        display: 'flex',
        flexDirection: 'column',
        width: 270,
        height: 372,
        borderRadius: 28,
        backgroundColor: CARD,
        border: `1px solid ${LINE}`,
        padding: 22,
        position: 'relative',
        flexShrink: 0,
      }}
    >
      <div style={{ display: 'flex', height: 220, alignItems: 'center', justifyContent: 'center', borderRadius: 18, backgroundImage: 'radial-gradient(circle at 50% 45%, #262626 0%, #151515 70%)' }}>
        <Product kind={p.kind} color={p.color} accent={accent} size={200} id={`m${i}`} />
      </div>
      <span style={{ fontSize: 22, fontWeight: 700, color: '#ffffff', letterSpacing: -0.5, marginTop: 18 }}>{p.name}</span>
      <div style={{ display: 'flex', alignItems: 'baseline', gap: 10, marginTop: 8 }}>
        <span style={{ fontSize: 30, fontWeight: 700, color: accent, letterSpacing: -1 }}>{money(p.price)}</span>
        {p.oldPrice ? (
          <div style={{ display: 'flex', position: 'relative', alignItems: 'center' }}>
            <span style={{ fontSize: 19, color: '#6b6b6b' }}>{money(p.oldPrice)}</span>
            <div style={{ display: 'flex', position: 'absolute', left: -2, right: -2, top: 12, height: 2, backgroundColor: '#6b6b6b' }} />
          </div>
        ) : null}
      </div>
      {off ? (
        <div style={{ display: 'flex', position: 'absolute', left: 34, top: 34, padding: '5px 11px', borderRadius: 8, backgroundColor: accent }}>
          <span style={{ fontSize: 16, fontWeight: 700, color: INK }}>{`-${off}%`}</span>
        </div>
      ) : null}
    </div>
  );
}

function pad2(n) {
  return String(Math.max(0, n)).padStart(2, '0');
}

const DEFAULT_TIERS = [
  { spend: 100, off: 20 },
  { spend: 200, off: 30 },
  { spend: 300, off: 40 },
];
const DEFAULT_PRODUCTS = [
  { name: 'Aero Runner', price: 89, oldPrice: 149, color: '#ededed', kind: 'sneaker' },
  { name: 'Studio Max ANC', price: 179, oldPrice: 299, color: '#c9c0ae', kind: 'headphones' },
  { name: 'Field Watch 40', price: 129, oldPrice: 219, color: '#a8b0b8', kind: 'watch' },
  { name: 'Nightfall Shades', price: 59, oldPrice: 99, color: '#d9b98c', kind: 'sunglasses' },
];

export default function BlackFriday({
  scenes,
  counter,
  brand = 'HALDEN',
  title = ['BLACK', 'FRIDAY'],
  dates = 'Nov 27 – Dec 1',
  tiers = DEFAULT_TIERS,
  highlight = 2,
  products = DEFAULT_PRODUCTS,
  endsIn = '02:14:37:52',
  code = 'BLACK40',
  cta = 'Shop the sale',
  url = 'halden.co',
  accent = '#ff5a1f',
}) {
  const hi = Math.min(highlight, tiers.length - 1);
  const top = tiers[hi];
  const [dd, hh, mm, ss] = endsIn.split(':').map((x) => parseInt(x, 10) || 0);

  return scenes(
    [
      {
        // Scene 1: the wordmark rises out of two masks
        duration: 2000,
        render: ({ tw, frame }) => {
          const ms = (frame / 30) * 1000;
          const rule = easeInOut(clamp01((ms - 700) / 700));
          return (
            <div style={tw('flex w-full h-full relative')}>
              <div style={{ display: 'flex', flexDirection: 'column', position: 'absolute', left: PAD + 10, top: 92 }}>
                <div style={tw('flex self-start morph-[wm]')}>
                  <Wordmark title={title} size={196} accent={accent} revealMs={ms} />
                </div>
                <div style={{ display: 'flex', width: 560 * rule, height: 6, backgroundColor: accent, marginTop: 22 }} />
              </div>
              <div style={{ ...tw('flex flex-col items-end ease-out enter-fade-in/900/500 enter-slide-left/900/600'), position: 'absolute', right: PAD, top: 300, gap: 10 }}>
                <span style={{ fontSize: 18, fontWeight: 700, color: DIM, letterSpacing: 4 }}>{dates.toUpperCase()}</span>
                <span style={{ fontSize: 42, fontWeight: 700, color: '#ffffff', letterSpacing: -1.5 }}>{`Up to ${top.off}% off`}</span>
                <span style={{ fontSize: 22, color: DIM }}>Everything. Sitewide.</span>
              </div>
              <span style={{ ...tw('ease-out enter-fade-in/300/500'), position: 'absolute', left: PAD + 10, bottom: 44, fontSize: 18, fontWeight: 700, color: '#ffffff', letterSpacing: 6 }}>
                {brand}
              </span>
            </div>
          );
        },
      },
      {
        // Scene 2: the wordmark shrinks into the header; three spend tiers deal in
        duration: 2300,
        morphDuration: 800,
        render: ({ tw, frame }) => {
          const ms = (frame / 30) * 1000;
          // The best tier lights up near the end of the scene
          const lit = easeInOut(clamp01((ms - 1350) / 350));
          return (
            <div style={tw('flex w-full h-full relative')}>
              <Header tw={tw} title={title} accent={accent} dates={dates} />
              <span style={{ ...tw('ease-out enter-fade-in/500/400'), position: 'absolute', right: PAD, top: 58, fontSize: 22, fontWeight: 700, color: '#ffffff', letterSpacing: -0.5 }}>
                Spend more, save more.
              </span>
              <div style={{ display: 'flex', position: 'absolute', left: PAD, top: 186, gap: 21 }}>
                {tiers.map((t, i) => {
                  const d = 600 + i * 150;
                  const isHot = i === hi;
                  const enter = tw(`flex ease-spring enter-fade-in/${d}/250 enter-slide-up/${d}/650`);
                  return (
                    <div
                      key={i}
                      style={{
                        ...enter,
                        opacity: (enter.opacity ?? 1) * (isHot ? 1 : 1 - 0.55 * lit),
                        position: 'relative',
                      }}
                    >
                      {isHot ? (
                        <div style={{ display: 'flex', position: 'relative' }}>
                          <Tier tw={tw} tier={t} index={i} k={0.52} accent={accent} name="tier" hot={lit > 0.5} />
                        </div>
                      ) : (
                        <Tier tw={tw} tier={t} index={i} k={0.52} accent={accent} />
                      )}
                    </div>
                  );
                })}
              </div>
              <span style={{ ...tw('ease-out enter-fade-in/1000/400'), position: 'absolute', left: PAD, top: 470, fontSize: 18, color: DIM }}>
                Discount applies automatically at checkout.
              </span>
            </div>
          );
        },
      },
      {
        // Scene 3: the best tier morphs up big
        duration: 1900,
        morphDuration: 800,
        render: ({ tw }) => (
          <div style={tw('flex w-full h-full relative')}>
            <Header tw={tw} title={title} accent={accent} dates={dates} />
            <div style={{ display: 'flex', position: 'absolute', left: PAD, top: 118 }}>
              <Tier tw={tw} tier={top} index={hi} k={0.96} accent={accent} name="tier" hot />
            </div>
            <div style={{ display: 'flex', flexDirection: 'column', position: 'absolute', left: 740, top: 150, width: 396, gap: 18 }}>
              <span style={{ ...tw('ease-out enter-fade-in/800/400 enter-slide-up/800/500'), fontSize: 46, fontWeight: 700, color: '#ffffff', letterSpacing: -1.8, lineHeight: 1.04 }}>
                Our biggest discount. Ever.
              </span>
              <div style={{ ...tw('flex flex-col ease-out enter-fade-in/1000/400'), gap: 10, marginTop: 8 }}>
                {tiers.map((t, i) => (
                  <div key={i} style={{ display: 'flex', justifyContent: 'space-between', paddingBottom: 10, borderBottom: `1px solid ${LINE}` }}>
                    <span style={{ fontSize: 20, color: i === hi ? '#ffffff' : DIM }}>{`Spend $${t.spend}+`}</span>
                    <span style={{ fontSize: 20, fontWeight: 700, color: i === hi ? accent : DIM }}>{`${t.off}% off`}</span>
                  </div>
                ))}
              </div>
            </div>
          </div>
        ),
      },
      {
        // Scene 4: the tier shrinks to a sticker; the deals scroll past
        duration: 2400,
        morphDuration: 700,
        render: ({ tw, progress }) => {
          const row = [...products, ...products, ...products];
          const shift = 60 - progress * 520;
          return (
            <div style={tw('flex w-full h-full relative')}>
              <Header tw={tw} title={title} accent={accent} dates={dates} inner="wm-end" />
              <div style={{ display: 'flex', position: 'absolute', right: PAD, top: 30 }}>
                <Tier tw={tw} tier={top} index={hi} k={0.16} accent={accent} name="tier" hot />
              </div>
              <div style={{ ...tw('flex ease-out enter-fade-in/300/500'), position: 'absolute', left: shift, top: 140, gap: 22 }}>
                {row.map((p, i) => (
                  <ProductCard key={i} p={p} i={i} accent={accent} />
                ))}
              </div>
              <span style={{ ...tw('ease-out enter-fade-in/600/400'), position: 'absolute', left: PAD, top: 544, fontSize: 18, color: DIM }}>
                {`Prices shown with ${top.off}% tier applied · While stocks last`}
              </span>
            </div>
          );
        },
      },
      {
        // Scene 5: the wordmark becomes the headline; live countdown, code and CTA
        duration: 2900,
        morphDuration: 800,
        render: ({ tw, frame, pointer }) => {
          const ms = (frame / 30) * 1000;
          // Seconds tick down once a second, each tick rolling over 220ms
          const sec = ms / 1000;
          const ticks = Math.floor(sec) + easeInOut(clamp01((sec - Math.floor(sec)) / 0.22));
          const secVal = ss - ticks;
          const units = [
            [dd, 'DAYS'],
            [hh, 'HOURS'],
            [mm, 'MINS'],
          ];
          const clickAt = 2050;
          const pressed = ms > clickAt - 80 && ms < clickAt + 140;
          return (
            <div style={tw('flex w-full h-full relative')}>
              <div style={{ display: 'flex', position: 'absolute', left: PAD, top: 72 }}>
                <div style={tw('flex morph-[wm-end]')}>
                  <Wordmark title={title} size={100} accent={accent} />
                </div>
              </div>
              <div style={{ ...tw('flex flex-col ease-out enter-fade-in/700/400 enter-slide-up/700/500'), position: 'absolute', left: PAD, top: 306, gap: 14 }}>
                <span style={{ fontSize: 18, fontWeight: 700, color: DIM, letterSpacing: 4 }}>ENDS IN</span>
                <div style={{ display: 'flex', gap: 14 }}>
                  {units.map(([v, l]) => (
                    <div key={l} style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', width: 116, height: 124, justifyContent: 'center', borderRadius: 20, backgroundColor: CARD, border: `1px solid ${LINE}` }}>
                      <span style={{ fontSize: 64, fontWeight: 700, color: '#ffffff', letterSpacing: -2, lineHeight: 1 }}>{pad2(v)}</span>
                      <span style={{ fontSize: 14, fontWeight: 700, color: DIM, letterSpacing: 2.5, marginTop: 8 }}>{l}</span>
                    </div>
                  ))}
                  <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', width: 116, height: 124, justifyContent: 'center', borderRadius: 20, backgroundColor: mix(accent, INK, 0.82), border: `1px solid ${accent}` }}>
                    <div style={{ display: 'flex', fontSize: 64, fontWeight: 700, color: accent, letterSpacing: -2, lineHeight: 1 }}>
                      {counter(Math.max(0, secVal), { previous: Math.max(0, secVal + 0.05), separator: '', blur: 4 })}
                    </div>
                    <span style={{ fontSize: 14, fontWeight: 700, color: accent, letterSpacing: 2.5, marginTop: 4 }}>SECS</span>
                  </div>
                </div>
                <span style={{ fontSize: 20, color: DIM, marginTop: 6 }}>{`Up to ${top.off}% off everything · ${url}`}</span>
              </div>
              {/* Code + CTA */}
              <div style={{ display: 'flex', flexDirection: 'column', position: 'absolute', left: 724, top: 238, width: 412, gap: 18 }}>
                <div
                  style={{
                    ...tw('flex flex-col ease-spring enter-fade-in/900/250 enter-scale-in/900/600'),
                    padding: '22px 28px',
                    borderRadius: 24,
                    border: `2px dashed ${mix(accent, INK, 0.3)}`,
                    backgroundColor: '#111111',
                  }}
                >
                  <span style={{ fontSize: 16, fontWeight: 700, color: DIM, letterSpacing: 3 }}>USE CODE AT CHECKOUT</span>
                  <span style={{ fontSize: 58, fontWeight: 700, color: '#ffffff', letterSpacing: 2, marginTop: 6 }}>{code}</span>
                </div>
                <div
                  style={{
                    ...tw('flex items-center justify-between ease-spring enter-fade-in/1250/250 enter-scale-in/1250/600'),
                    height: 88,
                    padding: '0 34px',
                    borderRadius: 44,
                    backgroundColor: pressed ? mix(accent, '#ffffff', 0.15) : accent,
                    ...(pressed ? { transform: 'scale(0.97)' } : {}),
                  }}
                >
                  <span style={{ fontSize: 32, fontWeight: 700, color: INK, letterSpacing: -1 }}>{cta}</span>
                  <svg width="34" height="34" viewBox="0 0 24 24" fill="none">
                    <path d="M5 12h14M13 6l6 6-6 6" stroke={INK} strokeWidth="2.8" strokeLinecap="round" strokeLinejoin="round" />
                  </svg>
                </div>
              </div>
              {pointer(
                [
                  { x: 1120, y: 600 },
                  { x: 1010, y: 440, at: clickAt, click: true },
                  { x: 1120, y: 600, at: 2850 },
                ],
                { type: 'hand', color: '#ffffff', outline: '#0a0a0a', rippleColor: '#ffffff', fade: true, move: 800 }
              )}
            </div>
          );
        },
      },
    ],
    {
      loop: true,
      transition: 'fade',
      transitionDuration: T,
      background: () => (
        <div
          style={{
            display: 'flex',
            width: '100%',
            height: '100%',
            backgroundColor: INK,
            backgroundImage: `radial-gradient(circle at 100% 100%, ${mix(accent, INK, 0.8)} 0%, rgba(10,10,10,0) 55%)`,
          }}
        />
      ),
    }
  );
}
