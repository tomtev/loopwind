export const meta = {
  name: 'star-rating-feed',
  description: 'A 4:5 rating ad in your brand colours: the product lifts in large, shrinks into a header as the average rating counts up beside a 5-to-1 star histogram whose bars fill, then the most helpful review appears above Shop now. Uses background, foreground, card, muted and primary from loopwind.json',
  type: 'video',
  size: { width: 1080, height: 1350 },
  // 2200 + 3400 + 3200 - 2 x 500 (transition overlaps) = 7800ms
  video: { fps: 30, duration: 7.8 },
  props: {
    brand: 'string?',
    product: '{name: string, price: string, photo: string}?',
    rating: 'number?',
    total: 'string?',
    breakdown: 'number[]?',
    review: '{name: string, quote: string}?',
    cta: 'string?',
  },
};

function brightness(color) {
  const h = String(color || '').replace('#', '');
  if (!/^[0-9a-f]{3}([0-9a-f]{3})?$/i.test(h)) return 1;
  const f = h.length === 3 ? h.split('').map((x) => x + x).join('') : h;
  const [r, g, b] = [0, 2, 4].map((i) => parseInt(f.slice(i, i + 2), 16) / 255);
  return 0.299 * r + 0.587 * g + 0.114 * b;
}

const STAR = 'M12 2.5l2.9 6.1 6.6.8-4.9 4.6 1.3 6.6L12 17.3l-5.9 3.3 1.3-6.6-4.9-4.6 6.6-.8z';
const Star = ({ size, fill }) => (
  <svg width={size} height={size} viewBox="0 0 24 24">
    <path d={STAR} fill={fill} />
  </svg>
);
const clamp = (x) => Math.max(0, Math.min(1, x));
const easeOut = (t) => 1 - Math.pow(1 - t, 3);

export default function StarRatingFeed({
  scenes,
  image,
  config,
  fit,
  brand = 'Northwind',
  product = { name: 'Soda Pop Headset Stand', price: '$45', photo: 'headset-stand.jpg' },
  rating = 4.8,
  total = '12,400 reviews',
  // Share of reviews for 5, 4, 3, 2 and 1 stars (percent)
  breakdown = [86, 9, 3, 1, 1],
  review = { name: 'Alex Moreno', quote: 'Holds my headset, charges my phone and makes my desk look twice as tidy. Worth every cent.' },
  cta = 'Shop now',
}) {
  const c = config.colors;
  // Text from props is sized with fit(), so longer languages shrink instead of overflowing
  const fs = (text, width, max, min, className, lines = 1) => fit(text, { width, lines, max, min, className }).fontSize;
  const photo = image(product.photo || 'headset-stand.jpg');
  const hl = Math.abs(brightness(c.primary) - brightness(c.background)) > 0.25 ? 'primary' : 'foreground';
  const hlFg = hl === 'primary' ? 'primary-foreground' : 'background';
  const max = Math.max(...breakdown, 1);

  const Stars = ({ tw, size, delay = -1, gap = 6 }) => (
    <div style={{ ...tw('flex'), gap }}>
      {[0, 1, 2, 3, 4].map((i) => (
        <div key={i} style={tw(`flex ${delay >= 0 ? `ease-spring enter-zoom-in/${delay + i * 110}/450` : ''}`)}>
          <Star size={size} fill={i < Math.round(rating) ? c[hl] : c.muted} />
        </div>
      ))}
    </div>
  );

  const Header = ({ tw, size = 160, fade = '' }) => (
    <div style={tw(`flex items-center gap-8 ${fade}`)}>
      <div style={{ ...tw('flex rounded-[32px] overflow-hidden bg-card morph-[photo]'), width: size, height: size }}>
        <img src={photo} style={{ width: size, height: size, objectFit: 'cover' }} />
      </div>
      <div style={tw('flex flex-col')}>
        <span style={{ ...tw('text-muted-foreground'), fontSize: fs(brand, 720, 30, 18, '') }}>{brand}</span>
        <span style={{ ...tw('font-bold tracking-tight text-foreground mt-2 morph-[name]'), fontSize: fs(product.name, 720, 48, 26, 'font-bold tracking-tight') }}>{product.name}</span>
      </div>
    </div>
  );

  return scenes(
    [
      {
        // 1. The product lifts in large
        duration: 2200,
        render: ({ tw }) => (
          <div style={tw('flex flex-col w-full h-full items-center pt-24')}>
            <span style={{ ...tw('font-bold tracking-tight text-foreground ease-out enter-fade-in/0/600'), fontSize: fs(brand, 920, 36, 20, 'font-bold tracking-tight') }}>{brand}</span>
            <div
              style={{
                ...tw('flex mt-12 rounded-[56px] overflow-hidden bg-card morph-[photo] ease-out enter-fade-in-up/100/900'),
                width: 820,
                height: 820,
                boxShadow: '0 30px 80px rgba(0,0,0,0.12)',
              }}
            >
              <img src={photo} style={{ width: 820, height: 820, objectFit: 'cover' }} />
            </div>
            <span style={{ ...tw('font-bold tracking-tight text-foreground mt-14 morph-[name] ease-out enter-fade-in-up/400/700'), fontSize: fs(product.name, 920, 60, 32, 'font-bold tracking-tight') }}>{product.name}</span>
          </div>
        ),
      },
      {
        // 2. The rating counts up and the histogram bars fill
        duration: 3400,
        render: ({ tw, count, frame }) => {
          const ms = (frame / 30) * 1000;
          return (
            <div style={tw('flex flex-col w-full h-full px-20 pt-24')}>
              <Header tw={tw} />
              <div style={{ ...tw('flex w-full mt-14'), height: 2, background: c.border }} />
              <div style={tw('flex items-center gap-10 mt-14')}>
                <div style={{ ...tw('flex font-bold text-foreground tracking-tighter morph-[rating]'), fontSize: 220, lineHeight: 1 }}>
                  {count(rating, { from: 3.5, decimals: 1, start: 250, duration: 1400, roll: false })}
                </div>
                <div style={tw('flex flex-col gap-4')}>
                  <div style={tw('flex morph-[stars]')}>
                    <Stars tw={tw} size={58} delay={400} gap={8} />
                  </div>
                  <span style={tw('text-3xl text-muted-foreground ease-out enter-fade-in/700/600')}>{total}</span>
                </div>
              </div>
              <div style={tw('flex flex-col w-full gap-11 mt-20')}>
                {breakdown.slice(0, 5).map((pct, i) => {
                  const t = easeOut(clamp((ms - 500 - i * 120) / 900));
                  return (
                    <div key={i} style={tw('flex items-center w-full gap-6')}>
                      <span style={{ ...tw('text-4xl font-bold text-foreground'), width: 36 }}>{5 - i}</span>
                      <Star size={42} fill={c[hl]} />
                      <div style={{ ...tw('flex flex-1 rounded-full bg-muted overflow-hidden'), height: 30 }}>
                        <div style={{ ...tw(`flex h-full rounded-full bg-${hl}`), width: `${(pct / max) * 100 * t}%` }} />
                      </div>
                      <span style={{ ...tw('flex justify-end text-4xl text-muted-foreground'), width: 110 }}>{Math.round(pct * t)}%</span>
                    </div>
                  );
                })}
              </div>
            </div>
          );
        },
      },
      {
        // 3. The most helpful review and Shop now
        duration: 3200,
        render: ({ tw }) => (
          <div style={tw('flex flex-col w-full h-full px-20 pt-24')}>
            <Header tw={tw} />
            <div style={{ ...tw('flex w-full mt-14'), height: 2, background: c.border }} />
            <div style={tw('flex items-center gap-6 mt-12')}>
              <span style={{ ...tw('flex font-bold text-foreground tracking-tighter morph-[rating]'), fontSize: 96, lineHeight: 1 }}>{rating.toFixed(1)}</span>
              <div style={tw('flex flex-col gap-2')}>
                <div style={tw('flex morph-[stars]')}>
                  <Stars tw={tw} size={40} gap={6} />
                </div>
                <span style={tw('text-2xl text-muted-foreground')}>{total}</span>
              </div>
            </div>
            <div style={tw('flex w-full mt-16 ease-out enter-fade-in-up/300/800')}>
              <span style={fit(`“${review.quote}”`, { lines: 4, max: 64, min: 34, className: 'font-bold tracking-tight leading-tight text-foreground', width: 920, height: 320 })}>
                “{review.quote}”
              </span>
            </div>
            <span style={{ ...tw('text-muted-foreground mt-8 ease-out enter-fade-in/600/600'), fontSize: fs(`${review.name} · Verified buyer`, 920, 30, 18, '') }}>{review.name} · Verified buyer</span>
            <div style={tw('flex items-center justify-between w-full mt-auto mb-24 ease-out enter-fade-in-up/800/700')}>
              <span style={tw('text-6xl font-bold text-foreground')}>{product.price}</span>
              <div style={tw(`flex items-center gap-4 px-14 py-6 rounded-full bg-${hl}`)}>
                <span style={{ ...tw(`font-bold text-${hlFg}`), fontSize: fs(cta, 420, 36, 20, 'font-bold'), whiteSpace: 'nowrap' }}>{cta}</span>
                <svg width="38" height="38" viewBox="0 0 24 24">
                  <path d="M5 12 H18 M13 6 L19 12 L13 18" stroke={c[hlFg]} strokeWidth="2.6" fill="none" strokeLinecap="round" strokeLinejoin="round" />
                </svg>
              </div>
            </div>
          </div>
        ),
      },
    ],
    { background: 'bg-background', transition: 'fade', transitionDuration: 500, loop: true }
  );
}
