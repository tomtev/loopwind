export const meta = {
  name: 'flash-sale-story',
  description: 'A FLASH SALE hook counts the discount up in a starburst, the badge shrinks into a corner sticker as three products drop to their sale prices, then a ticking countdown appears and a finger taps Shop the sale. Colours come from loopwind.json: primary (canvas), accent (starburst), card and the darker of background/foreground (tiles)',
  type: 'video',
  size: { width: 720, height: 1280 },
  // 2600 + 3400 + 3800 - 2 x 600 (transition overlaps) = 8600ms
  video: { fps: 30, duration: 8.6 },
  props: {
    brand: 'string?',
    headline: 'string?',
    discount: 'number?',
    tagline: 'string?',
    products: { type: 'list', label: 'Products', optional: true, min: 1, max: 6, item: { name: 'string', image: 'string', price: { type: 'number' }, oldPrice: { type: 'number' }, rating: { type: 'number' } } },
    endsIn: 'string?',
    code: 'string?',
    cta: 'string?',
    accent: 'string?',
    background: 'string?',
  },
};

// Safe zone for a 9:16 story at 720 x 1280: the top ~150px and bottom ~250px hold the
// platform UI, so key content sits between y = 160 and y = 1030.
const PAD = 56;
// Palette, filled from loopwind.json when the template renders (the sub-components read it)
const P = {};

/* ------------------------------------------------------------------ colour helpers */

function rgb(hex) {
  let h = String(hex || '#888888').replace('#', '');
  if (h.length === 3) h = h.split('').map((c) => c + c).join('');
  const n = parseInt(h, 16);
  return [(n >> 16) & 255, (n >> 8) & 255, n & 255];
}

// Perceived brightness 0-1 of a hex colour (non-hex colours count as light)
function brightness(color) {
  const h = String(color || '').replace('#', '');
  if (!/^[0-9a-f]{3}([0-9a-f]{3})?$/i.test(h)) return 1;
  const [r, g, b] = rgb(color);
  return (0.299 * r + 0.587 * g + 0.114 * b) / 255;
}

// A hex colour at the given opacity
function alpha(hex, a) {
  const [r, g, b] = rgb(hex);
  return `rgba(${r},${g},${b},${a})`;
}

// amt > 0 mixes toward white, amt < 0 toward black
function shade(hex, amt) {
  const t = amt < 0 ? 0 : 255;
  const p = Math.abs(amt);
  const [r, g, b] = rgb(hex).map((c) => Math.round(c + (t - c) * p));
  return `rgb(${r},${g},${b})`;
}

function money(n) {
  return `$${Number(n).toFixed(2)}`;
}

/* ------------------------------------------------------------------ products */

function Bolt({ size = 26, color }) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24">
      <path d="M13.5 2 L4 13.5 H11 L9.5 22 L20 9.5 H13 Z" fill={color} />
    </svg>
  );
}

function Brand({ tw, brand, accent }) {
  return (
    <div style={{ ...tw('flex items-center morph-[brand]'), position: 'absolute', left: PAD, top: 168, gap: 10 }}>
      <div style={{ display: 'flex', width: 38, height: 38, borderRadius: 11, backgroundColor: P.tile, alignItems: 'center', justifyContent: 'center' }}>
        <Bolt size={24} color={accent} />
      </div>
      <span style={{ fontSize: 28, fontWeight: 700, color: P.onBg, letterSpacing: -0.8 }}>{brand}</span>
    </div>
  );
}

// Two stacked words, slanted for speed. Same markup at every size so the morph lines up.
function Title({ tw, lines, size, accent }) {
  return (
    <div style={{ ...tw('flex flex-col morph-[title]'), transform: 'skewX(-8deg)' }}>
      {lines.map((l, i) => (
        <span
          key={i}
          style={{
            fontSize: size,
            fontWeight: 700,
            lineHeight: 0.86,
            letterSpacing: -size * 0.045,
            color: i === 0 ? P.onBg : accent,
          }}
        >
          {l}
        </span>
      ))}
    </div>
  );
}

function starPath(points = 18, outer = 50, inner = 44) {
  let d = '';
  for (let i = 0; i < points * 2; i++) {
    const r = i % 2 === 0 ? outer : inner;
    const a = (i / (points * 2)) * Math.PI * 2 - Math.PI / 2;
    d += `${i === 0 ? 'M' : 'L'}${(50 + Math.cos(a) * r).toFixed(2)} ${(50 + Math.sin(a) * r).toFixed(2)} `;
  }
  return d + 'Z';
}
const STAR = starPath();

// The discount starburst. `value` is the number node (a count() or a static counter()).
function Badge({ tw, size, accent, value, style = {} }) {
  return (
    <div
      style={{
        ...tw('flex flex-col items-center justify-center morph-[badge]'),
        position: 'relative',
        width: size,
        height: size,
        ...style,
      }}
    >
      <svg width={size} height={size} viewBox="0 0 100 100" style={{ position: 'absolute', left: 0, top: 0 }}>
        <path d={STAR} fill={accent} />
        <circle cx="50" cy="50" r="38" fill="none" stroke={P.onAccent} strokeWidth="1.1" strokeDasharray="2.4 2.4" opacity="0.35" />
      </svg>
      <span style={{ fontSize: size * 0.085, fontWeight: 700, color: P.onAccent, letterSpacing: size * 0.012, marginBottom: -size * 0.01 }}>UP TO</span>
      <div style={{ display: 'flex', fontSize: size * 0.3, fontWeight: 700, color: P.onAccent, letterSpacing: -size * 0.012, lineHeight: 1 }}>{value}</div>
      <span style={{ fontSize: size * 0.13, fontWeight: 700, color: P.onAccent, letterSpacing: -size * 0.003, marginTop: -size * 0.02 }}>OFF</span>
    </div>
  );
}

function Strike({ text, size, color }) {
  return (
    <div style={{ display: 'flex', position: 'relative', alignItems: 'center' }}>
      <span style={{ fontSize: size, fontWeight: 700, color, letterSpacing: -size * 0.02 }}>{text}</span>
      <div style={{ display: 'flex', position: 'absolute', left: -2, right: -2, top: '52%', height: Math.max(2, size * 0.1), backgroundColor: color, transform: 'rotate(-8deg)' }} />
    </div>
  );
}

function Stars({ size = 16, color }) {
  const d = 'M8 0.8 L10.1 5.4 L15.1 5.9 L11.3 9.2 L12.4 14.2 L8 11.6 L3.6 14.2 L4.7 9.2 L0.9 5.9 L5.9 5.4 Z';
  return (
    <div style={{ display: 'flex', gap: 2 }}>
      {[0, 1, 2, 3, 4].map((i) => (
        <svg key={i} width={size} height={size} viewBox="0 0 16 16">
          <path d={d} fill={color} />
        </svg>
      ))}
    </div>
  );
}

// Product photo tile; `p.src` is the image() data URI resolved in the template body
function ProductPanel({ tw, p, i, size }) {
  return (
    <div
      style={{
        ...tw(`flex morph-[p${i}]`),
        width: size,
        height: size,
        borderRadius: size * 0.16,
        overflow: 'hidden',
        backgroundColor: P.photo,
        boxShadow: '0 8px 22px rgba(0,0,0,0.22)',
      }}
    >
      <img src={p.src} style={{ width: '100%', height: '100%', objectFit: 'cover' }} />
    </div>
  );
}

function parseTime(s) {
  const parts = String(s || '0').split(':').map((n) => parseInt(n, 10) || 0);
  while (parts.length < 3) parts.unshift(0);
  return parts[0] * 3600 + parts[1] * 60 + parts[2];
}

// Two-digit block. When the value changes, the old number slides up and out while
// the new one rolls in from below (p = 0..1 through the tick).
function TimeBlock({ value, prev, p, label, accent }) {
  const pad = (n) => String(Math.max(0, n)).padStart(2, '0');
  const rolling = prev !== value && p < 1;
  const e = 1 - Math.pow(1 - Math.min(1, p), 3);
  const H = 136;
  const glyph = (text, y, o) => (
    <span style={{ display: 'flex', position: 'absolute', left: 0, top: y, width: 168, height: H, alignItems: 'center', justifyContent: 'center', opacity: o }}>
      {text}
    </span>
  );
  return (
    <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 10 }}>
      <div
        style={{
          display: 'flex',
          position: 'relative',
          width: 168,
          height: H,
          borderRadius: 24,
          backgroundColor: P.tile,
          fontSize: 92,
          fontWeight: 700,
          color: P.onTile,
          letterSpacing: -2,
          overflow: 'hidden',
        }}
      >
        {rolling ? glyph(pad(prev), -e * H * 0.6, 1 - e) : null}
        {glyph(pad(value), rolling ? (1 - e) * H * 0.6 : 0, rolling ? e : 1)}
        <div style={{ display: 'flex', position: 'absolute', left: 0, top: H / 2 - 1, width: 168, height: 2, backgroundColor: P.split }} />
      </div>
      <span style={{ fontSize: 18, fontWeight: 700, color: P.title, letterSpacing: 3 }}>{label}</span>
    </div>
  );
}

/* ------------------------------------------------------------------ template */

const defaultProducts = [
  { name: 'Clean Leather Sneaker', image: 'products/sneaker.jpg', price: 77.4, oldPrice: 129, rating: 4.8 },
  { name: 'ANC Headphones', image: 'products/headphones.jpg', price: 119.4, oldPrice: 199, rating: 4.9 },
  { name: 'Smartwatch', image: 'products/watch.jpg', price: 149.4, oldPrice: 249, rating: 4.7 },
];

export default function FlashSaleStory({
  scenes,
  config,
  counter,
  image,
  brand = 'VOLTA',
  headline = 'FLASH SALE',
  discount = 40,
  tagline = 'Sitewide. Today only.',
  products = defaultProducts,
  endsIn = '05:42:18',
  code = 'FLASH40',
  cta = 'Shop the sale',
  accent,
  background,
}) {
  // Colours from loopwind.json: primary canvas with primary-foreground type, the accent token for the starburst and
  // second title line, dark tiles from the darker of background/foreground, product cards from card
  const c = config.colors;
  const darkBrand = brightness(c.background) < brightness(c.foreground);
  const userAccent = accent;
  const userBg = background;
  background = background || c.primary;
  accent = accent || c.accent;
  const onBg = userBg ? '#ffffff' : c['primary-foreground'];
  const far = (a, b) => Math.abs(brightness(a) - brightness(b)) > 0.25;
  Object.assign(P, {
    onBg,
    title: far(accent, background) ? accent : onBg,
    onAccent: userAccent ? '#16080a' : c['accent-foreground'],
    tile: darkBrand ? c.background : c.foreground,
    onTile: darkBrand ? c.foreground : c.background,
    card: c.card,
    cardFg: c['card-foreground'],
    cardHl: far(background, c.card) ? background : c['card-foreground'],
    muted: c['muted-foreground'],
    photo: c.muted,
    split: alpha(darkBrand ? c.background : c.foreground, 0.55),
  });
  const words = String(headline).split(/\s+/);
  const lines = words.length > 1 ? [words.slice(0, Math.ceil(words.length / 2)).join(' '), words.slice(Math.ceil(words.length / 2)).join(' ')] : [headline, ''];
  // Photos resolve here: the first render pass only sees image() calls the template makes itself
  const items = products.slice(0, 3).map((p, i) => ({ ...p, src: image(p.image || defaultProducts[i]?.image || defaultProducts[0].image) }));
  const total = parseTime(endsIn);
  const staticBadge = counter(discount, { suffix: '%' });

  // Small title + corner badge shared by scenes 2 and 3
  const SMALL_TITLE = 56;
  const BADGE_SM = 150;

  return scenes(
    [
      {
        // 1. Hook: huge FLASH SALE, the discount counts up inside the starburst
        duration: 2600,
        render: ({ tw, count }) => (
          <div style={tw('flex w-full h-full relative')}>
            <Brand tw={tw} brand={brand} accent={accent} />
            <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', position: 'absolute', left: 0, top: 236, width: 720 }}>
              <div
                style={{
                  ...tw('flex items-center ease-spring enter-zoom-in/150/500'),
                  gap: 8,
                  padding: '10px 20px',
                  borderRadius: 999,
                  backgroundColor: P.tile,
                  marginBottom: 26,
                }}
              >
                <Bolt size={22} color={accent} />
                <span style={{ fontSize: 22, fontWeight: 700, color: P.onTile, letterSpacing: 2.5 }}>24 HOURS ONLY</span>
              </div>
              <Title tw={tw} lines={lines} size={150} accent={P.title} />
              <div style={{ display: 'flex', marginTop: 34 }}>
                <Badge tw={tw} size={320} accent={accent} value={count(discount, { start: 250, duration: 1500, suffix: '%', ease: 'out-expo' })} />
              </div>
              <span style={{ ...tw('ease-out enter-fade-in-up/900/450'), fontSize: 30, fontWeight: 700, color: P.onBg, letterSpacing: -0.6, marginTop: 26 }}>
                {tagline}
              </span>
            </div>
          </div>
        ),
      },
      {
        // 2. Deals: the badge becomes a corner sticker, three products slide in with prices dropping
        duration: 3400,
        transitionDuration: 600,
        morphDuration: 800,
        render: ({ tw, count }) => (
          <div style={tw('flex w-full h-full relative')}>
            <Brand tw={tw} brand={brand} accent={accent} />
            <div style={{ display: 'flex', position: 'absolute', left: PAD + 4, top: 228 }}>
              <Title tw={tw} lines={lines} size={SMALL_TITLE} accent={P.title} />
            </div>
            <Badge tw={tw} size={BADGE_SM} accent={accent} value={staticBadge} style={{ position: 'absolute', left: 720 - PAD - BADGE_SM + 6, top: 168 }} />
            <div style={{ display: 'flex', flexDirection: 'column', position: 'absolute', left: PAD, top: 360, width: 608, gap: 18 }}>
              {items.map((p, i) => {
                const at = 650 + i * 170;
                const off = Math.round((1 - p.price / p.oldPrice) * 100);
                return (
                  <div
                    key={i}
                    style={{
                      ...tw(`flex items-center ease-spring enter-fade-in/${at}/250 enter-slide-left/${at}/600`),
                      position: 'relative',
                      gap: 22,
                      padding: 16,
                      borderRadius: 30,
                      backgroundColor: P.card,
                      boxShadow: '0 10px 30px rgba(0,0,0,0.25)',
                    }}
                  >
                    <ProductPanel tw={tw} p={p} i={i} size={164} />
                    <div style={{ display: 'flex', flexDirection: 'column', width: 380 }}>
                      <span style={{ fontSize: 29, fontWeight: 700, color: P.cardFg, letterSpacing: -0.9, lineHeight: 1.1 }}>{p.name}</span>
                      <div style={{ display: 'flex', alignItems: 'center', gap: 8, marginTop: 8 }}>
                        <Stars size={16} color={P.cardHl} />
                        <span style={{ fontSize: 17, fontWeight: 700, color: P.muted }}>{`${p.rating ?? 4.8} · Free shipping`}</span>
                      </div>
                      <div style={{ display: 'flex', alignItems: 'center', gap: 14, marginTop: 12 }}>
                        <div style={{ display: 'flex', fontSize: 46, fontWeight: 700, color: P.cardHl, letterSpacing: -1.6, lineHeight: 1 }}>
                          {count(p.price, { from: p.oldPrice, start: at + 350, duration: 1300, decimals: 2, prefix: '$', ease: 'out-cubic' })}
                        </div>
                        <Strike text={money(p.oldPrice)} size={24} color={P.muted} />
                      </div>
                    </div>
                    <div
                      style={{
                        ...tw(`flex ease-spring enter-zoom-in/${at + 500}/450`),
                        position: 'absolute',
                        left: 8,
                        top: 8,
                        padding: '5px 12px',
                        borderRadius: 10,
                        backgroundColor: P.tile,
                      }}
                    >
                      <span style={{ fontSize: 19, fontWeight: 700, color: accent }}>{`-${off}%`}</span>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        ),
      },
      {
        // 3. Countdown + CTA: products shrink into a row, the badge lands on the button, a finger taps it
        duration: 3800,
        transitionDuration: 600,
        morphDuration: 800,
        render: ({ tw, frame, pointer }) => {
          const ms = (frame / 30) * 1000;
          // One tick a second, each tick eases over 280ms so the digits roll
          const ticks = Math.floor(ms / 1000);
          const p = (ms % 1000) / 320;
          const now = Math.max(0, total - ticks);
          const before = ticks > 0 ? now + 1 : now;
          const parts = (t) => [Math.floor(t / 3600), Math.floor((t % 3600) / 60), t % 60];
          const [hh, mm, ss] = parts(now);
          const [ph, pm, ps] = parts(before);
          const TAP = 2150;
          const press = ms > TAP - 120 && ms < TAP + 200 ? 0.95 : 1;
          const flash = Math.max(0, 1 - Math.abs(ms - TAP - 80) / 260);
          return (
            <div style={tw('flex w-full h-full relative')}>
              <Brand tw={tw} brand={brand} accent={accent} />
              <div style={{ display: 'flex', position: 'absolute', left: PAD + 4, top: 228 }}>
                <Title tw={tw} lines={lines} size={SMALL_TITLE} accent={P.title} />
              </div>

              {/* Product row */}
              <div style={{ display: 'flex', position: 'absolute', left: PAD, top: 352, width: 608, justifyContent: 'space-between' }}>
                {items.map((p, i) => (
                  <div key={i} style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', width: 184 }}>
                    <ProductPanel tw={tw} p={p} i={i} size={150} />
                    <div style={{ ...tw(`flex items-center ease-out enter-fade-in-up/${800 + i * 90}/400`), gap: 8, marginTop: 12 }}>
                      <span style={{ fontSize: 28, fontWeight: 700, color: P.onBg, letterSpacing: -0.8 }}>{money(p.price)}</span>
                      <Strike text={money(p.oldPrice)} size={17} color={alpha(P.onBg, 0.7)} />
                    </div>
                  </div>
                ))}
              </div>

              {/* Countdown */}
              <div style={{ ...tw('flex flex-col items-center ease-out enter-fade-in/700/400 enter-slide-up/700/500'), position: 'absolute', left: 0, top: 580, width: 720 }}>
                <span style={{ fontSize: 24, fontWeight: 700, color: P.onBg, letterSpacing: 5, marginBottom: 14 }}>ENDS IN</span>
                <div style={{ display: 'flex', alignItems: 'flex-start', gap: 10 }}>
                  <TimeBlock value={hh} prev={ph} p={p} label="HRS" accent={accent} />
                  <span style={{ fontSize: 80, fontWeight: 700, color: P.title, marginTop: 18 }}>:</span>
                  <TimeBlock value={mm} prev={pm} p={p} label="MIN" accent={accent} />
                  <span style={{ fontSize: 80, fontWeight: 700, color: P.title, marginTop: 18 }}>:</span>
                  <TimeBlock value={ss} prev={ps} p={p} label="SEC" accent={accent} />
                </div>
              </div>

              {/* CTA */}
              <div
                style={{
                  ...tw('flex items-center justify-center ease-spring enter-fade-in/1000/300 enter-scale-in/1000/600'),
                  position: 'absolute',
                  left: PAD,
                  top: 880,
                  width: 608,
                  height: 104,
                  gap: 14,
                  borderRadius: 52,
                  backgroundColor: P.tile,
                  transform: `scale(${press})`,
                  boxShadow: `0 0 0 ${6 * flash}px ${accent}`,
                }}
              >
                <span style={{ fontSize: 38, fontWeight: 700, color: P.onTile, letterSpacing: -1 }}>{cta}</span>
                <svg width="30" height="30" viewBox="0 0 24 24">
                  <path d="M5 12 H19 M13 6 L19 12 L13 18" stroke={accent} strokeWidth="3" fill="none" strokeLinecap="round" strokeLinejoin="round" />
                </svg>
              </div>
              <Badge tw={tw} size={124} accent={accent} value={staticBadge} style={{ position: 'absolute', left: 720 - PAD - 92, top: 806 }} />
              <div style={{ ...tw('flex items-center justify-center ease-out enter-fade-in/1300/400'), position: 'absolute', left: 0, top: 1000, width: 720, gap: 10 }}>
                <span style={{ fontSize: 22, color: alpha(P.onBg, 0.85) }}>Use code</span>
                <div style={{ display: 'flex', padding: '3px 12px', borderRadius: 8, border: `2px dashed ${P.title}` }}>
                  <span style={{ fontSize: 22, fontWeight: 700, color: P.title, letterSpacing: 1.5 }}>{code}</span>
                </div>
                <span style={{ fontSize: 22, color: alpha(P.onBg, 0.85) }}>at checkout</span>
              </div>

              {pointer(
                [
                  { x: 560, y: 1400 },
                  { x: 560, y: 1400, at: 1200 },
                  { x: 300, y: 934, at: TAP, click: true },
                  { x: 300, y: 934, at: 2700 },
                  { x: 600, y: 1420, at: 3500 },
                ],
                { type: 'touch', size: 54, fade: true, move: 800, color: 'rgba(255,255,255,0.95)', outline: P.tile, rippleColor: accent, rippleSize: 60 }
              )}
            </div>
          );
        },
      },
    ],
    {
      background: ({ progress }) => {
        // Sun rays turn one segment (30deg) per loop, so the seam is invisible
        const rays = Array.from({ length: 12 }).map((_, i) => {
          const a0 = (i / 12) * Math.PI * 2;
          const a1 = a0 + Math.PI / 12;
          return `M800 800 L${800 + Math.cos(a0) * 1200} ${800 + Math.sin(a0) * 1200} L${800 + Math.cos(a1) * 1200} ${800 + Math.sin(a1) * 1200} Z`;
        });
        return (
          <div
            style={{
              display: 'flex',
              width: '100%',
              height: '100%',
              position: 'relative',
              overflow: 'hidden',
              backgroundImage: `radial-gradient(circle at 50% 45%, ${shade(background, 0.12)} 0%, ${background} 45%, ${shade(background, -0.28)} 100%)`,
            }}
          >
            <svg
              width="1600"
              height="1600"
              viewBox="0 0 1600 1600"
              style={{ position: 'absolute', left: 360 - 800, top: 600 - 800, transform: `rotate(${progress * 30}deg)` }}
            >
              {rays.map((d, i) => (
                <path key={i} d={d} fill={P.onBg} opacity="0.07" />
              ))}
            </svg>
          </div>
        );
      },
      loop: true,
      transition: 'fade',
      transitionDuration: 600,
    }
  );
}
