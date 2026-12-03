export const meta = {
  name: 'tiktok-hook-product',
  description: 'A 9:16 TikTok hook ad in native caption style: a POV hook pops in line by line over a full-bleed product shot that slowly zooms in, hard cuts show three products with numbered captions, the total counts up to an Under $100 reveal on your brand colour, and it ends on a link-in-bio card. Colours come from loopwind.json: background, foreground, primary, primary-foreground and muted-foreground',
  type: 'video',
  size: { width: 1080, height: 1920 },
  // hard cuts, then a 250ms fade into the end card: 1700 + 3 x 950 + 1500 + 1900 - 250 = 7700ms
  video: { fps: 30, duration: 7.7 },
  props: {
    handle: 'string?',
    hook: 'string[]?',
    products: { type: 'list', label: 'Products', optional: true, min: 2, max: 4, item: { caption: 'string', name: 'string', price: { type: 'number' }, image: 'string' } },
    under: 'number?',
    cta: 'string?',
  },
};

const HOOK = 1700;
const CUT = 950;
const REVEAL = 1500;
const END = 1900;
// TikTok UI covers the top ~220px, bottom ~400px and right ~150px
const X = 64;
const SAFE_W = 1080 - X - 150;

const money = (n) => '$' + (Number.isInteger(n) ? n : n.toFixed(2));

function brightness(color) {
  const h = String(color || '').replace('#', '');
  if (!/^[0-9a-f]{3}([0-9a-f]{3})?$/i.test(h)) return 1;
  const f = h.length === 3 ? h.split('').map((x) => x + x).join('') : h;
  const [r, g, b] = [0, 2, 4].map((i) => parseInt(f.slice(i, i + 2), 16) / 255);
  return 0.299 * r + 0.587 * g + 0.114 * b;
}

export default function TiktokHookProduct({
  scenes,
  image,
  fit,
  config,
  handle = '@northwind',
  hook = ['POV: your desk', 'finally looks', 'good'],
  products = [
    { caption: 'the speakers', name: 'Lo-Fi Cube Speakers', price: 49, image: 'speakers.jpg' },
    { caption: 'the mouse', name: 'Bubble Track Mouse', price: 29, image: 'mouse.jpg' },
    { caption: 'the cable', name: 'Crystal Cable Coil', price: 15, image: 'cable-coil.jpg' },
  ],
  under = 100,
  cta = 'Shop the setup',
}) {
  const c = config.colors;
  // Text from props is sized with fit(), so longer languages shrink instead of overflowing
  const fs = (text, width, max, min, className, lines = 1) => fit(text, { width, lines, max, min, className }).fontSize;
  const list = products.slice(0, 4);
  const shots = list.map((p) => image(p.image));
  const total = list.reduce((s, p) => s + p.price, 0);
  // The reveal fills the frame with primary; when primary is too close to background (stock shadcn), use foreground
  const fill = Math.abs(brightness(c.primary) - brightness(c.background)) > 0.25 ? 'primary' : 'foreground';
  const fillFg = fill === 'primary' ? 'primary-foreground' : 'background';

  // Full-bleed photo: the 4:5 shot sits in the middle of the 9:16 frame and its own top and bottom edge rows are
  // stretched to fill the bands above and below, so the plain studio backdrop continues without a seam
  const BAND = 285;
  const STRETCH = 13500; // the band shows ~2% of the photo's height, stretched
  // Slow push-in over each shot: the whole composite (photo and its stretched bands) scales, so no seam shows
  const Photo = ({ tw, src, progress = 0, zoom = 0.08, from = 1 }) => (
    <div style={tw('flex absolute inset-0 overflow-hidden')}>
      <div style={{ ...tw('flex absolute inset-0'), transform: `scale(${from + zoom * progress})`, transformOrigin: '540px 960px' }}>
      <div style={{ ...tw('flex absolute overflow-hidden'), left: 0, top: 0, width: 1080, height: BAND }}>
        <img src={src} style={{ position: 'absolute', left: 0, top: 0, width: 1080, height: STRETCH, objectFit: 'fill' }} />
      </div>
      <div style={{ ...tw('flex absolute overflow-hidden'), left: 0, top: BAND + 1350 - 2, width: 1080, height: BAND + 2 }}>
        <img src={src} style={{ position: 'absolute', left: 0, top: BAND + 2 - STRETCH, width: 1080, height: STRETCH, objectFit: 'fill' }} />
      </div>
      <div style={{ ...tw('flex absolute'), left: 0, top: BAND, width: 1080, height: 1350 }}>
        <img src={src} style={{ width: 1080, height: 1350, objectFit: 'cover' }} />
      </div>
      </div>
    </div>
  );

  // TikTok-style caption: each line in its own tight box
  const Caption = ({ tw, lines, top, start = 0, step = 160, align = 'center' }) => (
    <div style={{ ...tw(`flex flex-col absolute ${align === 'center' ? 'items-center' : 'items-start'}`), left: X, top, width: align === 'center' ? 1080 - 2 * X : SAFE_W, gap: 6 }}>
      {lines.map((l, i) => (
        <div key={i} style={tw(`flex px-6 py-2 rounded-xl bg-background ease-spring enter-zoom-in/${start + i * step}/450`)}>
          <span style={{ ...tw('font-bold tracking-tight text-foreground'), fontSize: Math.min(...lines.map((x) => fs(x, (align === 'center' ? 1080 - 2 * X : SAFE_W) - 48, 76, 40, 'font-bold tracking-tight'))), lineHeight: 1.15 }}>{l}</span>
        </div>
      ))}
    </div>
  );

  return scenes(
    [
      {
        // 1. Hook: caption lines pop in over the first product
        duration: HOOK,
        transition: 'none',
        render: ({ tw, progress }) => (
          <div style={tw('flex w-full h-full relative')}>
            <Photo tw={tw} src={shots[0]} progress={progress} zoom={0.1} />
            <Caption tw={tw} lines={hook} top={330} start={80} />
          </div>
        ),
      },
      // 2. Hard cuts: one product per beat, numbered caption, name and price
      ...list.map((p, i) => ({
        duration: CUT,
        transition: 'none',
        render: ({ tw, progress }) => (
          <div style={tw('flex w-full h-full relative')}>
            {/* Product 1 is the hook's photo: its zoom carries on from where the hook's ended */}
            <Photo tw={tw} src={shots[i]} progress={progress} from={i === 0 ? 1.1 : 1} zoom={i === 0 ? 0.05 : 0.08} />
            <Caption tw={tw} lines={[`${i + 1}. ${p.caption}`]} top={330} align="start" />
            <div style={{ ...tw('flex items-baseline gap-4 absolute px-6 py-3 rounded-xl bg-foreground ease-out enter-fade-in-up/150/450'), left: X, top: 450 }}>
              <span style={{ ...tw('font-bold text-background'), fontSize: fs(p.name, SAFE_W - 240, 36, 22, 'font-bold') }}>{p.name}</span>
              <span style={tw('text-4xl text-background/70')}>{money(p.price)}</span>
            </div>
          </div>
        ),
      })),
      {
        // 3. Reveal: the total counts up on the brand colour, then "under $100"
        duration: REVEAL,
        transition: 'none',
        render: ({ tw, count }) => (
          <div style={tw(`flex flex-col w-full h-full bg-${fill} relative`)}>
            <div style={{ ...tw('flex flex-col absolute'), left: X, top: 520, width: SAFE_W }}>
              <span style={tw(`text-6xl font-bold text-${fillFg}/70 ease-out enter-fade-in/0/400`)}>all {list.length} for</span>
              <div style={{ ...tw(`flex font-bold tracking-tighter text-${fillFg}`), fontSize: 300, lineHeight: 1 }}>
                {count(total, { from: 0, prefix: '$', start: 100, duration: 800 })}
              </div>
              <span style={{ ...tw(`font-bold tracking-tight text-${fillFg} ease-spring enter-zoom-in/850/500`), fontSize: fs(`under ${money(under)}`, SAFE_W, 110, 56, 'font-bold tracking-tight'), lineHeight: 1 }}>under {money(under)}</span>
            </div>
          </div>
        ),
      },
      {
        // 4. Link in bio
        duration: END,
        transition: 'fade',
        transitionDuration: 250,
        render: ({ tw }) => (
          <div style={tw('flex w-full h-full relative bg-background')}>
            <div style={{ ...tw('flex absolute gap-4'), left: X, top: 420 }}>
              {list.map((_, i) => (
                <div key={i} style={{ ...tw(`flex rounded-3xl overflow-hidden ease-out enter-fade-in-up/${i * 70}/600`), width: 280, height: 350 }}>
                  <img src={shots[i]} style={{ width: 280, height: 350, objectFit: 'cover' }} />
                </div>
              ))}
            </div>
            <div style={{ ...tw('flex flex-col absolute'), left: X, top: 880, width: SAFE_W }}>
              <span style={{ ...tw('font-bold tracking-tighter text-foreground ease-out enter-fade-in-up/250/700'), fontSize: 120, lineHeight: 1 }}>Link in bio</span>
              <span style={{ ...tw('font-bold text-muted-foreground mt-6 ease-out enter-fade-in/400/600'), fontSize: fs(handle, 1000, 48, 24, 'font-bold') }}>{handle}</span>
            </div>
            <div style={{ ...tw(`flex items-center gap-4 absolute px-14 py-7 rounded-full bg-${fill} ease-spring enter-zoom-in/600/700`), left: X, top: 1240 }}>
              <span style={{ ...tw(`font-bold text-${fillFg}`), fontSize: fs(cta, 760, 48, 24, 'font-bold') }}>{cta}</span>
              <svg width="44" height="44" viewBox="0 0 24 24">
                <path d="M5 12 H18 M13 6 L19 12 L13 18" stroke={c[fillFg]} strokeWidth="2.6" fill="none" strokeLinecap="round" strokeLinejoin="round" />
              </svg>
            </div>
          </div>
        ),
      },
    ],
    { background: 'bg-background', transitionDuration: 0, loop: true }
  );
}
