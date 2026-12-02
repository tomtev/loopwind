export const meta = {
  name: 'flash-sale-story',
  description: 'A FLASH SALE hook counts the discount up in a starburst, the badge shrinks into a corner sticker as three products drop to their sale prices, then a ticking countdown appears and a finger taps Shop the sale',
  type: 'video',
  size: { width: 720, height: 1280 },
  // 2600 + 3400 + 3800 - 2 x 600 (transition overlaps) = 8600ms
  video: { fps: 30, duration: 8.6 },
  props: {
    brand: 'string?',
    headline: 'string?',
    discount: 'number?',
    tagline: 'string?',
    products: { type: 'list', label: 'Products', optional: true, min: 1, max: 6, item: { name: 'string', kind: 'string', price: { type: 'number' }, oldPrice: { type: 'number' }, color: { type: 'color' }, rating: { type: 'number' } } },
    endsIn: 'string?',
    code: 'string?',
    cta: 'string?',
    accent: 'string?',
    background: 'string?',
  },
};

// Safe zone for a 9:16 story at 720 x 1280: the top ~150px and bottom ~250px hold the
// platform UI, so key content sits between y = 160 and y = 1030.
const PAD = 56;
const INK = '#16080a';
const WHITE = '#ffffff';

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

function Bolt({ size = 26, color }) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24">
      <path d="M13.5 2 L4 13.5 H11 L9.5 22 L20 9.5 H13 Z" fill={color} />
    </svg>
  );
}

function Brand({ tw, brand, accent }) {
  return (
    <div style={{ ...tw('flex items-center morph-[brand]'), position: 'absolute', left: PAD, top: 168, gap: 10 }}>
      <div style={{ display: 'flex', width: 38, height: 38, borderRadius: 11, backgroundColor: INK, alignItems: 'center', justifyContent: 'center' }}>
        <Bolt size={24} color={accent} />
      </div>
      <span style={{ fontSize: 28, fontWeight: 700, color: WHITE, letterSpacing: -0.8 }}>{brand}</span>
    </div>
  );
}

// Two stacked words, slanted for speed. Same markup at every size so the morph lines up.
function Title({ tw, lines, size, accent }) {
  return (
    <div style={{ ...tw('flex flex-col morph-[title]'), transform: 'skewX(-8deg)' }}>
      {lines.map((l, i) => (
        <span
          key={i}
          style={{
            fontSize: size,
            fontWeight: 700,
            lineHeight: 0.86,
            letterSpacing: -size * 0.045,
            color: i === 0 ? WHITE : accent,
          }}
        >
          {l}
        </span>
      ))}
    </div>
  );
}

function starPath(points = 18, outer = 50, inner = 44) {
  let d = '';
  for (let i = 0; i < points * 2; i++) {
    const r = i % 2 === 0 ? outer : inner;
    const a = (i / (points * 2)) * Math.PI * 2 - Math.PI / 2;
    d += `${i === 0 ? 'M' : 'L'}${(50 + Math.cos(a) * r).toFixed(2)} ${(50 + Math.sin(a) * r).toFixed(2)} `;
  }
  return d + 'Z';
}
const STAR = starPath();

// The discount starburst. `value` is the number node (a count() or a static counter()).
function Badge({ tw, size, accent, value, style = {} }) {
  return (
    <div
      style={{
        ...tw('flex flex-col items-center justify-center morph-[badge]'),
        position: 'relative',
        width: size,
        height: size,
        ...style,
      }}
    >
      <svg width={size} height={size} viewBox="0 0 100 100" style={{ position: 'absolute', left: 0, top: 0 }}>
        <path d={STAR} fill={accent} />
        <circle cx="50" cy="50" r="38" fill="none" stroke={INK} strokeWidth="1.1" strokeDasharray="2.4 2.4" opacity="0.35" />
      </svg>
      <span style={{ fontSize: size * 0.085, fontWeight: 700, color: INK, letterSpacing: size * 0.012, marginBottom: -size * 0.01 }}>UP TO</span>
      <div style={{ display: 'flex', fontSize: size * 0.3, fontWeight: 700, color: INK, letterSpacing: -size * 0.012, lineHeight: 1 }}>{value}</div>
      <span style={{ fontSize: size * 0.13, fontWeight: 700, color: INK, letterSpacing: -size * 0.003, marginTop: -size * 0.02 }}>OFF</span>
    </div>
  );
}

function Strike({ text, size, color }) {
  return (
    <div style={{ display: 'flex', position: 'relative', alignItems: 'center' }}>
      <span style={{ fontSize: size, fontWeight: 700, color, letterSpacing: -size * 0.02 }}>{text}</span>
      <div style={{ display: 'flex', position: 'absolute', left: -2, right: -2, top: '52%', height: Math.max(2, size * 0.1), backgroundColor: color, transform: 'rotate(-8deg)' }} />
    </div>
  );
}

function Stars({ size = 16, color }) {
  const d = 'M8 0.8 L10.1 5.4 L15.1 5.9 L11.3 9.2 L12.4 14.2 L8 11.6 L3.6 14.2 L4.7 9.2 L0.9 5.9 L5.9 5.4 Z';
  return (
    <div style={{ display: 'flex', gap: 2 }}>
      {[0, 1, 2, 3, 4].map((i) => (
        <svg key={i} width={size} height={size} viewBox="0 0 16 16">
          <path d={d} fill={color} />
        </svg>
      ))}
    </div>
  );
}

function ProductPanel({ tw, p, i, size }) {
  return (
    <div
      style={{
        ...tw(`flex items-center justify-center morph-[p${i}]`),
        width: size,
        height: size,
        borderRadius: size * 0.16,
        backgroundImage: `linear-gradient(160deg, ${shade(p.color, 0.9)}, ${shade(p.color, 0.74)})`,
      }}
    >
      <Product kind={p.kind} color={p.color} size={size * 0.9} uid={`p${i}`} />
    </div>
  );
}

function parseTime(s) {
  const parts = String(s || '0').split(':').map((n) => parseInt(n, 10) || 0);
  while (parts.length < 3) parts.unshift(0);
  return parts[0] * 3600 + parts[1] * 60 + parts[2];
}

// Two-digit block. When the value changes, the old number slides up and out while
// the new one rolls in from below (p = 0..1 through the tick).
function TimeBlock({ value, prev, p, label, accent }) {
  const pad = (n) => String(Math.max(0, n)).padStart(2, '0');
  const rolling = prev !== value && p < 1;
  const e = 1 - Math.pow(1 - Math.min(1, p), 3);
  const H = 136;
  const glyph = (text, y, o) => (
    <span style={{ display: 'flex', position: 'absolute', left: 0, top: y, width: 168, height: H, alignItems: 'center', justifyContent: 'center', opacity: o }}>
      {text}
    </span>
  );
  return (
    <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 10 }}>
      <div
        style={{
          display: 'flex',
          position: 'relative',
          width: 168,
          height: H,
          borderRadius: 24,
          backgroundColor: INK,
          fontSize: 92,
          fontWeight: 700,
          color: WHITE,
          letterSpacing: -2,
          overflow: 'hidden',
        }}
      >
        {rolling ? glyph(pad(prev), -e * H * 0.6, 1 - e) : null}
        {glyph(pad(value), rolling ? (1 - e) * H * 0.6 : 0, rolling ? e : 1)}
        <div style={{ display: 'flex', position: 'absolute', left: 0, top: H / 2 - 1, width: 168, height: 2, backgroundColor: 'rgba(0,0,0,0.55)' }} />
      </div>
      <span style={{ fontSize: 18, fontWeight: 700, color: accent, letterSpacing: 3 }}>{label}</span>
    </div>
  );
}

/* ------------------------------------------------------------------ template */

const defaultProducts = [
  { name: 'Aero Runner 2', kind: 'sneaker', price: 77.4, oldPrice: 129, color: '#2f6bff', rating: 4.8 },
  { name: 'Pulse ANC Headphones', kind: 'headphones', price: 119.4, oldPrice: 199, color: '#26262b', rating: 4.9 },
  { name: 'Field Watch 38mm', kind: 'watch', price: 149.4, oldPrice: 249, color: '#0f8a6c', rating: 4.7 },
];

export default function FlashSaleStory({
  scenes,
  counter,
  brand = 'VOLTA',
  headline = 'FLASH SALE',
  discount = 40,
  tagline = 'Sitewide. Today only.',
  products = defaultProducts,
  endsIn = '05:42:18',
  code = 'FLASH40',
  cta = 'Shop the sale',
  accent = '#ffe14a',
  background = '#ff2d46',
}) {
  const words = String(headline).split(/\s+/);
  const lines = words.length > 1 ? [words.slice(0, Math.ceil(words.length / 2)).join(' '), words.slice(Math.ceil(words.length / 2)).join(' ')] : [headline, ''];
  const items = products.slice(0, 3).map((p, i) => ({ kind: ['sneaker', 'headphones', 'watch'][i], ...p }));
  const total = parseTime(endsIn);
  const staticBadge = counter(discount, { suffix: '%' });

  // Small title + corner badge shared by scenes 2 and 3
  const SMALL_TITLE = 56;
  const BADGE_SM = 150;

  return scenes(
    [
      {
        // 1. Hook: huge FLASH SALE, the discount counts up inside the starburst
        duration: 2600,
        render: ({ tw, count }) => (
          <div style={tw('flex w-full h-full relative')}>
            <Brand tw={tw} brand={brand} accent={accent} />
            <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', position: 'absolute', left: 0, top: 236, width: 720 }}>
              <div
                style={{
                  ...tw('flex items-center ease-spring enter-zoom-in/150/500'),
                  gap: 8,
                  padding: '10px 20px',
                  borderRadius: 999,
                  backgroundColor: INK,
                  marginBottom: 26,
                }}
              >
                <Bolt size={22} color={accent} />
                <span style={{ fontSize: 22, fontWeight: 700, color: WHITE, letterSpacing: 2.5 }}>24 HOURS ONLY</span>
              </div>
              <Title tw={tw} lines={lines} size={150} accent={accent} />
              <div style={{ display: 'flex', marginTop: 34 }}>
                <Badge tw={tw} size={320} accent={accent} value={count(discount, { start: 250, duration: 1500, suffix: '%', ease: 'out-expo' })} />
              </div>
              <span style={{ ...tw('ease-out enter-fade-in-up/900/450'), fontSize: 30, fontWeight: 700, color: WHITE, letterSpacing: -0.6, marginTop: 26 }}>
                {tagline}
              </span>
            </div>
          </div>
        ),
      },
      {
        // 2. Deals: the badge becomes a corner sticker, three products slide in with prices dropping
        duration: 3400,
        transitionDuration: 600,
        morphDuration: 800,
        render: ({ tw, count }) => (
          <div style={tw('flex w-full h-full relative')}>
            <Brand tw={tw} brand={brand} accent={accent} />
            <div style={{ display: 'flex', position: 'absolute', left: PAD + 4, top: 228 }}>
              <Title tw={tw} lines={lines} size={SMALL_TITLE} accent={accent} />
            </div>
            <Badge tw={tw} size={BADGE_SM} accent={accent} value={staticBadge} style={{ position: 'absolute', left: 720 - PAD - BADGE_SM + 6, top: 168 }} />
            <div style={{ display: 'flex', flexDirection: 'column', position: 'absolute', left: PAD, top: 360, width: 608, gap: 18 }}>
              {items.map((p, i) => {
                const at = 650 + i * 170;
                const off = Math.round((1 - p.price / p.oldPrice) * 100);
                return (
                  <div
                    key={i}
                    style={{
                      ...tw(`flex items-center ease-spring enter-fade-in/${at}/250 enter-slide-left/${at}/600`),
                      position: 'relative',
                      gap: 22,
                      padding: 16,
                      borderRadius: 30,
                      backgroundColor: WHITE,
                      boxShadow: '0 10px 30px rgba(80,0,10,0.25)',
                    }}
                  >
                    <ProductPanel tw={tw} p={p} i={i} size={164} />
                    <div style={{ display: 'flex', flexDirection: 'column', width: 380 }}>
                      <span style={{ fontSize: 29, fontWeight: 700, color: INK, letterSpacing: -0.9, lineHeight: 1.1 }}>{p.name}</span>
                      <div style={{ display: 'flex', alignItems: 'center', gap: 8, marginTop: 8 }}>
                        <Stars size={16} color="#f59e0b" />
                        <span style={{ fontSize: 17, fontWeight: 700, color: '#78716c' }}>{`${p.rating ?? 4.8} · Free shipping`}</span>
                      </div>
                      <div style={{ display: 'flex', alignItems: 'center', gap: 14, marginTop: 12 }}>
                        <div style={{ display: 'flex', fontSize: 46, fontWeight: 700, color: background, letterSpacing: -1.6, lineHeight: 1 }}>
                          {count(p.price, { from: p.oldPrice, start: at + 350, duration: 1300, decimals: 2, prefix: '$', ease: 'out-cubic' })}
                        </div>
                        <Strike text={money(p.oldPrice)} size={24} color="#a8a29e" />
                      </div>
                    </div>
                    <div
                      style={{
                        ...tw(`flex ease-spring enter-zoom-in/${at + 500}/450`),
                        position: 'absolute',
                        left: 8,
                        top: 8,
                        padding: '5px 12px',
                        borderRadius: 10,
                        backgroundColor: INK,
                      }}
                    >
                      <span style={{ fontSize: 19, fontWeight: 700, color: accent }}>{`-${off}%`}</span>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        ),
      },
      {
        // 3. Countdown + CTA: products shrink into a row, the badge lands on the button, a finger taps it
        duration: 3800,
        transitionDuration: 600,
        morphDuration: 800,
        render: ({ tw, frame, pointer }) => {
          const ms = (frame / 30) * 1000;
          // One tick a second, each tick eases over 280ms so the digits roll
          const ticks = Math.floor(ms / 1000);
          const p = (ms % 1000) / 320;
          const now = Math.max(0, total - ticks);
          const before = ticks > 0 ? now + 1 : now;
          const parts = (t) => [Math.floor(t / 3600), Math.floor((t % 3600) / 60), t % 60];
          const [hh, mm, ss] = parts(now);
          const [ph, pm, ps] = parts(before);
          const TAP = 2150;
          const press = ms > TAP - 120 && ms < TAP + 200 ? 0.95 : 1;
          const flash = Math.max(0, 1 - Math.abs(ms - TAP - 80) / 260);
          return (
            <div style={tw('flex w-full h-full relative')}>
              <Brand tw={tw} brand={brand} accent={accent} />
              <div style={{ display: 'flex', position: 'absolute', left: PAD + 4, top: 228 }}>
                <Title tw={tw} lines={lines} size={SMALL_TITLE} accent={accent} />
              </div>

              {/* Product row */}
              <div style={{ display: 'flex', position: 'absolute', left: PAD, top: 352, width: 608, justifyContent: 'space-between' }}>
                {items.map((p, i) => (
                  <div key={i} style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', width: 184 }}>
                    <ProductPanel tw={tw} p={p} i={i} size={150} />
                    <div style={{ ...tw(`flex items-center ease-out enter-fade-in-up/${800 + i * 90}/400`), gap: 8, marginTop: 12 }}>
                      <span style={{ fontSize: 28, fontWeight: 700, color: WHITE, letterSpacing: -0.8 }}>{money(p.price)}</span>
                      <Strike text={money(p.oldPrice)} size={17} color="rgba(255,255,255,0.7)" />
                    </div>
                  </div>
                ))}
              </div>

              {/* Countdown */}
              <div style={{ ...tw('flex flex-col items-center ease-out enter-fade-in/700/400 enter-slide-up/700/500'), position: 'absolute', left: 0, top: 580, width: 720 }}>
                <span style={{ fontSize: 24, fontWeight: 700, color: WHITE, letterSpacing: 5, marginBottom: 14 }}>ENDS IN</span>
                <div style={{ display: 'flex', alignItems: 'flex-start', gap: 10 }}>
                  <TimeBlock value={hh} prev={ph} p={p} label="HRS" accent={accent} />
                  <span style={{ fontSize: 80, fontWeight: 700, color: accent, marginTop: 18 }}>:</span>
                  <TimeBlock value={mm} prev={pm} p={p} label="MIN" accent={accent} />
                  <span style={{ fontSize: 80, fontWeight: 700, color: accent, marginTop: 18 }}>:</span>
                  <TimeBlock value={ss} prev={ps} p={p} label="SEC" accent={accent} />
                </div>
              </div>

              {/* CTA */}
              <div
                style={{
                  ...tw('flex items-center justify-center ease-spring enter-fade-in/1000/300 enter-scale-in/1000/600'),
                  position: 'absolute',
                  left: PAD,
                  top: 880,
                  width: 608,
                  height: 104,
                  gap: 14,
                  borderRadius: 52,
                  backgroundColor: INK,
                  transform: `scale(${press})`,
                  boxShadow: `0 0 0 ${6 * flash}px ${accent}`,
                }}
              >
                <span style={{ fontSize: 38, fontWeight: 700, color: WHITE, letterSpacing: -1 }}>{cta}</span>
                <svg width="30" height="30" viewBox="0 0 24 24">
                  <path d="M5 12 H19 M13 6 L19 12 L13 18" stroke={accent} strokeWidth="3" fill="none" strokeLinecap="round" strokeLinejoin="round" />
                </svg>
              </div>
              <Badge tw={tw} size={124} accent={accent} value={staticBadge} style={{ position: 'absolute', left: 720 - PAD - 92, top: 806 }} />
              <div style={{ ...tw('flex items-center justify-center ease-out enter-fade-in/1300/400'), position: 'absolute', left: 0, top: 1000, width: 720, gap: 10 }}>
                <span style={{ fontSize: 22, color: 'rgba(255,255,255,0.85)' }}>Use code</span>
                <div style={{ display: 'flex', padding: '3px 12px', borderRadius: 8, border: `2px dashed ${accent}` }}>
                  <span style={{ fontSize: 22, fontWeight: 700, color: accent, letterSpacing: 1.5 }}>{code}</span>
                </div>
                <span style={{ fontSize: 22, color: 'rgba(255,255,255,0.85)' }}>at checkout</span>
              </div>

              {pointer(
                [
                  { x: 560, y: 1400 },
                  { x: 560, y: 1400, at: 1200 },
                  { x: 300, y: 934, at: TAP, click: true },
                  { x: 300, y: 934, at: 2700 },
                  { x: 600, y: 1420, at: 3500 },
                ],
                { type: 'touch', size: 54, fade: true, move: 800, color: 'rgba(255,255,255,0.95)', outline: INK, rippleColor: accent, rippleSize: 60 }
              )}
            </div>
          );
        },
      },
    ],
    {
      background: ({ progress }) => {
        // Sun rays turn one segment (30deg) per loop, so the seam is invisible
        const rays = Array.from({ length: 12 }).map((_, i) => {
          const a0 = (i / 12) * Math.PI * 2;
          const a1 = a0 + Math.PI / 12;
          return `M800 800 L${800 + Math.cos(a0) * 1200} ${800 + Math.sin(a0) * 1200} L${800 + Math.cos(a1) * 1200} ${800 + Math.sin(a1) * 1200} Z`;
        });
        return (
          <div
            style={{
              display: 'flex',
              width: '100%',
              height: '100%',
              position: 'relative',
              overflow: 'hidden',
              backgroundImage: `radial-gradient(circle at 50% 45%, ${shade(background, 0.12)} 0%, ${background} 45%, ${shade(background, -0.28)} 100%)`,
            }}
          >
            <svg
              width="1600"
              height="1600"
              viewBox="0 0 1600 1600"
              style={{ position: 'absolute', left: 360 - 800, top: 600 - 800, transform: `rotate(${progress * 30}deg)` }}
            >
              {rays.map((d, i) => (
                <path key={i} d={d} fill="#ffffff" opacity="0.07" />
              ))}
            </svg>
          </div>
        );
      },
      loop: true,
      transition: 'fade',
      transitionDuration: 600,
    }
  );
}
