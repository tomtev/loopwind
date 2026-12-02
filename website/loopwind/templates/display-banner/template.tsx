export const meta = {
  name: 'display-banner',
  description: 'A medium-rectangle sale banner at 2x: the product moves aside for a bursting Up to 30% off badge, the badge shrinks onto the product while the price counts down, then the logo grows above a pulsing Shop now button',
  type: 'video',
  // 300 x 250 medium rectangle, rendered at 2x
  size: { width: 600, height: 500 },
  // 2200 + 2300 + 2500 + 2500 - 3 x 500 (transition overlaps) = 8000ms
  video: { fps: 30, duration: 8 },
  props: {
    brand: 'string?',
    product: 'object?',
    tagline: 'string?',
    offer: 'string?',
    offerPrefix: 'string?',
    offerSuffix: 'string?',
    deadline: 'string?',
    rating: 'number?',
    reviews: 'string?',
    cta: 'string?',
    currency: 'string?',
    background: 'string?',
    accent: 'string?',
  },
};

const W = 600;
const INK = '#0b0b1a';

// Mix a hex colour with white (amt > 0) or black (amt < 0)
function shade(hex, amt) {
  const h = hex.replace('#', '');
  const n = parseInt(h.length === 3 ? h.split('').map((c) => c + c).join('') : h, 16);
  const mix = (c) => Math.round(amt >= 0 ? c + (255 - c) * amt : c * (1 + amt));
  const r = mix((n >> 16) & 255);
  const g = mix((n >> 8) & 255);
  const b = mix(n & 255);
  return `#${((1 << 24) | (r << 16) | (g << 8) | b).toString(16).slice(1)}`;
}

// Over-ear headphones, front view, with a ground shadow. Recolours from `color`.
function Headphones({ color, size, id }) {
  const light = shade(color, 0.35);
  const dark = shade(color, -0.35);
  const darker = shade(color, -0.6);
  return (
    <svg width={size} height={size} viewBox="0 0 240 240">
      <defs>
        <linearGradient id={`cup-${id}`} x1="0" y1="0" x2="1" y2="1">
          <stop offset="0" stopColor={light} />
          <stop offset="0.55" stopColor={color} />
          <stop offset="1" stopColor={dark} />
        </linearGradient>
        <linearGradient id={`band-${id}`} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor={light} />
          <stop offset="1" stopColor={color} />
        </linearGradient>
        <radialGradient id={`shadow-${id}`} cx="0.5" cy="0.5" r="0.5">
          <stop offset="0" stopColor="#000000" stopOpacity="0.38" />
          <stop offset="1" stopColor="#000000" stopOpacity="0" />
        </radialGradient>
      </defs>
      {/* Ground shadow */}
      <ellipse cx="120" cy="222" rx="92" ry="11" fill={`url(#shadow-${id})`} />
      {/* Headband: outer shell and cushion */}
      <path d="M50 132 C46 40 194 40 190 132" fill="none" stroke={`url(#band-${id})`} strokeWidth="18" strokeLinecap="round" />
      <path d="M62 116 C64 58 176 58 178 116" fill="none" stroke={darker} strokeWidth="9" strokeLinecap="round" opacity="0.9" />
      <path d="M80 72 C100 54 140 54 160 72" fill="none" stroke="#ffffff" strokeWidth="4" strokeLinecap="round" opacity="0.45" />
      {/* Sliders */}
      <rect x="44" y="118" width="12" height="30" rx="5" fill="#d9dbe6" />
      <rect x="184" y="118" width="12" height="30" rx="5" fill="#d9dbe6" />
      {/* Left cup */}
      <rect x="22" y="136" width="58" height="80" rx="26" fill={`url(#cup-${id})`} />
      <rect x="66" y="146" width="22" height="60" rx="10" fill={darker} />
      <rect x="31" y="148" width="7" height="44" rx="3.5" fill="#ffffff" opacity="0.4" />
      {/* Right cup */}
      <rect x="160" y="136" width="58" height="80" rx="26" fill={`url(#cup-${id})`} />
      <rect x="152" y="146" width="22" height="60" rx="10" fill={darker} />
      <rect x="202" y="148" width="7" height="44" rx="3.5" fill="#ffffff" opacity="0.28" />
      {/* Status light */}
      <circle cx="189" cy="200" r="3" fill="#7CFFB2" />
    </svg>
  );
}

function Logo({ tw, brand, size = 1 }) {
  const m = 30 * size;
  return (
    <div style={{ ...tw('flex items-center morph-[logo]'), gap: 9 * size }}>
      <svg width={m} height={m} viewBox="0 0 30 30">
        <circle cx="15" cy="15" r="15" fill="#ffffff" />
        <circle cx="15" cy="15" r="7.5" fill="none" stroke={INK} strokeWidth="4" />
        <circle cx="22.5" cy="7.5" r="3.2" fill={INK} />
      </svg>
      <span style={{ fontSize: 25 * size, fontWeight: 700, color: '#ffffff', letterSpacing: -0.8 * size, lineHeight: 1 }}>{brand}</span>
    </div>
  );
}

function Star({ fill, size = 24 }) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24">
      <path d="M12 1.8l3.1 6.6 7.2.8-5.4 4.9 1.5 7.1L12 17.6l-6.4 3.6 1.5-7.1L1.7 9.2l7.2-.8z" fill={fill} />
    </svg>
  );
}

// Absolutely placed box; morph targets measure from this
function At({ x, y, w, h, children, style = {} }) {
  return (
    <div style={{ display: 'flex', position: 'absolute', left: x, top: y, ...(w != null ? { width: w } : {}), ...(h != null ? { height: h } : {}), ...style }}>
      {children}
    </div>
  );
}

function Product({ tw, color, size }) {
  return (
    <div style={{ ...tw('flex morph-[product]'), width: size, height: size }}>
      <Headphones color={color} size={size} id={`p${size}`} />
    </div>
  );
}

export default function DisplayBanner({
  scenes,
  brand = 'auralo',
  product = { name: 'Aero Pro', price: 149, oldPrice: 199, color: '#ff6a3d' },
  tagline = 'Wireless. Weightless.',
  offer = '30%',
  offerPrefix = 'Up to',
  offerSuffix = 'off',
  deadline = 'Ends Sunday',
  rating = 4.9,
  reviews = '2,184',
  cta = 'Shop now',
  currency = '$',
  background = '#2a3cf2',
  accent = '#ffd23f',
}) {
  const fmt = (n) => `${currency}${Number(n).toFixed(2)}`;
  const logoAt = (tw) => (
    <At x={26} y={24}>
      <Logo tw={tw} brand={brand} />
    </At>
  );

  return scenes(
    [
      {
        // Frame 1: brand + product. Product and logo are morph targets: no entrance here (the loop morph brings them in).
        duration: 2200,
        render: ({ tw }) => (
          <div style={tw('flex w-full h-full relative')}>
            {logoAt(tw)}
            <At x={W - 26 - 84} y={22} w={84} h={36} style={{ ...tw('ease-spring enter-scale-in/600/500 enter-fade-in/600/300'), borderRadius: 18, backgroundColor: accent, alignItems: 'center', justifyContent: 'center' }}>
              <span style={{ fontSize: 18, fontWeight: 700, color: INK, letterSpacing: 1.5 }}>NEW</span>
            </At>
            <At x={150} y={46}>
              <Product tw={tw} color={product.color} size={300} />
            </At>
            <At x={0} y={350} w={W} style={{ flexDirection: 'column', alignItems: 'center' }}>
              <span style={{ ...tw('ease-out enter-fade-in-up/650/450'), fontSize: 64, fontWeight: 700, color: '#ffffff', letterSpacing: -2.4, lineHeight: 1 }}>
                {product.name}
              </span>
              <span style={{ ...tw('ease-out enter-fade-in-up/800/450'), fontSize: 26, color: 'rgba(255,255,255,0.78)', letterSpacing: -0.4, marginTop: 12 }}>
                {tagline}
              </span>
            </At>
          </div>
        ),
      },
      {
        // Frame 2: product slides aside, the offer bursts in
        duration: 2300,
        render: ({ tw }) => (
          <div style={tw('flex w-full h-full relative')}>
            {logoAt(tw)}
            <At x={14} y={168}>
              <Product tw={tw} color={product.color} size={250} />
            </At>
            <At x={286} y={108}>
              <div
                style={{
                  ...tw('flex flex-col items-center justify-center morph-[badge] ease-spring enter-scale-in/350/650 enter-fade-in/350/250'),
                  width: 290,
                  height: 290,
                  borderRadius: 145,
                  backgroundColor: accent,
                  boxShadow: '0 12px 30px rgba(0,0,20,0.28)',
                }}
              >
                <span style={{ fontSize: 30, fontWeight: 700, color: INK, letterSpacing: 2, textTransform: 'uppercase' }}>{offerPrefix}</span>
                <span style={{ fontSize: 112, fontWeight: 700, color: INK, letterSpacing: -6, lineHeight: 0.95 }}>{offer}</span>
                <span style={{ fontSize: 40, fontWeight: 700, color: INK, letterSpacing: 2, textTransform: 'uppercase' }}>{offerSuffix}</span>
              </div>
            </At>
            <At x={286} y={418} w={290} style={{ justifyContent: 'center' }}>
              <span style={{ ...tw('ease-out enter-fade-in-up/800/400'), fontSize: 24, fontWeight: 700, color: '#ffffff', letterSpacing: -0.3 }}>{deadline}</span>
            </At>
          </div>
        ),
      },
      {
        // Frame 3: badge shrinks onto the product, price counts down from the old price
        duration: 2500,
        render: ({ tw, count }) => (
          <div style={tw('flex w-full h-full relative')}>
            {logoAt(tw)}
            <At x={14} y={168}>
              <Product tw={tw} color={product.color} size={250} />
            </At>
            <At x={196} y={136}>
              <div
                style={{
                  ...tw('flex items-center justify-center morph-[badge]'),
                  width: 104,
                  height: 104,
                  borderRadius: 52,
                  backgroundColor: accent,
                  boxShadow: '0 6px 16px rgba(0,0,20,0.25)',
                  transform: 'rotate(-10deg)',
                }}
              >
                <span style={{ fontSize: 32, fontWeight: 700, color: INK, letterSpacing: -1.5 }}>-{offer}</span>
              </div>
            </At>
            <At x={312} y={170} w={270} style={{ flexDirection: 'column', alignItems: 'flex-start' }}>
              <span style={{ ...tw('ease-out enter-fade-in-up/250/400'), fontSize: 22, fontWeight: 700, color: accent, letterSpacing: 2, textTransform: 'uppercase' }}>
                Now only
              </span>
              <div style={{ ...tw('flex ease-out enter-fade-in/350/300'), fontSize: 66, fontWeight: 700, color: '#ffffff', letterSpacing: -2.6, lineHeight: 1.05, marginTop: 4 }}>
                {count(product.price, { from: product.oldPrice ?? product.price * 1.3, prefix: currency, decimals: 2, start: 400, duration: 1300 })}
              </div>
              <div style={{ ...tw('flex relative ease-out enter-fade-in/500/400'), marginTop: 6 }}>
                <span style={{ fontSize: 28, color: 'rgba(255,255,255,0.62)', letterSpacing: -0.5 }}>
                  {fmt(product.oldPrice ?? product.price * 1.3)}
                </span>
                <div style={{ display: 'flex', position: 'absolute', left: -3, right: -3, top: 17, height: 3, backgroundColor: accent, transform: 'rotate(-6deg)' }} />
              </div>
              <div style={{ ...tw('flex items-center ease-out enter-fade-in-up/1100/400'), gap: 3, marginTop: 22 }}>
                {[0, 1, 2, 3, 4].map((i) => (
                  <Star key={i} size={24} fill={i < Math.round(rating) ? accent : 'rgba(255,255,255,0.3)'} />
                ))}
                <span style={{ fontSize: 20, fontWeight: 700, color: '#ffffff', marginLeft: 8 }}>{rating.toFixed(1)}</span>
                <span style={{ fontSize: 20, color: 'rgba(255,255,255,0.7)', marginLeft: 6 }}>({reviews})</span>
              </div>
            </At>
          </div>
        ),
      },
      {
        // Frame 4: logo + CTA. The button pulses.
        duration: 2500,
        render: ({ tw }) => (
          <div style={tw('flex w-full h-full relative')}>
            <At x={200} y={26}>
              <Product tw={tw} color={product.color} size={200} />
            </At>
            <At x={0} y={240} w={W} style={{ justifyContent: 'center' }}>
              <Logo tw={tw} brand={brand} size={1.7} />
            </At>
            <At x={0} y={308} w={W} style={{ justifyContent: 'center' }}>
              <span style={{ ...tw('ease-out enter-fade-in-up/550/400'), fontSize: 24, color: 'rgba(255,255,255,0.85)', letterSpacing: -0.3 }}>
                {`${product.name} · ${offerPrefix} ${offer} ${offerSuffix}`}
              </span>
            </At>
            <At x={0} y={366} w={W} style={{ justifyContent: 'center' }}>
              <div style={tw('flex ease-spring enter-scale-in/700/600 enter-fade-in/700/250')}>
                <div
                  style={{
                    ...tw('flex items-center justify-center loop-pulse/1100'),
                    height: 72,
                    padding: '0 40px',
                    gap: 12,
                    borderRadius: 36,
                    backgroundColor: accent,
                    boxShadow: '0 10px 24px rgba(0,0,20,0.3)',
                  }}
                >
                  <span style={{ fontSize: 30, fontWeight: 700, color: INK, letterSpacing: -0.6 }}>{cta}</span>
                  <svg width="26" height="26" viewBox="0 0 24 24">
                    <path d="M5 12h13M13 6l6 6-6 6" fill="none" stroke={INK} strokeWidth="3" strokeLinecap="round" strokeLinejoin="round" />
                  </svg>
                </div>
              </div>
            </At>
          </div>
        ),
      },
    ],
    {
      loop: true,
      transition: 'fade',
      transitionDuration: 500,
      morphDuration: 650,
      background: ({ tw }) => (
        <div
          style={{
            ...tw('flex w-full h-full relative'),
            backgroundColor: background,
            backgroundImage: `radial-gradient(circle at 50% 38%, ${shade(background, 0.22)} 0%, ${background} 55%, ${shade(background, -0.25)} 100%)`,
          }}
        >
          {/* Crisp decorative rings */}
          <div style={{ display: 'flex', position: 'absolute', left: -120, bottom: -160, width: 360, height: 360, borderRadius: 180, border: `2px solid ${shade(background, 0.18)}` }} />
          <div style={{ display: 'flex', position: 'absolute', right: -90, top: -110, width: 260, height: 260, borderRadius: 130, border: `2px solid ${shade(background, 0.18)}` }} />
          {/* Ad border */}
          <div style={{ display: 'flex', position: 'absolute', left: 0, top: 0, right: 0, bottom: 0, border: `2px solid ${shade(background, -0.35)}` }} />
        </div>
      ),
    }
  );
}
