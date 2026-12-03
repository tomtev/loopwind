export const meta = {
  name: 'shoppable-video-ad',
  description: 'A vertical social-commerce ad: a bold caption hook, the product zooms in with a sold counter, stars and review bubbles, a finger taps Add to cart, the product flies into the cart as its badge ticks up, and an offer ends with Shop now. Colours come from loopwind.json: background, foreground, card, muted, primary, accent and destructive',
  type: 'video',
  size: { width: 720, height: 1280 },
  // 1700 + 2400 + 2400 + 2500 - 3 x 400 (transition overlaps) = 7800ms
  video: { fps: 30, duration: 7.8 },
  props: {
    brand: 'string?',
    hook: 'string[]?',
    product: '{name: string, price: number, oldPrice?: number, image?: string}?',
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
// Palette, filled from loopwind.json when the template renders (the sub-components read it)
const P = {};
const SAFE_TOP = 168;
const SAFE_BOTTOM = 1030;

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
const clamp01 = (x) => Math.min(1, Math.max(0, x));

// ---------- product photo ----------
// A studio photo in a rounded tile, cropped to fill the box. It carries morph-[product],
// so it glides (and resizes) from scene to scene, all the way into the cart.
function Product({ tw, src, w, h, r = 28, shadow = true, style = {} }) {
  return (
    <div
      style={{
        ...tw('flex morph-[product]'),
        width: w,
        height: h,
        borderRadius: r,
        overflow: 'hidden',
        backgroundColor: P.photo,
        ...(shadow ? { boxShadow: `0 ${Math.round(h * 0.04)}px ${Math.round(h * 0.09)}px rgba(0,0,0,0.22)` } : {}),
        ...style,
      }}
    >
      <img src={src} width={w} height={h} style={{ width: w, height: h, objectFit: 'cover' }} />
    </div>
  );
}

// ---------- UI pieces ----------
function Handle({ tw, brand, accent }) {
  return (
    <div style={{ ...tw('flex items-center'), position: 'absolute', left: 40, top: SAFE_TOP, gap: 10 }}>
      <div style={{ display: 'flex', width: 40, height: 40, borderRadius: 20, backgroundColor: P.tile, alignItems: 'center', justifyContent: 'center' }}>
        <div style={{ display: 'flex', width: 16, height: 16, borderRadius: 8, backgroundColor: P.onTile }} />
      </div>
      <div style={{ display: 'flex', flexDirection: 'column' }}>
        <span style={{ fontSize: 22, fontWeight: 700, color: P.ink, letterSpacing: -0.3 }}>@{brand.toLowerCase().replace(/\s+/g, '')}</span>
        <span style={{ fontSize: 16, color: P.muted }}>Sponsored</span>
      </div>
    </div>
  );
}

function Stars({ size = 24, color = P.star }) {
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
        backgroundColor: P.tile,
        transform: `scale(${1 + bump})`,
      }}
    >
      <svg width="38" height="38" viewBox="0 0 24 24" fill="none">
        <path d="M5 8 H19 L18 20 H6 Z" fill={P.onTile} />
        <path d="M9 8 V6.5 A3 3 0 0 1 15 6.5 V8" stroke={P.onTile} strokeWidth="2" strokeLinecap="round" />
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
            border: `3px solid ${P.tile}`,
            ...badgeStyle,
          }}
        >
          <div style={{ display: 'flex', fontSize: 18, fontWeight: 700, color: P.onAccent }}>{badge}</div>
        </div>
      ) : null}
    </div>
  );
}

// A caption block in the style of on-video text
function Caption({ tw, text, bg = P.card, color = P.cardInk, size = 64, rotate = 0, delay = 0, style = {} }) {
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
        backgroundColor: P.card,
        boxShadow: '0 10px 24px rgba(0,0,0,0.18)',
        ...style,
      }}
    >
      <div style={{ display: 'flex', width: 44, height: 44, borderRadius: 22, backgroundImage: `linear-gradient(135deg, ${P.tile}, ${P.accent})` }} />
      <div style={{ display: 'flex', flexDirection: 'column', gap: 2 }}>
        <span style={{ fontSize: 22, fontWeight: 700, color: P.cardInk, letterSpacing: -0.3 }}>{text}</span>
        <span style={{ fontSize: 16, color: P.muted }}>{author} · verified buyer</span>
      </div>
    </div>
  );
}

export default function ShoppableVideoAd({
  scenes,
  config,
  image,
  brand = 'Glow Theory',
  hook = ['This sold out', '3 times.'],
  product = { name: 'Vitamin C Serum', price: 28, oldPrice: 38, image: 'serum.jpg' },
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
  accent,
  background,
}) {
  // Colours from loopwind.json unless the props override them: a soft background → primary/accent gradient,
  // primary tiles and captions, card bubbles and product card, the accent token (or prop) for the CTA and cart badge
  const c = config.colors;
  const userAccent = accent;
  accent = accent || c.accent;
  background = background || [mix(c.background, c.primary, 0.22), mix(c.background, c.accent, 0.22)];
  const far = (a, b) => Math.abs(brightness(a) - brightness(b)) > 0.25;
  Object.assign(P, {
    ink: c.foreground, muted: c['muted-foreground'], card: c.card, cardInk: c['card-foreground'], photo: c.muted,
    tile: c.primary, onTile: c['primary-foreground'], accent,
    onAccent: userAccent ? '#111014' : c['accent-foreground'],
    star: far(accent, c.card) ? accent : c.primary,
    sale: c.destructive, onSale: c['destructive-foreground'],
  });
  // Photo tile sizes per scene (a bundled cream.jpg is included too: pass image: 'cream.jpg')
  const src = image(product.image || 'serum.jpg');
  const hero = { w: 330, h: 380 };
  const big = { w: 420, h: 500 };
  const card = { w: 296, h: 296 };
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
                    bg={i === hook.length - 1 ? P.tile : P.card}
                    color={i === hook.length - 1 ? P.onTile : P.cardInk}
                    rotate={i % 2 ? 2 : -2}
                    delay={80 + i * 220}
                  />
                ))}
              </div>
              <Product tw={tw} src={src} w={hero.w} h={hero.h} r={32} style={{ position: 'absolute', left: W / 2 - hero.w / 2, top: 1000 - hero.h + float, transform: 'rotate(-2deg)' }} />
              <div style={{ ...tw('flex items-center ease-spring enter-scale-in/700/500 enter-fade-in/700/150'), position: 'absolute', left: 430, top: 640, gap: 8, padding: '10px 18px', borderRadius: 999, backgroundColor: P.sale, transform: 'rotate(8deg)' }}>
                <span style={{ fontSize: 24, fontWeight: 700, color: P.onSale, letterSpacing: -0.4 }}>Back in stock</span>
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
              <div style={{ ...tw('flex items-center ease-spring enter-scale-in/0/500 enter-fade-in/0/150'), gap: 14, padding: '10px 26px 14px', borderRadius: 18, backgroundColor: P.tile, transform: 'rotate(-2deg)' }}>
                <div style={{ display: 'flex', fontSize: 78, fontWeight: 700, color: P.onTile, letterSpacing: -3.5 }}>
                  {count(sold, { start: 100, duration: 1400 })}
                </div>
                <span style={{ fontSize: 50, fontWeight: 700, color: P.onTile, letterSpacing: -2 }}>sold</span>
              </div>
              <div style={{ ...tw('flex items-center ease-out enter-fade-in/350/400 enter-slide-up/350/400'), gap: 10, padding: '8px 18px', borderRadius: 999, backgroundColor: P.card }}>
                <Stars size={24} />
                <span style={{ fontSize: 24, fontWeight: 700, color: P.cardInk }}>{rating.toFixed(1)}</span>
                <span style={{ fontSize: 20, color: P.muted }}>{reviewCount}</span>
              </div>
            </div>
            <Product tw={tw} src={src} w={big.w} h={big.h} r={36} style={{ position: 'absolute', left: W / 2 - big.w / 2, top: 1010 - big.h }} />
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
                  backgroundColor: P.card,
                  boxShadow: '0 20px 50px rgba(0,0,0,0.18)',
                  overflow: 'hidden',
                }}
              >
                <div style={{ display: 'flex', height: 340, backgroundColor: P.photo }}>
                  <div style={{ display: 'flex', position: 'absolute', left: 22, top: 22, padding: '6px 14px', borderRadius: 999, backgroundColor: P.tile }}>
                    <span style={{ fontSize: 18, fontWeight: 700, color: P.onTile }}>Back in stock</span>
                  </div>
                </div>
                <div style={{ display: 'flex', flexDirection: 'column', padding: '26px 32px 32px', flex: 1 }}>
                  <span style={{ fontSize: 40, fontWeight: 700, color: P.cardInk, letterSpacing: -1.4, lineHeight: 1.05 }}>{product.name}</span>
                  <div style={{ display: 'flex', alignItems: 'center', gap: 8, marginTop: 12 }}>
                    <Stars size={20} />
                    <span style={{ fontSize: 19, color: P.muted }}>{rating.toFixed(1)} · {sold.toLocaleString('en-US')} sold</span>
                  </div>
                  <div style={{ display: 'flex', alignItems: 'center', gap: 14, marginTop: 18 }}>
                    <div style={{ display: 'flex', fontSize: 52, fontWeight: 700, color: P.cardInk, letterSpacing: -2 }}>
                      {count(product.price, { from: product.oldPrice || product.price, decimals: 2, prefix: '$', start: 500, duration: 800 })}
                    </div>
                    {product.oldPrice ? <Strike text={money(product.oldPrice)} size={28} color={P.muted} /> : null}
                    {off > 0 ? (
                      <div style={{ ...tw('flex ease-spring enter-scale-in/900/500'), padding: '4px 12px', borderRadius: 10, backgroundColor: P.sale }}>
                        <span style={{ fontSize: 22, fontWeight: 700, color: P.onSale }}>-{off}%</span>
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
                      backgroundColor: added ? mix(P.tile, P.cardInk, 0.25) : P.tile,
                      transform: `scale(${press})`,
                    }}
                  >
                    <svg width="28" height="28" viewBox="0 0 24 24" fill="none">
                      {added ? (
                        <path d="M5 12.5l4.5 4.5L19 7.5" stroke={P.onTile} strokeWidth="3" strokeLinecap="round" strokeLinejoin="round" />
                      ) : (
                        <path d="M5 8 H19 L18 20 H6 Z M9 8 V6.5 A3 3 0 0 1 15 6.5 V8" stroke={P.onTile} strokeWidth="2" strokeLinejoin="round" />
                      )}
                    </svg>
                    <span style={{ fontSize: 32, fontWeight: 700, color: P.onTile, letterSpacing: -0.6 }}>{added ? 'Added to cart' : 'Add to cart'}</span>
                  </div>
                </div>
              </div>
              <Product tw={tw} src={src} w={card.w} h={card.h} r={24} shadow={false} style={{ position: 'absolute', left: W / 2 - card.w / 2, top: 290 + 22 }} />
              {pointer(
                [
                  { x: 600, y: 1180 },
                  { x: 600, y: 1180, at: 700 },
                  { x: 380, y: 950, at: TAP, click: true },
                  { x: 560, y: 1160, at: 2300 },
                ],
                { type: 'touch', size: 46, move: 650, color: 'rgba(0,0,0,0.45)', outline: '#ffffff', rippleColor: '#ffffff', rippleSize: 60 }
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
          const tiny = { w: 44, h: 44 };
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
                src={src}
                w={tiny.w}
                h={tiny.h}
                r={12}
                shadow={false}
                style={{ position: 'absolute', left: W - 40 - 38 - tiny.w / 2, top: SAFE_TOP - 4 + 38 - tiny.h / 2, opacity: 1 - gone }}
              />
              <div style={{ ...tw('flex items-center ease-spring enter-fade-in/700/200 enter-slide-down/700/500'), position: 'absolute', right: 40, top: 262, gap: 10, padding: '12px 18px', borderRadius: 16, backgroundColor: P.tile }}>
                <svg width="22" height="22" viewBox="0 0 24 24" fill="none">
                  <path d="M5 12.5l4.5 4.5L19 7.5" stroke={P.onTile} strokeWidth="3.4" strokeLinecap="round" strokeLinejoin="round" />
                </svg>
                <span style={{ fontSize: 22, fontWeight: 700, color: P.onTile }}>Added to cart</span>
              </div>
              <div style={{ display: 'flex', flexDirection: 'column', position: 'absolute', left: 0, top: 420, width: W, alignItems: 'center', gap: 12 }}>
                <Caption tw={tw} text="Today only" size={44} rotate={-2} delay={450} />
                <Caption tw={tw} text={offer.toUpperCase()} size={116} bg={P.tile} color={P.onTile} rotate={1.5} delay={600} />
                <span style={{ ...tw('ease-out enter-fade-in/850/400 enter-slide-up/850/400'), fontSize: 28, fontWeight: 700, color: P.ink, marginTop: 10, textAlign: 'center', maxWidth: 520 }}>
                  {offerNote}
                </span>
              </div>
              <div style={{ ...tw('flex items-center justify-center ease-out enter-fade-in/1300/400'), position: 'absolute', left: 0, top: 940, width: W, gap: 18 }}>
                {perks.map((t) => (
                  <div key={t} style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
                    <svg width="18" height="18" viewBox="0 0 24 24" fill="none">
                      <path d="M5 12.5l4.5 4.5L19 7.5" stroke={P.ink} strokeWidth="3.4" strokeLinecap="round" strokeLinejoin="round" />
                    </svg>
                    <span style={{ fontSize: 20, fontWeight: 700, color: P.ink }}>{t}</span>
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
                  border: `4px solid ${P.ink}`,
                  boxShadow: `0 8px 0 ${P.ink}`,
                }}
              >
                <span style={{ fontSize: 40, fontWeight: 700, color: P.onAccent, letterSpacing: -1 }}>{cta}</span>
                <svg width="30" height="26" viewBox="0 0 24 20">
                  <path d="M2 10 H21 M13 2 L21 10 L13 18" stroke={P.onAccent} strokeWidth="3" fill="none" strokeLinecap="round" strokeLinejoin="round" />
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
          <div style={{ display: 'flex', position: 'absolute', left: -120, top: 760, width: 520, height: 520, borderRadius: 260, backgroundColor: alpha(P.card, 0.25) }} />
          <div style={{ display: 'flex', position: 'absolute', right: -160, top: 120, width: 460, height: 460, borderRadius: 230, backgroundColor: alpha(P.card, 0.2) }} />
        </div>
      ),
      loop: true,
      transition: 'fade',
      transitionDuration: 400,
      morphDuration: 600,
    }
  );
}
