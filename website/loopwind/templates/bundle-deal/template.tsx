export const meta = {
  name: 'bundle-deal',
  description: 'Three skincare products appear one by one with their prices, join with plus signs into a $147 sum, then morph into a single bundle box as the total is struck and the price counts down to $109 with a Save 25% badge, ending on a tapped add-to-bag CTA',
  type: 'video',
  size: { width: 1080, height: 1080 },
  // 2700 + 2500 + 2900 + 2800 - 3 x 700 (transition overlaps) = 8800ms
  video: { fps: 30, duration: 8.8 },
  props: {
    brand: 'string?',
    headline: 'string?',
    joinHeadline: 'string?',
    products: { type: 'list', label: 'Products', optional: true, min: 1, max: 6, item: { name: 'string', step: 'string', price: { type: 'number' }, color: { type: 'color' }, kind: 'string' } },
    bundleName: 'string?',
    bundlePrice: 'number?',
    cta: 'string?',
    rating: 'string?',
    shipping: 'string?',
    accent: 'string?',
    badgeColor: 'string?',
  },
};

// Fresh skincare palette: oat cream, deep forest ink, apricot badge
const C = {
  ink: '#1d2a22',
  muted: '#6b756c',
  faint: '#a3aaa2',
  paper: '#fbf8f3',
};
const W = 1080;
const PAD = 72;
const T = 700; // transition + morph length

// ---------- colour helpers ----------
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
const easeOut = (x) => 1 - Math.pow(1 - clamp01(x), 3);

// ---------- product illustrations (240 x 240 viewBox, recoloured by `color`) ----------
function Product({ kind, color, size = 240, id }) {
  const light = mix(color, '#ffffff', 0.45);
  const dark = mix(color, '#1d2a22', 0.35);
  const deep = mix(color, '#1d2a22', 0.6);
  const g = `g-${id}`;
  const defs = (
    <defs>
      <linearGradient id={g} x1="0" y1="0" x2="1" y2="0">
        <stop offset="0" stopColor={light} />
        <stop offset="0.55" stopColor={color} />
        <stop offset="1" stopColor={dark} />
      </linearGradient>
    </defs>
  );
  const shadow = <ellipse cx="120" cy="216" rx="70" ry="9" fill="#1d2a22" opacity="0.13" />;
  if (kind === 'dropper') {
    return (
      <svg width={size} height={size} viewBox="0 0 240 240">
        {defs}
        {shadow}
        {/* bulb + collar */}
        <rect x="104" y="28" width="32" height="54" rx="16" fill={deep} />
        <rect x="109" y="34" width="6" height="36" rx="3" fill="#ffffff" opacity="0.22" />
        <rect x="96" y="76" width="48" height="26" rx="5" fill={mix(deep, '#000000', 0.15)} />
        <rect x="104" y="100" width="32" height="12" fill={dark} />
        {/* glass body */}
        <rect x="76" y="108" width="88" height="106" rx="22" fill={`url(#${g})`} />
        <rect x="86" y="120" width="9" height="80" rx="4.5" fill="#ffffff" opacity="0.4" />
        {/* label */}
        <rect x="76" y="146" width="88" height="40" fill={C.paper} opacity="0.92" />
        <rect x="100" y="157" width="40" height="6" rx="3" fill={C.ink} opacity="0.75" />
        <rect x="106" y="169" width="28" height="4" rx="2" fill={C.ink} opacity="0.3" />
      </svg>
    );
  }
  if (kind === 'jar') {
    return (
      <svg width={size} height={size} viewBox="0 0 240 240">
        {defs}
        {shadow}
        {/* body */}
        <rect x="52" y="124" width="136" height="90" rx="22" fill={`url(#${g})`} />
        <rect x="64" y="134" width="10" height="66" rx="5" fill="#ffffff" opacity="0.4" />
        {/* lid */}
        <rect x="46" y="94" width="148" height="40" rx="12" fill={deep} />
        <rect x="46" y="94" width="148" height="12" rx="6" fill="#ffffff" opacity="0.14" />
        <rect x="58" y="100" width="40" height="5" rx="2.5" fill="#ffffff" opacity="0.25" />
        {/* label */}
        <rect x="88" y="152" width="64" height="40" rx="8" fill={C.paper} opacity="0.92" />
        <rect x="100" y="163" width="40" height="6" rx="3" fill={C.ink} opacity="0.75" />
        <rect x="106" y="175" width="28" height="4" rx="2" fill={C.ink} opacity="0.3" />
      </svg>
    );
  }
  // pump bottle
  return (
    <svg width={size} height={size} viewBox="0 0 240 240">
      {defs}
      {shadow}
      {/* pump */}
      <rect x="112" y="22" width="16" height="30" fill={deep} />
      <rect x="92" y="26" width="58" height="16" rx="6" fill={deep} />
      <rect x="140" y="30" width="34" height="9" rx="4.5" fill={deep} />
      <rect x="102" y="50" width="36" height="24" rx="5" fill={mix(deep, '#000000', 0.15)} />
      {/* body */}
      <rect x="80" y="70" width="80" height="146" rx="24" fill={`url(#${g})`} />
      <rect x="89" y="84" width="9" height="116" rx="4.5" fill="#ffffff" opacity="0.4" />
      {/* label */}
      <rect x="96" y="120" width="48" height="62" rx="6" fill={C.paper} opacity="0.92" />
      <rect x="104" y="134" width="32" height="6" rx="3" fill={C.ink} opacity="0.75" />
      <rect x="108" y="146" width="24" height="4" rx="2" fill={C.ink} opacity="0.3" />
      <rect x="110" y="164" width="20" height="8" rx="4" fill={color} opacity="0.9" />
    </svg>
  );
}

function Leaf({ color, size = 34 }) {
  return (
    <svg width={size} height={size} viewBox="0 0 32 32">
      <circle cx="16" cy="16" r="16" fill={color} />
      <path d="M10 22 C10 13 15 9 23 9 C23 17 19 22 10 22 Z" fill="#fbf8f3" />
      <path d="M10 22 L18 14" stroke={color} strokeWidth="1.6" strokeLinecap="round" />
    </svg>
  );
}

function Brand({ tw, brand, accent }) {
  // Same place in every scene: it simply stays put (and carries across the loop)
  return (
    <div style={{ ...tw('flex items-center morph-[brand]'), position: 'absolute', left: PAD, top: 64, gap: 12 }}>
      <Leaf color={accent} />
      <span style={{ fontSize: 30, fontWeight: 700, color: C.ink, letterSpacing: -1 }}>{brand}</span>
    </div>
  );
}

function Stars({ color, size = 22 }) {
  const star = 'M8 0.8 L10.1 5.4 L15.1 5.9 L11.3 9.2 L12.4 14.2 L8 11.6 L3.6 14.2 L4.7 9.2 L0.9 5.9 L5.9 5.4 Z';
  return (
    <div style={{ display: 'flex', gap: 3 }}>
      {[0, 1, 2, 3, 4].map((i) => (
        <svg key={i} width={size} height={size} viewBox="0 0 16 16">
          <path d={star} fill={color} />
        </svg>
      ))}
    </div>
  );
}

// The bundle box: the three products sitting together in one card. Drawn at any scale `k`.
function BundleBox({ tw, products, bundleName, accent, badgeColor, save, enter, k = 1, named }) {
  const px = (n) => n * k;
  const sizes = [210, 236, 210];
  return (
    <div
      style={{
        ...tw(`flex flex-col items-center morph-[box] ${enter ? 'ease-spring enter-scale-in/0/700 enter-fade-in/0/250' : ''}`),
        width: px(660),
        height: px(440),
        borderRadius: px(44),
        backgroundColor: C.paper,
        backgroundImage: `linear-gradient(180deg, #ffffff 0%, ${mix(accent, '#ffffff', 0.86)} 100%)`,
        border: `2px solid ${mix(accent, '#ffffff', 0.7)}`,
        boxShadow: `0 ${px(30)}px ${px(60)}px -${px(20)}px rgba(29,42,34,0.28)`,
        position: 'relative',
      }}
    >
      {/* lid label */}
      <div style={{ display: 'flex', alignItems: 'center', gap: px(12), marginTop: px(34) }}>
        <div style={{ display: 'flex', width: px(34), height: 2, backgroundColor: accent, opacity: 0.5 }} />
        <span style={{ fontSize: px(19), fontWeight: 700, color: accent, letterSpacing: px(4) }}>{bundleName.toUpperCase()}</span>
        <div style={{ display: 'flex', width: px(34), height: 2, backgroundColor: accent, opacity: 0.5 }} />
      </div>
      {/* products on a shelf */}
      <div style={{ display: 'flex', alignItems: 'flex-end', marginTop: px(34) }}>
        {products.map((p, i) => (
          <div key={i} style={{ ...tw(named ? `flex morph-[p${i}]` : 'flex'), marginLeft: i === 0 ? 0 : px(-20) }}>
            <Product kind={p.kind} color={p.color} size={px(sizes[i])} id={`box${i}-${k}`} />
          </div>
        ))}
      </div>
      {/* Save badge on the corner */}
      <div
        style={{
          ...tw(enter ? 'flex ease-spring enter-scale-in/1500/700 enter-fade-in/1500/200' : 'flex'),
          position: 'absolute',
          right: px(-34),
          top: px(-40),
        }}
      >
        <div
          style={{
            display: 'flex',
            flexDirection: 'column',
            alignItems: 'center',
            justifyContent: 'center',
            width: px(148),
            height: px(148),
            borderRadius: px(74),
            backgroundColor: badgeColor,
            transform: 'rotate(12deg)',
            boxShadow: `0 ${px(14)}px ${px(30)}px -${px(10)}px rgba(29,42,34,0.35)`,
          }}
        >
          <span style={{ fontSize: px(22), fontWeight: 700, color: '#ffffff', letterSpacing: px(1) }}>SAVE</span>
          <span style={{ fontSize: px(50), fontWeight: 700, color: '#ffffff', letterSpacing: px(-2), lineHeight: 1 }}>{save}%</span>
        </div>
      </div>
    </div>
  );
}

const DEFAULT_PRODUCTS = [
  { name: 'Cloud Cleanser', step: 'Cleanse', price: 42, color: '#9fbf9c', kind: 'pump' },
  { name: 'Vitamin C Serum', step: 'Treat', price: 58, color: '#e59a68', kind: 'dropper' },
  { name: 'Dew Cream', step: 'Hydrate', price: 47, color: '#e8b4aa', kind: 'jar' },
];

export default function BundleDeal({
  scenes,
  brand = 'fernly',
  headline = 'Three steps to your best skin.',
  joinHeadline = 'Better together.',
  products = DEFAULT_PRODUCTS,
  bundleName = 'The Morning Ritual Set',
  bundlePrice = 109,
  cta = 'Add the set',
  rating = '4.9 · 3,200+ reviews',
  shipping = 'Free shipping · 30-day returns',
  accent = '#2f5d46',
  badgeColor = '#e0794f',
}) {
  const items = products.slice(0, 3).map((p, i) => ({ ...DEFAULT_PRODUCTS[i], ...p }));
  const total = items.reduce((s, p) => s + Number(p.price), 0);
  const save = Math.floor(((total - bundlePrice) / total) * 100);

  return scenes(
    [
      {
        // Scene 1: the products arrive one at a time, each with its own price
        duration: 2700,
        render: ({ tw }) => (
          <div style={tw('flex w-full h-full relative')}>
            <Brand tw={tw} brand={brand} accent={accent} />
            <span
              style={{
                ...tw('ease-out enter-fade-in/0/400 enter-slide-up/0/500'),
                position: 'absolute',
                left: PAD,
                top: 150,
                width: 760,
                fontSize: 72,
                fontWeight: 700,
                color: C.ink,
                letterSpacing: -3.2,
                lineHeight: 1.02,
              }}
            >
              {headline}
            </span>
            <div style={{ display: 'flex', position: 'absolute', left: PAD, top: 392, gap: 24 }}>
              {items.map((p, i) => {
                const d = 250 + i * 420;
                return (
                  <div key={i} style={{ display: 'flex', flexDirection: 'column', width: 296 }}>
                    <div
                      style={{
                        ...tw(`flex items-center justify-center ease-spring enter-fade-in/${d}/300 enter-slide-up/${d}/600`),
                        width: 296,
                        height: 330,
                        borderRadius: 36,
                        backgroundColor: mix(p.color, '#ffffff', 0.72),
                      }}
                    >
                      <div style={tw(`flex morph-[p${i}]`)}>
                        <Product kind={p.kind} color={p.color} size={250} id={`a${i}`} />
                      </div>
                    </div>
                    <div style={{ ...tw(`flex flex-col items-start ease-out enter-fade-in/${d + 200}/400 enter-slide-up/${d + 200}/400`), marginTop: 22, paddingLeft: 6 }}>
                      <span style={{ fontSize: 17, fontWeight: 700, color: mix(p.color, C.ink, 0.55), letterSpacing: 2.5 }}>
                        {`STEP 0${i + 1} · ${p.step.toUpperCase()}`}
                      </span>
                      <span style={{ fontSize: 30, fontWeight: 700, color: C.ink, letterSpacing: -1, marginTop: 6 }}>{p.name}</span>
                      <span style={{ ...tw(`morph-[price${i}]`), fontSize: 30, color: C.muted, letterSpacing: -0.5, marginTop: 2 }}>
                        {money(p.price)}
                      </span>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        ),
      },
      {
        // Scene 2: they pull together, "+" joins pop in, prices line up into a sum
        duration: 2500,
        transitionDuration: T,
        morphDuration: 800,
        render: ({ tw }) => (
          <div style={tw('flex w-full h-full relative')}>
            <Brand tw={tw} brand={brand} accent={accent} />
            <div style={{ display: 'flex', position: 'absolute', left: 0, top: 150, width: W, justifyContent: 'center' }}>
              <span style={{ ...tw('ease-out enter-fade-in/300/400 enter-slide-up/300/500'), fontSize: 72, fontWeight: 700, color: C.ink, letterSpacing: -3.2 }}>
                {joinHeadline}
              </span>
            </div>
            <div style={{ display: 'flex', position: 'absolute', left: 0, top: 310, width: W, justifyContent: 'center', alignItems: 'center', gap: 6 }}>
              {items.map((p, i) => [
                i > 0 ? (
                  <div
                    key={`plus${i}`}
                    style={{
                      ...tw(`flex items-center justify-center ease-spring enter-scale-in/${750 + i * 150}/600 enter-fade-in/${750 + i * 150}/200 enter-rotate-90/${750 + i * 150}/600`),
                      width: 64,
                      height: 64,
                      borderRadius: 32,
                      backgroundColor: accent,
                    }}
                  >
                    <svg width="28" height="28" viewBox="0 0 28 28">
                      <path d="M14 4 V24 M4 14 H24" stroke="#ffffff" strokeWidth="4" strokeLinecap="round" />
                    </svg>
                  </div>
                ) : null,
                <div key={`p${i}`} style={tw(`flex morph-[p${i}]`)}>
                  <Product kind={p.kind} color={p.color} size={260} id={`b${i}`} />
                </div>,
              ])}
            </div>
            {/* the sum */}
            <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', position: 'absolute', left: 0, top: 640, width: W }}>
              <span style={{ ...tw('ease-out enter-fade-in/900/400'), fontSize: 18, fontWeight: 700, color: C.faint, letterSpacing: 3 }}>
                BOUGHT SEPARATELY
              </span>
              <div style={{ display: 'flex', alignItems: 'center', gap: 18, marginTop: 18 }}>
                {items.map((p, i) => [
                  i > 0 ? (
                    <span key={`op${i}`} style={{ ...tw(`ease-out enter-fade-in/${850 + i * 100}/300`), fontSize: 34, color: C.faint }}>
                      +
                    </span>
                  ) : null,
                  <span key={`pr${i}`} style={{ ...tw(`morph-[price${i}]`), fontSize: 34, color: C.muted, letterSpacing: -0.5 }}>
                    {money(p.price)}
                  </span>,
                ])}
                <span style={{ ...tw('ease-out enter-fade-in/1200/300'), fontSize: 34, color: C.faint }}>=</span>
                <span
                  style={{
                    ...tw('ease-spring enter-fade-in/1300/300 enter-scale-in/1300/600 morph-[total]'),
                    fontSize: 46,
                    fontWeight: 700,
                    color: C.ink,
                    letterSpacing: -1.5,
                  }}
                >
                  {money(total)}
                </span>
              </div>
            </div>
          </div>
        ),
      },
      {
        // Scene 3: the products drop into one bundle box; the sum is struck, the bundle price counts down
        duration: 2900,
        transitionDuration: T,
        morphDuration: 800,
        render: ({ tw, count, frame }) => {
          const ms = (frame / 30) * 1000;
          const strike = easeOut((ms - 900) / 350);
          return (
            <div style={tw('flex w-full h-full relative')}>
              <Brand tw={tw} brand={brand} accent={accent} />
              <div style={{ display: 'flex', position: 'absolute', left: (W - 660) / 2, top: 170 }}>
                <BundleBox tw={tw} products={items} bundleName={bundleName} accent={accent} badgeColor={badgeColor} save={save} enter named />
              </div>
              <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', position: 'absolute', left: 0, top: 650, width: W }}>
                <span style={{ ...tw('ease-out enter-fade-in/600/400 enter-slide-up/600/500'), fontSize: 50, fontWeight: 700, color: C.ink, letterSpacing: -2 }}>
                  {bundleName}
                </span>
                <div style={{ display: 'flex', alignItems: 'center', gap: 28, marginTop: 18 }}>
                  <div style={{ display: 'flex', position: 'relative', alignItems: 'center' }}>
                    <span style={{ ...tw('morph-[total]'), fontSize: 46, fontWeight: 700, color: strike > 0 ? mix(C.ink, '#ffffff', 0.55 * strike) : C.ink, letterSpacing: -1.5 }}>
                      {money(total)}
                    </span>
                    <div
                      style={{
                        display: 'flex',
                        position: 'absolute',
                        left: -6,
                        top: 28,
                        width: `${strike * 104}%`,
                        height: 5,
                        borderRadius: 3,
                        backgroundColor: badgeColor,
                      }}
                    />
                  </div>
                  <div style={{ ...tw('flex morph-[price]'), fontSize: 104, fontWeight: 700, color: accent, letterSpacing: -4, lineHeight: 1 }}>
                    {count(bundlePrice, { from: total, start: 900, duration: 1100, decimals: 2, prefix: '$', ease: 'out-quart' })}
                  </div>
                </div>
              </div>
            </div>
          );
        },
      },
      {
        // Scene 4: the box settles left, the offer and a tap on the CTA
        duration: 2800,
        transitionDuration: T,
        morphDuration: 800,
        render: ({ tw, pointer, frame }) => {
          const ms = (frame / 30) * 1000;
          const tapAt = 1750;
          const pressed = ms > tapAt - 80 && ms < tapAt + 140;
          const added = ms >= tapAt + 60;
          const btnTop = 762;
          return (
            <div style={tw('flex w-full h-full relative')}>
              <Brand tw={tw} brand={brand} accent={accent} />
              {/* The box at 0.68 scale (same aspect ratio, so the morph is a clean shrink) */}
              <div style={{ display: 'flex', position: 'absolute', left: PAD, top: 250 }}>
                <BundleBox tw={tw} products={items} bundleName={bundleName} accent={accent} badgeColor={badgeColor} save={save} k={0.68} />
              </div>
              <span
                style={{
                  ...tw('ease-out enter-fade-in/600/400 enter-slide-up/600/500'),
                  position: 'absolute',
                  left: PAD,
                  top: 598,
                  width: 560,
                  fontSize: 58,
                  fontWeight: 700,
                  color: C.ink,
                  letterSpacing: -2.4,
                  lineHeight: 1.02,
                }}
              >
                {bundleName}
              </span>
              <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'flex-start', position: 'absolute', left: 620, top: 272, width: 388 }}>
                <span style={{ ...tw('ease-out enter-fade-in/700/400'), fontSize: 18, fontWeight: 700, color: C.faint, letterSpacing: 3 }}>BUNDLE PRICE</span>
                <div style={{ ...tw('flex morph-[price]'), fontSize: 92, fontWeight: 700, color: accent, letterSpacing: -4, lineHeight: 1, marginTop: 10 }}>
                  {money(bundlePrice)}
                </div>
                <div style={{ ...tw('flex items-center ease-out enter-fade-in/800/400 enter-slide-up/800/400'), gap: 14, marginTop: 14 }}>
                  <div style={{ display: 'flex', position: 'relative', alignItems: 'center' }}>
                    <span style={{ fontSize: 30, color: C.faint, letterSpacing: -0.5 }}>{money(total)}</span>
                    <div style={{ display: 'flex', position: 'absolute', left: -3, right: -3, top: 17, height: 3, backgroundColor: badgeColor }} />
                  </div>
                  <span style={{ fontSize: 26, fontWeight: 700, color: badgeColor }}>{`You save ${money(total - bundlePrice)}`}</span>
                </div>
                <div style={{ ...tw('flex items-center ease-out enter-fade-in/950/400'), gap: 10, marginTop: 22 }}>
                  <Stars color={badgeColor} />
                  <span style={{ fontSize: 20, color: C.muted }}>{rating}</span>
                </div>
              </div>
              {/* CTA */}
              <div
                style={{
                  ...tw('flex items-center justify-between ease-spring enter-fade-in/1000/250 enter-scale-in/1000/600'),
                  position: 'absolute',
                  left: PAD,
                  top: btnTop,
                  width: W - PAD * 2,
                  height: 112,
                  padding: '0 44px',
                  borderRadius: 56,
                  backgroundColor: added ? mix(accent, C.ink, 0.3) : accent,
                  ...(pressed ? { transform: 'scale(0.97)' } : {}),
                }}
              >
                <span style={{ fontSize: 40, fontWeight: 700, color: '#ffffff', letterSpacing: -1 }}>{added ? 'Added to bag' : cta}</span>
                <div style={{ display: 'flex', alignItems: 'center', gap: 18 }}>
                  <span style={{ fontSize: 40, fontWeight: 700, color: '#ffffff', opacity: 0.75, letterSpacing: -1 }}>{money(bundlePrice)}</span>
                  <div style={{ display: 'flex', width: 56, height: 56, borderRadius: 28, backgroundColor: '#ffffff', alignItems: 'center', justifyContent: 'center' }}>
                    <svg width="26" height="26" viewBox="0 0 24 24" fill="none">
                      {added ? (
                        <path d="M5 12.5l4.5 4.5L19 7.5" stroke={accent} strokeWidth="3" strokeLinecap="round" strokeLinejoin="round" />
                      ) : (
                        <path d="M5 12h14M13 6l6 6-6 6" stroke={accent} strokeWidth="3" strokeLinecap="round" strokeLinejoin="round" />
                      )}
                    </svg>
                  </div>
                </div>
              </div>
              <div style={{ ...tw('flex items-center ease-out enter-fade-in/1200/400'), position: 'absolute', left: 0, top: btnTop + 140, width: W, justifyContent: 'center', gap: 10 }}>
                <svg width="22" height="22" viewBox="0 0 24 24" fill="none">
                  <path d="M3 7h11v9H3zM14 10h4l3 3v3h-7" stroke={C.muted} strokeWidth="2" strokeLinejoin="round" />
                  <circle cx="7" cy="17.5" r="1.8" fill={C.muted} />
                  <circle cx="17" cy="17.5" r="1.8" fill={C.muted} />
                </svg>
                <span style={{ fontSize: 22, color: C.muted }}>{shipping}</span>
              </div>
              {pointer(
                [
                  { x: 940, y: 1010 },
                  { x: 780, y: btnTop + 58, at: tapAt, click: true },
                  { x: 900, y: 1000, at: 2600 },
                ],
                { type: 'touch', size: 40, color: 'rgba(255,255,255,0.85)', outline: 'rgba(29,42,34,0.35)', rippleColor: '#ffffff', fade: true, move: 800 }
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
            backgroundColor: '#f4efe6',
            backgroundImage:
              'radial-gradient(circle at 88% 8%, #dfe9d8 0%, rgba(223,233,216,0) 42%), radial-gradient(circle at 6% 96%, #f6dccd 0%, rgba(246,220,205,0) 45%)',
          }}
        />
      ),
    }
  );
}
