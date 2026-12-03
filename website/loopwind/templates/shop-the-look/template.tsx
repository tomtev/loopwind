export const meta = {
  name: 'shop-the-look',
  description: 'A 2:3 Pinterest pin: a styled room with pulsing hotspots, where each piece in turn lifts out into a product card while the rest dims, then everything gathers into a shopping list with a total and a call to action. Colours come from loopwind.json: background, foreground, card, border, muted and primary',
  type: 'video',
  size: { width: 1000, height: 1500 },
  // 2400 + 3 x 2100 + 2900 - 4 x 600 (transition overlaps) = 9200ms
  video: { fps: 30, duration: 9.2 },
  props: {
    brand: 'string?',
    title: 'string?',
    kicker: 'string?',
    products: '{name: string, price: number, oldPrice?: number, image: string, category?: string, spot?: number[]}[]?',
    note: 'string?',
    cta: 'string?',
    url: 'string?',
    accent: 'string?',
  },
};

// Pinterest pin, 2:3 at 1000 x 1500. Key content stays inside 70px side margins and above y = 1400.
const W = 1000;
// Palette, set from loopwind.json when the template renders (the sub-components read it)
let INK, MUTED, WALL, FLOOR, PAPER, PHOTO, LINE, HL, HL_CARD, ON_ACCENT;
const FLOOR_Y = 1040;

const money = (n) => `$${n.toFixed(2)}`;

// Struck-through old price (a drawn line, so it fades with its parent)
// Colour helpers. Every colour comes from loopwind.json (config.colors), so the template follows any brand.
// Parse a hex colour (#rgb or #rrggbb) to [r, g, b], or null for anything else
function rgb(color) {
  const h = String(color || '').replace('#', '');
  if (!/^[0-9a-f]{3}([0-9a-f]{3})?$/i.test(h)) return null;
  const f = h.length === 3 ? h.split('').map((x) => x + x).join('') : h;
  return [0, 2, 4].map((i) => parseInt(f.slice(i, i + 2), 16));
}
// Perceived brightness 0-1 of a hex colour (non-hex colours count as light)
function brightness(color) {
  const c = rgb(color);
  return c ? (0.299 * c[0] + 0.587 * c[1] + 0.114 * c[2]) / 255 : 1;
}
// Mix two hex colours: t=0 → a, t=1 → b (non-hex colours are returned as they are)
function mix(a, b, t) {
  const [x, y] = [rgb(a), rgb(b)];
  if (!x || !y) return a;
  return '#' + x.map((v, i) => Math.round(v + (y[i] - v) * t).toString(16).padStart(2, '0')).join('');
}
// A hex colour at the given opacity
function alpha(color, a) {
  const c = rgb(color);
  return c ? `rgba(${c[0]},${c[1]},${c[2]},${a})` : color;
}

function Strike({ text, size, color }) {
  return (
    <div style={{ display: 'flex', position: 'relative', alignItems: 'center' }}>
      <span style={{ fontSize: size, color }}>{text}</span>
      <div style={{ display: 'flex', position: 'absolute', left: -2, right: -2, top: '52%', height: Math.max(2, size * 0.07), backgroundColor: color }} />
    </div>
  );
}

// ---------- product photos ----------
// A product photo as a square tile, tagged so it morphs between scenes.
// `p.src` is resolved with image() in the template body.
function Product({ tw, p, i, size, style = {} }) {
  return (
    <div
      style={{
        ...tw(`flex morph-[p${i}]`),
        width: size,
        height: size,
        borderRadius: Math.max(12, Math.round(size * 0.045)),
        overflow: 'hidden',
        backgroundColor: PHOTO,
        boxShadow: `0 ${Math.round(size * 0.035)}px ${Math.round(size * 0.08)}px rgba(0,0,0,0.18)`,
        ...style,
      }}
    >
      <img src={p.src} style={{ width: '100%', height: '100%', objectFit: 'cover' }} />
    </div>
  );
}

// Where each photo sits in the styled corner: a staggered moodboard of square tiles
const SLOTS = [
  { left: 630, top: 470, size: 300 },
  { left: 70, top: 558, size: 536 },
  { left: 630, top: 794, size: 300 },
];
const SLOTS_BOTTOM = Math.max(...SLOTS.map((b) => b.top + b.size));
const FOCUS_CARD_TOP = 900;
// Default hotspot on a photo (fraction of its tile), unless the product sets `spot`
const SPOT = [0.5, 0.42];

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
      <div style={{ display: 'flex', position: 'absolute', left: 0, top: FLOOR_Y - 14, width: W, height: 14, backgroundColor: mix(WALL, INK, 0.05) }} />
      {/* arched niche behind the moodboard */}
      <div
        style={{
          display: 'flex',
          position: 'absolute',
          left: 250,
          top: 330,
          width: 500,
          height: FLOOR_Y - 14 - 330,
          borderTopLeftRadius: 250,
          borderTopRightRadius: 250,
          backgroundImage: `linear-gradient(180deg, ${mix(WALL, INK, 0.08)} 0%, ${mix(WALL, INK, 0.06)} 100%)`,
        }}
      />
      {/* accent sun, peeking above the tiles */}
      <div style={{ display: 'flex', position: 'absolute', left: 452, top: 380, width: 96, height: 96, borderRadius: 48, backgroundColor: accent, opacity: 0.85 }} />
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
          backgroundColor: alpha(PAPER, 0.7),
        }}
      />
      <div
        style={{
          ...tw(`flex items-center justify-center ease-spring enter-scale-in/${delay}/600 enter-fade-in/${delay}/200`),
          width: 30,
          height: 30,
          borderRadius: 15,
          backgroundColor: PAPER,
          boxShadow: '0 2px 8px rgba(0,0,0,0.3)',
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
    const b = SLOTS[i];
    // While one piece is in focus the rest rise above the product card (morphs draw on top of it)
    const top = focus >= 0 ? b.top - (SLOTS_BOTTOM - FOCUS_CARD_TOP) : b.top;
    return <Product key={i} tw={tw} p={p} i={i} size={b.size} style={{ position: 'absolute', left: b.left, top, opacity: focus >= 0 ? 0.32 : 1 }} />;
  });
}

// ---------- scenes ----------
function Hero({ tw, brand, title, kicker, products, accent, note }) {
  return (
    <div style={tw('flex w-full h-full relative')}>
      <Room accent={accent} />
      <Brand tw={tw} brand={brand} accent={accent} />
      <div style={{ display: 'flex', flexDirection: 'column', position: 'absolute', left: 70, top: 150, alignItems: 'flex-start' }}>
        <span style={{ ...tw('ease-out enter-fade-in/200/500'), fontSize: 22, fontWeight: 700, color: HL, letterSpacing: 4, marginBottom: 16 }}>
          {kicker.toUpperCase()}
        </span>
        <Title tw={tw} title={title} />
      </div>
      <Composition tw={tw} products={products} />
      {products.map((p, i) => {
        const b = SLOTS[i];
        const [sx, sy] = p.spot || SPOT;
        return <Hotspot key={i} tw={tw} x={b.left + b.size * sx} y={b.top + b.size * sy} delay={750 + i * 140} />;
      })}
      <div style={{ ...tw('flex items-center ease-out enter-fade-in/800/500 enter-slide-up/800/500'), position: 'absolute', left: 70, top: 1260, gap: 14 }}>
        <div style={{ display: 'flex', width: 22, height: 22, borderRadius: 11, backgroundColor: PAPER, alignItems: 'center', justifyContent: 'center' }}>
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
  // The lifted photo, standing on the product card
  const SIZE = 560;
  const TOP = 370;
  const off = p.oldPrice ? Math.round((1 - p.price / p.oldPrice) * 100) : 0;
  return (
    <div style={tw('flex w-full h-full relative')}>
      <Room accent={accent} />
      {/* scrim: the room dims while one piece is in focus */}
      <div style={{ display: 'flex', position: 'absolute', left: 0, top: 0, width: W, height: 1500, backgroundColor: WALL, opacity: 0.72 }} />
      <Brand tw={tw} brand={brand} accent={accent} />
      <div style={{ display: 'flex', flexDirection: 'column', position: 'absolute', left: 70, top: 150, alignItems: 'flex-start' }}>
        <span style={{ fontSize: 22, fontWeight: 700, color: HL, letterSpacing: 4, marginBottom: 16, opacity: 0.5 }}>{kicker.toUpperCase()}</span>
        <Title tw={tw} title={title} />
      </div>
      <Composition tw={tw} products={products} focus={index} />
      {/* soft glow behind the lifted piece */}
      <div
        style={{
          ...tw('flex ease-out enter-fade-in/300/700'),
          position: 'absolute',
          left: 500 - 340,
          top: TOP + SIZE / 2 - 340,
          width: 680,
          height: 680,
          borderRadius: 340,
          backgroundImage: `radial-gradient(circle, ${alpha(PAPER, 1)} 0%, ${alpha(PAPER, 0.85)} 40%, ${alpha(PAPER, 0)} 70%)`,
        }}
      />
      {/* product card */}
      <div
        style={{
          ...tw('flex flex-col ease-out enter-fade-in/350/450 enter-slide-up/350/600'),
          position: 'absolute',
          left: 70,
          top: FOCUS_CARD_TOP,
          width: 860,
          height: 440,
          padding: '76px 52px 44px',
          borderRadius: 32,
          zIndex: 2,
          backgroundColor: PAPER,
          boxShadow: '0 18px 40px rgba(0,0,0,0.14)',
        }}
      >
        <div style={{ display: 'flex', alignItems: 'center', gap: 14 }}>
          <span style={{ fontSize: 22, fontWeight: 700, color: HL_CARD, letterSpacing: 3 }}>
            {`0${index + 1} / 0${products.length}`}
          </span>
          <span style={{ fontSize: 22, fontWeight: 700, color: MUTED, letterSpacing: 3 }}>{(p.category || '').toUpperCase()}</span>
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
                <span style={{ fontSize: 22, fontWeight: 700, color: ON_ACCENT }}>-{off}%</span>
              </div>
            ) : null}
          </div>
          <div style={{ ...tw('flex items-center ease-spring enter-scale-in/900/600 enter-fade-in/900/200'), gap: 10, padding: '16px 28px', borderRadius: 999, backgroundColor: INK }}>
            <span style={{ fontSize: 28, fontWeight: 700, color: WALL, letterSpacing: -0.3 }}>Shop</span>
            <svg width="20" height="18" viewBox="0 0 24 20">
              <path d="M2 10 H21 M13 2 L21 10 L13 18" stroke={WALL} strokeWidth="3" fill="none" strokeLinecap="round" strokeLinejoin="round" />
            </svg>
          </div>
        </div>
        <span style={{ fontSize: 22, color: MUTED, marginTop: 14 }}>Free shipping · Free returns for 30 days</span>
      </div>
      {/* the lifted product, standing on the card */}
      <Product tw={tw} p={p} i={index} size={SIZE} style={{ position: 'absolute', left: 500 - SIZE / 2, top: TOP, zIndex: 3 }} />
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
          return (
            <div key={i} style={{ display: 'flex', alignItems: 'center', height: 176, borderBottom: `2px solid ${LINE}`, gap: 28 }}>
              <Product tw={tw} p={p} i={i} size={148} />
              <div style={{ ...tw(`flex flex-col flex-1 ease-out enter-fade-in/${600 + i * 120}/500 enter-slide-left/${600 + i * 120}/500`), gap: 6 }}>
                <span style={{ fontSize: 36, fontWeight: 700, color: INK, letterSpacing: -1 }}>{p.name}</span>
                <span style={{ fontSize: 22, fontWeight: 700, color: MUTED, letterSpacing: 2.5 }}>{(p.category || '').toUpperCase()}</span>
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
            {was > total ? <span style={{ fontSize: 24, color: HL, fontWeight: 700 }}>You save {money(was - total)}</span> : null}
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
          <span style={{ fontSize: 36, fontWeight: 700, color: WALL, letterSpacing: -0.6 }}>{cta}</span>
          <div style={{ display: 'flex', width: 56, height: 56, borderRadius: 28, alignItems: 'center', justifyContent: 'center', backgroundColor: accent }}>
            <svg width="26" height="22" viewBox="0 0 24 20">
              <path d="M2 10 H21 M13 2 L21 10 L13 18" stroke={ON_ACCENT} strokeWidth="2.8" fill="none" strokeLinecap="round" strokeLinejoin="round" />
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
  config,
  image,
  brand = 'Hearth & Field',
  title = 'The Slow Sunday Corner',
  kicker = 'Shop the look',
  products = [
    { name: 'Linen Table Lamp', price: 189, oldPrice: 240, image: 'lamp.jpg', category: 'Lighting', spot: [0.5, 0.3] },
    { name: 'Bouclé Lounge Chair', price: 640, image: 'chair.jpg', category: 'Seating', spot: [0.56, 0.36] },
    { name: 'Olive Tree, Stone Pot', price: 74, oldPrice: 89, image: 'olive-tree.jpg', category: 'Greenery', spot: [0.4, 0.34] },
  ],
  note = 'Tap a dot to shop each piece',
  cta = 'Shop the whole look',
  url = 'hearthandfield.co',
  accent,
}) {
  // Colours from loopwind.json: background for the wall, a deeper mix for the floor, card for the product card,
  // primary (or the accent prop) for the sun, badges and CTA arrow
  const c = config.colors;
  WALL = c.background; INK = c.foreground; MUTED = c['muted-foreground']; PAPER = c.card; PHOTO = c.muted; LINE = c.border;
  FLOOR = mix(c.background, c.foreground, 0.1);
  ON_ACCENT = accent ? '#ffffff' : c['primary-foreground'];
  accent = accent || c.primary;
  HL = Math.abs(brightness(accent) - brightness(WALL)) > 0.25 ? accent : INK;
  HL_CARD = Math.abs(brightness(accent) - brightness(PAPER)) > 0.25 ? accent : c['card-foreground'];
  // Resolve the photos up front (image() must run in the template body, not inside a component)
  const list = products.slice(0, 3).map((p) => ({ ...p, src: image(p.image) }));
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
