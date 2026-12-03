export const meta = {
  name: 'price-drop',
  description: 'A price drop alert appears beside the product, the old price shrinks into a struck-through tag while the new price counts down, then a savings badge and CTA pop in before everything morphs into a compact end card. Colours come from loopwind.json: the darker of background/foreground is the canvas, primary the accent, destructive the low-stock mark',
  type: 'video',
  size: { width: 1280, height: 720 },
  // 2200 + 2800 + 2700 + 2900 - 3 x 600 (transition overlaps) = 8800ms
  video: { fps: 30, duration: 8.8 },
  props: {
    brand: 'string?',
    domain: 'string?',
    product: '{name: string, tagline: string, price: number, oldPrice: number, image: string}?',
    alert: 'string?',
    stock: 'string?',
    stockLeft: 'number?',
    cta: 'string?',
    accent: 'string?',
  },
};

// Moody, premium dark palette with one bold accent
// Palette, filled from loopwind.json when the template renders (the sub-components read it)
const C = {};

// ---------- colour helpers ----------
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

// This design is dark: the darker of the brand's background/foreground is the canvas. When the brand is light,
// the other surfaces are mixed from those two so the layout keeps its contrast.
function darkPalette(c) {
  const own = brightness(c.background) < brightness(c.foreground);
  const bg = own ? c.background : c.foreground;
  const fg = own ? c.foreground : c.background;
  return {
    bg, fg,
    card: own ? c.card : mix(bg, fg, 0.06),
    muted: own ? c['muted-foreground'] : mix(fg, bg, 0.45),
    border: own ? c.border : mix(bg, fg, 0.14),
    // primary if it stands out on the canvas, else the light ink
    hl: Math.abs(brightness(c.primary) - brightness(bg)) > 0.25 ? c.primary : fg,
    hlFg: Math.abs(brightness(c.primary) - brightness(bg)) > 0.25 ? c['primary-foreground'] : bg,
  };
}

const money = (n) => '$' + n.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
const clamp = (x) => Math.max(0, Math.min(1, x));
const easeOut = (t) => 1 - Math.pow(1 - t, 3);

// ---------- product photo ----------
// `src` is an image() data URI resolved in the template body (the first render pass only collects
// image() calls the template makes itself, not ones inside child components)
function Product({ tw, src, size }) {
  return (
    <div
      style={{
        ...tw('flex morph-[product]'),
        width: size,
        height: size,
        borderRadius: Math.round(size * 0.075),
        overflow: 'hidden',
        backgroundColor: C.photo,
        border: `1.5px solid ${alpha(C.text, 0.14)}`,
        boxShadow: '0 30px 70px rgba(0,0,0,0.55)',
      }}
    >
      <img src={src} style={{ width: '100%', height: '100%', objectFit: 'cover' }} />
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
          <path d="M12 3 C8 3 6 6 6 9.5 V14 L4 17 H20 L18 14 V9.5 C18 6 16 3 12 3 Z" fill={C.onAccent} />
          <circle cx="12" cy="20" r="2.2" fill={C.onAccent} />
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
      <span style={{ fontSize: size, fontWeight: 700, color: C.onAccent, letterSpacing: -0.2 }}>{cta}</span>
      <svg width={size} height={size} viewBox="0 0 24 24">
        <path d="M5 12 H18 M13 6 L19 12 L13 18" stroke={C.onAccent} strokeWidth="3" fill="none" strokeLinecap="round" strokeLinejoin="round" />
      </svg>
    </div>
  );
}

const LEFT = 84;
const HERO = { x: 724, y: 120, size: 480 };

export default function PriceDrop({
  scenes,
  config,
  image,
  brand = 'Halden',
  domain = 'halden.audio',
  product = {
    name: 'Aura Pro Wireless',
    tagline: 'Studio-grade noise cancelling. 40-hour battery.',
    price: 249,
    oldPrice: 349,
    image: 'headphones.jpg',
  },
  alert = 'Price drop',
  stock = 'Ends Sunday',
  stockLeft = 38,
  cta = 'Shop the drop',
  accent,
}) {
  // This design is dark: colours from loopwind.json, with primary (or the accent prop) as the one bold accent
  const p = darkPalette(config.colors);
  Object.assign(C, {
    bg: p.bg, panel: mix(p.bg, p.fg, 0.07), edge: p.border, text: p.fg, muted: p.muted, faint: mix(p.muted, p.bg, 0.4),
    photo: config.colors.muted,
    onAccent: accent ? p.bg : p.hlFg,
    alert: config.colors.destructive,
  });
  accent = accent || p.hl;
  const save = product.oldPrice - product.price;
  const pct = Math.round((save / product.oldPrice) * 100);
  const photo = image(product.image || 'headphones.jpg');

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
    <div style={{ display: 'flex', position: 'absolute', left: HERO.x - 60, top: HERO.y - 60, width: HERO.size + 120, height: HERO.size + 120, borderRadius: 999, backgroundImage: `radial-gradient(circle, ${alpha(C.text, 0.08)}, ${alpha(accent, 0.04)} 40%, rgba(0,0,0,0) 68%)` }} />
  );

  const Hero = ({ tw }) => (
    <div style={{ display: 'flex', position: 'absolute', left: HERO.x, top: HERO.y }}>
      <Product tw={tw} src={photo} size={HERO.size} />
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
                  ...tw('flex flex-col items-center justify-center ease-spring enter-zoom-in/620/600'),
                  position: 'absolute',
                  left: HERO.x + HERO.size - 112,
                  top: HERO.y - 34,
                  zIndex: 5,
                  boxShadow: '0 12px 30px rgba(0,0,0,0.45)',
                  width: 150,
                  height: 150,
                  borderRadius: 75,
                  backgroundColor: accent,
                  transform: 'rotate(-10deg)',
                }}
              >
                <span style={{ fontSize: 17, fontWeight: 700, color: C.onAccent, letterSpacing: 0.6 }}>YOU SAVE</span>
                <span style={{ fontSize: 40, fontWeight: 700, color: C.onAccent, letterSpacing: -1.6, lineHeight: 1.05 }}>${Math.round(save)}</span>
                <span style={{ fontSize: 16, fontWeight: 700, color: alpha(C.onAccent, 0.65) }}>{pct}% off</span>
              </div>
              {/* Stock line */}
              <div style={{ ...tw('flex flex-col ease-out enter-fade-in/500/400 enter-slide-up/500/400'), position: 'absolute', left: LEFT, top: 528, gap: 10 }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
                  <div style={{ display: 'flex', width: 9, height: 9, borderRadius: 5, backgroundColor: C.alert }} />
                  <span style={{ fontSize: 18, fontWeight: 700, color: C.text }}>Only {stockLeft} left at this price</span>
                  <span style={{ fontSize: 18, color: C.faint }}>·</span>
                  <span style={{ fontSize: 18, color: C.muted }}>{stock}</span>
                </div>
                <div style={{ display: 'flex', width: 380, height: 6, borderRadius: 3, backgroundColor: C.edge }}>
                  <div style={{ display: 'flex', width: 380 * (1 - (1 - fill) * bar), height: 6, borderRadius: 3, backgroundColor: C.alert }} />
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
                backgroundImage: `radial-gradient(circle at 25% 50%, ${alpha(C.text, 0.06)}, ${alpha(C.text, 0)} 55%)`,
              }}
            />
            <div style={{ display: 'flex', position: 'absolute', left: 190, top: 170 }}>
              <Product tw={tw} src={photo} size={380} />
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
        <div style={{ display: 'flex', width: '100%', height: '100%', backgroundColor: C.bg, backgroundImage: `radial-gradient(circle at 72% 48%, ${C.panel}, ${C.bg} 62%)` }} />
      ),
      loop: true,
      transition: 'fade',
      transitionDuration: 600,
    }
  );
}
