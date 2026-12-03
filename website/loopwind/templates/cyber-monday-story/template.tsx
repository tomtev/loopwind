export const meta = {
  name: 'cyber-monday-story',
  description: 'A 9:16 Cyber Monday story ad in your brand colours: CYBER MONDAY rises in as the discount counts up, three deal cards slide in, then a ticking hh:mm:ss countdown and a Shop now button close it. Colours come from loopwind.json: the darker of background/foreground is the canvas, primary is the highlight (ink colour when primary lacks contrast), card and muted-foreground for the deals',
  type: 'video',
  size: { width: 1080, height: 1920 },
  // 2400 + 3000 + 2800 - 2 x 500 (transition overlaps) = 7200ms
  video: { fps: 30, duration: 7.2 },
  props: {
    brand: 'string?',
    headline: 'string?',
    percent: 'number?',
    subline: 'string?',
    products: { type: 'list', label: 'Products', optional: true, min: 1, max: 3, item: { name: 'string', price: { type: 'number' }, oldPrice: { type: 'number' }, image: 'string' } },
    endsInHours: 'number?',
    cta: 'string?',
    url: 'string?',
  },
};

const money = (n) => '$' + (Number.isInteger(n) ? n : n.toFixed(2));
const pad = (n) => String(n).padStart(2, '0');

// Perceived brightness 0-1 of a hex colour (non-hex colours count as light)
function brightness(color) {
  const h = String(color || '').replace('#', '');
  if (!/^[0-9a-f]{3}([0-9a-f]{3})?$/i.test(h)) return 1;
  const f = h.length === 3 ? h.split('').map((x) => x + x).join('') : h;
  const [r, g, b] = [0, 2, 4].map((i) => parseInt(f.slice(i, i + 2), 16) / 255);
  return 0.299 * r + 0.587 * g + 0.114 * b;
}

export default function CyberMondayStory({
  scenes,
  image,
  fit,
  config,
  brand = 'Northwind',
  headline = 'Cyber Monday',
  percent = 60,
  subline = 'off sitewide. One day only.',
  products = [
    { name: 'Taffy Keyboard', price: 89, oldPrice: 179, image: 'keyboard.jpg' },
    { name: 'Lo-Fi Cube Speakers', price: 79, oldPrice: 199, image: 'speakers.jpg' },
    { name: 'Pastel Boom Mic', price: 59, oldPrice: 129, image: 'mic.jpg' },
  ],
  endsInHours = 12,
  cta = 'Shop now',
  url = 'northwind.com',
}) {
  const shots = products.map((p) => image(p.image));
  const c = config.colors;
  // Cyber Monday is dark: the darker of background/foreground is the canvas
  const darkBg = brightness(c.background) < brightness(c.foreground);
  const bg = darkBg ? 'background' : 'foreground';
  const ink = darkBg ? 'foreground' : 'background';
  // Highlight with primary when it stands out on the canvas (in stock shadcn it's near-black), else the ink colour
  const hl = Math.abs(brightness(c.primary) - brightness(c[bg])) > 0.25 ? 'primary' : ink;
  const hlFg = hl === 'primary' ? 'primary-foreground' : bg;
  const words = headline.toUpperCase().split(' ');
  // Text from props is sized with fit(), so longer languages shrink instead of overflowing
  const size = (text, width, max, min, className, lines = 1) => fit(text, { width, lines, max, min, className }).fontSize;
  const heroSize = Math.min(...words.map((w) => size(w, 900, 190, 72, 'font-bold tracking-tighter')));
  const headerSize = size(words.join(' '), 900, 96, 40, 'font-bold tracking-tighter');
  const endSize = size(words.join(' '), 900, 110, 44, 'font-bold tracking-tighter');

  const Brand = ({ tw }) => (
    <div style={tw('flex items-center gap-3 morph-[brand]')}>
      <div style={tw(`flex w-10 h-10 rounded-xl bg-${hl} items-center justify-center`)}>
        <svg width="22" height="22" viewBox="0 0 24 24">
          <path d="M13 2 L4 14 H11 L10 22 L20 9 H13 Z" fill={c[hlFg]} />
        </svg>
      </div>
      <span style={{ ...tw(`font-bold tracking-tight text-${ink}`), fontSize: size(brand, 700, 36, 20, 'font-bold tracking-tight') }}>{brand}</span>
    </div>
  );

  // Thin scan lines behind everything for a "cyber" feel, drawn in the ink colour at low opacity
  const Grid = ({ tw }) => (
    <div style={tw('flex flex-col absolute inset-0')}>
      {Array.from({ length: 24 }).map((_, i) => (
        <div key={i} style={{ ...tw(`flex w-full bg-${ink}/5`), height: 2, marginTop: i === 0 ? 0 : 78 }} />
      ))}
    </div>
  );

  return scenes(
    [
      {
        // 1. CYBER MONDAY rises in and the discount counts up
        duration: 2400,
        render: ({ tw, split, count }) => (
          <div style={tw('flex flex-col w-full h-full items-center relative')}>
            <Grid tw={tw} />
            <div style={{ ...tw('flex absolute ease-out enter-fade-in-down/0/700'), top: 260 }}>
              <Brand tw={tw} />
            </div>
            <div style={tw('flex flex-col items-center mt-[620px]')}>
              {words.map((w, i) => (
                <div key={i} style={tw(`flex morph-[word${i}]`)}>
                  <div style={{ ...tw(`flex font-bold tracking-tighter text-${ink}`), fontSize: heroSize, lineHeight: 0.92 }}>
                    {split(w, { by: 'chars', preset: 'rise', start: 80 + i * 200, stagger: 40, align: 'center' })}
                  </div>
                </div>
              ))}
            </div>
            <div style={tw('flex flex-col items-center mt-14 ease-out enter-fade-in-up/600/700')}>
              <div style={tw(`flex items-start font-bold tracking-tighter text-${hl} morph-[pct]`)}>
                <div style={{ ...tw('flex overflow-hidden'), fontSize: 300, lineHeight: 0.9, height: 280 }}>{count(percent, { start: 700, duration: 1300, roll: false })}</div>
                <span style={{ fontSize: 150, lineHeight: 1.1 }}>%</span>
              </div>
              <span style={{ ...tw(`text-${ink}/70 mt-4`), fontSize: size(subline, 900, 48, 24, '', 2), textAlign: 'center', maxWidth: 900 }}>{subline}</span>
            </div>
          </div>
        ),
      },
      {
        // 2. The headline shrinks into a header and the deals slide in from the right
        duration: 3000,
        render: ({ tw }) => (
          <div style={tw('flex flex-col w-full h-full items-center relative')}>
            <Grid tw={tw} />
            <div style={tw('flex items-center gap-5 mt-[260px]')}>
              {words.map((w, i) => (
                <span key={i} style={{ ...tw(`flex font-bold tracking-tighter text-${ink} morph-[word${i}]`), fontSize: headerSize, lineHeight: 1 }}>{w}</span>
              ))}
            </div>
            <div style={tw(`flex items-center mt-6 px-8 py-3 rounded-full bg-${hl} ease-spring enter-zoom-in/250/600`)}>
              <span style={{ ...tw(`font-bold text-${hlFg}`), fontSize: size(`${percent}% off sitewide`, 800, 36, 20, 'font-bold') }}>{percent}% off sitewide</span>
            </div>
            <div style={tw('flex flex-col mt-14 gap-8')}>
              {products.slice(0, 3).map((p, i) => {
                const off = Math.round((1 - p.price / p.oldPrice) * 100);
                return (
                  <div
                    key={i}
                    style={{ ...tw(`flex items-center rounded-[40px] bg-card overflow-hidden ease-out enter-fade-in-left/${250 + i * 140}/800`), width: 920, height: 300 }}
                  >
                    <img src={shots[i]} style={{ width: 300, height: 300, objectFit: 'cover' }} />
                    <div style={tw('flex flex-col flex-1 px-12')}>
                      <div style={tw('flex')}>
                        <div style={tw('flex px-4 py-1 rounded-full bg-primary')}>
                          <span style={tw('text-2xl font-bold text-primary-foreground')}>-{off}%</span>
                        </div>
                      </div>
                      <span style={{ ...fit(p.name, { width: 500, lines: 2, max: 48, min: 28, className: 'font-bold text-card-foreground mt-4 leading-tight' }) }}>{p.name}</span>
                      <div style={tw('flex items-end gap-4 mt-2')}>
                        <span style={tw('text-7xl font-bold tracking-tight text-card-foreground')}>{money(p.price)}</span>
                        <span style={{ ...tw('text-4xl text-muted-foreground mb-2'), textDecoration: 'line-through' }}>{money(p.oldPrice)}</span>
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
        // 3. A ticking countdown and the CTA
        duration: 2800,
        render: ({ tw, frame }) => {
          const left = Math.max(0, endsInHours * 3600 - 1 - Math.floor(frame / 30));
          const parts = [Math.floor(left / 3600), Math.floor((left % 3600) / 60), left % 60];
          return (
            <div style={tw('flex flex-col w-full h-full items-center relative')}>
              <Grid tw={tw} />
              <div style={tw('flex mt-[260px]')}>
                <Brand tw={tw} />
              </div>
              <div style={tw('flex items-center gap-5 mt-[240px]')}>
                {words.map((w, i) => (
                  <span key={i} style={{ ...tw(`flex font-bold tracking-tighter text-${ink} morph-[word${i}]`), fontSize: endSize, lineHeight: 1 }}>{w}</span>
                ))}
              </div>
              <span style={tw(`text-4xl font-bold text-${ink}/60 mt-16 tracking-widest ease-out enter-fade-in/200/500`)}>ENDS IN</span>
              <div style={tw('flex items-start gap-4 mt-6 ease-out enter-fade-in-up/250/700')}>
                {parts.map((v, i) => (
                  <div key={i} style={tw('flex items-start gap-4')}>
                    <div style={tw('flex flex-col items-center')}>
                      <div style={{ ...tw('flex items-center justify-center rounded-3xl bg-card'), width: 230, height: 230 }}>
                        <span style={{ ...tw('font-bold text-card-foreground tracking-tight'), fontSize: 140, fontVariantNumeric: 'tabular-nums' }}>{pad(v)}</span>
                      </div>
                      <span style={tw(`text-2xl font-bold text-${ink}/50 mt-3 tracking-widest`)}>{['HRS', 'MIN', 'SEC'][i]}</span>
                    </div>
                    {i < 2 ? <span style={{ ...tw(`font-bold text-${ink}/40`), fontSize: 120, lineHeight: 1.6 }}>:</span> : null}
                  </div>
                ))}
              </div>
              <div style={tw(`flex items-center gap-5 mt-28 px-20 py-9 rounded-full bg-${hl} ease-spring enter-zoom-in/600/700`)}>
                <span style={{ ...tw(`font-bold text-${hlFg}`), fontSize: size(cta, 700, 60, 28, 'font-bold') }}>{cta}</span>
                <svg width="52" height="52" viewBox="0 0 24 24">
                  <path d="M5 12 H18 M13 6 L19 12 L13 18" stroke={c[hlFg]} strokeWidth="2.6" fill="none" strokeLinecap="round" strokeLinejoin="round" />
                </svg>
              </div>
              <span style={{ ...tw(`text-${ink}/60 mt-8 ease-out enter-fade-in/900/500`), fontSize: size(url, 900, 30, 18, '') }}>{url}</span>
            </div>
          );
        },
      },
    ],
    { background: `bg-${bg}`, transition: 'fade', transitionDuration: 500, loop: true }
  );
}
