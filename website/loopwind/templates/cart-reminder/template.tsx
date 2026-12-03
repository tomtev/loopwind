export const meta = {
  name: 'cart-reminder',
  description: 'A product card beside "Still thinking about it?" morphs into a line item in a cart drawer, a coupon code flies into the discount row while the total counts down, and a pointer taps checkout',
  type: 'video',
  size: { width: 1200, height: 628 },
  // 2600 + 2400 + 2300 + 3500 - 3 x 600 (transition overlaps) = 9000ms
  video: { fps: 30, duration: 9 },
  props: {
    brand: 'string?',
    headline: 'string?',
    subline: 'string?',
    products: '{name: string, variant: string, price: number, oldPrice?: number, color: string, kind: string}[]?',
    code: 'string?',
    percentOff: 'number?',
    cta: 'string?',
    accent: 'string?',
  },
};

// Warm, light palette
const C = {
  paper: '#f8f1e7',
  card: '#ffffff',
  ink: '#2a1f17',
  text: '#3b2e24',
  muted: '#8c7b6c',
  line: '#ecdfcd',
  hair: '#f3eadc',
  green: '#2f8a57',
};

const W = 1200;
const H = 628;

// Cart drawer geometry (absolute, so the pointer can aim at the checkout button)
const D = { x: 712, w: 488, pad: 30 };
const BTN = { h: 56 };
BTN.y = H - D.pad - 22 - 12 - BTN.h; // under it: the "secure checkout" line (22) + gap (12)
BTN.x = D.x + D.pad;
BTN.w = D.w - D.pad * 2;

// ---------- colour helpers ----------
function hexToRgb(hex) {
  const h = hex.replace('#', '');
  const n = parseInt(h.length === 3 ? h.split('').map((c) => c + c).join('') : h, 16);
  return [(n >> 16) & 255, (n >> 8) & 255, n & 255];
}
// amt > 0 mixes toward white, amt < 0 toward black
function shade(hex, amt) {
  const [r, g, b] = hexToRgb(hex);
  const t = amt < 0 ? 0 : 255;
  const p = Math.abs(amt);
  const mix = (c) => Math.round(c + (t - c) * p);
  return `rgb(${mix(r)}, ${mix(g)}, ${mix(b)})`;
}
const money = (n) => '$' + n.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 });

// ---------- product illustrations (colour comes from props) ----------
function Sneaker({ color, width }) {
  const h = (width * 260) / 420;
  return (
    <svg width={width} height={h} viewBox="0 0 420 260">
      <defs>
        <linearGradient id="up" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor={shade(color, 0.18)} />
          <stop offset="1" stopColor={shade(color, -0.12)} />
        </linearGradient>
        <linearGradient id="mid" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#ffffff" />
          <stop offset="1" stopColor="#ece4d8" />
        </linearGradient>
      </defs>
      <ellipse cx="212" cy="240" rx="186" ry="11" fill="rgba(60,40,20,0.13)" />
      {/* outsole */}
      <path d="M22 204 C22 222 34 232 60 232 L370 232 C394 232 404 222 402 206 L398 196 L26 196 Z" fill={shade(color, -0.35)} />
      {/* midsole */}
      <path d="M22 184 L400 184 C404 196 402 206 394 210 L46 212 C30 212 20 200 22 184 Z" fill="url(#mid)" />
      <path d="M40 200 L380 198" stroke="#ddd2c3" strokeWidth="2" />
      {/* upper */}
      <path d="M30 188 C24 158 30 126 48 108 C62 94 86 92 108 96 C126 100 142 98 154 88 L178 64 C186 56 198 54 208 60 L238 78 C262 94 292 112 330 128 C368 144 394 162 398 188 Z" fill="url(#up)" />
      {/* heel counter */}
      <path d="M30 188 C24 158 30 126 48 108 C56 100 66 98 76 98 C66 128 66 160 80 188 Z" fill={shade(color, -0.2)} />
      {/* toe cap */}
      <path d="M318 124 C362 140 394 160 398 188 L314 188 C320 166 320 144 318 124 Z" fill={shade(color, 0.3)} />
      {/* side panel */}
      <path d="M96 188 C116 150 176 124 246 118 C278 116 304 122 322 130 C276 134 226 150 196 188 Z" fill="#ffffff" opacity="0.28" />
      {/* collar */}
      <path d="M52 106 C66 92 92 90 112 96 C130 101 146 98 158 86 L164 92 C150 106 132 110 112 106 C90 100 70 102 56 112 Z" fill={shade(color, -0.45)} />
      {/* laces */}
      {[0, 1, 2, 3, 4].map((i) => {
        const x = 188 + i * 19;
        const y = 76 + i * 10;
        return <path key={i} d={`M${x - 6} ${y + 10} L${x + 10} ${y - 6}`} stroke="#ffffff" strokeWidth="6" strokeLinecap="round" />;
      })}
      {/* pull tab + highlight */}
      <path d="M40 112 L34 84 C33 78 40 76 44 80 L56 104 Z" fill={shade(color, -0.3)} />
      <path d="M244 84 C276 104 306 120 340 134" stroke="#ffffff" strokeWidth="4" strokeLinecap="round" opacity="0.45" fill="none" />
    </svg>
  );
}

function Bottle({ color, width }) {
  const h = (width * 260) / 420;
  return (
    <svg width={width} height={h} viewBox="0 0 420 260">
      <defs>
        <linearGradient id="bt" x1="0" y1="0" x2="1" y2="0">
          <stop offset="0" stopColor={shade(color, -0.2)} />
          <stop offset="0.45" stopColor={shade(color, 0.15)} />
          <stop offset="1" stopColor={shade(color, -0.3)} />
        </linearGradient>
      </defs>
      <ellipse cx="210" cy="242" rx="70" ry="9" fill="rgba(60,40,20,0.14)" />
      <rect x="182" y="14" width="56" height="30" rx="9" fill={shade(color, -0.45)} />
      <path d="M196 14 C196 2 224 2 224 14" stroke={shade(color, -0.45)} strokeWidth="7" fill="none" />
      <rect x="176" y="40" width="68" height="18" rx="5" fill="#e9e2d6" />
      <rect x="164" y="54" width="92" height="186" rx="26" fill="url(#bt)" />
      <rect x="164" y="122" width="92" height="46" fill="#ffffff" opacity="0.9" />
      <rect x="180" y="138" width="60" height="6" rx="3" fill={shade(color, -0.2)} />
      <rect x="190" y="150" width="40" height="5" rx="2.5" fill="#cfc4b4" />
      <rect x="176" y="66" width="10" height="48" rx="5" fill="#ffffff" opacity="0.4" />
      <rect x="176" y="176" width="10" height="50" rx="5" fill="#ffffff" opacity="0.3" />
    </svg>
  );
}

function Candle({ color, width }) {
  const h = (width * 260) / 420;
  return (
    <svg width={width} height={h} viewBox="0 0 420 260">
      <defs>
        <linearGradient id="jar" x1="0" y1="0" x2="1" y2="0">
          <stop offset="0" stopColor={shade(color, -0.15)} />
          <stop offset="0.5" stopColor={shade(color, 0.2)} />
          <stop offset="1" stopColor={shade(color, -0.25)} />
        </linearGradient>
      </defs>
      <ellipse cx="210" cy="242" rx="100" ry="10" fill="rgba(60,40,20,0.14)" />
      <path d="M210 34 C222 52 220 66 210 72 C200 66 198 52 210 34 Z" fill="#f4a63b" />
      <path d="M210 50 C215 58 214 64 210 67 C206 64 205 58 210 50 Z" fill="#fff3d6" />
      <rect x="208" y="70" width="4" height="22" rx="2" fill="#3b2e24" />
      <rect x="132" y="86" width="156" height="156" rx="22" fill="url(#jar)" />
      <rect x="132" y="86" width="156" height="18" rx="9" fill={shade(color, -0.3)} opacity="0.5" />
      <rect x="156" y="140" width="108" height="58" rx="8" fill="#fbf6ee" />
      <rect x="174" y="158" width="72" height="6" rx="3" fill={shade(color, -0.3)} />
      <rect x="186" y="172" width="48" height="5" rx="2.5" fill="#cfc4b4" />
      <rect x="146" y="110" width="10" height="110" rx="5" fill="#ffffff" opacity="0.35" />
    </svg>
  );
}

function Product({ kind, color, width }) {
  if (kind === 'bottle') return <Bottle color={color} width={width} />;
  if (kind === 'candle') return <Candle color={color} width={width} />;
  return <Sneaker color={color} width={width} />;
}

// Tinted product tile (same aspect ratio everywhere it appears, so it morphs cleanly)
function Thumb({ tw, product, w, morph }) {
  const h = Math.round(w * 0.76);
  return (
    <div
      style={{
        ...tw(`flex items-center justify-center ${morph ? `morph-[${morph}]` : ''}`),
        width: w,
        height: h,
        borderRadius: w * 0.07,
        backgroundColor: shade(product.color, 0.86),
      }}
    >
      <Product kind={product.kind} color={product.color} width={w * 0.86} />
    </div>
  );
}

function Stars({ size = 18, color = '#f2a33a' }) {
  return (
    <div style={{ display: 'flex', gap: 2 }}>
      {[0, 1, 2, 3, 4].map((i) => (
        <svg key={i} width={size} height={size} viewBox="0 0 24 24">
          <path d="M12 2.5l2.9 6.1 6.6.8-4.9 4.6 1.3 6.6L12 17.3l-5.9 3.3 1.3-6.6L2.5 9.4l6.6-.8z" fill={color} />
        </svg>
      ))}
    </div>
  );
}

function Brand({ tw, brand, accent }) {
  return (
    <div style={{ ...tw('flex items-center'), position: 'absolute', left: 64, top: 44, gap: 10 }}>
      <svg width="30" height="30" viewBox="0 0 30 30">
        <circle cx="15" cy="15" r="15" fill={accent} />
        <path d="M9 18 C11 11 19 11 21 18" stroke="#fff" strokeWidth="3" fill="none" strokeLinecap="round" />
        <circle cx="15" cy="9.5" r="2.2" fill="#fff" />
      </svg>
      <span style={{ fontSize: 24, fontWeight: 700, color: C.ink, letterSpacing: -0.6 }}>{brand}</span>
    </div>
  );
}

function Check({ size = 16, color = C.green }) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="none">
      <path d="M5 12.5l4.5 4.5L19 7.5" stroke={color} strokeWidth="3.4" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  );
}

// ---------- the cart drawer (scenes 2–4) ----------
function Drawer({ tw, count, products, accent, cta, enter, code, discount, subtotal, phase, totalLive, clickAt, ms }) {
  const total = subtotal - (phase >= 4 ? discount : 0);
  const appear = (d) => (enter ? `ease-out enter-fade-in/${d}/400 enter-slide-up/${d}/400` : '');
  const done = clickAt != null && ms > clickAt + 150;
  const pressed = clickAt != null && ms > clickAt - 60 && ms < clickAt + 150;
  return (
    <div
      style={{
        display: 'flex',
        flexDirection: 'column',
        position: 'absolute',
        left: D.x,
        top: 0,
        width: D.w,
        height: H,
        padding: D.pad,
        backgroundColor: C.card,
        boxShadow: '-18px 0 40px rgba(90,60,30,0.10)',
      }}
    >
      {/* Header */}
      <div style={{ ...tw(`flex items-center justify-between ${appear(500)}`) }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
          <span style={{ fontSize: 24, fontWeight: 700, color: C.ink, letterSpacing: -0.6 }}>Your cart</span>
          <div style={{ display: 'flex', padding: '2px 10px', borderRadius: 999, backgroundColor: C.hair }}>
            <span style={{ fontSize: 15, fontWeight: 700, color: C.text }}>{products.length}</span>
          </div>
        </div>
        <svg width="18" height="18" viewBox="0 0 24 24">
          <path d="M5 5 L19 19 M19 5 L5 19" stroke={C.muted} strokeWidth="2.6" strokeLinecap="round" />
        </svg>
      </div>

      {/* Line items */}
      <div style={{ display: 'flex', flexDirection: 'column', marginTop: 20, gap: 14 }}>
        {products.map((p, i) => (
          <div key={i} style={{ display: 'flex', alignItems: 'center', gap: 16 }}>
            {i === 0 ? (
              <Thumb tw={tw} product={p} w={104} morph="thumb" />
            ) : (
              <div style={{ ...tw(`flex ${appear(650 + i * 120)}`) }}>
                <Thumb tw={tw} product={p} w={104} />
              </div>
            )}
            <div style={{ display: 'flex', flexDirection: 'column', flex: 1, alignItems: 'flex-start' }}>
              <span style={{ ...tw(i === 0 ? 'morph-[name]' : appear(650 + i * 120)), fontSize: 18, fontWeight: 700, color: C.ink, letterSpacing: -0.4 }}>
                {p.name}
              </span>
              <span style={{ ...tw(appear(700 + i * 120)), fontSize: 14, color: C.muted, marginTop: 2 }}>{p.variant}</span>
              <div style={{ ...tw(`flex items-center ${appear(750 + i * 120)}`), marginTop: 8, border: `1.5px solid ${C.line}`, borderRadius: 999, padding: '2px 10px', gap: 12 }}>
                <span style={{ fontSize: 15, color: C.muted }}>−</span>
                <span style={{ fontSize: 14, fontWeight: 700, color: C.ink }}>1</span>
                <span style={{ fontSize: 15, color: C.muted }}>+</span>
              </div>
            </div>
            <span style={{ ...tw(i === 0 ? 'morph-[price]' : appear(650 + i * 120)), fontSize: 18, fontWeight: 700, color: C.ink, letterSpacing: -0.3 }}>
              {money(p.price)}
            </span>
          </div>
        ))}
      </div>

      <div style={{ display: 'flex', flex: 1 }} />

      {/* Free shipping meter */}
      <div style={{ ...tw(`flex flex-col ${appear(850)}`), padding: '12px 16px', borderRadius: 14, backgroundColor: '#f1f8f3', gap: 8 }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
          <svg width="18" height="18" viewBox="0 0 24 24">
            <path d="M2 6h12v10H2z M14 9h4l3 3.5V16h-7z" fill={C.green} />
            <circle cx="6.5" cy="17.5" r="2.2" fill="#ffffff" stroke={C.green} strokeWidth="1.8" />
            <circle cx="17" cy="17.5" r="2.2" fill="#ffffff" stroke={C.green} strokeWidth="1.8" />
          </svg>
          <span style={{ fontSize: 14, fontWeight: 700, color: C.green }}>You’ve unlocked free shipping</span>
        </div>
        <div style={{ display: 'flex', height: 5, borderRadius: 3, backgroundColor: C.green }} />
      </div>
      <div style={{ display: 'flex', height: 16 }} />

      {/* Summary */}
      <div style={{ ...tw(`flex flex-col ${appear(800)}`), gap: 9 }}>
        <div style={{ display: 'flex', justifyContent: 'space-between' }}>
          <span style={{ fontSize: 16, color: C.muted }}>Subtotal</span>
          <span style={{ fontSize: 16, color: C.text }}>{money(subtotal)}</span>
        </div>
        <div style={{ display: 'flex', justifyContent: 'space-between' }}>
          <span style={{ fontSize: 16, color: C.muted }}>Shipping</span>
          <span style={{ fontSize: 16, fontWeight: 700, color: C.green }}>Free</span>
        </div>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', height: 28 }}>
          <span style={{ fontSize: 16, color: C.muted }}>Discount</span>
          {phase >= 4 ? (
            <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
              <CodeChip tw={tw} code={code} accent={accent} small />
              <span style={{ ...tw('ease-out enter-fade-in/600/300'), fontSize: 16, fontWeight: 700, color: C.green }}>−{money(discount)}</span>
            </div>
          ) : (
            <span style={{ fontSize: 16, color: '#b8a99a' }}>Add code</span>
          )}
        </div>
        <div style={{ display: 'flex', height: 1.5, backgroundColor: C.hair, marginTop: 3, marginBottom: 3 }} />
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
          <span style={{ fontSize: 20, fontWeight: 700, color: C.ink }}>Total</span>
          <div style={{ display: 'flex', fontSize: 26, fontWeight: 700, color: C.ink, letterSpacing: -0.6 }}>
            {totalLive
              ? count(total, { from: subtotal, decimals: 2, prefix: '$', start: 700, duration: 1300, ease: 'out-cubic' })
              : count(subtotal, { from: subtotal, decimals: 2, prefix: '$', duration: 1 })}
          </div>
        </div>
      </div>

      {/* Checkout button */}
      <div
        style={{
          ...tw(`flex items-center justify-center ${appear(900)}`),
          marginTop: 16,
          height: BTN.h,
          borderRadius: 999,
          gap: 10,
          backgroundColor: done ? C.green : accent,
          transform: pressed ? 'scale(0.97)' : 'scale(1)',
        }}
      >
        {done ? <Check size={20} color="#ffffff" /> : null}
        <span style={{ fontSize: 19, fontWeight: 700, color: '#ffffff', letterSpacing: -0.2 }}>
          {done ? 'Order placed' : cta}
        </span>
      </div>
      <div style={{ ...tw(`flex items-center justify-center ${appear(950)}`), marginTop: 12, height: 22, gap: 6 }}>
        <svg width="13" height="13" viewBox="0 0 24 24">
          <rect x="4" y="10" width="16" height="12" rx="3" fill={C.muted} />
          <path d="M8 10 V7 a4 4 0 0 1 8 0 V10" stroke={C.muted} strokeWidth="2.6" fill="none" />
        </svg>
        <span style={{ fontSize: 13, color: C.muted }}>Secure checkout · Free 30-day returns</span>
      </div>
    </div>
  );
}

function CodeChip({ tw, code, accent, small }) {
  return (
    <div
      style={{
        ...tw('flex items-center morph-[code]'),
        padding: small ? '3px 10px' : '10px 22px',
        gap: small ? 6 : 12,
        borderRadius: small ? 8 : 14,
        border: small ? `1.5px dashed ${accent}` : '2.5px dashed rgba(255,255,255,0.85)',
        backgroundColor: small ? shade(accent, 0.88) : 'rgba(255,255,255,0.16)',
      }}
    >
      <svg width={small ? 13 : 26} height={small ? 13 : 26} viewBox="0 0 24 24">
        <path d="M3 12 L12 3 L21 3 L21 12 L12 21 Z" fill={small ? accent : '#ffffff'} />
        <circle cx="16.5" cy="7.5" r="2" fill={small ? shade(accent, 0.88) : accent} />
      </svg>
      <span style={{ fontSize: small ? 13 : 28, fontWeight: 700, color: small ? accent : '#ffffff', letterSpacing: small ? 0.6 : 2 }}>{code}</span>
    </div>
  );
}

export default function CartReminder({
  scenes,
  brand = 'Stride Supply',
  headline = 'Still thinking about it?',
  subline = 'Your pick is waiting in your cart, and your size is selling fast.',
  products = [
    { name: 'Cloudstep Runner', variant: 'Size 9 · Coral', price: 128, color: '#e8643c', kind: 'sneaker' },
    { name: 'Trail Flask 750ml', variant: 'Sage', price: 32, color: '#5f8f7a', kind: 'bottle' },
  ],
  code = 'COMEBACK10',
  percentOff = 10,
  cta = 'Complete checkout',
  accent = '#e8643c',
}) {
  const hero = products[0];
  const cart = products.slice(0, 3);
  const subtotal = cart.reduce((s, p) => s + p.price, 0);
  const discount = Math.round(subtotal * percentOff) / 100;
  const shared = { products: cart, accent, cta, code, discount, subtotal };

  return scenes(
    [
      {
        // 1. Hook beside the product card
        duration: 2600,
        render: (ctx) => {
          const { tw } = ctx;
          return (
            <div style={tw('flex w-full h-full relative')}>
              <Brand tw={tw} brand={brand} accent={accent} />
              <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'flex-start', position: 'absolute', left: 64, top: 150, width: 560 }}>
                <div style={{ ...tw('flex items-center ease-out enter-fade-in/100/400 enter-slide-up/100/400'), gap: 8, padding: '7px 14px', borderRadius: 999, backgroundColor: shade(accent, 0.86) }}>
                  <svg width="16" height="16" viewBox="0 0 24 24">
                    <path d="M3 4h3l2.4 11.2a2 2 0 0 0 2 1.6h7.8a2 2 0 0 0 2-1.5L22 8H7" stroke={shade(accent, -0.25)} strokeWidth="2.6" fill="none" strokeLinecap="round" strokeLinejoin="round" />
                    <circle cx="10" cy="21" r="1.6" fill={shade(accent, -0.25)} />
                    <circle cx="18" cy="21" r="1.6" fill={shade(accent, -0.25)} />
                  </svg>
                  <span style={{ fontSize: 16, fontWeight: 700, color: shade(accent, -0.3) }}>You left something behind</span>
                </div>
                <span style={{ ...tw('ease-out enter-fade-in/200/450 enter-slide-up/200/500'), fontSize: 74, fontWeight: 700, color: C.ink, letterSpacing: -3.2, lineHeight: 1, marginTop: 22 }}>
                  {headline}
                </span>
                <span style={{ ...tw('ease-out enter-fade-in/450/450'), fontSize: 24, color: C.muted, lineHeight: 1.35, marginTop: 20, width: 500 }}>
                  {subline}
                </span>
                <div style={{ ...tw('flex items-center ease-out enter-fade-in/700/450'), gap: 18, marginTop: 28 }}>
                  <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                    <Stars size={18} />
                    <span style={{ fontSize: 16, fontWeight: 700, color: C.text }}>4.8</span>
                    <span style={{ fontSize: 16, color: C.muted }}>(2,140)</span>
                  </div>
                  <div style={{ display: 'flex', width: 4, height: 4, borderRadius: 2, backgroundColor: '#cbbba8' }} />
                  <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
                    <Check size={16} />
                    <span style={{ fontSize: 16, fontWeight: 700, color: C.text }}>Free shipping</span>
                  </div>
                </div>
              </div>

              {/* Product card: its tile, name and price morph into the cart's line item */}
              <div
                style={{
                  display: 'flex',
                  flexDirection: 'column',
                  position: 'absolute',
                  left: 712,
                  top: 70,
                  width: 424,
                  padding: 20,
                  borderRadius: 30,
                  backgroundColor: C.card,
                  boxShadow: '0 18px 40px rgba(90,60,30,0.12)',
                }}
              >
                <Thumb tw={tw} product={hero} w={384} morph="thumb" />
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-end', marginTop: 18 }}>
                  <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'flex-start' }}>
                    <span style={{ ...tw('morph-[name]'), fontSize: 28, fontWeight: 700, color: C.ink, letterSpacing: -0.8 }}>{hero.name}</span>
                    <span style={{ fontSize: 16, color: C.muted, marginTop: 4 }}>{hero.variant}</span>
                  </div>
                  <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'flex-end' }}>
                    {hero.oldPrice ? (
                      <span style={{ fontSize: 16, color: '#b8a99a', textDecoration: 'line-through' }}>{money(hero.oldPrice)}</span>
                    ) : null}
                    <span style={{ ...tw('morph-[price]'), fontSize: 28, fontWeight: 700, color: C.ink, letterSpacing: -0.6 }}>{money(hero.price)}</span>
                  </div>
                </div>
              </div>
              <div
                style={{
                  ...tw('flex items-center ease-spring enter-zoom-in/900/500'),
                  position: 'absolute',
                  left: 740,
                  top: 96,
                  gap: 7,
                  padding: '7px 13px',
                  borderRadius: 999,
                  backgroundColor: C.ink,
                }}
              >
                <div style={{ display: 'flex', width: 8, height: 8, borderRadius: 4, backgroundColor: '#ff8a5c' }} />
                <span style={{ fontSize: 14, fontWeight: 700, color: '#ffffff' }}>Only 3 left in your size</span>
              </div>
            </div>
          );
        },
      },
      {
        // 2. The card morphs into a line item in the cart drawer
        duration: 2400,
        render: (ctx) => {
          const { tw } = ctx;
          return (
            <div style={tw('flex w-full h-full relative')}>
              <Brand tw={tw} brand={brand} accent={accent} />
              <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'flex-start', position: 'absolute', left: 64, top: 170, width: 580 }}>
                <span style={{ ...tw('ease-out enter-fade-in/350/450 enter-slide-up/350/500'), fontSize: 64, fontWeight: 700, color: C.ink, letterSpacing: -2.8, lineHeight: 1.02 }}>
                  We saved your cart.
                </span>
                <span style={{ ...tw('ease-out enter-fade-in/600/450'), fontSize: 24, color: C.muted, lineHeight: 1.35, marginTop: 18, width: 520 }}>
                  Everything is just where you left it, ready when you are.
                </span>
                <div style={{ display: 'flex', flexDirection: 'column', gap: 12, marginTop: 30 }}>
                  {['Free shipping on this order', 'Free 30-day returns'].map((t, i) => (
                    <div key={t} style={{ ...tw(`flex items-center ease-out enter-fade-in/${800 + i * 150}/400 enter-slide-left/${800 + i * 150}/400`), gap: 10 }}>
                      <div style={{ display: 'flex', width: 26, height: 26, borderRadius: 13, alignItems: 'center', justifyContent: 'center', backgroundColor: '#dcefe2' }}>
                        <Check size={15} />
                      </div>
                      <span style={{ fontSize: 19, fontWeight: 700, color: C.text }}>{t}</span>
                    </div>
                  ))}
                </div>
              </div>
              <Drawer tw={tw} count={ctx.count} {...shared} enter phase={2} />
            </div>
          );
        },
      },
      {
        // 3. A coupon ticket appears
        duration: 2300,
        render: (ctx) => {
          const { tw, frame } = ctx;
          const secs = 59 - Math.floor(((frame / 30) * 1000) / 1000);
          return (
            <div style={tw('flex w-full h-full relative')}>
              <Brand tw={tw} brand={brand} accent={accent} />
              <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'flex-start', position: 'absolute', left: 64, top: 128, width: 580 }}>
                <span style={{ ...tw('ease-out enter-fade-in/0/450 enter-slide-up/0/450'), fontSize: 50, fontWeight: 700, color: C.ink, letterSpacing: -2, lineHeight: 1.04 }}>
                  Here’s a little nudge.
                </span>
                {/* Ticket */}
                <div style={{ ...tw('flex ease-spring enter-zoom-in/250/650'), position: 'relative', marginTop: 28 }}>
                  <div
                    style={{
                      display: 'flex',
                      flexDirection: 'column',
                      alignItems: 'flex-start',
                      width: 540,
                      padding: '26px 40px',
                      borderRadius: 26,
                      backgroundColor: accent,
                      boxShadow: `0 16px 34px ${shade(accent, -0.2).replace('rgb', 'rgba').replace(')', ', 0.30)')}`,
                    }}
                  >
                    <div style={{ display: 'flex', alignItems: 'baseline', gap: 14 }}>
                      <span style={{ fontSize: 68, fontWeight: 700, color: '#ffffff', letterSpacing: -3, lineHeight: 1 }}>{percentOff}% off</span>
                      <span style={{ fontSize: 20, fontWeight: 700, color: 'rgba(255,255,255,0.85)' }}>your whole cart</span>
                    </div>
                    <div style={{ display: 'flex', width: 460, height: 0, borderTop: '2.5px dashed rgba(255,255,255,0.45)', marginTop: 20, marginBottom: 20 }} />
                    <CodeChip tw={tw} code={code} accent={accent} />
                  </div>
                  {/* notches */}
                  <div style={{ display: 'flex', position: 'absolute', left: -16, top: 98, width: 32, height: 32, borderRadius: 16, backgroundColor: C.paper }} />
                  <div style={{ display: 'flex', position: 'absolute', left: 524, top: 98, width: 32, height: 32, borderRadius: 16, backgroundColor: C.paper }} />
                </div>
                <div style={{ ...tw('flex items-center ease-out enter-fade-in/700/400'), gap: 8, marginTop: 22 }}>
                  <svg width="18" height="18" viewBox="0 0 24 24" fill="none">
                    <circle cx="12" cy="13" r="8.5" stroke={C.muted} strokeWidth="2.4" />
                    <path d="M12 9 V13 L15 15" stroke={C.muted} strokeWidth="2.4" strokeLinecap="round" />
                  </svg>
                  <span style={{ fontSize: 18, color: C.muted }}>Code expires in</span>
                  <span style={{ fontSize: 18, fontWeight: 700, color: C.text }}>{`23:59:${String(secs).padStart(2, '0')}`}</span>
                </div>
              </div>
              <Drawer tw={tw} count={ctx.count} {...shared} phase={3} />
            </div>
          );
        },
      },
      {
        // 4. The code flies into the cart, the total counts down, checkout is tapped
        duration: 3500,
        render: (ctx) => {
          const { tw, frame, pointer } = ctx;
          const ms = (frame / 30) * 1000;
          const clickAt = 2050;
          const rest = { x: 1150, y: 610 };
          const target = { x: BTN.x + BTN.w / 2 + 30, y: BTN.y + BTN.h / 2 + 4 };
          return (
            <div style={tw('flex w-full h-full relative')}>
              <Brand tw={tw} brand={brand} accent={accent} />
              <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'flex-start', position: 'absolute', left: 64, top: 170, width: 580 }}>
                <span style={{ ...tw('ease-out enter-fade-in/500/450 enter-slide-up/500/500'), fontSize: 64, fontWeight: 700, color: C.ink, letterSpacing: -2.8, lineHeight: 1.02 }}>
                  {percentOff}% off, applied.
                </span>
                <span style={{ ...tw('ease-out enter-fade-in/750/450'), fontSize: 24, color: C.muted, lineHeight: 1.35, marginTop: 18, width: 520 }}>
                  Finish your order today and keep the savings.
                </span>
                <div style={{ ...tw('flex items-center ease-spring enter-zoom-in/1000/500'), gap: 10, marginTop: 30, padding: '10px 18px', borderRadius: 999, backgroundColor: '#dcefe2' }}>
                  <Check size={18} />
                  <span style={{ fontSize: 19, fontWeight: 700, color: C.green }}>You save {money(discount)}</span>
                </div>
              </div>
              <Drawer tw={tw} count={ctx.count} {...shared} phase={4} totalLive clickAt={clickAt} ms={ms} />
              {pointer([rest, { ...target, at: clickAt, click: true }, { x: 1120, y: 600, at: 3000 }], {
                move: 900,
                type: 'hand',
                size: 26,
                rippleColor: accent,
              })}
            </div>
          );
        },
      },
    ],
    {
      background: () => (
        <div style={{ display: 'flex', width: '100%', height: '100%', backgroundColor: C.paper, position: 'relative' }}>
          <div style={{ display: 'flex', position: 'absolute', left: 60, top: 470, width: 560, height: 560, borderRadius: 280, backgroundImage: `radial-gradient(circle, ${shade(accent, 0).replace('rgb', 'rgba').replace(')', ', 0.10)')}, rgba(255,255,255,0) 70%)` }} />
          <div style={{ display: 'flex', position: 'absolute', left: 380, top: -220, width: 520, height: 520, borderRadius: 260, backgroundImage: 'radial-gradient(circle, rgba(242,163,58,0.12), rgba(242,163,58,0) 70%)' }} />
        </div>
      ),
      loop: true,
      transition: 'fade',
      transitionDuration: 600,
    }
  );
}
