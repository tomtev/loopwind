export const meta = {
  name: 'review-carousel-feed',
  description: 'A square review carousel in your brand colours: customer review cards push through one at a time, each with a big quote mark, five stars and the reviewer, under a header that keeps the product in view, then a rating summary with Shop now closes the loop. Uses background, card, border, muted, foreground and primary from loopwind.json',
  type: 'video',
  size: { width: 1080, height: 1080 },
  // 3 reviews x 2400 + 2800 - 3 x 500 (transition overlaps) = 8500ms; add 1.9s per extra review
  video: { fps: 30, duration: 8.5 },
  props: {
    brand: 'string?',
    product: '{name: string, price: string, photo: string}?',
    reviews: { type: 'list', label: 'Reviews', optional: true, min: 1, max: 4, item: { name: 'string', location: 'string?', quote: { type: 'text' }, stars: { type: 'number' } } },
    rating: 'number?',
    total: 'string?',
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

const REVIEW_MS = 2400;
const END_MS = 2800;
const T = 500;

export default function ReviewCarouselFeed({
  scenes,
  image,
  config,
  fit,
  brand = 'Northwind',
  product = { name: 'Lo-Fi Cube Speakers', price: '$129', photo: 'speakers.jpg' },
  reviews = [
    { name: 'Sam Okafor', location: 'Leeds, UK', quote: 'Tiny cubes, huge sound. My desk finally sounds as good as it looks.', stars: 5 },
    { name: 'Lena Fischer', location: 'Berlin', quote: 'Set up in two minutes. The bass surprised everyone in the office.', stars: 5 },
    { name: 'Chris Tan', location: 'Singapore', quote: 'Bought them for the colour, kept them for the sound. Zero regrets.', stars: 5 },
  ],
  rating = 4.8,
  total = '3,200+ reviews',
  cta = 'Shop now',
}) {
  const c = config.colors;
  // Text from props is sized with fit(), so longer languages shrink instead of overflowing
  const fs = (text, width, max, min, className, lines = 1) => fit(text, { width, lines, max, min, className }).fontSize;
  const photo = image(product.photo || 'speakers.jpg');
  const hl = Math.abs(brightness(c.primary) - brightness(c.card)) > 0.25 ? 'primary' : 'card-foreground';
  const hlFg = hl === 'primary' ? 'primary-foreground' : 'card';
  const items = reviews.slice(0, 4);

  const Stars = ({ tw, size, n = 5, delay = -1, gap = 6 }) => (
    <div style={{ ...tw('flex'), gap }}>
      {[0, 1, 2, 3, 4].map((i) => (
        <div key={i} style={tw(`flex ${delay >= 0 ? `ease-spring enter-zoom-in/${delay + i * 90}/450` : ''}`)}>
          <Star size={size} fill={i < n ? c[hl] : c.muted} />
        </div>
      ))}
    </div>
  );

  // Header with the product stays put while the review cards push through underneath
  const background = ({ tw }) => (
    <div style={tw('flex flex-col w-full h-full bg-background px-16 pt-14')}>
      <div style={tw('flex items-center justify-between')}>
        <div style={tw('flex items-center gap-5')}>
          <div style={{ ...tw('flex rounded-2xl overflow-hidden bg-card border border-border'), width: 96, height: 96 }}>
            <img src={photo} style={{ width: 96, height: 96, objectFit: 'cover' }} />
          </div>
          <div style={tw('flex flex-col')}>
            <span style={{ ...tw('font-bold text-foreground'), fontSize: fs(product.name, 620, 30, 20, 'font-bold') }}>{product.name}</span>
            <span style={{ ...tw('text-muted-foreground mt-1'), fontSize: fs(`${brand} · ${product.price}`, 600, 24, 16, '') }}>{brand} · {product.price}</span>
          </div>
        </div>
        <div style={tw('flex items-center gap-3')}>
          <Star size={34} fill={c[Math.abs(brightness(c.primary) - brightness(c.background)) > 0.25 ? 'primary' : 'foreground']} />
          <span style={tw('text-4xl font-bold text-foreground')}>{rating.toFixed(1)}</span>
        </div>
      </div>
    </div>
  );

  const reviewScenes = items.map((r, i) => ({
    duration: REVIEW_MS,
    transition: i === 0 ? 'fade' : 'push-left',
    render: ({ tw }) => (
      <div style={tw('flex w-full h-full px-16 pt-[200px] pb-24')}>
        <div
          style={{
            ...tw('flex flex-col w-full h-full rounded-[44px] bg-card border border-border p-14'),
            boxShadow: '0 24px 60px rgba(0,0,0,0.08)',
          }}
        >
          <div style={tw('flex items-center justify-between')}>
            <svg width="96" height="72" viewBox="0 0 48 36">
              <path d="M0 36 V20 C0 9 6 2 17 0 L19 5 C12 7 9 11 9 17 H18 V36 Z M28 36 V20 C28 9 34 2 45 0 L47 5 C40 7 37 11 37 17 H46 V36 Z" fill={c[hl]} />
            </svg>
            <span style={tw('text-3xl text-muted-foreground')}>{String(i + 1).padStart(2, '0')} / {String(items.length).padStart(2, '0')}</span>
          </div>
          <div style={tw('flex flex-1 w-full mt-8 items-start')}>
            <span style={fit(`“${r.quote}”`, { lines: 5, max: 84, min: 36, className: 'font-bold tracking-tight leading-tight text-card-foreground', width: 820, height: 380 })}>
              “{r.quote}”
            </span>
          </div>
          <div style={tw('flex items-end justify-between')}>
            <div style={tw('flex flex-col')}>
              <Stars tw={tw} size={40} n={r.stars ?? 5} delay={250} />
              <span style={{ ...tw('font-bold text-card-foreground mt-5'), fontSize: fs(r.name, 700, 30, 20, 'font-bold') }}>{r.name}</span>
              <span style={tw('text-2xl text-muted-foreground mt-1')}>{['Verified buyer', r.location].filter(Boolean).join(' · ')}</span>
            </div>
          </div>
        </div>
      </div>
    ),
  }));

  return scenes(
    [
      ...reviewScenes,
      {
        // Rating summary and CTA
        duration: END_MS,
        transition: 'push-left',
        render: ({ tw, count }) => (
          <div style={tw('flex w-full h-full px-16 pt-[200px] pb-24')}>
            <div style={tw('flex flex-col w-full h-full rounded-[44px] bg-card border border-border items-center justify-center')}>
              <div style={{ ...tw('flex font-bold text-card-foreground tracking-tighter'), fontSize: 220, lineHeight: 1 }}>
                {count(rating, { from: 4.0, decimals: 1, start: 200, duration: 1100, roll: false })}
              </div>
              <div style={tw('flex mt-6')}>
                <Stars tw={tw} size={64} delay={300} gap={10} />
              </div>
              <span style={{ ...tw('text-muted-foreground mt-6 ease-out enter-fade-in-up/700/600'), fontSize: fs(`Average from ${total}`, 820, 30, 18, '') }}>Average from {total}</span>
              <div style={tw(`flex items-center gap-4 mt-12 px-14 py-6 rounded-full bg-${hl} ease-spring enter-zoom-in/900/600`)}>
                <span style={{ ...tw(`font-bold text-${hlFg}`), fontSize: fs(cta, 700, 36, 22, 'font-bold') }}>{cta}</span>
                <svg width="38" height="38" viewBox="0 0 24 24">
                  <path d="M5 12 H18 M13 6 L19 12 L13 18" stroke={c[hlFg]} strokeWidth="2.6" fill="none" strokeLinecap="round" strokeLinejoin="round" />
                </svg>
              </div>
            </div>
          </div>
        ),
      },
    ],
    { background, transition: 'push-left', transitionDuration: T, loop: true }
  );
}
