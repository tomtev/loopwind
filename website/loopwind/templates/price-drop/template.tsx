export const meta = {
  name: 'price-drop',
  description: 'A price drop alert appears beside the product, the old price shrinks into a struck-through tag while the new price counts down, then a savings badge and CTA pop in before everything morphs into a compact end card',
  type: 'video',
  size: { width: 1280, height: 720 },
  // 2200 + 2800 + 2700 + 2900 - 3 x 600 (transition overlaps) = 8800ms
  video: { fps: 30, duration: 8.8 },
  props: {
    brand: 'string?',
    domain: 'string?',
    product: '{name: string, tagline: string, price: number, oldPrice: number, color: string, kind: string}?',
    alert: 'string?',
    stock: 'string?',
    stockLeft: 'number?',
    cta: 'string?',
    accent: 'string?',
  },
};

// Moody, premium dark palette with one bold accent
const C = {
  bg: '#0d0a10',
  panel: '#17121b',
  edge: '#2a2230',
  text: '#f5efe7',
  muted: '#968c9c',
  faint: '#5e5564',
};

// ---------- colour helpers ----------
function rgb(hex) {
  const h = hex.replace('#', '');
  const n = parseInt(h.length === 3 ? h.split('').map((c) => c + c).join('') : h, 16);
  return [(n >> 16) & 255, (n >> 8) & 255, n & 255];
}
// amt > 0 mixes toward white, amt < 0 toward black
function shade(hex, amt) {
  const [r, g, b] = rgb(hex);
  const t = amt < 0 ? 0 : 255;
  const p = Math.abs(amt);
  const mix = (c) => Math.round(c + (t - c) * p);
  return `rgb(${mix(r)}, ${mix(g)}, ${mix(b)})`;
}
function alpha(hex, a) {
  const [r, g, b] = rgb(hex);
  return `rgba(${r}, ${g}, ${b}, ${a})`;
}
const money = (n) => '$' + n.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
const clamp = (x) => Math.max(0, Math.min(1, x));
const easeOut = (t) => 1 - Math.pow(1 - t, 3);

// ---------- product illustrations (colour comes from props) ----------
function Headphones({ color, size }) {
  const dark = '#3d3445';
  return (
    <svg width={size} height={size} viewBox="0 0 400 400">
      <defs>
        <linearGradient id="cupL" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0" stopColor={shade(color, 0.28)} />
          <stop offset="1" stopColor={shade(color, -0.22)} />
        </linearGradient>
        <linearGradient id="cupR" x1="1" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor={shade(color, 0.12)} />
          <stop offset="1" stopColor={shade(color, -0.32)} />
        </linearGradient>
        <linearGradient id="band" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor={shade(color, 0.2)} />
          <stop offset="1" stopColor={shade(color, -0.15)} />
        </linearGradient>
      </defs>
      <ellipse cx="200" cy="372" rx="150" ry="12" fill="rgba(0,0,0,0.55)" />
      {/* headband: outer arc + padded inner band */}
      <path d="M76 250 C70 70 330 70 324 250" stroke="url(#band)" strokeWidth="22" fill="none" strokeLinecap="round" />
      <path d="M108 170 C118 108 282 108 292 170" stroke={dark} strokeWidth="18" fill="none" strokeLinecap="round" />
      <path d="M72 236 C64 66 336 66 328 236" stroke="#ffffff" strokeWidth="3" fill="none" strokeLinecap="round" opacity="0.3" />
      {/* sliders */}
      <rect x="70" y="214" width="16" height="44" rx="6" fill={shade(color, -0.4)} />
      <rect x="314" y="214" width="16" height="44" rx="6" fill={shade(color, -0.4)} />
      {/* left cup */}
      <rect x="40" y="236" width="88" height="128" rx="42" fill="url(#cupL)" />
      <rect x="114" y="248" width="34" height="104" rx="16" fill={dark} />
      <rect x="56" y="256" width="10" height="70" rx="5" fill="#ffffff" opacity="0.4" />
      {/* right cup */}
      <rect x="272" y="236" width="88" height="128" rx="42" fill="url(#cupR)" />
      <rect x="252" y="248" width="34" height="104" rx="16" fill={dark} />
      <rect x="334" y="256" width="8" height="60" rx="4" fill="#ffffff" opacity="0.18" />
      {/* details */}
      <circle cx="316" cy="340" r="4" fill={shade(color, -0.5)} />
      <circle cx="84" cy="300" r="14" fill="none" stroke={shade(color, -0.15)} strokeWidth="3" />
    </svg>
  );
}

function Watch({ color, size }) {
  return (
    <svg width={size} height={size} viewBox="0 0 400 400">
      <defs>
        <linearGradient id="strap" x1="0" y1="0" x2="1" y2="0">
          <stop offset="0" stopColor={shade(color, -0.25)} />
          <stop offset="0.5" stopColor={shade(color, 0.1)} />
          <stop offset="1" stopColor={shade(color, -0.3)} />
        </linearGradient>
        <linearGradient id="bezel" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0" stopColor="#f2ede6" />
          <stop offset="1" stopColor="#7b737f" />
        </linearGradient>
      </defs>
      <ellipse cx="200" cy="378" rx="110" ry="10" fill="rgba(0,0,0,0.55)" />
      <rect x="146" y="14" width="108" height="130" rx="22" fill="url(#strap)" />
      <rect x="146" y="256" width="108" height="116" rx="22" fill="url(#strap)" />
      <rect x="186" y="318" width="28" height="10" rx="5" fill={shade(color, -0.45)} />
      <rect x="186" y="338" width="28" height="10" rx="5" fill={shade(color, -0.45)} />
      <rect x="306" y="186" width="20" height="30" rx="6" fill="#b9b2bd" />
      <circle cx="200" cy="200" r="116" fill="url(#bezel)" />
      <circle cx="200" cy="200" r="100" fill="#121014" />
      {[...Array(12)].map((_, i) => {
        const a = (i / 12) * Math.PI * 2;
        const r1 = i % 3 === 0 ? 74 : 82;
        return (
          <line key={i} x1={200 + Math.sin(a) * r1} y1={200 - Math.cos(a) * r1} x2={200 + Math.sin(a) * 90} y2={200 - Math.cos(a) * 90} stroke={i % 3 === 0 ? '#f5efe7' : '#6f6774'} strokeWidth={i % 3 === 0 ? 5 : 3} strokeLinecap="round" />
        );
      })}
      <line x1="200" y1="200" x2="200" y2="134" stroke="#f5efe7" strokeWidth="7" strokeLinecap="round" />
      <line x1="200" y1="200" x2="248" y2="228" stroke="#f5efe7" strokeWidth="5" strokeLinecap="round" />
      <line x1="200" y1="214" x2="176" y2="140" stroke={shade(color, 0.2)} strokeWidth="2.5" strokeLinecap="round" />
      <circle cx="200" cy="200" r="8" fill={shade(color, 0.2)} />
      <path d="M118 150 C140 112 176 96 214 98" stroke="#ffffff" strokeWidth="5" fill="none" opacity="0.12" strokeLinecap="round" />
    </svg>
  );
}

function Product({ tw, product, size }) {
  return (
    <div style={{ ...tw('flex items-center justify-center morph-[product]'), width: size, height: size }}>
      {product.kind === 'watch' ? <Watch color={product.color} size={size} /> : <Headphones color={product.color} size={size} />}
    </div>
  );
}

function Brand({ tw, brand, accent, size = 22 }) {
  return (
    <div style={{ ...tw('flex items-center morph-[brand]'), gap: size * 0.45 }}>
      <svg width={size * 1.2} height={size * 1.2} viewBox="0 0 24 24">
        <circle cx="12" cy="12" r="11" fill="none" stroke={C.text} strokeWidth="2.4" />
        <path d="M7 15 L10 9 L13 13 L17 7" stroke={accent} strokeWidth="2.6" fill="none" strokeLinecap="round" strokeLinejoin="round" />
      </svg>
      <span style={{ fontSize: size, fontWeight: 700, color: C.text, letterSpacing: size * 0.22 }}>{brand.toUpperCase()}</span>
    </div>
  );
}

function AlertPill({ tw, accent, alert, className = '' }) {
  return (
    <div style={{ ...tw(`flex items-center ${className}`), gap: 10, padding: '8px 16px 8px 10px', borderRadius: 999, backgroundColor: alpha(accent, 0.12), border: `1.5px solid ${alpha(accent, 0.45)}` }}>
      <div style={{ display: 'flex', width: 26, height: 26, borderRadius: 13, alignItems: 'center', justifyContent: 'center', backgroundColor: accent }}>
        <svg width="14" height="14" viewBox="0 0 24 24">
          <path d="M12 3 C8 3 6 6 6 9.5 V14 L4 17 H20 L18 14 V9.5 C18 6 16 3 12 3 Z" fill={C.bg} />
          <circle cx="12" cy="20" r="2.2" fill={C.bg} />
        </svg>
      </div>
      <span style={{ fontSize: 17, fontWeight: 700, color: accent, letterSpacing: 1.6 }}>{alert.toUpperCase()}</span>
    </div>
  );
}

// Old price: one element in every scene, so it can shrink and get struck through
function OldPrice({ tw, value, size, strike, color, end }) {
  return (
    <div style={{ ...tw(`flex ${end ? 'self-end' : 'self-start'} morph-[old]`), position: 'relative', marginBottom: end ? size * 0.35 : 0 }}>
      <span style={{ fontSize: size, fontWeight: 700, color, letterSpacing: -size * 0.035, lineHeight: 1 }}>{money(value)}</span>
      {strike > 0 ? (
        <div style={{ display: 'flex', position: 'absolute', left: -4, top: size * 0.52, width: `${strike * 100 + 4}%`, height: Math.max(2, size * 0.08), borderRadius: 2, backgroundColor: color }} />
      ) : null}
    </div>
  );
}

function NewPrice({ count, value, from, size, accent, live }) {
  return (
    <div style={{ display: 'flex', fontSize: size, fontWeight: 700, color: accent, letterSpacing: -size * 0.04, lineHeight: 1 }}>
      {live
        ? count(value, { from, decimals: 2, prefix: '$', start: 700, duration: 1500, ease: 'out-quart' })
        : count(value, { from: value, decimals: 2, prefix: '$', duration: 1 })}
    </div>
  );
}

function Cta({ tw, cta, accent, size = 20 }) {
  return (
    <div style={{ ...tw('flex items-center self-start morph-[cta]'), gap: size * 0.5, padding: `${size * 0.8}px ${size * 1.4}px`, borderRadius: 999, backgroundColor: accent }}>
      <span style={{ fontSize: size, fontWeight: 700, color: C.bg, letterSpacing: -0.2 }}>{cta}</span>
      <svg width={size} height={size} viewBox="0 0 24 24">
        <path d="M5 12 H18 M13 6 L19 12 L13 18" stroke={C.bg} strokeWidth="3" fill="none" strokeLinecap="round" strokeLinejoin="round" />
      </svg>
    </div>
  );
}

const LEFT = 84;
const HERO = { x: 700, y: 110, size: 500 };

export default function PriceDrop({
  scenes,
  brand = 'Halden',
  domain = 'halden.audio',
  product = {
    name: 'Aura Pro Wireless',
    tagline: 'Studio-grade noise cancelling. 40-hour battery.',
    price: 249,
    oldPrice: 349,
    color: '#d9c6ad',
    kind: 'headphones',
  },
  alert = 'Price drop',
  stock = 'Ends Sunday',
  stockLeft = 38,
  cta = 'Shop the drop',
  accent = '#c8ff3d',
}) {
  const save = product.oldPrice - product.price;
  const pct = Math.round((save / product.oldPrice) * 100);

  // Left column shared by scenes 1–3
  const Top = ({ tw, pill }) => (
    <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'flex-start', position: 'absolute', left: LEFT, top: 58 }}>
      <Brand tw={tw} brand={brand} accent={accent} />
      <div style={{ display: 'flex', marginTop: 52 }}>
        <AlertPill tw={tw} accent={accent} alert={alert} className={pill} />
      </div>
      <span style={{ ...tw('morph-[name]'), fontSize: 64, fontWeight: 700, color: C.text, letterSpacing: -2.6, lineHeight: 1, marginTop: 22 }}>{product.name}</span>
    </div>
  );

  const Glow = ({ tw }) => (
    <div style={{ display: 'flex', position: 'absolute', left: HERO.x - 60, top: HERO.y - 60, width: HERO.size + 120, height: HERO.size + 120, borderRadius: 999, backgroundImage: `radial-gradient(circle, rgba(255,236,220,0.10), ${alpha(accent, 0.04)} 40%, rgba(0,0,0,0) 68%)` }} />
  );

  const Hero = ({ tw }) => (
    <div style={{ display: 'flex', position: 'absolute', left: HERO.x, top: HERO.y }}>
      <Product tw={tw} product={product} size={HERO.size} />
    </div>
  );

  return scenes(
    [
      {
        // 1. Alert pill, the product and its current price
        duration: 2200,
        render: ({ tw }) => (
          <div style={tw('flex w-full h-full relative')}>
            <div style={{ ...tw('flex ease-out enter-fade-in/0/700'), position: 'absolute', left: 0, top: 0 }}>
              <Glow tw={tw} />
            </div>
            <Hero tw={tw} />
            <Top tw={tw} pill="ease-spring enter-zoom-in/250/600" />
            <span style={{ ...tw('ease-out enter-fade-in/500/450'), position: 'absolute', left: LEFT, top: 286, width: 560, fontSize: 22, color: C.muted, lineHeight: 1.35 }}>
              {product.tagline}
            </span>
            <div style={{ display: 'flex', flexDirection: 'column', position: 'absolute', left: LEFT, top: 378 }}>
              <OldPrice tw={tw} value={product.oldPrice} size={104} strike={0} color={C.text} />
            </div>
          </div>
        ),
      },
      {
        // 2. The old price shrinks and is struck through; the new price counts down
        duration: 2800,
        render: ({ tw, count, frame }) => {
          const ms = (frame / 30) * 1000;
          const strike = easeOut(clamp((ms - 650) / 450));
          return (
            <div style={tw('flex w-full h-full relative')}>
              <Glow tw={tw} />
              <Hero tw={tw} />
              <Top tw={tw} />
              <span style={{ position: 'absolute', left: LEFT, top: 286, width: 560, fontSize: 22, color: C.muted, lineHeight: 1.35 }}>{product.tagline}</span>
              <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'flex-start', position: 'absolute', left: LEFT, top: 336 }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: 14 }}>
                  <span style={{ ...tw('ease-out enter-fade-in/600/400'), fontSize: 18, fontWeight: 700, color: C.faint, letterSpacing: 1.4 }}>WAS</span>
                  <OldPrice tw={tw} value={product.oldPrice} size={32} strike={strike} color={C.muted} />
                </div>
                <div style={{ ...tw('flex ease-out enter-fade-in/450/300'), marginTop: 12 }}>
                  <div style={{ display: 'flex', ...tw('morph-[new]') }}>
                    <NewPrice count={count} value={product.price} from={product.oldPrice} size={112} accent={accent} live />
                  </div>
                </div>
              </div>
            </div>
          );
        },
      },
      {
        // 3. Savings badge, stock line and CTA
        duration: 2700,
        render: ({ tw, count, frame }) => {
          const ms = (frame / 30) * 1000;
          const bar = easeOut(clamp((ms - 700) / 700));
          const fill = 0.22;
          return (
            <div style={tw('flex w-full h-full relative')}>
              <Glow tw={tw} />
              <Hero tw={tw} />
              <Top tw={tw} />
              <span style={{ position: 'absolute', left: LEFT, top: 286, width: 560, fontSize: 22, color: C.muted, lineHeight: 1.35 }}>{product.tagline}</span>
              <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'flex-start', position: 'absolute', left: LEFT, top: 336 }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: 14 }}>
                  <span style={{ fontSize: 18, fontWeight: 700, color: C.faint, letterSpacing: 1.4 }}>WAS</span>
                  <OldPrice tw={tw} value={product.oldPrice} size={32} strike={1} color={C.muted} />
                </div>
                <div style={{ display: 'flex', alignItems: 'center', marginTop: 12, gap: 22 }}>
                  <div style={{ display: 'flex', ...tw('morph-[new]') }}>
                    <NewPrice count={count} value={product.price} size={112} accent={accent} />
                  </div>
                </div>
              </div>
              {/* Savings badge */}
              <div
                style={{
                  ...tw('flex flex-col items-center justify-center ease-spring enter-zoom-in/150/600'),
                  position: 'absolute',
                  left: HERO.x + HERO.size - 150,
                  top: HERO.y + 6,
                  width: 150,
                  height: 150,
                  borderRadius: 75,
                  backgroundColor: accent,
                  transform: 'rotate(-10deg)',
                }}
              >
                <span style={{ fontSize: 17, fontWeight: 700, color: C.bg, letterSpacing: 0.6 }}>YOU SAVE</span>
                <span style={{ fontSize: 40, fontWeight: 700, color: C.bg, letterSpacing: -1.6, lineHeight: 1.05 }}>${Math.round(save)}</span>
                <span style={{ fontSize: 16, fontWeight: 700, color: alpha('#0d0a10', 0.65) }}>{pct}% off</span>
              </div>
              {/* Stock line */}
              <div style={{ ...tw('flex flex-col ease-out enter-fade-in/500/400 enter-slide-up/500/400'), position: 'absolute', left: LEFT, top: 528, gap: 10 }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
                  <div style={{ display: 'flex', width: 9, height: 9, borderRadius: 5, backgroundColor: '#ff6b4a' }} />
                  <span style={{ fontSize: 18, fontWeight: 700, color: C.text }}>Only {stockLeft} left at this price</span>
                  <span style={{ fontSize: 18, color: C.faint }}>·</span>
                  <span style={{ fontSize: 18, color: C.muted }}>{stock}</span>
                </div>
                <div style={{ display: 'flex', width: 380, height: 6, borderRadius: 3, backgroundColor: C.edge }}>
                  <div style={{ display: 'flex', width: 380 * (1 - (1 - fill) * bar), height: 6, borderRadius: 3, backgroundColor: '#ff6b4a' }} />
                </div>
              </div>
              <div style={{ ...tw('flex ease-spring enter-fade-in/850/300 enter-scale-in/850/500'), position: 'absolute', left: LEFT, top: 590 }}>
                <Cta tw={tw} cta={cta} accent={accent} />
              </div>
            </div>
          );
        },
      },
      {
        // 4. Product, prices, brand and CTA settle into a compact end card
        duration: 2900,
        render: ({ tw, count }) => (
          <div style={tw('flex w-full h-full relative items-center justify-center')}>
            <div
              style={{
                ...tw('flex ease-out enter-fade-in/0/600'),
                position: 'absolute',
                left: 150,
                top: 130,
                width: 980,
                height: 460,
                borderRadius: 40,
                backgroundColor: C.panel,
                border: `1.5px solid ${C.edge}`,
                backgroundImage: 'radial-gradient(circle at 25% 50%, rgba(255,236,220,0.08), rgba(255,236,220,0) 55%)',
              }}
            />
            <div style={{ display: 'flex', position: 'absolute', left: 196, top: 160 }}>
              <Product tw={tw} product={product} size={400} />
            </div>
            <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'flex-start', position: 'absolute', left: 640, top: 196 }}>
              <Brand tw={tw} brand={brand} accent={accent} size={20} />
              <span style={{ ...tw('morph-[name]'), fontSize: 44, fontWeight: 700, color: C.text, letterSpacing: -1.6, lineHeight: 1, marginTop: 24 }}>{product.name}</span>
              <div style={{ display: 'flex', alignItems: 'flex-end', gap: 16, marginTop: 20 }}>
                <div style={{ display: 'flex', ...tw('morph-[new]') }}>
                  <NewPrice count={count} value={product.price} size={64} accent={accent} />
                </div>
                <OldPrice tw={tw} value={product.oldPrice} size={26} strike={1} color={C.muted} end />
              </div>
              <span style={{ ...tw('ease-out enter-fade-in/700/400'), fontSize: 18, color: C.muted, marginTop: 14 }}>
                {pct}% off · {stock}
              </span>
              <div style={{ display: 'flex', marginTop: 28 }}>
                <Cta tw={tw} cta={cta} accent={accent} size={20} />
              </div>
              <span style={{ ...tw('ease-out enter-fade-in/850/400'), fontSize: 17, fontWeight: 700, color: C.faint, marginTop: 18, letterSpacing: 0.4 }}>{domain}</span>
            </div>
          </div>
        ),
      },
    ],
    {
      background: () => (
        <div style={{ display: 'flex', width: '100%', height: '100%', backgroundColor: C.bg, backgroundImage: 'radial-gradient(circle at 72% 48%, #241a2c, #0d0a10 62%)' }} />
      ),
      loop: true,
      transition: 'fade',
      transitionDuration: 600,
    }
  );
}
