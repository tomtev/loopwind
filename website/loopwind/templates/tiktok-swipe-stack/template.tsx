export const meta = {
  name: 'tiktok-swipe-stack',
  description: 'A 9:16 swipe ad: a pile of product cards sits under a hook line, and one by one the top card tilts and flicks away as the next springs up, until the last one is the match: it lifts, the match line lands above it and the price and button rise.',
  type: 'video',
  size: { width: 1080, height: 1920 },
  video: { fps: 30, duration: 6.2 },
  props: {
    brand: 'string?',
    hook: 'string?',
    match: 'string?',
    products: { type: 'list', label: 'Products', optional: true, min: 2, max: 5, item: { name: 'string', price: 'string', image: 'string' } },
    cta: 'string?',
  },
};

const FRAMES = 186;
const X = 72;
const SAFE_W = 848;
const CX = X + SAFE_W / 2; // centre of the safe area
const CARD = { w: 640, h: 800, top: 560 };
const STEP = 26; // frames per card before the match

function brightness(color) {
  const h = String(color || '').replace('#', '');
  if (!/^[0-9a-f]{6}/i.test(h)) return 1;
  const [r, g, b] = [0, 2, 4].map((i) => parseInt(h.slice(i, i + 2), 16) / 255);
  return 0.299 * r + 0.587 * g + 0.114 * b;
}
const clamp = (x) => Math.max(0, Math.min(1, x));
const easeOut = (t) => 1 - Math.pow(1 - clamp(t), 3);
const easeIn = (t) => Math.pow(clamp(t), 2.2);
const easeBack = (t) => {
  t = clamp(t);
  const s = 1.7;
  return 1 + (s + 1) * Math.pow(t - 1, 3) + s * Math.pow(t - 1, 2);
};

export default function TiktokSwipeStack({
  tw,
  fit,
  image,
  config,
  frame,
  brand = 'Timber & Thread',
  hook = 'Picking my cold-weather hat, fast',
  match = 'The one.',
  products = [
    { name: 'Ribbed Beanie', price: '$30', image: 'beanie.jpg' },
    { name: 'Cord Ball Cap', price: '$36', image: 'cord-cap.jpg' },
    { name: 'Cotton Bucket Hat', price: '$40', image: 'bucket-hat.jpg' },
    { name: 'Waxed Field Cap', price: '$44', image: 'waxed-cap.jpg' },
  ],
  cta = 'Get this cap',
}) {
  const c = config.colors;
  const f = frame % FRAMES;
  const list = products.slice(0, 5);
  const n = list.length;
  const shots = list.map((p) => image(p.image));
  const hl = Math.abs(brightness(c.primary) - brightness(c.background)) > 0.25 ? 'primary' : 'foreground';
  const hlFg = hl === 'primary' ? 'primary-foreground' : 'background';

  const START = 24; // the stack has landed
  const matchAt = START + (n - 1) * STEP + 8;
  const intro = easeOut(f / 18);
  const out = easeIn((f - (FRAMES - 14)) / 14);
  const matchT = easeBack((f - matchAt) / 16);
  const rise = (d) => easeOut((f - matchAt - d) / 12);

  // How far card i has been swiped (0 → 1), and how far the stack has stepped forward
  const swipe = (i) => (i >= n - 1 ? 0 : easeIn((f - START - i * STEP - 12) / 12));
  const stepped = list.reduce((s, _, i) => s + (i < n - 1 ? easeOut((f - START - i * STEP - 18) / 10) : 0), 0);

  return (
    <div style={tw('flex w-full h-full bg-background relative overflow-hidden')}>
      <div style={{ ...tw('flex flex-col absolute w-full h-full'), opacity: 1 - out }}>
        <span style={{ ...tw('absolute font-bold tracking-tight text-foreground'), left: X, top: 230, ...fit(brand, { width: 500, lines: 1, max: 36, min: 22, className: 'font-bold tracking-tight' }) }}>{brand}</span>

        {/* Hook, then the match line */}
        <div style={{ ...tw('flex absolute'), left: X, top: 280, width: SAFE_W, height: 190, alignItems: 'flex-end' }}>
          <span
            style={{
              ...fit(hook, { width: SAFE_W, lines: 2, max: 64, min: 36, className: 'font-bold tracking-tight leading-tight text-foreground' }),
              opacity: intro * (1 - clamp((f - matchAt + 6) / 6)),
              transform: `translateY(${(1 - intro) * 30}px)`,
            }}
          >
            {hook}
          </span>
        </div>
        <div style={{ ...tw('flex absolute'), left: X, top: 280, width: SAFE_W, height: 190, alignItems: 'flex-end' }}>
          <span
            style={{
              ...fit(match, { width: SAFE_W, lines: 1, max: 120, min: 56, className: `font-bold tracking-tighter leading-none text-${hl}` }),
              opacity: clamp((f - matchAt) / 4),
              transform: `scale(${0.6 + 0.4 * matchT})`,
              transformOrigin: 'left bottom',
            }}
          >
            {match}
          </span>
        </div>

        {/* The stack: drawn back to front */}
        {list
          .map((p, i) => ({ p, i }))
          .reverse()
          .map(({ p, i }) => {
            const depth = Math.max(0, i - stepped); // 0 = top card
            const s = swipe(i);
            const dir = i % 2 === 0 ? -1 : 1;
            const isMatch = i === n - 1;
            const lift = isMatch ? matchT : 0;
            const land = easeBack((f - i * 3) / 16);
            if (depth > 3.2 || s >= 1) return null;
            return (
              <div
                key={i}
                style={{
                  ...tw('flex flex-col absolute rounded-[48px] overflow-hidden bg-card'),
                  left: CX - CARD.w / 2,
                  top: CARD.top,
                  width: CARD.w,
                  height: CARD.h,
                  boxShadow: `0 ${30 + lift * 30}px ${70 + lift * 40}px rgba(0,0,0,${0.16 + lift * 0.08})`,
                  transform: `translate(${dir * s * 1100}px, ${depth * -34 + s * 120 - lift * 30 + (1 - land) * 1500}px) rotate(${dir * s * 28 + (depth > 0 ? (i % 2 ? 2.5 : -2.5) * Math.min(1, depth) : 0)}deg) scale(${(1 - depth * 0.06) * (1 + lift * 0.04)})`,
                  opacity: 1 - clamp((depth - 2.2) / 1),
                }}
              >
                <div style={{ ...tw('flex'), width: CARD.w, height: CARD.h - 170 }}>
                  <img src={shots[i]} style={{ width: CARD.w, height: CARD.h - 170, objectFit: 'cover' }} />
                </div>
                <div style={tw('flex flex-1 items-center justify-between px-10')}>
                  <span style={fit(p.name, { width: 380, lines: 1, max: 44, min: 26, className: 'font-bold tracking-tight text-card-foreground' })}>{p.name}</span>
                  <span style={fit(p.price, { width: 160, lines: 1, max: 44, min: 26, className: `font-bold text-${isMatch ? hl : 'card-foreground'}` })}>{p.price}</span>
                </div>
              </div>
            );
          })}

        {/* Pass / like buttons under the stack: the one that was "pressed" pops */}
        <div style={{ ...tw('flex absolute items-center justify-center gap-16'), left: X, top: 1405, width: SAFE_W, opacity: intro * (1 - rise(0)) }}>
          {[0, 1].map((b) => {
            const active = list.slice(0, n - 1).some((_, i) => {
              const t = f - START - i * STEP - 10;
              return t > 0 && t < 8 && (b === 0);
            });
            return (
              <div key={b} style={{ ...tw(`flex items-center justify-center rounded-full ${b === 1 ? `bg-${hl}` : 'bg-card'}`), width: 112, height: 112, boxShadow: '0 12px 30px rgba(0,0,0,0.12)', transform: `scale(${active ? 1.15 : 1})` }}>
                <svg width="44" height="44" viewBox="0 0 24 24">
                  {b === 0 ? (
                    <path d="M6 6 L18 18 M18 6 L6 18" stroke={c['muted-foreground']} strokeWidth="2.6" strokeLinecap="round" fill="none" />
                  ) : (
                    <path d="M12 20 C5 15 3 12 3 8.5 A4.5 4.5 0 0 1 12 6.5 A4.5 4.5 0 0 1 21 8.5 C21 12 19 15 12 20 Z" fill={c[hlFg]} />
                  )}
                </svg>
              </div>
            );
          })}
        </div>

        {/* The match: price and CTA */}
        <div style={{ ...tw('flex items-center justify-center absolute'), left: X, top: 1410, width: SAFE_W, opacity: rise(4), transform: `translateY(${(1 - rise(4)) * 50}px)` }}>
          <div style={tw(`flex items-center gap-3 px-12 py-6 rounded-full bg-${hl}`)}>
            <span style={fit(cta, { width: 420, lines: 1, max: 40, min: 24, className: `font-bold text-${hlFg}` })}>{cta}</span>
            <svg width="32" height="32" viewBox="0 0 24 24">
              <path d="M5 12 H18 M13 6 L19 12 L13 18" stroke={c[hlFg]} strokeWidth="2.6" fill="none" strokeLinecap="round" strokeLinejoin="round" />
            </svg>
          </div>
        </div>
      </div>
    </div>
  );
}
