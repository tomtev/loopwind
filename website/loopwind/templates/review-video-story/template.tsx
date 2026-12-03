export const meta = {
  name: 'review-video-story',
  description: 'A 9:16 review story in your brand colours: the average rating counts up to 4.9 as five stars fill one by one, three customer review cards stack in with initials, Verified badges and quotes, then the product settles into an end card with Shop now. Uses background, foreground, card, border, muted and primary from loopwind.json',
  type: 'video',
  size: { width: 1080, height: 1920 },
  // 2600 + 3800 + 2800 - 2 x 500 (transition overlaps) = 8200ms
  video: { fps: 30, duration: 8.2 },
  props: {
    brand: 'string?',
    rating: 'number?',
    total: 'string?',
    reviews: { type: 'list', label: 'Reviews', optional: true, min: 1, max: 3, item: { name: 'string', quote: { type: 'text' }, stars: { type: 'number' } } },
    product: '{name: string, price: string, photo: string}?',
    cta: 'string?',
  },
};

// Perceived brightness 0-1 of a hex colour (non-hex colours count as light)
function brightness(color) {
  const h = String(color || '').replace('#', '');
  if (!/^[0-9a-f]{3}([0-9a-f]{3})?$/i.test(h)) return 1;
  const f = h.length === 3 ? h.split('').map((x) => x + x).join('') : h;
  const [r, g, b] = [0, 2, 4].map((i) => parseInt(f.slice(i, i + 2), 16) / 255);
  return 0.299 * r + 0.587 * g + 0.114 * b;
}

const STAR = 'M12 2.5l2.9 6.1 6.6.8-4.9 4.6 1.3 6.6L12 17.3l-5.9 3.3 1.3-6.6-4.9-4.6 6.6-.8z';

function Star({ size, fill }) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24">
      <path d={STAR} fill={fill} />
    </svg>
  );
}

const initials = (name) => name.split(' ').map((w) => w[0]).join('').slice(0, 2).toUpperCase();

export default function ReviewVideoStory({
  scenes,
  image,
  fit,
  config,
  brand = 'Northwind',
  rating = 4.9,
  total: reviewCount = '12,400+ reviews',
  reviews = [
    { name: 'Maya Rodriguez', quote: 'The smoothest mouse I have ever owned. My wrist finally stopped aching.', stars: 5 },
    { name: 'Jonas Berg', quote: 'Looks like a toy, works like a pro tool. Battery lasts weeks.', stars: 5 },
    { name: 'Priya Shah', quote: 'Bought one, then two more as gifts. Everyone asks where it is from.', stars: 5 },
  ],
  product = { name: 'Bubble Track Mouse', price: '$59', photo: 'mouse.jpg' },
  cta = 'Shop now',
}) {
  const c = config.colors;
  // Text from props is sized with fit(), so longer languages shrink instead of overflowing
  const fs = (text, width, max, min, className, lines = 1) => fit(text, { width, lines, max, min, className }).fontSize;
  const photo = image(product.photo || 'mouse.jpg');
  // Highlight with primary when it stands out on the background, else with the foreground
  const hl = Math.abs(brightness(c.primary) - brightness(c.background)) > 0.25 ? 'primary' : 'foreground';
  const hlFg = hl === 'primary' ? 'primary-foreground' : 'background';
  const starOn = c[hl];
  const starOff = c.muted;

  const Brand = ({ tw }) => (
    <div style={tw('flex items-center gap-3')}>
      <div style={tw(`flex w-10 h-10 rounded-full bg-${hl} items-center justify-center`)}>
        <div style={tw(`flex w-4 h-4 rounded-full bg-${hlFg}`)} />
      </div>
      <span style={{ ...tw('font-bold tracking-tight text-foreground'), fontSize: fs(brand, 700, 30, 18, 'font-bold tracking-tight') }}>{brand}</span>
    </div>
  );

  const Stars = ({ tw, size, n = 5, delay = -1, gap = 8 }) => (
    <div style={{ ...tw('flex'), gap }}>
      {[0, 1, 2, 3, 4].map((i) => (
        <div key={i} style={tw('flex relative')}>
          <Star size={size} fill={starOff} />
          {i < n ? (
            <div style={tw(`flex absolute top-0 left-0 ${delay >= 0 ? `ease-spring enter-zoom-in/${delay + i * 170}/500` : ''}`)}>
              <Star size={size} fill={starOn} />
            </div>
          ) : null}
        </div>
      ))}
    </div>
  );

  return scenes(
    [
      {
        // 1. The rating counts up while the stars fill one by one
        duration: 2600,
        render: ({ tw, count }) => (
          <div style={tw('flex flex-col w-full h-full items-center relative')}>
            <div style={tw('flex absolute top-[280px] ease-out enter-fade-in/0/600')}>
              <Brand tw={tw} />
            </div>
            <div style={{ ...tw('flex absolute top-[640px] font-bold text-foreground tracking-tighter morph-[rating]'), fontSize: 300, lineHeight: 1 }}>
              {count(rating, { from: 4.0, decimals: 1, start: 150, duration: 1300, roll: false })}
            </div>
            <div style={tw('flex absolute top-[990px] morph-[stars]')}>
              <Stars tw={tw} size={110} delay={350} gap={14} />
            </div>
            <span style={{ ...tw('absolute top-[1160px] text-muted-foreground ease-out enter-fade-in-up/1300/700'), fontSize: fs(`from ${reviewCount}`, 920, 36, 20, '') }}>from {reviewCount}</span>
          </div>
        ),
      },
      {
        // 2. The rating moves up into a header and three review cards stack in
        duration: 3800,
        render: ({ tw }) => (
          <div style={tw('flex flex-col w-full h-full items-center px-16 pt-[270px]')}>
            <div style={tw('flex items-center gap-6')}>
              <span style={{ ...tw('flex font-bold text-foreground tracking-tighter morph-[rating]'), fontSize: 120, lineHeight: 1 }}>{rating.toFixed(1)}</span>
              <div style={tw('flex flex-col gap-2')}>
                <div style={tw('flex morph-[stars]')}>
                  <Stars tw={tw} size={52} gap={6} />
                </div>
                <span style={{ ...tw('text-muted-foreground ease-out enter-fade-in/300/500'), fontSize: fs(reviewCount, 500, 30, 18, '') }}>{reviewCount}</span>
              </div>
            </div>
            <div style={tw('flex flex-col w-full gap-10 mt-16')}>
              {reviews.slice(0, 3).map((r, i) => (
                <div
                  key={i}
                  style={{
                    ...tw(`flex flex-col w-full p-12 rounded-[40px] bg-card border border-border ease-out enter-fade-in-up/${350 + i * 550}/800`),
                    boxShadow: '0 20px 50px rgba(0,0,0,0.08)',
                  }}
                >
                  <div style={tw('flex items-center justify-between')}>
                    <div style={tw('flex items-center gap-5')}>
                      <div style={tw('flex w-20 h-20 rounded-full bg-muted items-center justify-center')}>
                        <span style={tw('text-3xl font-bold text-muted-foreground')}>{initials(r.name)}</span>
                      </div>
                      <div style={tw('flex flex-col')}>
                        <span style={{ ...tw('font-bold text-card-foreground'), fontSize: fs(r.name, 520, 36, 22, 'font-bold') }}>{r.name}</span>
                        <div style={tw('flex items-center gap-2 mt-1')}>
                          <svg width="26" height="26" viewBox="0 0 24 24">
                            <circle cx="12" cy="12" r="11" fill={starOn} />
                            <path d="M7 12.5 L10.5 16 L17 9" stroke={c[hlFg]} strokeWidth="2.6" fill="none" strokeLinecap="round" strokeLinejoin="round" />
                          </svg>
                          <span style={tw('text-2xl text-muted-foreground')}>Verified buyer</span>
                        </div>
                      </div>
                    </div>
                    <Stars tw={tw} size={34} n={r.stars ?? 5} gap={4} />
                  </div>
                  <span style={{ ...tw('leading-snug text-card-foreground mt-8'), fontSize: fs(`“${r.quote}”`, 824, 48, 28, 'leading-snug', 3) }}>“{r.quote}”</span>
                </div>
              ))}
            </div>
          </div>
        ),
      },
      {
        // 3. End card: the product, its price and Shop now
        duration: 2800,
        render: ({ tw }) => (
          <div style={tw('flex flex-col w-full h-full items-center pt-[260px]')}>
            <Brand tw={tw} />
            <div
              style={{
                ...tw('flex mt-14 rounded-[56px] overflow-hidden bg-card ease-out enter-fade-in-up/100/800'),
                width: 760,
                height: 760,
                boxShadow: '0 30px 80px rgba(0,0,0,0.14)',
              }}
            >
              <img src={photo} style={{ width: 760, height: 760, objectFit: 'cover' }} />
            </div>
            <span style={{ ...tw('font-bold tracking-tight text-foreground mt-12 ease-out enter-fade-in-up/300/700'), fontSize: fs(product.name, 920, 60, 32, 'font-bold tracking-tight') }}>{product.name}</span>
            <div style={tw('flex items-center gap-5 mt-5 ease-out enter-fade-in-up/400/700')}>
              <div style={tw('flex morph-[stars]')}>
                <Stars tw={tw} size={44} gap={6} />
              </div>
              <span style={{ ...tw('flex text-4xl font-bold text-foreground morph-[rating]'), lineHeight: 1 }}>{rating.toFixed(1)}</span>
              <span style={{ ...tw('text-muted-foreground'), fontSize: fs(`· ${product.price}`, 300, 36, 24, '') }}>· {product.price}</span>
            </div>
            <div style={tw(`flex items-center gap-4 mt-12 px-16 py-7 rounded-full bg-${hl} ease-spring enter-zoom-in/650/700`)}>
              <span style={{ ...tw(`font-bold text-${hlFg}`), fontSize: fs(cta, 700, 48, 24, 'font-bold') }}>{cta}</span>
              <svg width="44" height="44" viewBox="0 0 24 24">
                <path d="M5 12 H18 M13 6 L19 12 L13 18" stroke={c[hlFg]} strokeWidth="2.6" fill="none" strokeLinecap="round" strokeLinejoin="round" />
              </svg>
            </div>
          </div>
        ),
      },
    ],
    { background: 'bg-background', transition: 'fade', transitionDuration: 500, loop: true }
  );
}
