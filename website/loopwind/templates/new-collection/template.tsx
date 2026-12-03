export const meta = {
  name: 'new-collection',
  description: 'An editorial 4:5 home-goods launch: each product lifts from a grid into a large arch with its material, colour swatches and a counting price, then the collection lines up on a shelf and a finger taps Shop the collection. Colours come from loopwind.json: background, foreground, muted and primary; the arches are tinted by each product\'s colours',
  type: 'video',
  size: { width: 1080, height: 1350 },
  // 2500 + 2300 + 2300 + 2300 + 2700 - 4 x 700 (transition overlaps) = 8900ms
  video: { fps: 30, duration: 8.9 },
  props: {
    brand: 'string?',
    label: 'string?',
    collection: 'string?',
    products: '{name: string, material: string, price: number, colors: string[], image: string}[]?',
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

// Photo tile backing, filled from loopwind.json when the template renders
const TILE = {};

// ---------- Product photo tile (square, so morphs between scenes keep their shape) ----------

function ProductArt({ tw, product, index, size, radius = null, shadow = true }) {
  const r = radius ?? Math.max(10, Math.round(size * 0.05));
  return (
    <div
      style={{
        ...tw(`flex morph-[p${index}]`),
        width: size,
        height: size,
        borderRadius: r,
        overflow: 'hidden',
        backgroundColor: TILE.bg,
        ...(shadow ? { boxShadow: `0 ${Math.round(size * 0.03)}px ${Math.round(size * 0.07)}px rgba(0,0,0,0.16)` } : {}),
      }}
    >
      <img src={product.src} style={{ width: '100%', height: '100%', objectFit: 'cover' }} />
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

// Grid: one big photo on the left, two stacked on the right, each with a label underneath
const GAP = 20;
const LBL = 70;
const SMALL = 275;
const BIG = SMALL * 2 + LBL + GAP; // 640
const GRID_Y = 470;
const GRID = [
  { x: PAD, y: GRID_Y, size: BIG },
  { x: PAD + BIG + GAP, y: GRID_Y, size: SMALL },
  { x: PAD + BIG + GAP, y: GRID_Y + SMALL + LBL + GAP, size: SMALL },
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
  config,
  image,
  brand = 'Ferne Studio',
  label = 'New collection',
  collection = 'The Quiet Season',
  products = [
    { name: 'Dune Vase', material: 'Matte stoneware', price: 68, colors: ['#ebe5db', '#c9b59a', '#8f8a7e'], image: 'vase.jpg' },
    { name: 'Pillar Candle Holders', material: 'Glazed ceramic, set of two', price: 48, colors: ['#d6cabb', '#a89580', '#efe9df'], image: 'candles.jpg' },
    { name: 'Linen Table Lamp', material: 'Linen shade, ceramic base', price: 129, colors: ['#d9cfbf', '#b8a68c', '#6f665b'], image: 'lamp.jpg' },
  ],
  cta = 'Shop the collection',
  shipping = 'Free shipping over $75',
  currency = '$',
  paper,
  ink,
}) {
  // Resolve the photos up front (image() must run in the template body, not inside a component)
  const list = products.slice(0, 3).map((p) => ({ ...p, src: image(p.image) }));
  // Colours from loopwind.json unless the props override them: background (paper), foreground (ink),
  // muted for the photo tiles and primary for the Shop button
  const cc = config.colors;
  paper = paper || cc.background;
  ink = ink || cc.foreground;
  TILE.bg = cc.muted;
  TILE.glow = paper === cc.background ? cc.card : mix(paper, '#ffffff', 0.35);
  const btn = cc.primary;
  const btnFg = cc['primary-foreground'];
  const muted = mix(ink, paper, 0.45);
  const cardTone = (p) => mix(paper, p.colors[0], 0.16);
  const fmt = (n) => `${currency}${Number(n).toFixed(2)}`;
  const words = collection.split(' ');
  const half = Math.ceil(words.length / 2);

  const heroScene = (i) => ({
    duration: 2300,
    render: ({ tw, count }) => {
      const p = list[i];
      const art = (q, j, size, extra = {}) => <ProductArt tw={tw} product={q} index={j} size={size} {...extra} />;
      return (
        <div style={tw('flex w-full h-full relative')}>
          <TopBar brand={brand} ink={ink} right={`${String(i + 1).padStart(2, '0')} / ${String(list.length).padStart(2, '0')}`} />
          {/* Arch backdrop */}
          <Abs x={210} y={160} w={660} h={650} style={{ borderRadius: '330px 330px 24px 24px', backgroundColor: mix(paper, p.colors[1], 0.32) }} />
          <Abs x={240} y={190}>
            {art(p, i, 600, { radius: '300px 300px 16px 16px', shadow: false })}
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
              <Abs key={`thumb${j}`} x={TRAY_X + j * (THUMB + 30) + 8} y={TRAY_Y + 8}>
                {art(q, j, THUMB - 16, { shadow: false })}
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
              return (
                <Abs key={`art${i}`} x={g.x} y={g.y}>
                  <ProductArt tw={tw} product={p} index={i} size={g.size} />
                </Abs>
              );
            })}
            {list.map((p, i) => {
              const g = GRID[i];
              const big = i === 0;
              return (
                <Abs
                  key={`lbl${i}`}
                  x={g.x + 4}
                  y={g.y + g.size + (big ? 22 : 14)}
                  w={g.size - 8}
                  style={{
                    ...tw(`ease-out enter-fade-in/${500 + i * 120}/600`),
                    flexDirection: big ? 'row' : 'column',
                    justifyContent: big ? 'space-between' : 'flex-start',
                    alignItems: big ? 'center' : 'flex-start',
                  }}
                >
                  <span style={{ fontSize: big ? 30 : 23, color: ink, letterSpacing: -0.4 }}>{p.name}</span>
                  <span style={{ fontSize: big ? 26 : 21, color: muted, marginTop: big ? 0 : 4 }}>{fmt(p.price)}</span>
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
            {list.map((p, i) => (
              <Abs key={`row${i}`} x={ROW_X + i * (ROW + ROW_GAP)} y={ROW_Y}>
                <ProductArt tw={tw} product={p} index={i} size={ROW} />
              </Abs>
            ))}
            {list.map((p, i) => (
              <Abs
                key={`rowlbl${i}`}
                x={ROW_X + i * (ROW + ROW_GAP)}
                y={ROW_Y + ROW + 20}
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
                    backgroundColor: btn,
                  }}
                >
                  <span style={{ fontSize: 30, color: btnFg, letterSpacing: 0.4 }}>{cta}</span>
                  <svg width="28" height="28" viewBox="0 0 24 24">
                    <path d="M5 12h13M13 6l6 6-6 6" fill="none" stroke={btnFg} strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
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
              { type: 'touch', size: 46, color: 'rgba(0,0,0,0.35)', outline: '#ffffff', rippleColor: '#ffffff', fade: true, move: 650 }
            )}
          </div>
        ),
      },
    ],
    {
      background: () => <div style={{ display: 'flex', width: '100%', height: '100%', backgroundColor: paper, backgroundImage: `radial-gradient(circle at 50% 35%, ${TILE.glow} 0%, ${paper} 60%, ${mix(paper, ink, 0.06)} 100%)` }} />,
      loop: true, transition: 'fade', transitionDuration: 700, morphDuration: 900 }
  );
}
