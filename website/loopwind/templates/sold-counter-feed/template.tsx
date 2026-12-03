export const meta = {
  name: 'sold-counter-feed',
  description: 'A square social-proof ad: a sold counter rolls up to 50,000+ beside the product while recent-purchase toasts (Anna in Oslo just bought) pop in one after another, then the product settles into an end card with the price and a Shop now button. Colours come from loopwind.json: background, foreground, card, muted-foreground and primary',
  type: 'video',
  size: { width: 1080, height: 1080 },
  // 4400 + 3000 - 500 (transition overlap) = 6900ms
  video: { fps: 30, duration: 6.9 },
  props: {
    brand: 'string?',
    sold: 'number?',
    soldLabel: 'string?',
    rating: 'string?',
    product: '{name: string, price: number, image: string}?',
    buyers: { type: 'list', label: 'Recent buyers', optional: true, min: 1, max: 3, item: { name: 'string', city: 'string', when: 'string' } },
    cta: 'string?',
    perks: 'string?',
  },
};

function brightness(color) {
  const h = String(color || '').replace('#', '');
  if (!/^[0-9a-f]{3}([0-9a-f]{3})?$/i.test(h)) return 1;
  const f = h.length === 3 ? h.split('').map((x) => x + x).join('') : h;
  const [r, g, b] = [0, 2, 4].map((i) => parseInt(f.slice(i, i + 2), 16) / 255);
  return 0.299 * r + 0.587 * g + 0.114 * b;
}

const money = (n) => '$' + (Number.isInteger(n) ? n : n.toFixed(2));
const initials = (name) => name.split(' ').map((w) => w[0]).join('').slice(0, 2).toUpperCase();

function Star({ size, color }) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24">
      <path d="M12 2.5 L14.9 8.6 L21.5 9.4 L16.6 13.9 L17.9 20.5 L12 17.2 L6.1 20.5 L7.4 13.9 L2.5 9.4 L9.1 8.6 Z" fill={color} />
    </svg>
  );
}

export default function SoldCounterFeed({
  scenes,
  image,
  fit,
  config,
  brand = 'Bubble Labs',
  sold = 50000,
  soldLabel = 'sold and counting',
  rating = '4.8 from 9,200 reviews',
  product = { name: 'Bubble Track Mouse', price: 49, image: 'mouse.jpg' },
  buyers = [
    { name: 'Anna Berg', city: 'Oslo', when: '2 min ago' },
    { name: 'Marcus Lee', city: 'Austin', when: '4 min ago' },
    { name: 'Priya Shah', city: 'London', when: 'just now' },
  ],
  cta = 'Shop now',
  perks = 'Free shipping · 30-day returns',
}) {
  const photo = image(product.image || 'mouse.jpg');
  const c = config.colors;
  // Text from props is sized with fit(), so longer languages shrink instead of overflowing
  const fs = (text, width, max, min, className, lines = 1) => fit(text, { width, lines, max, min, className }).fontSize;
  const hl = Math.abs(brightness(c.primary) - brightness(c.background)) > 0.25 ? 'primary' : 'foreground';
  const hlFg = hl === 'primary' ? 'primary-foreground' : 'background';

  const Brand = ({ tw }) => (
    <div style={tw('flex items-center gap-3')}>
      <div style={tw(`flex w-9 h-9 rounded-full bg-${hl} items-center justify-center`)}>
        <div style={tw(`flex w-3 h-3 rounded-full bg-${hlFg}`)} />
      </div>
      <span style={{ ...tw('font-bold tracking-tight text-foreground'), fontSize: fs(brand, 700, 30, 18, 'font-bold tracking-tight') }}>{brand}</span>
    </div>
  );

  const Stars = ({ size }) => (
    <div style={{ display: 'flex', gap: size * 0.15 }}>
      {[0, 1, 2, 3, 4].map((i) => (
        <Star key={i} size={size} color={c[hl]} />
      ))}
    </div>
  );

  const slot = 1100; // each toast is on screen this long
  return scenes(
    [
      {
        // 1. The counter rolls up beside the product while purchase toasts pop in
        duration: 4400,
        render: ({ tw, count }) => (
          <div style={tw('flex w-full h-full relative')}>
            <div style={tw('flex absolute top-16 left-[72px] ease-out enter-fade-in/0/600')}>
              <Brand tw={tw} />
            </div>
            <div style={tw('flex flex-col absolute left-[72px] top-[250px]')}>
              <span style={tw('text-3xl font-bold text-muted-foreground ease-out enter-fade-in-up/100/700')}>Over</span>
              <div style={{ ...tw('flex font-bold text-foreground tracking-tighter ease-out enter-fade-in-up/150/800'), fontSize: 128, lineHeight: 1 }}>
                {count(sold, { start: 250, duration: 1900, separator: ',', suffix: '+' })}
              </div>
              <span style={{ ...tw(`font-bold text-${hl} mt-2 ease-out enter-fade-in-up/350/700`), fontSize: fs(soldLabel, 520, 36, 24, 'font-bold', 2), maxWidth: 520, lineHeight: 1.2 }}>{soldLabel}</span>
              <div style={tw('flex items-center gap-4 mt-8 ease-out enter-fade-in-up/600/700')}>
                <Stars size={30} />
                <span style={{ ...tw('text-muted-foreground'), fontSize: fs(rating, 360, 24, 16, '') }}>{rating}</span>
              </div>
            </div>
            <div
              style={{
                ...tw('flex absolute right-[72px] top-[170px] rounded-3xl overflow-hidden bg-card morph-[product] ease-out enter-fade-in-left/200/900'),
                width: 380,
                height: 500,
                boxShadow: '0 30px 60px rgba(0,0,0,0.12)',
              }}
            >
              <img src={photo} style={{ width: 380, height: 500, objectFit: 'cover' }} />
            </div>
            {buyers.slice(0, 3).map((b, i) => {
              const at = 1000 + i * slot;
              const last = i === Math.min(buyers.length, 3) - 1;
              return (
                <div
                  key={i}
                  style={{
                    ...tw(
                      `flex items-center gap-5 absolute left-[72px] top-[790px] px-6 py-5 rounded-3xl bg-card ease-out enter-fade-in-up/${at}/600 ${last ? '' : `exit-fade-out-up/${at + slot - 250}/350`}`
                    ),
                    width: 600,
                    boxShadow: '0 18px 40px rgba(0,0,0,0.10)',
                  }}
                >
                  <div style={tw(`flex w-16 h-16 rounded-full bg-${hl} items-center justify-center`)}>
                    <span style={tw(`text-2xl font-bold text-${hlFg}`)}>{initials(b.name)}</span>
                  </div>
                  <div style={tw('flex flex-col')}>
                    <span style={tw('text-2xl font-bold text-card-foreground')}>
                      {b.name.split(' ')[0]} in {b.city}
                    </span>
                    <span style={tw('text-xl text-muted-foreground mt-1')}>just bought {product.name} · {b.when}</span>
                  </div>
                </div>
              );
            })}
          </div>
        ),
      },
      {
        // 2. End card: product, price and CTA
        duration: 3000,
        render: ({ tw }) => (
          <div style={tw('flex flex-col w-full h-full items-center')}>
            <div style={tw('flex mt-16')}>
              <Brand tw={tw} />
            </div>
            <div
              style={{
                ...tw('flex mt-12 rounded-3xl overflow-hidden bg-card morph-[product]'),
                width: 400,
                height: 400,
                boxShadow: '0 30px 60px rgba(0,0,0,0.12)',
              }}
            >
              <img src={photo} style={{ width: 400, height: 400, objectFit: 'cover' }} />
            </div>
            <div style={{ ...tw('flex justify-center mt-10 ease-out enter-fade-in-up/150/700'), width: 900 }}>
              <span style={fit(product.name, { width: 900, lines: 1, max: 64, min: 36, className: 'font-bold tracking-tight text-foreground' })}>{product.name}</span>
            </div>
            <div style={tw('flex items-center gap-4 mt-3 ease-out enter-fade-in-up/250/700')}>
              <Stars size={26} />
              <span style={{ ...tw('text-muted-foreground'), fontSize: fs(`${sold.toLocaleString('en-US')}+ sold`, 700, 24, 16, '') }}>{sold.toLocaleString('en-US')}+ sold</span>
            </div>
            <div style={tw('flex items-center gap-8 mt-10 ease-out enter-fade-in-up/400/700')}>
              <span style={tw('text-6xl font-bold text-foreground')}>{money(product.price)}</span>
              <div style={tw(`flex items-center gap-3 px-10 py-5 rounded-full bg-${hl}`)}>
                <span style={{ ...tw(`font-bold text-${hlFg}`), fontSize: fs(cta, 380, 30, 18, 'font-bold') }}>{cta}</span>
                <svg width="30" height="30" viewBox="0 0 24 24">
                  <path d="M5 12 H18 M13 6 L19 12 L13 18" stroke={c[hlFg]} strokeWidth="2.6" fill="none" strokeLinecap="round" strokeLinejoin="round" />
                </svg>
              </div>
            </div>
            <span style={tw('text-2xl text-muted-foreground mt-8 ease-out enter-fade-in/700/600')}>{perks}</span>
          </div>
        ),
      },
    ],
    { background: 'bg-background', transition: 'fade', transitionDuration: 500, loop: true }
  );
}
