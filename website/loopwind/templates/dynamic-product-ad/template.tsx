export const meta = {
  name: 'dynamic-product-ad',
  description: 'A catalog grid opens up as one product morphs into a big hero card, then the product and its price tag morph through every item in turn before everything settles back into the grid with Shop now',
  type: 'video',
  size: { width: 1080, height: 1080 },
  // 2200 (grid) + n x hero + 2800 (grid) - (n + 1) x 700 (transition overlaps) = 10000ms.
  // The hero length is derived from the product count, so the total is always 10s.
  video: { fps: 30, duration: 10 },
  props: {
    brand: 'string?',
    headline: 'string?',
    subline: 'string?',
    products: { type: 'list', label: 'Products', optional: true, min: 1, max: 8, item: { name: 'string', image: 'string', price: { type: 'number' }, oldPrice: { type: 'number', optional: true }, rating: { type: 'number' }, reviews: { type: 'number' } } },
    cta: 'string?',
    url: 'string?',
    shipping: 'string?',
    accent: 'string?',
  },
};

// Square feed placement: keep a ~70px margin all round.
const M = 60;
const INK = '#1f1c19';
const PAPER = '#f4f1ec';
const MUTED = '#8a837a';
const STAR = '#d08a2c';

/* ------------------------------------------------------------------ pieces */

function Monogram({ size = 40, letter }) {
  return (
    <div
      style={{
        display: 'flex',
        width: size,
        height: size,
        borderRadius: size / 2,
        border: `2px solid ${INK}`,
        alignItems: 'center',
        justifyContent: 'center',
      }}
    >
      <span style={{ fontSize: size * 0.48, fontWeight: 700, color: INK, letterSpacing: -0.5, marginTop: -1 }}>{letter}</span>
    </div>
  );
}

function Brand({ tw, brand }) {
  return (
    <div style={{ ...tw('flex items-center morph-[brand]'), position: 'absolute', left: M, top: 62, gap: 14 }}>
      <Monogram size={44} letter={String(brand).trim().charAt(0).toUpperCase()} />
      <span style={{ fontSize: 30, fontWeight: 700, color: INK, letterSpacing: -0.9 }}>{brand}</span>
    </div>
  );
}

function Stars({ size = 18, fill = 1, color }) {
  const d = 'M8 0.8 L10.1 5.4 L15.1 5.9 L11.3 9.2 L12.4 14.2 L8 11.6 L3.6 14.2 L4.7 9.2 L0.9 5.9 L5.9 5.4 Z';
  return (
    <div style={{ display: 'flex', gap: size * 0.14 }}>
      {[0, 1, 2, 3, 4].map((i) => {
        const f = Math.max(0, Math.min(1, fill * 5 - i));
        return (
          <div key={i} style={{ display: 'flex', position: 'relative', width: size, height: size }}>
            <svg width={size} height={size} viewBox="0 0 16 16" style={{ position: 'absolute', left: 0, top: 0 }}>
              <path d={d} fill="#e2ddd5" />
            </svg>
            <div style={{ display: 'flex', position: 'absolute', left: 0, top: 0, width: size * f, height: size, overflow: 'hidden' }}>
              <svg width={size} height={size} viewBox="0 0 16 16">
                <path d={d} fill={color} />
              </svg>
            </div>
          </div>
        );
      })}
    </div>
  );
}

function Strike({ text, size, color }) {
  return (
    <div style={{ display: 'flex', position: 'relative', alignItems: 'center' }}>
      <span style={{ fontSize: size, color, letterSpacing: -size * 0.01 }}>{text}</span>
      <div style={{ display: 'flex', position: 'absolute', left: -2, right: -2, top: '54%', height: Math.max(1.5, size * 0.07), backgroundColor: color }} />
    </div>
  );
}

// The product tile: a rounded photo with a sale chip. Everything scales with `size`, so
// the small grid tile and the big hero tile morph into each other cleanly.
function Panel({ tw, p, i, size, accent }) {
  const off = p.oldPrice ? Math.round((1 - p.price / p.oldPrice) * 100) : 0;
  const k = size / 520;
  return (
    <div
      style={{
        ...tw(`flex morph-[img${i}]`),
        position: 'relative',
        width: size,
        height: size,
        borderRadius: 40 * k,
        overflow: 'hidden',
        backgroundColor: '#ebe4da',
        boxShadow: `0 ${10 * k}px ${30 * k}px rgba(60,40,20,0.10)`,
      }}
    >
      <img src={p.src} width={size} height={size} style={{ width: size, height: size, objectFit: 'cover' }} />
      {off > 0 ? (
        <div
          style={{
            display: 'flex',
            position: 'absolute',
            left: 26 * k,
            top: 26 * k,
            padding: `${8 * k}px ${16 * k}px`,
            borderRadius: 999,
            backgroundColor: accent,
          }}
        >
          <span style={{ fontSize: 24 * k, fontWeight: 700, color: '#ffffff', letterSpacing: 0.4 * k }}>{`−${off}%`}</span>
        </div>
      ) : null}
    </div>
  );
}

// Price tag with a punched hole. `value` is the price node (static or counting).
function Tag({ tw, name, size, value }) {
  return (
    <div
      style={{
        ...tw(`flex items-center morph-[${name}]`),
        gap: size * 0.32,
        padding: `${size * 0.2}px ${size * 0.42}px ${size * 0.2}px ${size * 0.3}px`,
        borderRadius: size * 0.24,
        backgroundColor: INK,
      }}
    >
      <div style={{ display: 'flex', width: size * 0.22, height: size * 0.22, borderRadius: size, backgroundColor: PAPER }} />
      <div style={{ display: 'flex', fontSize: size, fontWeight: 700, color: '#ffffff', letterSpacing: -size * 0.03, lineHeight: 1 }}>{value}</div>
    </div>
  );
}

function fmt(n) {
  return String(Math.round(n)).replace(/\B(?=(\d{3})+(?!\d))/g, ',');
}

/* ------------------------------------------------------------------ template */

const defaultProducts = [
  { name: 'Vitamin C Serum', image: 'serum.jpg', price: 48, oldPrice: 64, rating: 4.8, reviews: 2140 },
  { name: 'Ceramic Candle Holders', image: 'candles.jpg', price: 36, rating: 4.9, reviews: 1018 },
  { name: 'Canvas Tote', image: 'tote.jpg', price: 58, oldPrice: 72, rating: 4.7, reviews: 864 },
  { name: 'Round Sunglasses', image: 'sunglasses-round.jpg', price: 120, rating: 4.8, reviews: 532 },
];

const IMAGES = defaultProducts.map((p) => p.image);

// Timing (ms). The hero scenes share whatever time the grids leave, so the video is
// always TOTAL long whatever the number of products.
const TOTAL = 10000;
const GRID_IN = 2200;
const GRID_OUT = 2800;
const T = 700; // fade between scenes
const MORPH = 900;

export default function DynamicProductAd({
  scenes,
  counter,
  image,
  brand = 'Maison Alba',
  headline = 'The Spring Edit',
  subline = 'Small-batch goods for slow mornings',
  products = defaultProducts,
  cta = 'Shop now',
  url = 'maisonalba.co',
  shipping = 'Free shipping & 30-day returns',
  accent = '#b4532a',
}) {
  const items = products.slice(0, 4).map((p, i) => ({ image: IMAGES[i % IMAGES.length], rating: 4.8, reviews: 0, ...p }));
  // Resolve the photos up front (image() must run in the template body, not inside a component)
  items.forEach((p) => {
    p.src = image(p.image);
  });
  const n = items.length;
  // 2200 + n x HERO + 2800 - (n + 1) x 700 = 10000ms
  const HERO = Math.round((TOTAL - GRID_IN - GRID_OUT + (n + 1) * T) / n);

  // Grid: one row of tiles, centred
  // Grid: large cards, two per row, centred in the frame
  const GAP = 20;
  const CARD_W = (1080 - 2 * M - GAP) / 2;
  const CARD_PAD = 18;
  const TILE = 254;
  const GRID_TOP = 262;

  const Grid = ({ tw }) => (
    <div style={{ display: 'flex', flexWrap: 'wrap', position: 'absolute', left: M, top: GRID_TOP, width: 1080 - 2 * M, justifyContent: 'center', gap: GAP }}>
      {items.map((p, i) => (
        <div
          key={i}
          style={{
            display: 'flex',
            alignItems: 'center',
            width: CARD_W,
            padding: CARD_PAD,
            gap: 22,
            borderRadius: 30,
            backgroundColor: '#ffffff',
            boxShadow: '0 6px 24px rgba(60,40,20,0.07)',
          }}
        >
          <Panel tw={tw} p={p} i={i} size={TILE} accent={accent} />
          <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'flex-start', width: CARD_W - 2 * CARD_PAD - TILE - 22 }}>
            <span style={{ fontSize: 25, fontWeight: 700, color: INK, letterSpacing: -0.7, lineHeight: 1.12 }}>{p.name}</span>
            <div style={{ display: 'flex', alignItems: 'center', gap: 6, marginTop: 10 }}>
              <Stars size={14} fill={p.rating / 5} color={STAR} />
              <span style={{ fontSize: 15, fontWeight: 700, color: INK }}>{`${p.rating}`}</span>
            </div>
            <div style={{ display: 'flex', marginTop: 22 }}>
              <Tag tw={tw} name={`tag${i}`} size={26} value={counter(p.price, { decimals: 2, prefix: '$' })} />
            </div>
            <div style={{ display: 'flex', marginTop: 10, height: 22 }}>
              {p.oldPrice ? <Strike text={`$${p.oldPrice.toFixed(2)}`} size={18} color={MUTED} /> : <span style={{ fontSize: 16, color: MUTED }}>Free shipping</span>}
            </div>
          </div>
        </div>
      ))}
    </div>
  );

  const hero = (p, i) => ({
    duration: HERO,
    render: ({ tw, count, frame }) => {
      const ms = (frame / 30) * 1000;
      const left = i % 2 === 0;
      const PANEL = 600;
      const panelX = left ? M : 1080 - M - PANEL;
      const colX = left ? M + PANEL + 44 : M;
      const colW = 1080 - 2 * M - PANEL - 44;
      const prev = i > 0 ? items[i - 1].price : p.oldPrice || p.price;
      const at = MORPH - 250; // text starts as the morph lands
      const fill = Math.max(0, Math.min(1, (ms - at - 150) / 700));
      return (
        <div style={tw('flex w-full h-full relative')}>
          <Brand tw={tw} brand={brand} />
          <span style={{ ...tw('ease-out enter-fade-in/200/400'), position: 'absolute', right: M, top: 72, fontSize: 22, color: MUTED, letterSpacing: 1 }}>
            {`${i + 1} / ${n}`}
          </span>

          {/* Outer morph carries the tile from product to product; the inner one pairs it with the grid */}
          <div style={{ ...tw('flex morph-[hero]'), position: 'absolute', left: panelX, top: 214, width: PANEL, height: PANEL }}>
            <Panel tw={tw} p={p} i={i} size={PANEL} accent={accent} />
          </div>

          <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'flex-start', position: 'absolute', left: colX, top: 330, width: colW }}>
            <span style={{ ...tw(`ease-out enter-fade-in/${at}/400`), fontSize: 18, fontWeight: 700, color: accent, letterSpacing: 3 }}>
              {p.oldPrice ? 'ON SALE' : 'BESTSELLER'}
            </span>
            <span style={{ ...tw(`ease-out enter-fade-in-up/${at}/500`), fontSize: 48, fontWeight: 700, color: INK, letterSpacing: -1.9, lineHeight: 1.02, marginTop: 14 }}>
              {p.name}
            </span>
            <div style={{ ...tw(`flex items-center ease-out enter-fade-in/${at + 120}/400`), gap: 10, marginTop: 20 }}>
              <Stars size={22} fill={(p.rating / 5) * fill} color={STAR} />
              <span style={{ fontSize: 20, fontWeight: 700, color: INK }}>{p.rating.toFixed(1)}</span>
            </div>
            {p.reviews ? (
              <div style={{ ...tw(`flex items-center ease-out enter-fade-in/${at + 120}/400`), gap: 6, marginTop: 8, fontSize: 19, color: MUTED }}>
                <div style={{ display: 'flex' }}>{count(p.reviews, { start: at + 150, duration: 900 })}</div>
                <span>reviews</span>
              </div>
            ) : null}
            <div style={{ display: 'flex', marginTop: 40 }}>
              <div style={{ ...tw('flex morph-[tag]') }}>
                <Tag
                  tw={tw}
                  name={`tag${i}`}
                  size={56}
                  value={count(p.price, { from: prev, start: MORPH, duration: 750, decimals: 2, prefix: '$', ease: 'out-cubic' })}
                />
              </div>
            </div>
            <div style={{ ...tw(`flex items-center ease-out enter-fade-in/${MORPH + 300}/400`), gap: 12, marginTop: 18, height: 28 }}>
              {p.oldPrice ? <Strike text={`$${p.oldPrice.toFixed(2)}`} size={22} color={MUTED} /> : null}
              {p.oldPrice ? (
                <span style={{ fontSize: 20, fontWeight: 700, color: accent }}>{`You save $${(p.oldPrice - p.price).toFixed(2)}`}</span>
              ) : (
                <span style={{ fontSize: 20, color: MUTED }}>{shipping}</span>
              )}
            </div>
          </div>

          {/* Progress */}
          <div style={{ ...tw('flex ease-out enter-fade-in/300/400'), position: 'absolute', left: 0, top: 862, width: 1080, justifyContent: 'center', gap: 10 }}>
            {items.map((_, j) => (
              <div key={j} style={{ display: 'flex', width: j === i ? 44 : 10, height: 10, borderRadius: 5, backgroundColor: j === i ? INK : '#d6d0c6' }} />
            ))}
          </div>
          <span style={{ ...tw('ease-out enter-fade-in/400/400'), position: 'absolute', left: 0, top: 902, width: 1080, textAlign: 'center', justifyContent: 'center', fontSize: 20, color: MUTED }}>
            {shipping}
          </span>
        </div>
      );
    },
  });

  return scenes(
    [
      {
        // 1. The full catalog as a row of tiles
        duration: GRID_IN,
        render: ({ tw }) => (
          <div style={tw('flex w-full h-full relative')}>
            <Brand tw={tw} brand={brand} />
            <span style={{ ...tw('ease-out enter-fade-in/200/400'), position: 'absolute', right: M, top: 72, fontSize: 22, color: MUTED, letterSpacing: 1 }}>
              {`${n} picks`}
            </span>
            <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', position: 'absolute', left: 0, top: 128, width: 1080 }}>
              <span style={{ fontSize: 60, fontWeight: 700, color: INK, letterSpacing: -2.4, lineHeight: 1 }}>{headline}</span>
              <span style={{ fontSize: 22, color: MUTED, marginTop: 10 }}>{subline}</span>
            </div>
            <Grid tw={tw} />
            <span style={{ ...tw('ease-out enter-fade-in/500/500'), position: 'absolute', left: 0, top: 922, width: 1080, textAlign: 'center', justifyContent: 'center', fontSize: 20, color: MUTED }}>
              {shipping}
            </span>
          </div>
        ),
      },
      ...items.map((p, i) => ({ ...hero(p, i), transitionDuration: T, morphDuration: MORPH })),
      {
        // Last: everything settles back into the grid, with brand and CTA
        duration: GRID_OUT,
        transitionDuration: T,
        morphDuration: MORPH,
        render: ({ tw }) => (
          <div style={tw('flex w-full h-full relative')}>
            <Brand tw={tw} brand={brand} />
            <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', position: 'absolute', left: 0, top: 128, width: 1080 }}>
              <span style={{ ...tw('ease-out enter-fade-in-up/400/500'), fontSize: 60, fontWeight: 700, color: INK, letterSpacing: -2.4, lineHeight: 1 }}>{headline}</span>
              <span style={{ ...tw('ease-out enter-fade-in/550/500'), fontSize: 22, color: MUTED, marginTop: 10 }}>{subline}</span>
            </div>
            <Grid tw={tw} />
            <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', position: 'absolute', left: 0, top: 900, width: 1080 }}>
              <div
                style={{
                  ...tw('flex items-center ease-spring enter-fade-in/700/300 enter-scale-in/700/600'),
                  gap: 14,
                  padding: '18px 44px',
                  borderRadius: 999,
                  backgroundColor: INK,
                }}
              >
                <span style={{ fontSize: 30, fontWeight: 700, color: '#ffffff', letterSpacing: -0.6 }}>{cta}</span>
                <svg width="26" height="26" viewBox="0 0 24 24">
                  <path d="M5 12 H19 M13 6 L19 12 L13 18" stroke="#ffffff" strokeWidth="2.6" fill="none" strokeLinecap="round" strokeLinejoin="round" />
                </svg>
              </div>
              <span style={{ ...tw('ease-out enter-fade-in/1000/400'), fontSize: 19, color: MUTED, marginTop: 14 }}>{`${url} · ${shipping}`}</span>
            </div>
          </div>
        ),
      },
    ],
    {
      background: () => (
        <div
          style={{
            display: 'flex',
            width: '100%',
            height: '100%',
            backgroundImage: `radial-gradient(circle at 50% 30%, #fbf9f5 0%, ${PAPER} 60%, #ebe6de 100%)`,
          }}
        />
      ),
      loop: true,
      transition: 'fade',
      transitionDuration: T,
      morphDuration: MORPH,
    }
  );
}
