export const meta = {
  name: 'tiktok-product-carousel',
  description: 'A 9:16 TikTok and Reels product carousel: products push through one after another in a big photo card with a story-style segment bar on top, a large name and price caption under each, then the whole line-up gathers into a grid with Shop all. Colours come from loopwind.json: background, foreground, primary, primary-foreground, muted-foreground and card',
  type: 'video',
  size: { width: 1080, height: 1920 },
  // 5 x 1300 + 2200 - 5 x 300 (push transitions) = 7200ms
  video: { fps: 30, duration: 7.2 },
  props: {
    brand: 'string?',
    products: { type: 'list', label: 'Products', optional: true, min: 2, max: 6, item: { name: 'string', price: { type: 'number' }, note: 'string', image: 'string' } },
    headline: 'string?',
    cta: 'string?',
  },
};

const SLIDE = 1300;
const END = 2200;
const T = 300;
// TikTok UI covers the top ~220px, bottom ~400px and right ~150px: content stays inside
const X = 64;
const SAFE_W = 1080 - X - 150;
const CARD = { x: X, y: 300, w: 1080 - 2 * X, h: 1000 };

const money = (n) => '$' + (Number.isInteger(n) ? n : n.toFixed(2));

// Perceived brightness 0-1 of a hex colour (non-hex colours count as light)
function brightness(color) {
  const h = String(color || '').replace('#', '');
  if (!/^[0-9a-f]{3}([0-9a-f]{3})?$/i.test(h)) return 1;
  const f = h.length === 3 ? h.split('').map((x) => x + x).join('') : h;
  const [r, g, b] = [0, 2, 4].map((i) => parseInt(f.slice(i, i + 2), 16) / 255);
  return 0.299 * r + 0.587 * g + 0.114 * b;
}

export default function TiktokProductCarousel({
  scenes,
  image,
  fit,
  config,
  brand = 'Northwind',
  products = [
    { name: 'Taffy Keyboard', price: 129, note: 'Hot-swap, three colourways', image: 'keyboard.jpg' },
    { name: 'Lo-Fi Cube Speakers', price: 89, note: 'Warm sound, tiny footprint', image: 'speakers.jpg' },
    { name: 'Bubble Track Mouse', price: 49, note: 'Silent clicks, all-day grip', image: 'mouse.jpg' },
    { name: 'Jelly Webcam Bar', price: 69, note: '4K with a privacy shutter', image: 'webcam.jpg' },
    { name: 'Daisy Dock', price: 99, note: 'Nine ports, one cable', image: 'dock.jpg' },
  ],
  headline = 'The desk drop',
  cta = 'Shop all',
}) {
  const c = config.colors;
  // Text from props is sized with fit(), so longer languages shrink instead of overflowing
  const fs = (text, width, max, min, className, lines = 1) => fit(text, { width, lines, max, min, className }).fontSize;
  const list = products.slice(0, 6);
  const shots = list.map((p) => image(p.image));
  const n = list.length;
  // Primary marks the progress and prices when it stands out on the background (stock shadcn primary is near-black)
  const hl = Math.abs(brightness(c.primary) - brightness(c.background)) > 0.25 ? 'primary' : 'foreground';
  const hlFg = hl === 'primary' ? 'primary-foreground' : 'background';

  // Story-style segments in the shared background so they stay put while slides push: each fills while its
  // product is on screen (slide i starts at i x (SLIDE - T)), and the bar fades away for the end card
  const total = n * (SLIDE - T) + END;
  const Segments = ({ tw, progress }) => {
    const ms = progress * total;
    const fade = Math.max(0, Math.min(1, (n * (SLIDE - T) + T - ms) / T));
    return (
      <div style={{ ...tw('flex w-full h-full bg-background relative') }}>
        <div style={{ ...tw('flex absolute gap-2'), left: X, top: 240, width: 1080 - 2 * X, opacity: fade }}>
          {list.map((_, i) => (
            <div key={i} style={tw('flex flex-1 h-2 rounded-full bg-foreground/15 overflow-hidden')}>
              <div style={{ ...tw(`flex h-2 bg-${hl}`), width: `${Math.max(0, Math.min(1, (ms - i * (SLIDE - T)) / (SLIDE - T))) * 100}%` }} />
            </div>
          ))}
        </div>
      </div>
    );
  };

  const Slide = (p, i) => ({
    duration: SLIDE,
    transition: i === 0 ? 'fade' : 'push-left',
    render: ({ tw }) => (
      <div style={tw('flex w-full h-full relative')}>
        <div style={{ ...tw('flex absolute rounded-[48px] overflow-hidden bg-card'), left: CARD.x, top: CARD.y, width: CARD.w, height: CARD.h }}>
          <img src={shots[i]} style={{ width: CARD.w, height: CARD.h, objectFit: 'cover' }} />
        </div>
        <div style={{ ...tw('flex flex-col absolute'), left: X, top: CARD.y + CARD.h + 48, width: SAFE_W }}>
          <span style={tw('text-3xl font-bold text-muted-foreground ease-out enter-fade-in/120/400')}>
            {String(i + 1).padStart(2, '0')} / {String(n).padStart(2, '0')}
          </span>
          <div style={{ ...tw('flex mt-2 ease-out enter-fade-in-up/80/600'), width: SAFE_W, height: 100 }}>
            <span style={fit(p.name, { lines: 1, max: 92, min: 52, className: 'font-bold tracking-tight text-foreground leading-none' })}>{p.name}</span>
          </div>
          <div style={tw('flex items-baseline gap-5 mt-2 ease-out enter-fade-in-up/180/600')}>
            <span style={tw(`text-6xl font-bold text-${hl}`)}>{money(p.price)}</span>
            <span style={{ ...tw('text-muted-foreground'), fontSize: fs(p.note, SAFE_W - 260, 30, 18, '') }}>{p.note}</span>
          </div>
        </div>
      </div>
    ),
  });

  const cols = n <= 4 ? 2 : 3;
  const gap = 20;
  const tile = Math.floor((1080 - 2 * X - gap * (cols - 1)) / cols);

  return scenes(
    [
      ...list.map(Slide),
      {
        // Everything gathers into a grid with the CTA
        duration: END,
        transition: 'push-left',
        render: ({ tw }) => (
          <div style={tw('flex w-full h-full relative')}>
            <div style={{ ...tw('flex flex-col absolute'), left: X, top: 250, width: SAFE_W }}>
              <span style={{ ...tw('font-bold text-foreground tracking-tight ease-out enter-fade-in/0/500'), fontSize: fs(brand, 950, 36, 20, 'font-bold tracking-tight') }}>{brand}</span>
              <div style={{ ...tw('flex mt-3 ease-out enter-fade-in-up/60/700'), width: SAFE_W, height: 120 }}>
                <span style={fit(headline, { lines: 1, max: 112, min: 60, className: 'font-bold tracking-tighter text-foreground leading-none' })}>{headline}</span>
              </div>
            </div>
            <div style={{ ...tw('flex flex-wrap justify-center absolute'), left: X, top: 450, width: 1080 - 2 * X, gap }}>
              {list.map((p, i) => (
                <div key={i} style={{ ...tw(`flex flex-col ease-out enter-fade-in-up/${120 + i * 60}/700`), width: tile }}>
                  <div style={{ ...tw('flex rounded-3xl overflow-hidden bg-card'), width: tile, height: tile }}>
                    <img src={shots[i]} style={{ width: tile, height: tile, objectFit: 'cover' }} />
                  </div>
                  <div style={{ ...tw('flex flex-col mt-3'), width: tile }}>
                    <span style={fit(p.name, { width: tile, lines: 1, max: 28, min: 18, className: 'font-bold text-foreground' })}>{p.name}</span>
                    <span style={tw('text-2xl text-muted-foreground mt-1')}>{money(p.price)}</span>
                  </div>
                </div>
              ))}
            </div>
            <div style={{ ...tw(`flex items-center gap-4 absolute px-14 py-7 rounded-full bg-${hl} ease-spring enter-zoom-in/500/700`), left: X, top: 1390 }}>
              <span style={{ ...tw(`font-bold text-${hlFg}`), fontSize: fs(cta, 760, 48, 24, 'font-bold') }}>{cta}</span>
              <svg width="44" height="44" viewBox="0 0 24 24">
                <path d="M5 12 H18 M13 6 L19 12 L13 18" stroke={c[hlFg]} strokeWidth="2.6" fill="none" strokeLinecap="round" strokeLinejoin="round" />
              </svg>
            </div>
          </div>
        ),
      },
    ],
    { background: ({ tw, progress }) => <Segments tw={tw} progress={progress} />, transition: 'push-left', transitionDuration: T, loop: true }
  );
}
