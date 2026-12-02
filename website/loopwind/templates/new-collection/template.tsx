export const meta = {
  name: 'new-collection',
  description: 'An editorial 4:5 home-goods launch: each product lifts from a grid into a large arch with its material, colour swatches and a counting price, then the collection lines up on a shelf and a finger taps Shop the collection',
  type: 'video',
  size: { width: 1080, height: 1350 },
  // 2500 + 2300 + 2300 + 2300 + 2700 - 4 x 700 (transition overlaps) = 8900ms
  video: { fps: 30, duration: 8.9 },
  props: {
    brand: 'string?',
    label: 'string?',
    collection: 'string?',
    products: '{name: string, material: string, price: number, colors: string[], kind?: string}[]?',
    cta: 'string?',
    shipping: 'string?',
    currency: 'string?',
    paper: 'string?',
    ink: 'string?',
  },
};

const W = 1080;
const PAD = 72;

function hexToRgb(hex) {
  const h = hex.replace('#', '');
  const n = parseInt(h.length === 3 ? h.split('').map((c) => c + c).join('') : h, 16);
  return [(n >> 16) & 255, (n >> 8) & 255, n & 255];
}
// Blend colour a towards colour b by t (0..1)
function mix(a, b, t) {
  const A = hexToRgb(a);
  const B = hexToRgb(b);
  const c = A.map((v, i) => Math.round(v + (B[i] - v) * t));
  return `#${((1 << 24) | (c[0] << 16) | (c[1] << 8) | c[2]).toString(16).slice(1)}`;
}

// ---------- Product illustrations (viewBox 200 x 200, ground shadow included) ----------

function Shadow({ id }) {
  return (
    <g>
      <defs>
        <radialGradient id={`sh-${id}`} cx="0.5" cy="0.5" r="0.5">
          <stop offset="0" stopColor="#3a2e24" stopOpacity="0.32" />
          <stop offset="1" stopColor="#3a2e24" stopOpacity="0" />
        </radialGradient>
      </defs>
      <ellipse cx="100" cy="186" rx="66" ry="8" fill={`url(#sh-${id})`} />
    </g>
  );
}

function Vase({ tone, id }) {
  const light = mix(tone, '#ffffff', 0.35);
  const dark = mix(tone, '#000000', 0.28);
  return (
    <g>
      <Shadow id={id} />
      <defs>
        <linearGradient id={`v-${id}`} x1="0" y1="0" x2="1" y2="0">
          <stop offset="0" stopColor={dark} />
          <stop offset="0.35" stopColor={light} />
          <stop offset="0.7" stopColor={tone} />
          <stop offset="1" stopColor={dark} />
        </linearGradient>
      </defs>
      {/* Dried stems */}
      <path d="M100 62 C98 42 90 26 76 12" fill="none" stroke="#8b7d66" strokeWidth="2" strokeLinecap="round" />
      <path d="M101 62 C104 46 112 32 126 20" fill="none" stroke="#8b7d66" strokeWidth="2" strokeLinecap="round" />
      <path d="M100 62 C100 46 101 30 99 10" fill="none" stroke="#8b7d66" strokeWidth="2" strokeLinecap="round" />
      {[
        [84, 22, -50], [79, 15, -40], [92, 36, -60], [116, 28, 45], [122, 22, 40], [108, 40, 55], [99, 14, 0], [100, 26, 10], [100, 40, -8],
      ].map(([x, y, r], i) => (
        <ellipse key={i} cx={x} cy={y} rx="6" ry="2.6" fill="#b5a487" transform={`rotate(${r} ${x} ${y})`} />
      ))}
      {/* Body */}
      <path d="M88 64 L112 64 L111 78 C111 90 154 100 154 136 C154 162 138 178 128 184 L72 184 C62 178 46 162 46 136 C46 100 89 90 89 78 Z" fill={`url(#v-${id})`} />
      <rect x="85" y="58" width="30" height="8" rx="4" fill={dark} />
      {/* Speckles */}
      {[[70, 120], [96, 108], [124, 128], [82, 150], [112, 160], [138, 146], [62, 140], [104, 134], [120, 104]].map(([x, y], i) => (
        <circle key={i} cx={x} cy={y} r="1.6" fill="#3a2e24" opacity="0.28" />
      ))}
      <path d="M66 118 C64 136 68 156 78 170" fill="none" stroke="#ffffff" strokeWidth="5" strokeLinecap="round" opacity="0.3" />
    </g>
  );
}

function Candle({ tone, id }) {
  const light = mix(tone, '#ffffff', 0.3);
  const dark = mix(tone, '#000000', 0.35);
  return (
    <g>
      <Shadow id={id} />
      <defs>
        <linearGradient id={`g-${id}`} x1="0" y1="0" x2="1" y2="0">
          <stop offset="0" stopColor={dark} />
          <stop offset="0.3" stopColor={light} />
          <stop offset="0.75" stopColor={tone} />
          <stop offset="1" stopColor={dark} />
        </linearGradient>
        <radialGradient id={`glow-${id}`} cx="0.5" cy="0.5" r="0.5">
          <stop offset="0" stopColor="#ffd9a0" stopOpacity="0.75" />
          <stop offset="1" stopColor="#ffd9a0" stopOpacity="0" />
        </radialGradient>
        <linearGradient id={`f-${id}`} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#ffe9b8" />
          <stop offset="0.6" stopColor="#ffb04a" />
          <stop offset="1" stopColor="#e2702a" />
        </linearGradient>
      </defs>
      <circle cx="100" cy="52" r="34" fill={`url(#glow-${id})`} />
      {/* Glass tumbler */}
      <rect x="54" y="76" width="92" height="108" rx="14" fill={`url(#g-${id})`} />
      {/* Wax surface */}
      <ellipse cx="100" cy="82" rx="40" ry="7" fill="#f3e9d8" />
      <ellipse cx="100" cy="82" rx="40" ry="7" fill="none" stroke={dark} strokeWidth="1.5" opacity="0.5" />
      {/* Wick + flame */}
      <rect x="99" y="66" width="2.4" height="15" rx="1" fill="#2e2620" />
      <path d="M100.5 34 C108 46 110 56 106 63 C103.5 67 97.5 67 95 63 C91 56 93 46 100.5 34 Z" fill={`url(#f-${id})`} />
      {/* Label */}
      <rect x="70" y="114" width="60" height="44" rx="3" fill="#f6efe4" />
      <rect x="80" y="124" width="40" height="4" rx="2" fill="#3a2e24" opacity="0.75" />
      <rect x="86" y="134" width="28" height="3" rx="1.5" fill="#3a2e24" opacity="0.35" />
      <rect x="83" y="143" width="34" height="3" rx="1.5" fill="#3a2e24" opacity="0.35" />
      <rect x="62" y="88" width="6" height="84" rx="3" fill="#ffffff" opacity="0.28" />
    </g>
  );
}

function Mug({ tone, id }) {
  const light = mix(tone, '#ffffff', 0.3);
  const dark = mix(tone, '#000000', 0.3);
  return (
    <g>
      <Shadow id={id} />
      <defs>
        <linearGradient id={`m-${id}`} x1="0" y1="0" x2="1" y2="0">
          <stop offset="0" stopColor={dark} />
          <stop offset="0.3" stopColor={light} />
          <stop offset="0.75" stopColor={tone} />
          <stop offset="1" stopColor={dark} />
        </linearGradient>
      </defs>
      {/* Steam */}
      <path d="M86 58 C80 48 92 42 86 30" fill="none" stroke="#a89c8c" strokeWidth="3" strokeLinecap="round" opacity="0.45" />
      <path d="M106 60 C100 48 114 42 106 26" fill="none" stroke="#a89c8c" strokeWidth="3" strokeLinecap="round" opacity="0.45" />
      {/* Handle */}
      <path d="M140 98 C170 96 172 146 140 148" fill="none" stroke={dark} strokeWidth="13" strokeLinecap="round" />
      <path d="M140 98 C170 96 172 146 140 148" fill="none" stroke={tone} strokeWidth="7" strokeLinecap="round" />
      {/* Body: unglazed clay foot, glazed upper with drips */}
      <path d="M48 76 L148 76 L144 172 C144 180 138 184 130 184 L66 184 C58 184 52 180 52 172 Z" fill="#d9c4a6" />
      <path d="M48 76 L148 76 L145.5 148 C140 156 134 146 128 152 C122 160 116 150 108 156 C100 164 94 150 86 156 C78 162 72 148 64 154 C58 158 54 152 51 150 Z" fill={`url(#m-${id})`} />
      <ellipse cx="98" cy="77" rx="50" ry="6" fill={dark} />
      <ellipse cx="98" cy="77" rx="45" ry="4" fill={mix(tone, '#000000', 0.5)} />
      <rect x="60" y="88" width="6" height="52" rx="3" fill="#ffffff" opacity="0.3" />
    </g>
  );
}

const KINDS = { vase: Vase, candle: Candle, mug: Mug };

function ProductArt({ tw, product, index, size }) {
  const Art = KINDS[product.kind] || [Vase, Candle, Mug][index % 3];
  return (
    <div style={{ ...tw(`flex morph-[p${index}]`), width: size, height: size }}>
      <svg width={size} height={size} viewBox="0 0 200 200">
        <Art tone={product.colors[0]} id={`${index}-${size}`} />
      </svg>
    </div>
  );
}

function Abs({ x, y, w, h, style = {}, children }) {
  return (
    <div
      style={{
        display: 'flex',
        position: 'absolute',
        left: x,
        top: y,
        ...(w != null ? { width: w } : {}),
        ...(h != null ? { height: h } : {}),
        ...style,
      }}
    >
      {children}
    </div>
  );
}

function TopBar({ brand, right, ink }) {
  return (
    <>
      <Abs x={PAD} y={64} w={W - PAD * 2} style={{ justifyContent: 'space-between', alignItems: 'center' }}>
        <span style={{ fontSize: 24, fontWeight: 700, color: ink, letterSpacing: 7, textTransform: 'uppercase' }}>{brand}</span>
        <span style={{ fontSize: 20, color: ink, letterSpacing: 5, textTransform: 'uppercase', opacity: 0.65 }}>{right}</span>
      </Abs>
      <Abs x={PAD} y={112} w={W - PAD * 2} h={1.5} style={{ backgroundColor: ink, opacity: 0.18 }} />
    </>
  );
}

// ---------- Layouts ----------

// Grid: one tall card on the left, two stacked on the right
const GRID = [
  { x: PAD, y: 420, w: 456, h: 840, art: 400 },
  { x: PAD + 480, y: 420, w: 456, h: 408, art: 268 },
  { x: PAD + 480, y: 852, w: 456, h: 408, art: 268 },
];
// Thumbnail tray in the hero scenes
const THUMB = 150;
const TRAY_Y = 1112;
const TRAY_X = (W - (THUMB * 3 + 30 * 2)) / 2;
// Shelf row in the end scene
const ROW = 300;
const ROW_Y = 450;
const ROW_GAP = 26;
const ROW_X = (W - (ROW * 3 + ROW_GAP * 2)) / 2;

export default function NewCollection({
  scenes,
  brand = 'Ferne Studio',
  label = 'New collection',
  collection = 'The Quiet Season',
  products = [
    { name: 'Dune Vase', material: 'Speckled stoneware', price: 68, colors: ['#cdb89c', '#9aa28c', '#e9e1d4'], kind: 'vase' },
    { name: 'Ember Candle', material: 'Soy wax, amber glass', price: 42, colors: ['#b5733e', '#6b5646', '#d8c0a2'], kind: 'candle' },
    { name: 'Loam Mug', material: 'Glazed clay, set of two', price: 36, colors: ['#7f8c6e', '#c48d6c', '#ece4d8'], kind: 'mug' },
  ],
  cta = 'Shop the collection',
  shipping = 'Free shipping over $75',
  currency = '$',
  paper = '#ece6dc',
  ink = '#2b2520',
}) {
  const list = products.slice(0, 3);
  const muted = mix(ink, paper, 0.45);
  const cardTone = (p) => mix(paper, p.colors[0], 0.16);
  const fmt = (n) => `${currency}${Number(n).toFixed(2)}`;
  const words = collection.split(' ');
  const half = Math.ceil(words.length / 2);

  const heroScene = (i) => ({
    duration: 2300,
    render: ({ tw, count }) => {
      const p = list[i];
      return (
        <div style={tw('flex w-full h-full relative')}>
          <TopBar brand={brand} ink={ink} right={`${String(i + 1).padStart(2, '0')} / ${String(list.length).padStart(2, '0')}`} />
          {/* Arch backdrop */}
          <Abs x={210} y={160} w={660} h={640} style={{ borderRadius: '330px 330px 20px 20px', backgroundColor: mix(paper, p.colors[0], 0.3) }} />
          <Abs x={250} y={200}>
            <ProductArt tw={tw} product={p} index={i} size={580} />
          </Abs>
          {/* Details: start once the morph has landed */}
          <Abs x={PAD + 28} y={838} w={W - (PAD + 28) * 2} style={{ justifyContent: 'space-between', alignItems: 'flex-start' }}>
            <div style={tw('flex flex-col items-start')}>
              <span style={{ ...tw('ease-out enter-fade-in-up/850/600'), fontSize: 68, color: ink, letterSpacing: -2.6, lineHeight: 1 }}>{p.name}</span>
              <span style={{ ...tw('ease-out enter-fade-in-up/1000/600'), fontSize: 27, color: muted, letterSpacing: 0.2, marginTop: 14 }}>{p.material}</span>
              <div style={{ ...tw('flex items-center ease-out enter-fade-in/1150/600'), gap: 14, marginTop: 26 }}>
                {p.colors.map((c, k) => (
                  <div
                    key={k}
                    style={{
                      display: 'flex',
                      width: 42,
                      height: 42,
                      borderRadius: 21,
                      alignItems: 'center',
                      justifyContent: 'center',
                      border: k === 0 ? `2px solid ${ink}` : '2px solid transparent',
                    }}
                  >
                    <div style={{ display: 'flex', width: 30, height: 30, borderRadius: 15, backgroundColor: c, border: `1px solid ${mix(c, '#000000', 0.15)}` }} />
                  </div>
                ))}
              </div>
            </div>
            <div style={tw('flex flex-col items-end')}>
              <span style={{ ...tw('ease-out enter-fade-in/900/500'), fontSize: 18, color: muted, letterSpacing: 5, textTransform: 'uppercase' }}>Price</span>
              <div style={{ ...tw('flex ease-out enter-fade-in/950/400'), fontSize: 60, color: ink, letterSpacing: -2, lineHeight: 1.1, marginTop: 8 }}>
                {count(p.price, { from: Math.round(p.price * 0.6), prefix: currency, decimals: 2, start: 950, duration: 1000, blur: 3 })}
              </div>
            </div>
          </Abs>
          {/* Tray: the rest of the collection; this product's slot sits empty */}
          {list.map((q, j) => (
            <Abs
              key={`slot${j}`}
              x={TRAY_X + j * (THUMB + 30)}
              y={TRAY_Y}
              w={THUMB}
              h={THUMB}
              style={{
                borderRadius: 14,
                backgroundColor: j === i ? 'transparent' : cardTone(q),
                border: j === i ? `2px dashed ${mix(ink, paper, 0.7)}` : `2px solid ${mix(ink, paper, 0.85)}`,
              }}
            />
          ))}
          {list.map((q, j) =>
            j === i ? null : (
              <Abs key={`thumb${j}`} x={TRAY_X + j * (THUMB + 30) + 10} y={TRAY_Y + 8}>
                <ProductArt tw={tw} product={q} index={j} size={THUMB - 20} />
              </Abs>
            )
          )}
        </div>
      );
    },
  });

  return scenes(
    [
      {
        // Scene 1: the collection grid. Products are morph targets: no entrance (the loop morph brings them in).
        duration: 2500,
        render: ({ tw }) => (
          <div style={tw('flex w-full h-full relative')}>
            <TopBar brand={brand} ink={ink} right={label} />
            <Abs x={PAD} y={160} style={{ flexDirection: 'column', alignItems: 'flex-start' }}>
              <span style={{ ...tw('ease-out enter-fade-in-up/200/700'), fontSize: 20, color: muted, letterSpacing: 6, textTransform: 'uppercase' }}>{label}</span>
              <span style={{ ...tw('ease-out enter-fade-in-up/350/700'), fontSize: 104, color: ink, letterSpacing: -4.5, lineHeight: 0.98, marginTop: 18 }}>
                {words.slice(0, half).join(' ')}
              </span>
              <span style={{ ...tw('ease-out enter-fade-in-up/480/700'), fontSize: 104, color: ink, letterSpacing: -4.5, lineHeight: 0.98 }}>
                {words.slice(half).join(' ')}
              </span>
            </Abs>
            {list.map((p, i) => {
              const g = GRID[i];
              return <Abs key={`card${i}`} x={g.x} y={g.y} w={g.w} h={g.h} style={{ borderRadius: 18, backgroundColor: cardTone(p) }} />;
            })}
            {list.map((p, i) => {
              const g = GRID[i];
              const labelH = 70;
              return (
                <Abs key={`art${i}`} x={g.x + (g.w - g.art) / 2} y={g.y + (g.h - labelH - g.art) / 2 + 6}>
                  <ProductArt tw={tw} product={p} index={i} size={g.art} />
                </Abs>
              );
            })}
            {list.map((p, i) => {
              const g = GRID[i];
              return (
                <Abs
                  key={`lbl${i}`}
                  x={g.x + 28}
                  y={g.y + g.h - 64}
                  w={g.w - 56}
                  style={{ ...tw(`ease-out enter-fade-in/${500 + i * 120}/600`), justifyContent: 'space-between', alignItems: 'center' }}
                >
                  <span style={{ fontSize: 26, color: ink, letterSpacing: -0.4 }}>{p.name}</span>
                  <span style={{ fontSize: 24, color: muted }}>{fmt(p.price)}</span>
                </Abs>
              );
            })}
          </div>
        ),
      },
      ...list.map((_, i) => heroScene(i)),
      {
        // End: the collection on a shelf, CTA tapped
        duration: 2700,
        render: ({ tw, pointer }) => (
          <div style={tw('flex w-full h-full relative')}>
            <TopBar brand={brand} ink={ink} right={label} />
            <Abs x={0} y={200} w={W} style={{ flexDirection: 'column', alignItems: 'center' }}>
              <span style={{ ...tw('ease-out enter-fade-in-up/700/700'), fontSize: 20, color: muted, letterSpacing: 6, textTransform: 'uppercase' }}>Now available</span>
              <span style={{ ...tw('ease-out enter-fade-in-up/820/700'), fontSize: 96, color: ink, letterSpacing: -4, lineHeight: 1, marginTop: 20 }}>{collection}</span>
            </Abs>
            {/* Shelf */}
            <Abs x={PAD} y={ROW_Y + ROW - 22} w={W - PAD * 2} h={2} style={{ backgroundColor: ink, opacity: 0.22 }} />
            {list.map((p, i) => (
              <Abs key={`row${i}`} x={ROW_X + i * (ROW + ROW_GAP)} y={ROW_Y}>
                <ProductArt tw={tw} product={p} index={i} size={ROW} />
              </Abs>
            ))}
            {list.map((p, i) => (
              <Abs
                key={`rowlbl${i}`}
                x={ROW_X + i * (ROW + ROW_GAP)}
                y={ROW_Y + ROW + 6}
                w={ROW}
                style={{ ...tw(`ease-out enter-fade-in/${900 + i * 100}/500`), flexDirection: 'column', alignItems: 'center' }}
              >
                <span style={{ fontSize: 26, color: ink, letterSpacing: -0.4 }}>{p.name}</span>
                <span style={{ fontSize: 22, color: muted, marginTop: 4 }}>{fmt(p.price)}</span>
              </Abs>
            ))}
            <Abs x={0} y={1000} w={W} style={{ justifyContent: 'center' }}>
              <div style={tw('flex ease-out enter-fade-in-up/850/550')}>
                <div
                  style={{
                    display: 'flex',
                    alignItems: 'center',
                    gap: 16,
                    height: 92,
                    padding: '0 54px',
                    borderRadius: 46,
                    backgroundColor: ink,
                  }}
                >
                  <span style={{ fontSize: 30, color: paper, letterSpacing: 0.4 }}>{cta}</span>
                  <svg width="28" height="28" viewBox="0 0 24 24">
                    <path d="M5 12h13M13 6l6 6-6 6" fill="none" stroke={paper} strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
                  </svg>
                </div>
              </div>
            </Abs>
            <Abs x={0} y={1140} w={W} style={{ ...tw('ease-out enter-fade-in/1250/600'), justifyContent: 'center', alignItems: 'center', gap: 12 }}>
              <svg width="30" height="30" viewBox="0 0 24 24">
                <path d="M2 7h11v9H2zM13 10h4.5l3 3.2V16H13z" fill="none" stroke={muted} strokeWidth="1.5" strokeLinejoin="round" />
                <circle cx="6" cy="17.5" r="1.8" fill={paper} stroke={muted} strokeWidth="1.5" />
                <circle cx="17" cy="17.5" r="1.8" fill={paper} stroke={muted} strokeWidth="1.5" />
              </svg>
              <span style={{ fontSize: 24, color: muted, letterSpacing: 4, textTransform: 'uppercase' }}>{shipping}</span>
            </Abs>
            {pointer(
              [
                { x: 900, y: 1420 },
                { x: 600, y: 1048, at: 1450, click: true },
                { x: 980, y: 1560, at: 2050 },
              ],
              { type: 'touch', size: 46, color: 'rgba(43,37,32,0.35)', outline: '#ffffff', rippleColor: '#ffffff', fade: true, move: 650 }
            )}
          </div>
        ),
      },
    ],
    {
      background: () => <div style={{ display: 'flex', width: '100%', height: '100%', backgroundColor: paper, backgroundImage: `radial-gradient(circle at 50% 35%, ${mix(paper, '#ffffff', 0.35)} 0%, ${paper} 60%, ${mix(paper, ink, 0.06)} 100%)` }} />,
      loop: true, transition: 'fade', transitionDuration: 700, morphDuration: 900 }
  );
}
