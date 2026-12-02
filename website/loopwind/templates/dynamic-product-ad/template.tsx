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
    products: { type: 'list', label: 'Products', optional: true, min: 1, max: 8, item: { name: 'string', kind: 'string', price: { type: 'number' }, oldPrice: { type: 'number', optional: true }, rating: { type: 'number' }, reviews: { type: 'number' }, color: { type: 'color' } } },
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

/* ------------------------------------------------------------------ colour helpers */

function rgb(hex) {
  let h = String(hex || '#888888').replace('#', '');
  if (h.length === 3) h = h.split('').map((c) => c + c).join('');
  const n = parseInt(h, 16);
  return [(n >> 16) & 255, (n >> 8) & 255, n & 255];
}

// amt > 0 mixes toward white, amt < 0 toward black
function shade(hex, amt) {
  const t = amt < 0 ? 0 : 255;
  const p = Math.abs(amt);
  const [r, g, b] = rgb(hex).map((c) => Math.round(c + (t - c) * p));
  return `rgb(${r},${g},${b})`;
}

function money(n) {
  return `$${Number(n).toFixed(2)}`;
}

/* ------------------------------------------------------------------ products */

// Stylised vector products, drawn in a 200 x 200 box. `color` recolours the product.
function Product({ kind, color, size = 160, uid = 'p' }) {
  const light = shade(color, 0.35);
  const lighter = shade(color, 0.6);
  const dark = shade(color, -0.3);
  const darker = shade(color, -0.55);
  const g = `${uid}-g`;
  const s = `${uid}-s`;
  const defs = (
    <defs>
      <linearGradient id={g} x1="0" y1="0" x2="0.4" y2="1">
        <stop offset="0" stopColor={light} />
        <stop offset="1" stopColor={dark} />
      </linearGradient>
      <radialGradient id={s} cx="0.5" cy="0.5" r="0.5">
        <stop offset="0" stopColor="#000" stopOpacity="0.32" />
        <stop offset="1" stopColor="#000" stopOpacity="0" />
      </radialGradient>
    </defs>
  );

  if (kind === 'headphones') {
    return (
      <svg width={size} height={size} viewBox="0 0 200 200">
        {defs}
        <ellipse cx="100" cy="178" rx="70" ry="8" fill={`url(#${s})`} />
        <path d="M44 122 C40 58 68 30 100 30 C132 30 160 58 156 122" stroke={darker} strokeWidth="13" fill="none" strokeLinecap="round" />
        <path d="M60 66 C72 46 86 40 100 40 C114 40 128 46 140 66" stroke={light} strokeWidth="7" fill="none" strokeLinecap="round" opacity="0.6" />
        <rect x="38" y="96" width="12" height="30" rx="5" fill="#d4d4d8" />
        <rect x="150" y="96" width="12" height="30" rx="5" fill="#d4d4d8" />
        <rect x="22" y="112" width="48" height="64" rx="22" fill={`url(#${g})`} />
        <rect x="130" y="112" width="48" height="64" rx="22" fill={`url(#${g})`} />
        <rect x="60" y="118" width="18" height="52" rx="9" fill="#27272a" />
        <rect x="122" y="118" width="18" height="52" rx="9" fill="#27272a" />
        <rect x="30" y="120" width="8" height="40" rx="4" fill="#ffffff" opacity="0.35" />
        <rect x="138" y="120" width="8" height="40" rx="4" fill="#ffffff" opacity="0.35" />
        <circle cx="46" cy="144" r="6" fill={lighter} opacity="0.7" />
        <circle cx="154" cy="144" r="6" fill={lighter} opacity="0.7" />
      </svg>
    );
  }

  if (kind === 'watch') {
    return (
      <svg width={size} height={size} viewBox="0 0 200 200">
        {defs}
        <defs>
          <linearGradient id={`${uid}-m`} x1="0" y1="0" x2="1" y2="1">
            <stop offset="0" stopColor="#fafafa" />
            <stop offset="0.5" stopColor="#d4d4d8" />
            <stop offset="1" stopColor="#8b8b93" />
          </linearGradient>
        </defs>
        <ellipse cx="100" cy="186" rx="52" ry="6" fill={`url(#${s})`} />
        <path d="M76 14 L124 14 L120 66 L80 66 Z" fill={`url(#${g})`} />
        <path d="M80 134 L120 134 L124 184 L76 184 Z" fill={`url(#${g})`} />
        <rect x="74" y="160" width="52" height="9" rx="3" fill={darker} />
        <rect x="78" y="56" width="44" height="18" rx="5" fill={`url(#${uid}-m)`} />
        <rect x="78" y="126" width="44" height="18" rx="5" fill={`url(#${uid}-m)`} />
        <rect x="143" y="92" width="10" height="16" rx="3" fill={`url(#${uid}-m)`} />
        <circle cx="100" cy="100" r="48" fill={`url(#${uid}-m)`} />
        <circle cx="100" cy="100" r="41" fill="#18181b" />
        <circle cx="100" cy="100" r="36" fill={shade(color, -0.62)} />
        {Array.from({ length: 12 }).map((_, i) => {
          const a = (i / 12) * Math.PI * 2;
          const r1 = i % 3 === 0 ? 26 : 29;
          return (
            <line
              key={i}
              x1={100 + Math.sin(a) * r1}
              y1={100 - Math.cos(a) * r1}
              x2={100 + Math.sin(a) * 33}
              y2={100 - Math.cos(a) * 33}
              stroke="#ffffff"
              strokeWidth={i % 3 === 0 ? 3 : 1.6}
              strokeLinecap="round"
            />
          );
        })}
        <line x1="100" y1="100" x2="86" y2="84" stroke="#ffffff" strokeWidth="4" strokeLinecap="round" />
        <line x1="100" y1="100" x2="122" y2="88" stroke="#ffffff" strokeWidth="3" strokeLinecap="round" />
        <line x1="100" y1="108" x2="100" y2="72" stroke={lighter} strokeWidth="1.6" strokeLinecap="round" />
        <circle cx="100" cy="100" r="3.5" fill={lighter} />
        <path d="M70 80 C78 66 92 60 106 60" stroke="#ffffff" strokeWidth="5" fill="none" strokeLinecap="round" opacity="0.18" />
      </svg>
    );
  }

  if (kind === 'bottle') {
    return (
      <svg width={size} height={size} viewBox="0 0 200 200">
        {defs}
        <defs>
          <linearGradient id={`${uid}-au`} x1="0" y1="0" x2="1" y2="0">
            <stop offset="0" stopColor="#b08d3c" />
            <stop offset="0.45" stopColor="#f3dc9b" />
            <stop offset="1" stopColor="#a07a2c" />
          </linearGradient>
        </defs>
        <ellipse cx="100" cy="180" rx="52" ry="7" fill={`url(#${s})`} />
        <rect x="86" y="18" width="28" height="44" rx="14" fill="#1c1917" />
        <rect x="92" y="24" width="5" height="28" rx="2.5" fill="#ffffff" opacity="0.25" />
        <rect x="78" y="56" width="44" height="24" rx="5" fill={`url(#${uid}-au)`} />
        <rect x="60" y="78" width="80" height="98" rx="20" fill={`url(#${g})`} />
        <rect x="72" y="112" width="56" height="42" rx="5" fill="#ffffff" opacity="0.94" />
        <rect x="80" y="122" width="40" height="6" rx="3" fill={INK} />
        <rect x="85" y="133" width="30" height="3.5" rx="1.75" fill="#a8a29e" />
        <rect x="89" y="141" width="22" height="3.5" rx="1.75" fill="#a8a29e" />
        <rect x="67" y="86" width="8" height="80" rx="4" fill="#ffffff" opacity="0.38" />
      </svg>
    );
  }

  if (kind === 'sunglasses') {
    return (
      <svg width={size} height={size} viewBox="0 0 200 200">
        {defs}
        <ellipse cx="100" cy="150" rx="78" ry="7" fill={`url(#${s})`} />
        <path d="M24 82 L10 76" stroke={darker} strokeWidth="7" strokeLinecap="round" />
        <path d="M176 82 L190 76" stroke={darker} strokeWidth="7" strokeLinecap="round" />
        <path d="M22 78 H90 V104 C90 122 78 132 60 132 H50 C32 132 22 120 22 102 Z" fill={`url(#${g})`} stroke={darker} strokeWidth="6" strokeLinejoin="round" />
        <path d="M110 78 H178 V102 C178 120 168 132 150 132 H140 C122 132 110 122 110 104 Z" fill={`url(#${g})`} stroke={darker} strokeWidth="6" strokeLinejoin="round" />
        <path d="M90 88 C96 80 104 80 110 88" stroke={darker} strokeWidth="6" fill="none" strokeLinecap="round" />
        <path d="M34 90 L52 90 L38 118 Z" fill="#ffffff" opacity="0.3" />
        <path d="M122 90 L140 90 L126 118 Z" fill="#ffffff" opacity="0.3" />
      </svg>
    );
  }

  if (kind === 'candle') {
    return (
      <svg width={size} height={size} viewBox="0 0 200 200">
        {defs}
        <defs>
          <linearGradient id={`${uid}-f`} x1="0" y1="0" x2="0" y2="1">
            <stop offset="0" stopColor="#fde68a" />
            <stop offset="1" stopColor="#f97316" />
          </linearGradient>
        </defs>
        <ellipse cx="100" cy="176" rx="62" ry="7" fill={`url(#${s})`} />
        <path d="M100 40 C110 54 110 66 100 72 C90 66 90 54 100 40 Z" fill={`url(#${uid}-f)`} />
        <path d="M100 56 C104 62 104 67 100 70 C96 67 96 62 100 56 Z" fill="#ffffff" opacity="0.8" />
        <line x1="100" y1="72" x2="100" y2="84" stroke="#292524" strokeWidth="3" strokeLinecap="round" />
        <rect x="48" y="84" width="104" height="88" rx="20" fill={`url(#${g})`} />
        <ellipse cx="100" cy="88" rx="52" ry="9" fill={lighter} />
        <ellipse cx="100" cy="89" rx="44" ry="6" fill="#fdf6e3" />
        <rect x="68" y="114" width="64" height="38" rx="5" fill="#ffffff" opacity="0.92" />
        <rect x="80" y="124" width="40" height="5" rx="2.5" fill={INK} />
        <rect x="86" y="135" width="28" height="3.5" rx="1.75" fill="#a8a29e" />
        <rect x="56" y="98" width="8" height="64" rx="4" fill="#ffffff" opacity="0.3" />
      </svg>
    );
  }

  if (kind === 'tote') {
    return (
      <svg width={size} height={size} viewBox="0 0 200 200">
        {defs}
        <ellipse cx="100" cy="180" rx="72" ry="7" fill={`url(#${s})`} />
        <path d="M70 74 C70 26 130 26 130 74" stroke={darker} strokeWidth="9" fill="none" strokeLinecap="round" />
        <path d="M42 70 H158 L168 174 H32 Z" fill={`url(#${g})`} />
        <path d="M42 70 H158 L159 84 H41 Z" fill={dark} />
        <rect x="78" y="112" width="44" height="30" rx="6" fill={lighter} opacity="0.9" />
        <rect x="88" y="123" width="24" height="5" rx="2.5" fill={darker} />
        <path d="M50 90 L46 160" stroke="#ffffff" strokeWidth="6" strokeLinecap="round" opacity="0.25" />
      </svg>
    );
  }

  // Default: sneaker, side view
  return (
    <svg width={size} height={size} viewBox="0 0 200 200">
      {defs}
      <ellipse cx="106" cy="168" rx="86" ry="8" fill={`url(#${s})`} />
      <path d="M70 90 L84 72 C88 66 96 68 96 76 L98 104 Z" fill={lighter} />
      <path d="M26 148 L28 104 C28 92 34 86 44 86 L64 86 C72 86 80 90 86 96 L104 112 C112 120 122 124 136 126 L166 130 C182 132 190 138 190 148 Z" fill={`url(#${g})`} />
      <path d="M28 106 C28 94 34 88 44 88 L52 88 L48 148 L26 148 Z" fill={dark} />
      <path d="M54 148 C70 122 100 112 128 126 L140 148 Z" fill={lighter} opacity="0.9" />
      <path d="M150 130 L166 130 C182 132 190 138 190 148 L150 148 Z" fill={light} />
      <path d="M44 89 C54 96 62 96 70 89" stroke={darker} strokeWidth="4" fill="none" strokeLinecap="round" />
      <path d="M88 100 L97 93 M98 108 L107 101 M108 116 L117 109" stroke="#ffffff" strokeWidth="4" strokeLinecap="round" />
      <path d="M20 147 H192 C194 156 188 164 178 164 H34 C24 164 18 158 20 147 Z" fill="#fafafa" />
      <path d="M22 156 H190" stroke="#e4e4e7" strokeWidth="2.5" />
      <path d="M36 98 C50 96 70 100 84 106" stroke="#ffffff" strokeWidth="3" fill="none" strokeLinecap="round" opacity="0.3" />
    </svg>
  );
}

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

// The product tile: tinted card with the illustration and a sale chip. Everything scales
// with `size`, so the small grid tile and the big hero tile morph into each other cleanly.
function Panel({ tw, p, i, size, accent }) {
  const off = p.oldPrice ? Math.round((1 - p.price / p.oldPrice) * 100) : 0;
  const k = size / 520;
  return (
    <div
      style={{
        ...tw(`flex items-center justify-center morph-[img${i}]`),
        position: 'relative',
        width: size,
        height: size,
        borderRadius: 40 * k,
        backgroundImage: `radial-gradient(circle at 50% 38%, ${shade(p.color, 0.93)} 0%, ${shade(p.color, 0.8)} 100%)`,
      }}
    >
      <Product kind={p.kind} color={p.color} size={size * 0.84} uid={`p${i}-${Math.round(size)}`} />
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
  { name: 'Glow Drops Serum', kind: 'bottle', price: 48, oldPrice: 64, rating: 4.8, reviews: 2140, color: '#e59a6d' },
  { name: 'Fig & Cedar Candle', kind: 'candle', price: 36, rating: 4.9, reviews: 1018, color: '#6f8f6a' },
  { name: 'Market Tote', kind: 'tote', price: 58, oldPrice: 72, rating: 4.7, reviews: 864, color: '#c79a6b' },
  { name: 'Riviera Sunglasses', kind: 'sunglasses', price: 120, rating: 4.8, reviews: 532, color: '#2f4a6d' },
];

const KINDS = ['bottle', 'candle', 'tote', 'sunglasses', 'headphones', 'watch', 'sneaker'];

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
  brand = 'Maison Alba',
  headline = 'The Spring Edit',
  subline = 'Small-batch goods for slow mornings',
  products = defaultProducts,
  cta = 'Shop now',
  url = 'maisonalba.co',
  shipping = 'Free shipping & 30-day returns',
  accent = '#b4532a',
}) {
  const items = products.slice(0, 4).map((p, i) => ({ kind: KINDS[i % KINDS.length], rating: 4.8, reviews: 0, ...p }));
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
