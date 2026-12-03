export const meta = {
  name: 'black-friday-feed',
  description: 'A square Black Friday feed ad in your brand colours: the wordmark rises in over an inverted brand background, four products drop in with struck prices and discount badges, then a promo code and a Shop the sale button close it. Every colour comes from loopwind.json (foreground, background, primary, card, muted)',
  type: 'video',
  size: { width: 1080, height: 1080 },
  // 2200 + 3200 + 3000 - 2 x 500 (transition overlaps) = 7400ms
  video: { fps: 30, duration: 7.4 },
  props: {
    brand: 'string?',
    headline: 'string?',
    offer: 'string?',
    products: { type: 'list', label: 'Products', optional: true, min: 2, max: 4, item: { name: 'string', price: { type: 'number' }, oldPrice: { type: 'number' }, image: 'string' } },
    code: 'string?',
    cta: 'string?',
    ends: 'string?',
  },
};

const money = (n) => '$' + (Number.isInteger(n) ? n : n.toFixed(2));

// Perceived brightness 0-1 of a hex colour (non-hex colours count as light)
function brightness(color) {
  const h = String(color || '').replace('#', '');
  if (!/^[0-9a-f]{3}([0-9a-f]{3})?$/i.test(h)) return 1;
  const f = h.length === 3 ? h.split('').map((x) => x + x).join('') : h;
  const [r, g, b] = [0, 2, 4].map((i) => parseInt(f.slice(i, i + 2), 16) / 255);
  return 0.299 * r + 0.587 * g + 0.114 * b;
}

export default function BlackFridayFeed({
  scenes,
  image,
  fit,
  config,
  brand = 'Northwind',
  headline = 'Black Friday',
  offer = 'Up to 50% off everything',
  products = [
    { name: 'Aura Headphones', price: 149, oldPrice: 249, image: 'headphones.jpg' },
    { name: 'Court Sneaker', price: 89, oldPrice: 139, image: 'sneaker.jpg' },
    { name: 'Field Watch', price: 179, oldPrice: 299, image: 'watch.jpg' },
    { name: 'Coast Shades', price: 59, oldPrice: 99, image: 'sunglasses.jpg' },
  ],
  code = 'FRIDAY50',
  cta = 'Shop the sale',
  ends = 'Ends Monday at midnight',
}) {
  const shots = products.map((p) => image(p.image));
  const words = headline.toUpperCase().split(' ');
  const c = config.colors;
  // Black Friday is dark: use whichever of the brand's background and foreground is darker as the canvas
  const darkBg = brightness(c.background) < brightness(c.foreground);
  const bg = darkBg ? 'background' : 'foreground';
  const ink = darkBg ? 'foreground' : 'background';
  // Highlight with primary when it stands out on the canvas (in stock shadcn it's near-black), else with the ink colour
  const hl = Math.abs(brightness(c.primary) - brightness(c[bg])) > 0.25 ? 'primary' : ink;
  const hlFg = hl === 'primary' ? 'primary-foreground' : bg;
  // Text from props is sized with fit(), so longer languages shrink instead of overflowing
  const size = (text, width, max, min, className, lines = 1) => fit(text, { width, lines, max, min, className }).fontSize;
  const heroSize = Math.min(...words.map((w) => size(w, 952, 210, 80, 'font-bold tracking-tighter')));
  const headerSize = size(words.join(' '), 560, 84, 36, 'font-bold tracking-tighter');
  const endSize = size(words.join(' '), 952, 120, 48, 'font-bold tracking-tighter');

  const Brand = ({ tw, className = '' }) => (
    <div style={tw(`flex items-center gap-3 ${className}`)}>
      <div style={tw(`flex w-9 h-9 rounded-full bg-${hl} items-center justify-center`)}>
        <div style={tw(`flex w-3 h-3 rounded-full bg-${hlFg}`)} />
      </div>
      <span style={{ ...tw(`font-bold tracking-tight text-${ink}`), fontSize: size(brand, 600, 30, 18, 'font-bold tracking-tight') }}>{brand}</span>
    </div>
  );

  return scenes(
    [
      {
        // 1. The wordmark rises in, the offer strip slides under it
        duration: 2200,
        render: ({ tw, split }) => (
          <div style={tw('flex flex-col w-full h-full items-center justify-center relative')}>
            <div style={tw('flex absolute top-16 ease-out enter-fade-in/0/600')}>
              <Brand tw={tw} />
            </div>
            {words.map((w, i) => (
              <div key={i} style={tw(`flex morph-[word${i}]`)}>
                <div style={{ ...tw(`flex font-bold text-${ink} tracking-tighter`), fontSize: heroSize, lineHeight: 0.9 }}>
                  {split(w, { by: 'chars', preset: 'rise', start: 100 + i * 220, stagger: 45, align: 'center' })}
                </div>
              </div>
            ))}
            <div style={tw(`flex mt-10 px-8 py-4 rounded-full bg-${hl} ease-spring enter-zoom-in/900/600`)}>
              <span style={{ ...tw(`font-bold text-${hlFg}`), fontSize: size(offer, 880, 36, 20, 'font-bold') }}>{offer}</span>
            </div>
          </div>
        ),
      },
      {
        // 2. The wordmark shrinks into a header and the products drop in with their deals
        duration: 3200,
        render: ({ tw }) => (
          <div style={tw('flex flex-col w-full h-full px-16 pt-14')}>
            <div style={tw('flex items-end justify-between')}>
              <div style={tw('flex gap-4')}>
                {words.map((w, i) => (
                  <span key={i} style={{ ...tw(`flex font-bold text-${ink} tracking-tighter morph-[word${i}]`), fontSize: headerSize, lineHeight: 1 }}>{w}</span>
                ))}
              </div>
              <span style={{ ...tw(`font-bold text-${hl} mb-2 ease-out enter-fade-in/400/500`), fontSize: size(offer, 360, 24, 16, 'font-bold', 2), textAlign: 'right', maxWidth: 360 }}>{offer}</span>
            </div>
            <div style={tw('flex flex-wrap mt-10 gap-6')}>
              {products.slice(0, 4).map((p, i) => {
                const pct = Math.round((1 - p.price / p.oldPrice) * 100);
                return (
                  <div
                    key={i}
                    style={{ ...tw(`flex flex-col rounded-3xl bg-card overflow-hidden ease-out enter-fade-in-up/${200 + i * 120}/800`), width: 461, height: 410 }}
                  >
                    <div style={tw('flex w-full relative')}>
                      <img src={shots[i]} style={{ width: 461, height: 284, objectFit: 'cover' }} />
                      <div style={tw(`flex absolute top-4 left-4 px-4 py-2 rounded-full bg-primary ease-spring enter-zoom-in/${700 + i * 120}/600`)}>
                        <span style={tw('text-2xl font-bold text-primary-foreground')}>-{pct}%</span>
                      </div>
                    </div>
                    <div style={tw('flex flex-col px-6 pt-4')}>
                      <span style={{ ...tw('font-bold text-card-foreground'), fontSize: size(p.name, 410, 24, 18, 'font-bold', 2), lineHeight: 1.15 }}>{p.name}</span>
                      <div style={tw('flex items-end gap-3 mt-1')}>
                        <span style={tw('text-4xl font-bold text-primary')}>{money(p.price)}</span>
                        <span style={{ ...tw('text-2xl text-muted-foreground mb-1'), textDecoration: 'line-through' }}>{money(p.oldPrice)}</span>
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        ),
      },
      {
        // 3. Promo code, CTA and the deadline
        duration: 3000,
        render: ({ tw }) => (
          <div style={tw('flex flex-col w-full h-full items-center justify-center relative')}>
            <div style={tw('flex absolute top-16')}>
              <Brand tw={tw} />
            </div>
            <div style={tw('flex gap-5')}>
              {words.map((w, i) => (
                <span key={i} style={{ ...tw(`flex font-bold text-${ink} tracking-tighter morph-[word${i}]`), fontSize: endSize, lineHeight: 1 }}>{w}</span>
              ))}
            </div>
            <span style={tw(`text-4xl text-${ink}/70 mt-6 ease-out enter-fade-in-up/200/700`)}>Use code at checkout</span>
            <div
              style={{
                ...tw('flex mt-6 px-12 py-6 rounded-3xl ease-spring enter-zoom-in/350/700'),
                border: `4px dashed ${c[hl]}`,
              }}
            >
              <span style={{ ...tw(`font-bold text-${hl} tracking-widest`), fontSize: size(code, 760, 88, 36, 'font-bold tracking-widest') }}>{code}</span>
            </div>
            <div style={tw(`flex items-center gap-4 mt-12 px-12 py-6 rounded-full bg-${ink} ease-out enter-fade-in-up/700/700`)}>
              <span style={{ ...tw(`font-bold text-${bg}`), fontSize: size(cta, 760, 36, 20, 'font-bold') }}>{cta}</span>
              <svg width="36" height="36" viewBox="0 0 24 24">
                <path d="M5 12 H18 M13 6 L19 12 L13 18" stroke={c[bg]} strokeWidth="2.6" fill="none" strokeLinecap="round" strokeLinejoin="round" />
              </svg>
            </div>
            <span style={{ ...tw(`absolute bottom-16 text-${ink}/60 ease-out enter-fade-in/1000/600`), fontSize: size(ends, 950, 24, 16, '') }}>{ends}</span>
          </div>
        ),
      },
    ],
    { background: `bg-${bg}`, transition: 'fade', transitionDuration: 500, loop: true }
  );
}
