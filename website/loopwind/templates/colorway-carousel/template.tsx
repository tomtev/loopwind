export const meta = {
  name: 'colorway-carousel',
  description: 'A 9:16 TikTok and Reels colourway carousel: one product cycles through its colour variants while the name stays put, the colour name rises in letter by letter and a marker slides along the swatch dots, then every colourway lines up with the price and a Pick yours button. Swatch dots use each variant\'s own colour; everything else comes from loopwind.json: background, foreground, primary, primary-foreground, muted-foreground and card',
  type: 'video',
  size: { width: 1080, height: 1920 },
  // 4 x 1150 + 2300 - 4 x 250 (fade transitions) = 5900ms
  video: { fps: 30, duration: 5.9 },
  props: {
    brand: 'string?',
    name: 'string?',
    price: 'number?',
    variants: { type: 'list', label: 'Colourways', optional: true, min: 2, max: 5, item: { color: 'string', swatch: { type: 'color' }, image: 'string' } },
    headline: 'string?',
    cta: 'string?',
  },
};

const STEP = 1150;
const END = 2300;
const T = 250;
// TikTok UI covers the top ~220px, bottom ~400px and right ~150px
const X = 64;
const SAFE_W = 1080 - X - 150;
const PHOTO = { x: X, y: 400, size: 1080 - 2 * X };
const DOT = 56;
const DOT_GAP = 36;

const money = (n) => '$' + (Number.isInteger(n) ? n : n.toFixed(2));

function brightness(color) {
  const h = String(color || '').replace('#', '');
  if (!/^[0-9a-f]{3}([0-9a-f]{3})?$/i.test(h)) return 1;
  const f = h.length === 3 ? h.split('').map((x) => x + x).join('') : h;
  const [r, g, b] = [0, 2, 4].map((i) => parseInt(f.slice(i, i + 2), 16) / 255);
  return 0.299 * r + 0.587 * g + 0.114 * b;
}

export default function ColorwayCarousel({
  scenes,
  image,
  fit,
  config,
  brand = 'Northwind',
  name = 'Creamwave Low-Profile',
  price = 119,
  variants = [
    { color: 'Cream', swatch: '#ece3cf', image: 'mint.jpg' },
    { color: 'Lavender', swatch: '#b8a6e2', image: 'lavender.jpg' },
    { color: 'Peach', swatch: '#f2a47e', image: 'peach.jpg' },
    { color: 'Sage', swatch: '#9ecdae', image: 'sage.jpg' },
  ],
  headline = 'Pick yours',
  cta = 'Shop the colours',
}) {
  const c = config.colors;
  // Text from props is sized with fit(), so longer languages shrink instead of overflowing
  const fs = (text, width, max, min, className, lines = 1) => fit(text, { width, lines, max, min, className }).fontSize;
  const list = variants.slice(0, 5);
  const shots = list.map((v) => image(v.image));
  const hl = Math.abs(brightness(c.primary) - brightness(c.background)) > 0.25 ? 'primary' : 'foreground';
  const hlFg = hl === 'primary' ? 'primary-foreground' : 'background';

  const Name = ({ tw }) => (
    <div style={{ ...tw('flex flex-col absolute morph-[name]'), left: X, top: 250, width: SAFE_W }}>
      <span style={{ ...tw('font-bold text-muted-foreground'), fontSize: fs(brand, 950, 36, 20, 'font-bold') }}>{brand}</span>
      <div style={{ ...tw('flex mt-1'), width: SAFE_W, height: 84 }}>
        <span style={fit(name, { lines: 1, max: 76, min: 44, className: 'font-bold tracking-tight text-foreground leading-none' })}>{name}</span>
      </div>
    </div>
  );

  // Swatch dots with a bar under the current one; the bar morphs from dot to dot between scenes
  const Swatches = ({ tw, active }) => (
    <div style={{ ...tw('flex absolute'), left: X, top: 1500, gap: DOT_GAP }}>
      {list.map((v, i) => (
        <div key={i} style={tw('flex flex-col items-center')}>
          <div style={{ display: 'flex', width: DOT, height: DOT, borderRadius: DOT, backgroundColor: v.swatch, boxShadow: '0 4px 14px rgba(0,0,0,0.14)' }} />
          <div style={{ ...tw(`flex mt-3 h-2 rounded-full ${i === active ? `bg-${hl} morph-[bar]` : ''}`), width: DOT - 12 }} />
        </div>
      ))}
    </div>
  );

  const Variant = (v, i) => ({
    duration: STEP,
    render: ({ tw, split }) => (
      <div style={tw('flex w-full h-full relative')}>
        <Name tw={tw} />
        <div style={{ ...tw('flex absolute rounded-[48px] overflow-hidden bg-card morph-[photo]'), left: PHOTO.x, top: PHOTO.y, width: PHOTO.size, height: PHOTO.size }}>
          <img src={shots[i]} style={{ width: PHOTO.size, height: PHOTO.size, objectFit: 'cover' }} />
        </div>
        <div style={{ ...tw('flex absolute'), left: X, top: PHOTO.y + PHOTO.size + 36 }}>
          <div style={{ ...tw('flex font-bold tracking-tight text-foreground'), fontSize: fs(v.color, SAFE_W, 96, 44, 'font-bold tracking-tight'), lineHeight: 1 }}>
            {split(v.color, { by: 'chars', preset: 'rise', stagger: 35, start: 60 })}
          </div>
        </div>
        <Swatches tw={tw} active={i} />
      </div>
    ),
  });

  const n = list.length;
  const gap = 20;
  const thumb = Math.floor((1080 - 2 * X - gap * (n - 1)) / n);

  return scenes(
    [
      ...list.map(Variant),
      {
        // Every colourway side by side with the price and CTA
        duration: END,
        transition: 'fade',
        render: ({ tw }) => (
          <div style={tw('flex w-full h-full relative')}>
            <Name tw={tw} />
            <div style={{ ...tw('flex absolute ease-out enter-fade-in-up/0/700'), left: X, top: 470 }}>
              <span style={{ ...tw('font-bold tracking-tighter text-foreground'), fontSize: fs(headline, SAFE_W, 150, 60, 'font-bold tracking-tighter'), lineHeight: 1 }}>{headline}</span>
            </div>
            <div style={{ ...tw('flex absolute'), left: X, top: 700, gap }}>
              {list.map((v, i) => (
                <div key={i} style={{ ...tw(`flex flex-col ease-out enter-fade-in-up/${150 + i * 70}/700`), width: thumb }}>
                  <div style={{ ...tw(`flex rounded-3xl overflow-hidden bg-card ${i === 0 ? 'morph-[photo]' : ''}`), width: thumb, height: thumb * 1.25 }}>
                    <img src={shots[i]} style={{ width: thumb, height: thumb * 1.25, objectFit: 'cover' }} />
                  </div>
                  <div style={tw('flex items-center gap-3 mt-4')}>
                    <div style={{ display: 'flex', width: 24, height: 24, borderRadius: 12, backgroundColor: v.swatch }} />
                    <span style={{ ...tw('font-bold text-foreground'), fontSize: fs(v.color, thumb - 36, 30, 16, 'font-bold') }}>{v.color}</span>
                  </div>
                </div>
              ))}
            </div>
            <div style={{ ...tw('flex flex-col absolute'), left: X, top: 700 + thumb * 1.25 + 110 }}>
              <span style={tw('text-7xl font-bold text-foreground ease-out enter-fade-in-up/450/700')}>{money(price)}</span>
              <span style={tw('text-3xl text-muted-foreground mt-2 ease-out enter-fade-in/550/600')}>{n} colourways · Free shipping</span>
            </div>
            <div style={{ ...tw(`flex items-center gap-4 absolute px-14 py-7 rounded-full bg-${hl} ease-spring enter-zoom-in/700/700`), left: X, top: 1390 }}>
              <span style={{ ...tw(`font-bold text-${hlFg}`), fontSize: fs(cta, 760, 48, 24, 'font-bold') }}>{cta}</span>
              <svg width="44" height="44" viewBox="0 0 24 24">
                <path d="M5 12 H18 M13 6 L19 12 L13 18" stroke={c[hlFg]} strokeWidth="2.6" fill="none" strokeLinecap="round" strokeLinejoin="round" />
              </svg>
            </div>
          </div>
        ),
      },
    ],
    { background: 'bg-background', transition: 'fade', transitionDuration: T, loop: true }
  );
}
