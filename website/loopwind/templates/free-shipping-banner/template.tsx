export const meta = {
  name: 'free-shipping-banner',
  description: 'A 1.91:1 link video for a free shipping threshold in your brand colours: the headline rises in word by word, the cart card slides up and its progress bar fills as the truck drives along it, the cart total counts up while the amount left counts down, three product tiles rise in on the panel and float, and Shop now springs in and is pressed. Holds, then fades out so the loop restarts. Colours from loopwind.json: background, foreground, primary, secondary, card, muted, border',
  type: 'video',
  size: { width: 1200, height: 628, scale: 2 },
  // the bar fills 1.1–2.5s, Shop now is pressed at 3.4s, fade out from 5.4s
  video: { fps: 30, duration: 6 },
  props: {
    awayLabel: 'string?',
    unlockedLabel: 'string?',
    brand: 'string?',
    headline: 'string?',
    threshold: 'number?',
    cartTotal: 'number?',
    products: { type: 'list', label: 'Products', optional: true, min: 1, max: 3, item: { name: 'string', price: { type: 'number' }, image: 'string' } },
    cta: 'string?',
    note: 'string?',
  },
};

const money = (n) => '$' + (Number.isInteger(n) ? n : n.toFixed(2));
const clamp = (t) => Math.min(1, Math.max(0, t));
const easeInOut = (t) => {
  const x = clamp(t);
  return x < 0.5 ? 4 * x * x * x : 1 - Math.pow(-2 * x + 2, 3) / 2;
};

// Perceived brightness 0-1 of a hex colour (non-hex colours count as light)
function brightness(color) {
  const h = String(color || '').replace('#', '');
  if (!/^[0-9a-f]{3}([0-9a-f]{3})?$/i.test(h)) return 1;
  const f = h.length === 3 ? h.split('').map((x) => x + x).join('') : h;
  const [r, g, b] = [0, 2, 4].map((i) => parseInt(f.slice(i, i + 2), 16) / 255);
  return 0.299 * r + 0.587 * g + 0.114 * b;
}

function Truck({ color, size = 28 }) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24">
      <path d="M2 6.5 H14 V16 H2 Z M14 9.5 H18.5 L21.5 13 V16 H14 Z" fill="none" stroke={color} strokeWidth="1.9" strokeLinejoin="round" />
      <circle cx="6.5" cy="17.5" r="2" fill={color} />
      <circle cx="17.5" cy="17.5" r="2" fill={color} />
    </svg>
  );
}

export default function FreeShippingBanner({
  tw,
  image,
  fit,
  config,
  split,
  count,
  frame,
  awayLabel = "You're {n} away",
  unlockedLabel = 'You unlocked free shipping',
  brand = 'Northwind',
  headline = 'Free shipping on orders over $50',
  threshold = 50,
  cartTotal = 38,
  products = [
    { name: 'Court Sneaker', price: 89, image: 'sneaker.jpg' },
    { name: 'Canvas Tote', price: 34, image: 'tote.jpg' },
    { name: 'Coast Shades', price: 59, image: 'sunglasses.jpg' },
  ],
  cta = 'Shop now',
  note = 'Free returns · Ships in 24h',
}) {
  const c = config.colors;
  // Text from props is sized with fit(), so longer languages shrink instead of overflowing
  const fs = (text, width, max, min, className, lines = 1) => fit(text, { width, lines, max, min, className }).fontSize;
  const shots = products.map((p) => image(p.image));
  const pct = Math.max(0.04, Math.min(1, cartTotal / threshold));
  const left = Math.max(0, threshold - cartTotal);
  const BAR = 440;
  const ms = (frame / 30) * 1000;
  const FILL = { start: 1100, duration: 1400 };
  const fillT = easeInOut((ms - FILL.start) / FILL.duration);
  const PRESS = 3400;
  const pressed = ms > PRESS - 80 && ms < PRESS + 160;
  const decimals = Number.isInteger(cartTotal) && Number.isInteger(threshold) ? 0 : 2;
  // "You're {n} away": the sentence is a prop; {n} counts down from the threshold as the bar fills
  const [awayBefore, awayAfter = ''] = String(awayLabel).split('{n}');
  const awayFinal = left > 0 ? `${awayBefore}${money(left)}${awayAfter}` : unlockedLabel;
  const awaySize = fs(awayFinal, 250, 18, 12, 'font-bold');
  const headStyle = fit(headline, { width: 540, height: 150, lines: 2, max: 62, min: 36, className: 'font-bold tracking-tight text-foreground leading-none' });
  const tiles = [
    { x: 48, y: 48, w: 250, h: 532, r: 0 },
    { x: 316, y: 48, w: 200, h: 257, r: 0 },
    { x: 316, y: 323, w: 200, h: 257, r: 0 },
  ];

  return (
    <div style={tw('flex w-full h-full bg-background')}>
    <div style={tw('flex w-full h-full relative exit-fade-out/5400/500')}>
      {/* Left: message, progress, CTA */}
      <div style={tw('flex flex-col w-[620px] h-full pl-16 pr-6 py-14')}>
        <div style={tw('flex items-center gap-3 ease-out enter-fade-in/0/600')}>
          <div style={tw('flex w-8 h-8 rounded-full bg-primary items-center justify-center')}>
            <div style={tw('flex w-3 h-3 rounded-full bg-primary-foreground')} />
          </div>
          <span style={{ ...tw('font-bold tracking-tight text-foreground'), fontSize: fs(brand, 440, 24, 14, 'font-bold tracking-tight') }}>{brand}</span>
        </div>

        <div style={tw('flex mt-14 w-[540px] h-[150px]')}>
          {/* split() words run a few px wider than the measured text, so the row gets a little allowance */}
          <div style={{ ...headStyle, display: 'flex', flexWrap: 'wrap', whiteSpace: 'normal', alignContent: 'flex-start', width: 560, flexShrink: 0 }}>
            {split(headline, { by: 'words', preset: 'rise', start: 150, stagger: 70 })}
          </div>
        </div>

        {/* Cart progress */}
        <div style={tw('flex flex-col mt-4 p-5 rounded-2xl bg-card border-border w-[500px] ease-out enter-fade-in-up/800/700')}>
          <div style={tw('flex justify-between items-center')}>
            <span style={{ ...tw('flex font-bold text-card-foreground'), fontSize: awaySize, whiteSpace: 'pre' }}>
              {left > 0 ? (
                <>
                  {awayBefore}
                  {count(left, { from: threshold, prefix: '$', decimals, start: FILL.start, duration: FILL.duration, ease: 'in-out-cubic' })}
                  {awayAfter}
                </>
              ) : (
                unlockedLabel
              )}
            </span>
            <span style={tw('flex text-lg text-muted-foreground')}>
              {count(cartTotal, { from: 0, prefix: '$', decimals, start: FILL.start, duration: FILL.duration, ease: 'in-out-cubic' })}
              &nbsp;/ {money(threshold)}
            </span>
          </div>
          <div style={{ ...tw('flex mt-4 h-3 rounded-full bg-muted relative'), width: BAR - 40 }}>
            <div style={{ ...tw('flex h-3 rounded-full bg-primary'), width: (BAR - 40) * pct * fillT }} />
            <div
              style={{
                ...tw('flex absolute w-10 h-10 rounded-full bg-primary items-center justify-center'),
                left: (BAR - 40) * pct * fillT - 20,
                top: -14,
                boxShadow: '0 4px 12px rgba(0,0,0,0.18)',
              }}
            >
              <Truck color={c['primary-foreground']} size={22} />
            </div>
          </div>
        </div>

        <div style={tw('flex items-center gap-6 mt-8')}>
          <div style={tw('flex ease-spring enter-zoom-in/2500/600')}>
          <div style={{ ...tw('flex items-center gap-3 px-8 py-4 rounded-full bg-primary'), transform: pressed ? 'scale(0.94)' : 'none' }}>
            <span style={{ ...tw('font-bold text-primary-foreground'), fontSize: fs(cta, 280, 24, 14, 'font-bold') }}>{cta}</span>
            <svg width="24" height="24" viewBox="0 0 24 24">
              <path d="M5 12 H18 M13 6 L19 12 L13 18" stroke={c['primary-foreground']} strokeWidth="2.6" fill="none" strokeLinecap="round" strokeLinejoin="round" />
            </svg>
          </div>
          </div>
          <span style={{ ...tw('text-muted-foreground ease-out enter-fade-in/2700/600'), fontSize: fs(note, 280, 18, 12, '') }}>{note}</span>
        </div>
      </div>

      {/* Right: product collage on the secondary panel */}
      <div style={tw('flex absolute right-0 top-0 w-[560px] h-full bg-secondary rounded-l-[48px] overflow-hidden ease-out enter-fade-in-left/0/800')}>
        {products.slice(0, 3).map((p, i) => {
          const t = tiles[i];
          return (
            <div key={i} style={{ ...tw(`flex absolute ease-out enter-fade-in-up/${400 + i * 160}/800`), left: t.x, top: t.y }}>
            <div
              style={{
                ...tw('flex flex-col rounded-3xl bg-card overflow-hidden'),
                width: t.w,
                height: t.h,
                transform: `translateY(${Math.sin((ms / 6000) * Math.PI * 2 + i * 2.1) * 5}px)`,
                boxShadow: '0 18px 40px rgba(0,0,0,0.16)',
              }}
            >
              <img src={shots[i]} style={{ width: t.w, height: t.h - (i ? 52 : 64), objectFit: 'cover' }} />
              <div style={tw(`flex justify-between items-center px-4 ${i ? 'h-[52px]' : 'h-16'}`)}>
                <span style={{ ...tw('font-bold text-card-foreground'), fontSize: fs(p.name, t.w - 90, i ? 16 : 18, 11, 'font-bold') }}>{p.name}</span>
                <span style={tw(`${i ? 'text-base' : 'text-lg'} text-muted-foreground`)}>{money(p.price)}</span>
              </div>
            </div>
            </div>
          );
        })}
      </div>
    </div>
    </div>
  );
}
