export const meta = {
  name: 'shoppable-video-ad',
  description: 'A vertical social-commerce ad: a bold caption hook, the product zooms in with a sold counter, stars and review bubbles, a finger taps Add to cart, the product flies into the cart as its badge ticks up, and an offer ends with Shop now',
  type: 'video',
  size: { width: 720, height: 1280 },
  // 1700 + 2400 + 2400 + 2500 - 3 x 400 (transition overlaps) = 7800ms
  video: { fps: 30, duration: 7.8 },
  props: {
    brand: 'string?',
    hook: 'string[]?',
    product: '{name: string, price: number, oldPrice?: number, color: string, kind?: string}?',
    sold: 'number?',
    rating: 'number?',
    reviewCount: 'string?',
    reviews: { type: 'list', label: 'Reviews', optional: true, min: 1, max: 6, item: { text: 'string', author: 'string' } },
    offer: 'string?',
    offerNote: 'string?',
    cta: 'string?',
    perks: 'string[]?',
    accent: 'string?',
    background: 'string[]?',
  },
};

// Safe zone for 9:16 at 720 x 1280: top 150px and bottom 250px are covered by app UI,
// and the right ~90px holds the like/comment/share column in the middle of the screen.
const W = 720;
const INK = '#111014';
const SAFE_TOP = 168;
const SAFE_BOTTOM = 1030;

function hexToRgb(hex) {
  const h = hex.replace('#', '');
  const n = parseInt(h.length === 3 ? h.split('').map((c) => c + c).join('') : h, 16);
  return [(n >> 16) & 255, (n >> 8) & 255, n & 255];
}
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
const clamp01 = (x) => Math.min(1, Math.max(0, x));

// ---------- product illustrations ----------
const KINDS = { serum: { w: 200, h: 380 }, jar: { w: 300, h: 220 } };
const kindOf = (k) => KINDS[k] || KINDS.serum;
// Size of the product when fitted into a box, keeping its shape
function fit(kind, bw, bh) {
  const k = kindOf(kind);
  const s = Math.min(bw / k.w, bh / k.h);
  return { w: k.w * s, h: k.h * s };
}

function Serum({ color, id }) {
  return (
    <svg width="100%" height="100%" viewBox="0 0 200 380">
      <defs>
        <linearGradient id={`${id}g`} x1="0" y1="0" x2="1" y2="0">
          <stop offset="0" stopColor={tone(color, -0.35)} />
          <stop offset="0.35" stopColor={tone(color, 0.1)} />
          <stop offset="0.6" stopColor={color} />
          <stop offset="1" stopColor={tone(color, -0.45)} />
        </linearGradient>
        <linearGradient id={`${id}c`} x1="0" y1="0" x2="1" y2="0">
          <stop offset="0" stopColor="#1d1b20" />
          <stop offset="0.4" stopColor="#4a4750" />
          <stop offset="1" stopColor="#141217" />
        </linearGradient>
      </defs>
      <ellipse cx="100" cy="372" rx="78" ry="8" fill="#000" opacity="0.22" />
      {/* dropper bulb + collar */}
      <rect x="78" y="6" width="44" height="70" rx="22" fill={`url(#${id}c)`} />
      <rect x="86" y="14" width="8" height="46" rx="4" fill="#fff" opacity="0.25" />
      <rect x="64" y="70" width="72" height="52" rx="8" fill={`url(#${id}c)`} />
      <rect x="64" y="70" width="72" height="6" fill="#fff" opacity="0.12" />
      {/* glass bottle */}
      <path d="M78 122 L122 122 L122 140 C160 150 176 168 176 196 L176 334 C176 354 162 368 142 368 L58 368 C38 368 24 354 24 334 L24 196 C24 168 40 150 78 140 Z" fill={`url(#${id}g)`} />
      {/* label */}
      <rect x="40" y="220" width="120" height="104" rx="6" fill="#fbf7f0" />
      <rect x="54" y="238" width="58" height="9" rx="4" fill={INK} />
      <rect x="54" y="256" width="88" height="6" rx="3" fill="#bdb6ad" />
      <rect x="54" y="268" width="70" height="6" rx="3" fill="#bdb6ad" />
      <circle cx="132" cy="302" r="10" fill={color} />
      {/* highlights */}
      <path d="M40 200 C40 180 52 166 70 160" stroke="#fff" strokeWidth="7" fill="none" strokeLinecap="round" opacity="0.55" />
      <rect x="160" y="210" width="6" height="110" rx="3" fill="#fff" opacity="0.22" />
    </svg>
  );
}

function Jar({ color, id }) {
  return (
    <svg width="100%" height="100%" viewBox="0 0 300 220">
      <defs>
        <linearGradient id={`${id}j`} x1="0" y1="0" x2="1" y2="0">
          <stop offset="0" stopColor={tone(color, -0.25)} />
          <stop offset="0.4" stopColor={tone(color, 0.25)} />
          <stop offset="1" stopColor={tone(color, -0.35)} />
        </linearGradient>
      </defs>
      <ellipse cx="150" cy="212" rx="130" ry="8" fill="#000" opacity="0.2" />
      <rect x="40" y="20" width="220" height="60" rx="14" fill={INK} />
      <rect x="50" y="28" width="200" height="8" rx="4" fill="#fff" opacity="0.14" />
      <rect x="30" y="76" width="240" height="132" rx="26" fill={`url(#${id}j)`} />
      <rect x="80" y="112" width="140" height="64" rx="6" fill="#fbf7f0" />
      <rect x="96" y="128" width="70" height="9" rx="4" fill={INK} />
      <rect x="96" y="146" width="100" height="6" rx="3" fill="#bdb6ad" />
      <rect x="44" y="92" width="10" height="90" rx="5" fill="#fff" opacity="0.4" />
    </svg>
  );
}

function Product({ tw, product, w, h, style = {}, id = 'p' }) {
  return (
    <div style={{ ...tw('flex morph-[product]'), width: w, height: h, ...style }}>
      {product.kind === 'jar' ? <Jar color={product.color} id={id} /> : <Serum color={product.color} id={id} />}
    </div>
  );
}

// ---------- UI pieces ----------
function Handle({ tw, brand, accent }) {
  return (
    <div style={{ ...tw('flex items-center'), position: 'absolute', left: 40, top: SAFE_TOP, gap: 10 }}>
      <div style={{ display: 'flex', width: 40, height: 40, borderRadius: 20, backgroundColor: INK, alignItems: 'center', justifyContent: 'center' }}>
        <div style={{ display: 'flex', width: 16, height: 16, borderRadius: 8, backgroundColor: accent }} />
      </div>
      <div style={{ display: 'flex', flexDirection: 'column' }}>
        <span style={{ fontSize: 22, fontWeight: 700, color: INK, letterSpacing: -0.3 }}>@{brand.toLowerCase().replace(/\s+/g, '')}</span>
        <span style={{ fontSize: 16, color: 'rgba(17,16,20,0.6)' }}>Sponsored</span>
      </div>
    </div>
  );
}

function Stars({ size = 24, color = '#ffb400' }) {
  const star = 'M8 0.8 L10.1 5.4 L15.1 5.9 L11.3 9.2 L12.4 14.2 L8 11.6 L3.6 14.2 L4.7 9.2 L0.9 5.9 L5.9 5.4 Z';
  return (
    <div style={{ display: 'flex', gap: 3 }}>
      {[0, 1, 2, 3, 4].map((i) => (
        <svg key={i} width={size} height={size} viewBox="0 0 16 16">
          <path d={star} fill={color} />
        </svg>
      ))}
    </div>
  );
}

function CartIcon({ tw, accent, badge, bump = 0, badgeStyle = {} }) {
  return (
    <div
      style={{
        ...tw('flex items-center justify-center morph-[cart]'),
        position: 'absolute',
        left: W - 40 - 76,
        top: SAFE_TOP - 4,
        width: 76,
        height: 76,
        borderRadius: 38,
        backgroundColor: INK,
        transform: `scale(${1 + bump})`,
      }}
    >
      <svg width="38" height="38" viewBox="0 0 24 24" fill="none">
        <path d="M5 8 H19 L18 20 H6 Z" fill="#fff" />
        <path d="M9 8 V6.5 A3 3 0 0 1 15 6.5 V8" stroke="#fff" strokeWidth="2" strokeLinecap="round" />
      </svg>
      {badge ? (
        <div
          style={{
            display: 'flex',
            position: 'absolute',
            right: -6,
            top: -6,
            width: 34,
            height: 34,
            borderRadius: 17,
            alignItems: 'center',
            justifyContent: 'center',
            backgroundColor: accent,
            border: `3px solid ${INK}`,
            ...badgeStyle,
          }}
        >
          <div style={{ display: 'flex', fontSize: 18, fontWeight: 700, color: INK }}>{badge}</div>
        </div>
      ) : null}
    </div>
  );
}

// A caption block in the style of on-video text
function Caption({ tw, text, bg = '#fff', color = INK, size = 64, rotate = 0, delay = 0, style = {} }) {
  return (
    <div
      style={{
        ...tw(`flex self-center ease-spring enter-scale-in/${delay}/500 enter-fade-in/${delay}/150`),
        padding: `${size * 0.1}px ${size * 0.3}px ${size * 0.16}px`,
        borderRadius: size * 0.22,
        backgroundColor: bg,
        transform: `rotate(${rotate}deg)`,
        ...style,
      }}
    >
      <span style={{ fontSize: size, fontWeight: 700, color, letterSpacing: -size * 0.045, lineHeight: 1.05 }}>{text}</span>
    </div>
  );
}

function Bubble({ tw, text, author, delay, from = 'left', style }) {
  return (
    <div
      style={{
        ...tw(`flex items-center ease-spring enter-fade-in/${delay}/200 enter-slide-${from === 'left' ? 'right' : 'left'}/${delay}/600`),
        position: 'absolute',
        gap: 12,
        padding: '14px 20px 14px 14px',
        borderRadius: 26,
        backgroundColor: '#fff',
        boxShadow: '0 10px 24px rgba(40,20,60,0.18)',
        ...style,
      }}
    >
      <div style={{ display: 'flex', width: 44, height: 44, borderRadius: 22, backgroundImage: 'linear-gradient(135deg, #ffd36e, #ff7aa8)' }} />
      <div style={{ display: 'flex', flexDirection: 'column', gap: 2 }}>
        <span style={{ fontSize: 22, fontWeight: 700, color: INK, letterSpacing: -0.3 }}>{text}</span>
        <span style={{ fontSize: 16, color: '#77717d' }}>{author} · verified buyer</span>
      </div>
    </div>
  );
}

export default function ShoppableVideoAd({
  scenes,
  brand = 'Glow Theory',
  hook = ['This sold out', '3 times.'],
  product = { name: 'Vitamin C Glow Drops', price: 28, oldPrice: 38, color: '#ff8a2a', kind: 'serum' },
  sold = 12480,
  rating = 4.9,
  reviewCount = '3,214 reviews',
  reviews = [
    { text: 'my skin looks like glass', author: 'dana.k' },
    { text: 'on my 3rd bottle, no notes', author: 'jules' },
  ],
  offer = '20% off',
  offerNote = 'your first order with code GLOW20',
  cta = 'Shop now',
  perks = ['Free shipping', '60-day returns', 'Ships today'],
  accent = '#ffe14d',
  background = ['#e6dbff', '#ffc9de'],
}) {
  const hero = fit(product.kind, 240, 420);
  const big = fit(product.kind, 300, 540);
  const card = fit(product.kind, 300, 280);
  const off = product.oldPrice ? Math.round((1 - product.price / product.oldPrice) * 100) : 0;

  return scenes(
    [
      {
        // Hook: bold caption blocks, product standing below
        duration: 1700,
        render: ({ tw, frame }) => {
          const float = Math.sin((frame / 30) * 2.4) * 8;
          return (
            <div style={tw('flex w-full h-full relative')}>
              <Handle tw={tw} brand={brand} accent={accent} />
              <div style={{ display: 'flex', flexDirection: 'column', position: 'absolute', left: 0, top: 270, width: W, alignItems: 'center', gap: 10 }}>
                {hook.map((line, i) => (
                  <Caption
                    key={i}
                    tw={tw}
                    text={line}
                    size={i === hook.length - 1 ? 92 : 64}
                    bg={i === hook.length - 1 ? INK : '#fff'}
                    color={i === hook.length - 1 ? accent : INK}
                    rotate={i % 2 ? 2 : -2}
                    delay={80 + i * 220}
                  />
                ))}
              </div>
              <div style={{ display: 'flex', position: 'absolute', left: W / 2 - 170, top: 640, width: 340, height: 340, borderRadius: 170, backgroundColor: 'rgba(255,255,255,0.55)' }} />
              <Product tw={tw} product={product} w={hero.w} h={hero.h} style={{ position: 'absolute', left: W / 2 - hero.w / 2, top: 990 - hero.h + float }} />
              <div style={{ ...tw('flex items-center ease-spring enter-scale-in/700/500 enter-fade-in/700/150'), position: 'absolute', left: 430, top: 640, gap: 8, padding: '10px 18px', borderRadius: 999, backgroundColor: '#ff3b5c', transform: 'rotate(8deg)' }}>
                <span style={{ fontSize: 24, fontWeight: 700, color: '#fff', letterSpacing: -0.4 }}>Back in stock</span>
              </div>
            </div>
          );
        },
      },
      {
        // Zoom in on the product; social proof stacks up around it
        duration: 2400,
        transitionDuration: 400,
        morphDuration: 600,
        render: ({ tw, count }) => (
          <div style={tw('flex w-full h-full relative')}>
            <Handle tw={tw} brand={brand} accent={accent} />
            <div style={{ display: 'flex', flexDirection: 'column', position: 'absolute', left: 0, top: 250, width: W, alignItems: 'center', gap: 14 }}>
              <div style={{ ...tw('flex items-center ease-spring enter-scale-in/0/500 enter-fade-in/0/150'), gap: 14, padding: '10px 26px 14px', borderRadius: 18, backgroundColor: INK, transform: 'rotate(-2deg)' }}>
                <div style={{ display: 'flex', fontSize: 78, fontWeight: 700, color: accent, letterSpacing: -3.5 }}>
                  {count(sold, { start: 100, duration: 1400 })}
                </div>
                <span style={{ fontSize: 50, fontWeight: 700, color: '#fff', letterSpacing: -2 }}>sold</span>
              </div>
              <div style={{ ...tw('flex items-center ease-out enter-fade-in/350/400 enter-slide-up/350/400'), gap: 10, padding: '8px 18px', borderRadius: 999, backgroundColor: '#fff' }}>
                <Stars size={24} />
                <span style={{ fontSize: 24, fontWeight: 700, color: INK }}>{rating.toFixed(1)}</span>
                <span style={{ fontSize: 20, color: '#77717d' }}>{reviewCount}</span>
              </div>
            </div>
            <Product tw={tw} product={product} w={big.w} h={big.h} style={{ position: 'absolute', left: W / 2 - big.w / 2, top: 1010 - big.h }} />
            {reviews[0] ? <Bubble tw={tw} text={reviews[0].text} author={reviews[0].author} delay={750} from="left" style={{ left: 36, top: 620, transform: 'rotate(-3deg)' }} /> : null}
            {reviews[1] ? <Bubble tw={tw} text={reviews[1].text} author={reviews[1].author} delay={1150} from="right" style={{ right: 70, top: 830, transform: 'rotate(2deg)' }} /> : null}
          </div>
        ),
      },
      {
        // Product card: price drops, a finger taps Add to cart
        duration: 2400,
        transitionDuration: 400,
        morphDuration: 600,
        render: ({ tw, count, pointer, frame }) => {
          const ms = (frame / 30) * 1000;
          const TAP = 1450;
          const added = ms >= TAP;
          const press = ms >= TAP - 120 && ms < TAP + 120 ? 0.96 : 1;
          return (
            <div style={tw('flex w-full h-full relative')}>
              <Handle tw={tw} brand={brand} accent={accent} />
              <CartIcon tw={tw} accent={accent} />
              {/* card */}
              <div
                style={{
                  ...tw('flex flex-col ease-out enter-fade-in/0/300 enter-slide-up/0/450'),
                  position: 'absolute',
                  left: 40,
                  top: 290,
                  width: W - 80,
                  height: 730,
                  borderRadius: 34,
                  backgroundColor: '#fff',
                  boxShadow: '0 20px 50px rgba(60,30,80,0.18)',
                  overflow: 'hidden',
                }}
              >
                <div style={{ display: 'flex', height: 340, backgroundColor: tone(product.color, 0.86) }}>
                  <div style={{ display: 'flex', position: 'absolute', left: 22, top: 22, padding: '6px 14px', borderRadius: 999, backgroundColor: INK }}>
                    <span style={{ fontSize: 18, fontWeight: 700, color: accent }}>Back in stock</span>
                  </div>
                </div>
                <div style={{ display: 'flex', flexDirection: 'column', padding: '26px 32px 32px', flex: 1 }}>
                  <span style={{ fontSize: 40, fontWeight: 700, color: INK, letterSpacing: -1.4, lineHeight: 1.05 }}>{product.name}</span>
                  <div style={{ display: 'flex', alignItems: 'center', gap: 8, marginTop: 12 }}>
                    <Stars size={20} />
                    <span style={{ fontSize: 19, color: '#77717d' }}>{rating.toFixed(1)} · {sold.toLocaleString('en-US')} sold</span>
                  </div>
                  <div style={{ display: 'flex', alignItems: 'center', gap: 14, marginTop: 18 }}>
                    <div style={{ display: 'flex', fontSize: 52, fontWeight: 700, color: INK, letterSpacing: -2 }}>
                      {count(product.price, { from: product.oldPrice || product.price, decimals: 2, prefix: '$', start: 500, duration: 800 })}
                    </div>
                    {product.oldPrice ? <Strike text={money(product.oldPrice)} size={28} color="#9a94a0" /> : null}
                    {off > 0 ? (
                      <div style={{ ...tw('flex ease-spring enter-scale-in/900/500'), padding: '4px 12px', borderRadius: 10, backgroundColor: '#ff3b5c' }}>
                        <span style={{ fontSize: 22, fontWeight: 700, color: '#fff' }}>-{off}%</span>
                      </div>
                    ) : null}
                  </div>
                  <div
                    style={{
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'center',
                      gap: 12,
                      marginTop: 'auto',
                      height: 84,
                      borderRadius: 22,
                      backgroundColor: added ? '#16a34a' : INK,
                      transform: `scale(${press})`,
                    }}
                  >
                    <svg width="28" height="28" viewBox="0 0 24 24" fill="none">
                      {added ? (
                        <path d="M5 12.5l4.5 4.5L19 7.5" stroke="#fff" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round" />
                      ) : (
                        <path d="M5 8 H19 L18 20 H6 Z M9 8 V6.5 A3 3 0 0 1 15 6.5 V8" stroke="#fff" strokeWidth="2" strokeLinejoin="round" />
                      )}
                    </svg>
                    <span style={{ fontSize: 32, fontWeight: 700, color: '#fff', letterSpacing: -0.6 }}>{added ? 'Added to cart' : 'Add to cart'}</span>
                  </div>
                </div>
              </div>
              <Product tw={tw} product={product} w={card.w} h={card.h} style={{ position: 'absolute', left: W / 2 - card.w / 2, top: 290 + 320 - card.h }} />
              {pointer(
                [
                  { x: 600, y: 1180 },
                  { x: 600, y: 1180, at: 700 },
                  { x: 380, y: 950, at: TAP, click: true },
                  { x: 560, y: 1160, at: 2300 },
                ],
                { type: 'touch', size: 46, move: 650, color: 'rgba(17,16,20,0.45)', outline: '#ffffff', rippleColor: '#ffffff', rippleSize: 60 }
              )}
            </div>
          );
        },
      },
      {
        // The product drops into the cart, the badge ticks up, then the offer
        duration: 2500,
        transitionDuration: 400,
        morphDuration: 650,
        render: ({ tw, frame }) => {
          const ms = (frame / 30) * 1000;
          // Product shrinks into the cart, then disappears inside it
          const gone = clamp01((ms - 650) / 150);
          // Cart bumps when it lands
          const t = (ms - 650) / 400;
          const bump = t > 0 && t < 1 ? Math.sin(t * Math.PI) * 0.16 : 0;
          const tiny = fit(product.kind, 34, 52);
          // Badge pops in with a little overshoot
          const bt = clamp01((ms - 650) / 350);
          const pop = bt <= 0 ? 0 : 1 + Math.sin(bt * Math.PI) * 0.35 * (1 - bt) + (bt < 0.3 ? -0.7 * (1 - bt / 0.3) : 0);
          return (
            <div style={tw('flex w-full h-full relative')}>
              <Handle tw={tw} brand={brand} accent={accent} />
              <CartIcon
                tw={tw}
                accent={accent}
                bump={bump}
                badge={ms >= 650 ? '1' : null}
                badgeStyle={{ transform: `scale(${pop})` }}
              />
              <Product
                tw={tw}
                product={product}
                w={tiny.w}
                h={tiny.h}
                id="tiny"
                style={{ position: 'absolute', left: W - 40 - 38 - tiny.w / 2, top: SAFE_TOP - 4 + 38 - tiny.h / 2, opacity: 1 - gone }}
              />
              <div style={{ ...tw('flex items-center ease-spring enter-fade-in/700/200 enter-slide-down/700/500'), position: 'absolute', right: 40, top: 262, gap: 10, padding: '12px 18px', borderRadius: 16, backgroundColor: INK }}>
                <svg width="22" height="22" viewBox="0 0 24 24" fill="none">
                  <path d="M5 12.5l4.5 4.5L19 7.5" stroke={accent} strokeWidth="3.4" strokeLinecap="round" strokeLinejoin="round" />
                </svg>
                <span style={{ fontSize: 22, fontWeight: 700, color: '#fff' }}>Added to cart</span>
              </div>
              <div style={{ display: 'flex', flexDirection: 'column', position: 'absolute', left: 0, top: 420, width: W, alignItems: 'center', gap: 12 }}>
                <Caption tw={tw} text="Today only" size={44} rotate={-2} delay={450} />
                <Caption tw={tw} text={offer.toUpperCase()} size={116} bg={INK} color={accent} rotate={1.5} delay={600} />
                <span style={{ ...tw('ease-out enter-fade-in/850/400 enter-slide-up/850/400'), fontSize: 28, fontWeight: 700, color: INK, marginTop: 10, textAlign: 'center', maxWidth: 520 }}>
                  {offerNote}
                </span>
              </div>
              <div style={{ ...tw('flex items-center justify-center ease-out enter-fade-in/1300/400'), position: 'absolute', left: 0, top: 940, width: W, gap: 18 }}>
                {perks.map((t) => (
                  <div key={t} style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
                    <svg width="18" height="18" viewBox="0 0 24 24" fill="none">
                      <path d="M5 12.5l4.5 4.5L19 7.5" stroke={INK} strokeWidth="3.4" strokeLinecap="round" strokeLinejoin="round" />
                    </svg>
                    <span style={{ fontSize: 20, fontWeight: 700, color: INK }}>{t}</span>
                  </div>
                ))}
              </div>
              <div
                style={{
                  ...tw('flex items-center justify-center ease-spring enter-scale-in/1000/600 enter-fade-in/1000/200'),
                  position: 'absolute',
                  left: 80,
                  top: 800,
                  width: W - 160,
                  height: 100,
                  gap: 14,
                  borderRadius: 50,
                  backgroundColor: accent,
                  border: `4px solid ${INK}`,
                  boxShadow: `0 8px 0 ${INK}`,
                }}
              >
                <span style={{ fontSize: 40, fontWeight: 700, color: INK, letterSpacing: -1 }}>{cta}</span>
                <svg width="30" height="26" viewBox="0 0 24 20">
                  <path d="M2 10 H21 M13 2 L21 10 L13 18" stroke={INK} strokeWidth="3" fill="none" strokeLinecap="round" strokeLinejoin="round" />
                </svg>
              </div>
            </div>
          );
        },
      },
    ],
    {
      background: () => (
        <div style={{ display: 'flex', width: '100%', height: '100%', backgroundImage: `linear-gradient(170deg, ${background[0]} 0%, ${background[1]} 100%)` }}>
          <div style={{ display: 'flex', position: 'absolute', left: -120, top: 760, width: 520, height: 520, borderRadius: 260, backgroundColor: 'rgba(255,255,255,0.25)' }} />
          <div style={{ display: 'flex', position: 'absolute', right: -160, top: 120, width: 460, height: 460, borderRadius: 230, backgroundColor: 'rgba(255,255,255,0.2)' }} />
        </div>
      ),
      loop: true,
      transition: 'fade',
      transitionDuration: 400,
      morphDuration: 600,
    }
  );
}
