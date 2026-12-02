export const meta = {
  name: 'shop-the-look',
  description: 'A 2:3 Pinterest pin: a styled room with pulsing hotspots, where each piece in turn lifts out into a product card while the rest dims, then everything gathers into a shopping list with a total and a call to action',
  type: 'video',
  size: { width: 1000, height: 1500 },
  // 2400 + 3 x 2100 + 2900 - 4 x 600 (transition overlaps) = 9200ms
  video: { fps: 30, duration: 9.2 },
  props: {
    brand: 'string?',
    title: 'string?',
    kicker: 'string?',
    products: '{name: string, price: number, oldPrice?: number, color: string, kind: string, category?: string}[]?',
    note: 'string?',
    cta: 'string?',
    url: 'string?',
    accent: 'string?',
  },
};

// Pinterest pin, 2:3 at 1000 x 1500. Key content stays inside 70px side margins and above y = 1400.
const W = 1000;
const INK = '#2b2520';
const MUTED = '#8a7d6f';
const WALL = '#efe7dc';
const FLOOR = '#e2d4c1';
const PAPER = '#fbf8f3';
const FLOOR_Y = 1070;

// ---------- colour helpers ----------
function hexToRgb(hex) {
  const h = hex.replace('#', '');
  const n = parseInt(h.length === 3 ? h.split('').map((c) => c + c).join('') : h, 16);
  return [(n >> 16) & 255, (n >> 8) & 255, n & 255];
}
// Mix a colour towards white (k > 0) or black (k < 0)
function tone(hex, k) {
  const [r, g, b] = hexToRgb(hex);
  const t = k > 0 ? 255 : 0;
  const a = Math.abs(k);
  const c = (v) => Math.round(v + (t - v) * a).toString(16).padStart(2, '0');
  return `#${c(r)}${c(g)}${c(b)}`;
}
const money = (n) => `$${n.toFixed(2)}`;

// Struck-through old price (a drawn line, so it fades with its parent)
function Strike({ text, size, color }) {
  return (
    <div style={{ display: 'flex', position: 'relative', alignItems: 'center' }}>
      <span style={{ fontSize: size, color }}>{text}</span>
      <div style={{ display: 'flex', position: 'absolute', left: -2, right: -2, top: '52%', height: Math.max(2, size * 0.07), backgroundColor: color }} />
    </div>
  );
}

// ---------- product illustrations ----------
// Each kind has a natural size (its viewBox) and a hotspot position (fraction of its box)
const KINDS = {
  lamp: { w: 200, h: 660, spot: [0.5, 0.13] },
  chair: { w: 400, h: 400, spot: [0.5, 0.3] },
  plant: { w: 220, h: 540, spot: [0.45, 0.22] },
  vase: { w: 180, h: 300, spot: [0.5, 0.45] },
};
const kindOf = (k) => KINDS[k] || KINDS.vase;

function Lamp({ color, id }) {
  return (
    <svg width="100%" height="100%" viewBox="0 0 200 660">
      <defs>
        <linearGradient id={`${id}s`} x1="0" y1="0" x2="1" y2="0">
          <stop offset="0" stopColor={tone(color, -0.12)} />
          <stop offset="0.45" stopColor={tone(color, 0.35)} />
          <stop offset="1" stopColor={tone(color, -0.18)} />
        </linearGradient>
        <radialGradient id={`${id}g`} cx="0.5" cy="0" r="0.8">
          <stop offset="0" stopColor="#fff4d6" stopOpacity="0.9" />
          <stop offset="1" stopColor="#fff4d6" stopOpacity="0" />
        </radialGradient>
      </defs>
      <ellipse cx="100" cy="652" rx="86" ry="7" fill="#000" opacity="0.12" />
      {/* light pool under the shade */}
      <path d="M48 222 L152 222 L196 420 L4 420 Z" fill={`url(#${id}g)`} opacity="0.55" />
      {/* tripod legs */}
      <path d="M100 360 L34 650" stroke="#8a6a4a" strokeWidth="9" strokeLinecap="round" />
      <path d="M100 360 L166 650" stroke="#8a6a4a" strokeWidth="9" strokeLinecap="round" />
      <path d="M100 360 L104 652" stroke="#6f5338" strokeWidth="8" strokeLinecap="round" />
      <path d="M100 360 L34 650" stroke="#b08b64" strokeWidth="3" strokeLinecap="round" opacity="0.6" />
      {/* brass pole */}
      <rect x="96" y="210" width="8" height="160" rx="4" fill="#b8955a" />
      <circle cx="100" cy="362" r="10" fill="#a8844c" />
      {/* drum shade */}
      <path d="M58 40 L142 40 L176 224 L24 224 Z" fill={`url(#${id}s)`} />
      <path d="M58 40 L142 40 L146 60 L54 60 Z" fill="#fff" opacity="0.18" />
      <ellipse cx="100" cy="224" rx="76" ry="9" fill={tone(color, -0.3)} />
      <ellipse cx="100" cy="222" rx="66" ry="5" fill="#fff1cc" opacity="0.9" />
    </svg>
  );
}

function Chair({ color, id }) {
  const dots = [];
  for (let i = 0; i < 70; i++) {
    const x = 50 + ((i * 53) % 300);
    const y = 60 + ((i * 37) % 260);
    dots.push(<circle key={i} cx={x} cy={y} r={2.2 + (i % 3) * 0.6} fill="#fff" opacity={0.16 + (i % 4) * 0.04} />);
  }
  return (
    <svg width="100%" height="100%" viewBox="0 0 400 400">
      <defs>
        <linearGradient id={`${id}b`} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor={tone(color, 0.22)} />
          <stop offset="1" stopColor={tone(color, -0.12)} />
        </linearGradient>
        <linearGradient id={`${id}a`} x1="0" y1="0" x2="1" y2="0">
          <stop offset="0" stopColor={tone(color, -0.08)} />
          <stop offset="1" stopColor={tone(color, 0.14)} />
        </linearGradient>
        <clipPath id={`${id}c`}>
          <rect x="44" y="34" width="312" height="300" rx="120" />
        </clipPath>
      </defs>
      <ellipse cx="200" cy="390" rx="176" ry="10" fill="#000" opacity="0.13" />
      {/* legs */}
      <path d="M86 320 L74 386" stroke="#7a5a3c" strokeWidth="12" strokeLinecap="round" />
      <path d="M314 320 L326 386" stroke="#7a5a3c" strokeWidth="12" strokeLinecap="round" />
      <path d="M150 326 L146 380" stroke="#5f4530" strokeWidth="10" strokeLinecap="round" />
      <path d="M250 326 L254 380" stroke="#5f4530" strokeWidth="10" strokeLinecap="round" />
      {/* back */}
      <rect x="44" y="34" width="312" height="300" rx="120" fill={`url(#${id}b)`} />
      <g clipPath={`url(#${id}c)`}>{dots}</g>
      {/* arms */}
      <rect x="22" y="170" width="96" height="166" rx="48" fill={`url(#${id}a)`} />
      <rect x="282" y="170" width="96" height="166" rx="48" fill={`url(#${id}a)`} />
      <rect x="34" y="178" width="34" height="80" rx="17" fill="#fff" opacity="0.16" />
      {/* seat cushion */}
      <rect x="92" y="238" width="216" height="88" rx="40" fill={tone(color, 0.12)} />
      <rect x="110" y="246" width="150" height="20" rx="10" fill="#fff" opacity="0.18" />
      {/* throw pillow */}
      <rect x="150" y="168" width="104" height="84" rx="30" fill="#f4ece0" transform="rotate(-8 202 210)" />
      <path d="M160 214 L246 202" stroke="#d9c9b2" strokeWidth="3" transform="rotate(-8 202 210)" />
    </svg>
  );
}

function Plant({ color, id }) {
  const leaves = [];
  const clusters = [
    [110, 110, 64],
    [62, 170, 52],
    [160, 176, 54],
    [104, 220, 46],
    [150, 70, 36],
  ];
  let n = 0;
  clusters.forEach(([cx, cy, r], c) => {
    for (let i = 0; i < 16; i++) {
      const a = (i / 16) * Math.PI * 2 + c;
      const d = r * (0.35 + ((i * 7 + c) % 5) * 0.14);
      const x = cx + Math.cos(a) * d;
      const y = cy + Math.sin(a) * d * 0.8;
      const rot = (a * 180) / Math.PI + 90;
      const fills = ['#7f8f66', '#95a37a', '#6c7c55', '#a9b58e'];
      leaves.push(<ellipse key={n++} cx={x} cy={y} rx="7" ry="19" fill={fills[(i + c) % 4]} transform={`rotate(${rot} ${x} ${y})`} />);
    }
  });
  return (
    <svg width="100%" height="100%" viewBox="0 0 220 540">
      <defs>
        <linearGradient id={`${id}p`} x1="0" y1="0" x2="1" y2="0">
          <stop offset="0" stopColor={tone(color, -0.15)} />
          <stop offset="0.4" stopColor={tone(color, 0.18)} />
          <stop offset="1" stopColor={tone(color, -0.22)} />
        </linearGradient>
      </defs>
      <ellipse cx="110" cy="532" rx="80" ry="7" fill="#000" opacity="0.13" />
      {/* trunk */}
      <path d="M110 400 C104 340 120 300 108 240 C100 200 116 170 110 130" stroke="#6b5440" strokeWidth="9" fill="none" strokeLinecap="round" />
      <path d="M109 260 C90 230 76 200 66 176" stroke="#6b5440" strokeWidth="6" fill="none" strokeLinecap="round" />
      <path d="M112 230 C130 210 148 196 158 178" stroke="#6b5440" strokeWidth="6" fill="none" strokeLinecap="round" />
      {leaves}
      {/* pot */}
      <path d="M30 392 L190 392 L168 528 L52 528 Z" fill={`url(#${id}p)`} />
      <rect x="22" y="378" width="176" height="30" rx="8" fill={tone(color, 0.08)} />
      <rect x="22" y="378" width="176" height="8" rx="4" fill="#fff" opacity="0.2" />
    </svg>
  );
}

function Vase({ color, id }) {
  return (
    <svg width="100%" height="100%" viewBox="0 0 180 300">
      <defs>
        <linearGradient id={`${id}v`} x1="0" y1="0" x2="1" y2="0">
          <stop offset="0" stopColor={tone(color, -0.18)} />
          <stop offset="0.4" stopColor={tone(color, 0.25)} />
          <stop offset="1" stopColor={tone(color, -0.25)} />
        </linearGradient>
      </defs>
      <ellipse cx="90" cy="294" rx="64" ry="6" fill="#000" opacity="0.13" />
      <path d="M90 20 C84 60 70 70 60 96" stroke="#8a7a5c" strokeWidth="3" fill="none" />
      <path d="M90 20 C100 50 116 60 126 80" stroke="#8a7a5c" strokeWidth="3" fill="none" />
      <path d="M68 100 C40 130 24 180 30 230 C36 274 60 292 90 292 C120 292 144 274 150 230 C156 180 140 130 112 100 L112 70 L68 70 Z" fill={`url(#${id}v)`} />
      <ellipse cx="90" cy="70" rx="22" ry="6" fill={tone(color, -0.35)} />
    </svg>
  );
}

function ProductArt({ kind, color, id }) {
  if (kind === 'lamp') return <Lamp color={color} id={id} />;
  if (kind === 'chair') return <Chair color={color} id={id} />;
  if (kind === 'plant') return <Plant color={color} id={id} />;
  return <Vase color={color} id={id} />;
}

// A product drawn at a given scale, tagged so it morphs between scenes
function Product({ tw, p, i, scale, style = {} }) {
  const k = kindOf(p.kind);
  return (
    <div style={{ ...tw(`flex morph-[p${i}]`), width: k.w * scale, height: k.h * scale, ...style }}>
      <ProductArt kind={p.kind} color={p.color} id={`k${i}`} />
    </div>
  );
}

// Where each product stands in the room: horizontal centre and floor line
const SLOTS = [
  { cx: 215, bottom: FLOOR_Y + 12 },
  { cx: 505, bottom: FLOOR_Y + 22 },
  { cx: 812, bottom: FLOOR_Y + 12 },
];

function slotBox(p, i) {
  const k = kindOf(p.kind);
  const s = SLOTS[i];
  return { left: s.cx - k.w / 2, top: s.bottom - k.h, w: k.w, h: k.h };
}

// ---------- shared pieces ----------
function Brand({ tw, brand, accent }) {
  return (
    <div style={{ ...tw('flex items-center'), position: 'absolute', left: 70, top: 64, gap: 12 }}>
      <svg width="34" height="34" viewBox="0 0 34 34">
        <path d="M4 32 L4 16 A13 13 0 0 1 30 16 L30 32 Z" fill={accent} />
        <circle cx="17" cy="17" r="5" fill={WALL} />
      </svg>
      <span style={{ fontSize: 28, fontWeight: 700, color: INK, letterSpacing: -0.6 }}>{brand}</span>
    </div>
  );
}

function Room({ accent }) {
  return (
    <div style={{ display: 'flex', position: 'absolute', left: 0, top: 0, width: W, height: 1500 }}>
      {/* floor */}
      <div style={{ display: 'flex', position: 'absolute', left: 0, top: FLOOR_Y, width: W, height: 1500 - FLOOR_Y, backgroundColor: FLOOR }} />
      <div style={{ display: 'flex', position: 'absolute', left: 0, top: FLOOR_Y - 14, width: W, height: 14, backgroundColor: '#e8dccc' }} />
      {/* arched niche */}
      <div
        style={{
          display: 'flex',
          position: 'absolute',
          left: 300,
          top: 330,
          width: 420,
          height: FLOOR_Y - 14 - 330,
          borderTopLeftRadius: 210,
          borderTopRightRadius: 210,
          backgroundImage: 'linear-gradient(180deg, #e5d8c6 0%, #e9dece 100%)',
        }}
      />
      {/* framed print */}
      <div style={{ display: 'flex', position: 'absolute', left: 445, top: 420, width: 130, height: 168, padding: 10, backgroundColor: '#f8f3ea', border: '5px solid #9b7b58' }}>
        <svg width="100%" height="100%" viewBox="0 0 100 138">
          <rect width="100" height="138" fill="#f1e6d6" />
          <circle cx="50" cy="62" r="26" fill={accent} opacity="0.85" />
          <path d="M0 98 C30 84 60 108 100 92 L100 138 L0 138 Z" fill="#b9a27f" />
        </svg>
      </div>
      {/* jute rug */}
      <svg width="760" height="140" viewBox="0 0 760 140" style={{ position: 'absolute', left: 130, top: FLOOR_Y + 6 }}>
        <ellipse cx="380" cy="60" rx="370" ry="54" fill="#cdb592" />
        <ellipse cx="380" cy="60" rx="330" ry="44" fill="none" stroke="#bfa47e" strokeWidth="3" />
        <ellipse cx="380" cy="60" rx="290" ry="35" fill="none" stroke="#bfa47e" strokeWidth="3" />
      </svg>
    </div>
  );
}

function Hotspot({ tw, x, y, delay }) {
  return (
    <div style={{ display: 'flex', position: 'absolute', left: x - 30, top: y - 30, width: 60, height: 60, alignItems: 'center', justifyContent: 'center' }}>
      <div
        style={{
          ...tw(`flex absolute ease-out enter-fade-in/${delay}/300 loop-ping/1400`),
          width: 60,
          height: 60,
          borderRadius: 30,
          backgroundColor: 'rgba(255,255,255,0.7)',
        }}
      />
      <div
        style={{
          ...tw(`flex items-center justify-center ease-spring enter-scale-in/${delay}/600 enter-fade-in/${delay}/200`),
          width: 30,
          height: 30,
          borderRadius: 15,
          backgroundColor: '#ffffff',
          boxShadow: '0 2px 8px rgba(43,37,32,0.3)',
        }}
      >
        <div style={{ display: 'flex', width: 12, height: 12, borderRadius: 6, backgroundColor: INK }} />
      </div>
    </div>
  );
}

function Title({ tw, title, size = 70 }) {
  return (
    <span style={{ ...tw('flex self-start morph-[title]'), fontSize: size, fontWeight: 700, color: INK, letterSpacing: -size * 0.04, lineHeight: 1.0 }}>
      {title}
    </span>
  );
}

// The room with all products in place; `focus` lifts one out, the rest dim
function Composition({ tw, products, focus = -1 }) {
  return products.map((p, i) => {
    if (i === focus) return null;
    const b = slotBox(p, i);
    return <Product key={i} tw={tw} p={p} i={i} scale={1} style={{ position: 'absolute', left: b.left, top: b.top, opacity: focus >= 0 ? 0.32 : 1 }} />;
  });
}

// ---------- scenes ----------
function Hero({ tw, brand, title, kicker, products, accent, note }) {
  return (
    <div style={tw('flex w-full h-full relative')}>
      <Room accent={accent} />
      <Brand tw={tw} brand={brand} accent={accent} />
      <div style={{ display: 'flex', flexDirection: 'column', position: 'absolute', left: 70, top: 150, alignItems: 'flex-start' }}>
        <span style={{ ...tw('ease-out enter-fade-in/200/500'), fontSize: 22, fontWeight: 700, color: accent, letterSpacing: 4, marginBottom: 16 }}>
          {kicker.toUpperCase()}
        </span>
        <Title tw={tw} title={title} />
      </div>
      <Composition tw={tw} products={products} />
      {products.map((p, i) => {
        const b = slotBox(p, i);
        const k = kindOf(p.kind);
        return <Hotspot key={i} tw={tw} x={b.left + b.w * k.spot[0]} y={b.top + b.h * k.spot[1]} delay={750 + i * 140} />;
      })}
      <div style={{ ...tw('flex items-center ease-out enter-fade-in/800/500 enter-slide-up/800/500'), position: 'absolute', left: 70, top: 1260, gap: 14 }}>
        <div style={{ display: 'flex', width: 22, height: 22, borderRadius: 11, backgroundColor: '#fff', alignItems: 'center', justifyContent: 'center' }}>
          <div style={{ display: 'flex', width: 9, height: 9, borderRadius: 5, backgroundColor: INK }} />
        </div>
        <span style={{ fontSize: 34, fontWeight: 700, color: INK, letterSpacing: -0.8 }}>{note}</span>
      </div>
      <span style={{ ...tw('ease-out enter-fade-in/950/500'), position: 'absolute', left: 70, top: 1310, fontSize: 24, color: MUTED }}>
        {products.length} pieces · {money(products.reduce((s, p) => s + p.price, 0))} for the whole look
      </span>
    </div>
  );
}

function Focus({ tw, count, brand, title, kicker, products, accent, index }) {
  const p = products[index];
  const k = kindOf(p.kind);
  // Fit the product into the hero area, keeping its shape
  const scale = Math.min(560 / k.w, 600 / k.h, 1.4);
  const w = k.w * scale;
  const h = k.h * scale;
  const BOTTOM = 1000;
  const off = p.oldPrice ? Math.round((1 - p.price / p.oldPrice) * 100) : 0;
  return (
    <div style={tw('flex w-full h-full relative')}>
      <Room accent={accent} />
      {/* scrim: the room dims while one piece is in focus */}
      <div style={{ display: 'flex', position: 'absolute', left: 0, top: 0, width: W, height: 1500, backgroundColor: WALL, opacity: 0.72 }} />
      <Brand tw={tw} brand={brand} accent={accent} />
      <div style={{ display: 'flex', flexDirection: 'column', position: 'absolute', left: 70, top: 150, alignItems: 'flex-start' }}>
        <span style={{ fontSize: 22, fontWeight: 700, color: accent, letterSpacing: 4, marginBottom: 16, opacity: 0.5 }}>{kicker.toUpperCase()}</span>
        <Title tw={tw} title={title} />
      </div>
      <Composition tw={tw} products={products} focus={index} />
      {/* soft glow behind the lifted piece */}
      <div
        style={{
          ...tw('flex ease-out enter-fade-in/300/700'),
          position: 'absolute',
          left: 500 - 340,
          top: BOTTOM - h / 2 - 340,
          width: 680,
          height: 680,
          borderRadius: 340,
          backgroundImage: 'radial-gradient(circle, rgba(255,252,246,1) 0%, rgba(255,252,246,0.85) 40%, rgba(255,252,246,0) 70%)',
        }}
      />
      {/* product card */}
      <div
        style={{
          ...tw('flex flex-col ease-out enter-fade-in/350/450 enter-slide-up/350/600'),
          position: 'absolute',
          left: 70,
          top: 930,
          width: 860,
          height: 450,
          padding: '104px 52px 44px',
          borderRadius: 32,
          backgroundColor: PAPER,
          boxShadow: '0 18px 40px rgba(73,55,36,0.14)',
        }}
      >
        <div style={{ display: 'flex', alignItems: 'center', gap: 14 }}>
          <span style={{ fontSize: 22, fontWeight: 700, color: accent, letterSpacing: 3 }}>
            {`0${index + 1} / 0${products.length}`}
          </span>
          <span style={{ fontSize: 22, fontWeight: 700, color: MUTED, letterSpacing: 3 }}>{(p.category || p.kind).toUpperCase()}</span>
        </div>
        <span style={{ fontSize: 52, fontWeight: 700, color: INK, letterSpacing: -1.8, lineHeight: 1.05, marginTop: 12 }}>{p.name}</span>
        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginTop: 'auto' }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: 16 }}>
            <div style={{ display: 'flex', fontSize: 46, fontWeight: 700, color: INK, letterSpacing: -1.2 }}>
              {count(p.price, { decimals: 2, prefix: '$', start: 700, duration: 900 })}
            </div>
            {p.oldPrice ? (
              <Strike text={money(p.oldPrice)} size={30} color={MUTED} />
            ) : null}
            {off > 0 ? (
              <div style={{ ...tw('flex ease-spring enter-scale-in/1100/500'), padding: '6px 12px', borderRadius: 10, backgroundColor: accent }}>
                <span style={{ fontSize: 22, fontWeight: 700, color: '#fff' }}>-{off}%</span>
              </div>
            ) : null}
          </div>
          <div style={{ ...tw('flex items-center ease-spring enter-scale-in/900/600 enter-fade-in/900/200'), gap: 10, padding: '16px 28px', borderRadius: 999, backgroundColor: INK }}>
            <span style={{ fontSize: 28, fontWeight: 700, color: '#fff', letterSpacing: -0.3 }}>Shop</span>
            <svg width="20" height="18" viewBox="0 0 24 20">
              <path d="M2 10 H21 M13 2 L21 10 L13 18" stroke="#fff" strokeWidth="3" fill="none" strokeLinecap="round" strokeLinejoin="round" />
            </svg>
          </div>
        </div>
        <span style={{ fontSize: 22, color: MUTED, marginTop: 14 }}>Free shipping · Free returns for 30 days</span>
      </div>
      {/* the lifted product, standing on the card */}
      <Product tw={tw} p={p} i={index} scale={scale} style={{ position: 'absolute', left: 500 - w / 2, top: BOTTOM - h }} />
    </div>
  );
}

function List({ tw, count, brand, title, products, accent, cta, url }) {
  const total = products.reduce((s, p) => s + p.price, 0);
  const was = products.reduce((s, p) => s + (p.oldPrice || p.price), 0);
  return (
    <div style={tw('flex w-full h-full relative')}>
      <Brand tw={tw} brand={brand} accent={accent} />
      <div style={{ display: 'flex', flexDirection: 'column', position: 'absolute', left: 70, top: 160, alignItems: 'flex-start' }}>
        <span style={{ ...tw('ease-out enter-fade-in/500/500 enter-slide-up/500/500'), fontSize: 84, fontWeight: 700, color: INK, letterSpacing: -3.5, lineHeight: 1 }}>
          Shop the look
        </span>
        <div style={{ display: 'flex', marginTop: 14 }}>
          <Title tw={tw} title={title} size={34} />
        </div>
      </div>
      <div style={{ display: 'flex', flexDirection: 'column', position: 'absolute', left: 70, top: 380, width: 860 }}>
        {products.map((p, i) => {
          const k = kindOf(p.kind);
          const scale = Math.min(124 / k.w, 124 / k.h);
          return (
            <div key={i} style={{ display: 'flex', alignItems: 'center', height: 176, borderBottom: '2px solid #e2d6c6', gap: 28 }}>
              <div
                style={{
                  ...tw(`flex items-center justify-center ease-out enter-fade-in/${300 + i * 120}/500`),
                  width: 148,
                  height: 148,
                  borderRadius: 24,
                  backgroundColor: tone(p.color, 0.78),
                }}
              />
              <div style={{ display: 'flex', position: 'absolute', left: 74 - (k.w * scale) / 2, top: 88 - (k.h * scale) / 2 }}>
                <Product tw={tw} p={p} i={i} scale={scale} />
              </div>
              <div style={{ ...tw(`flex flex-col flex-1 ease-out enter-fade-in/${600 + i * 120}/500 enter-slide-left/${600 + i * 120}/500`), gap: 6 }}>
                <span style={{ fontSize: 36, fontWeight: 700, color: INK, letterSpacing: -1 }}>{p.name}</span>
                <span style={{ fontSize: 22, fontWeight: 700, color: MUTED, letterSpacing: 2.5 }}>{(p.category || p.kind).toUpperCase()}</span>
              </div>
              <div style={{ ...tw(`flex flex-col items-end ease-out enter-fade-in/${700 + i * 120}/500`), gap: 4 }}>
                <span style={{ fontSize: 36, fontWeight: 700, color: INK, letterSpacing: -0.8 }}>{money(p.price)}</span>
                {p.oldPrice ? <Strike text={money(p.oldPrice)} size={22} color={MUTED} /> : null}
              </div>
            </div>
          );
        })}
        <div style={{ ...tw('flex items-end justify-between ease-out enter-fade-in/1000/500'), marginTop: 34 }}>
          <div style={{ display: 'flex', flexDirection: 'column', gap: 6 }}>
            <span style={{ fontSize: 26, fontWeight: 700, color: MUTED, letterSpacing: 3 }}>TOTAL</span>
            {was > total ? <span style={{ fontSize: 24, color: accent, fontWeight: 700 }}>You save {money(was - total)}</span> : null}
          </div>
          <div style={{ display: 'flex', fontSize: 66, fontWeight: 700, color: INK, letterSpacing: -2.5 }}>
            {count(total, { decimals: 2, prefix: '$', start: 1000, duration: 1200 })}
          </div>
        </div>
        <div
          style={{
            ...tw('flex items-center justify-between ease-spring enter-scale-in/1400/600 enter-fade-in/1400/200'),
            marginTop: 40,
            padding: '30px 40px',
            borderRadius: 999,
            backgroundColor: INK,
          }}
        >
          <span style={{ fontSize: 36, fontWeight: 700, color: '#fff', letterSpacing: -0.6 }}>{cta}</span>
          <div style={{ display: 'flex', width: 56, height: 56, borderRadius: 28, alignItems: 'center', justifyContent: 'center', backgroundColor: accent }}>
            <svg width="26" height="22" viewBox="0 0 24 20">
              <path d="M2 10 H21 M13 2 L21 10 L13 18" stroke="#fff" strokeWidth="2.8" fill="none" strokeLinecap="round" strokeLinejoin="round" />
            </svg>
          </div>
        </div>
        <span style={{ ...tw('flex self-center ease-out enter-fade-in/1700/500'), fontSize: 24, color: MUTED, marginTop: 22 }}>{url}</span>
      </div>
    </div>
  );
}

export default function ShopTheLook({
  scenes,
  brand = 'Hearth & Field',
  title = 'The Slow Sunday Corner',
  kicker = 'Shop the look',
  products = [
    { name: 'Tripod Linen Lamp', price: 189, oldPrice: 240, color: '#e9d6b8', kind: 'lamp', category: 'Lighting' },
    { name: 'Bouclé Lounge Chair', price: 640, color: '#9aa383', kind: 'chair', category: 'Seating' },
    { name: 'Olive Tree, Clay Pot', price: 74, oldPrice: 89, color: '#b8683f', kind: 'plant', category: 'Greenery' },
  ],
  note = 'Tap a dot to shop each piece',
  cta = 'Shop the whole look',
  url = 'hearthandfield.co',
  accent = '#b8683f',
}) {
  const list = products.slice(0, 3);
  const common = { brand, title, kicker, products: list, accent };
  return scenes(
    [
      {
        // The styled room, with pulsing hotspots on each piece
        duration: 2400,
        render: ({ tw }) => <Hero tw={tw} {...common} note={note} />,
      },
      // Each piece lifts out of the room into a product card while the rest dims
      ...list.map((_, index) => ({
        duration: 2100,
        render: ({ tw, count }) => <Focus tw={tw} count={count} {...common} index={index} />,
      })),
      {
        // Everything gathers into a tidy shopping list
        duration: 2900,
        render: ({ tw, count }) => <List tw={tw} count={count} {...common} cta={cta} url={url} />,
      },
    ],
    {
      background: () => <div style={{ display: 'flex', width: '100%', height: '100%', backgroundColor: WALL }} />,
      loop: true,
      transition: 'fade',
      transitionDuration: 600,
      morphDuration: 900,
    }
  );
}
