export const meta = {
  name: 'new-arrival-story',
  description: 'A 9:16 new-arrivals story for Reels and TikTok in your brand colours: a big "New in." hook on the brand colour while the first product rises in under an arch, then each new product slides up full height with a slow zoom, its name, price and colours, and the drop ends on all of them side by side with Shop new in. Text stays clear of the story UI. Colours come from loopwind.json: primary, primary-foreground, background, foreground, card, muted-foreground and border (swatches are per-product colours)',
  type: 'video',
  size: { width: 1080, height: 1920 },
  // 1800 + n x (5400 / n + 400) + 2600 - (n + 1) x 400 = 9400ms for any number of products
  video: { fps: 30, duration: 9.4 },
  props: {
    brand: 'string?',
    hook: 'string?',
    label: 'string?',
    tag: 'string?',
    products: {
      type: 'list',
      label: 'Products',
      optional: true,
      min: 1,
      max: 3,
      item: { name: 'string', price: { type: 'number' }, image: 'string', swatches: 'string[]?' },
    },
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

const money = (n) => '$' + (Number.isInteger(n) ? n : n.toFixed(2));
const T = 400;
// Story safe area: clear of the top bar, the right-hand buttons and the caption at the bottom
const X = 72;
const SAFE_W = 1080 - 2 * X;

export default function NewArrivalStory({
  scenes,
  image,
  fit,
  config,
  brand = 'Pastel Desk Co.',
  hook = 'New in.',
  label = 'Three new pieces for your desk',
  tag = 'New',
  products = [
    { name: 'Glow Task Lamp', price: 59, image: 'lamp.jpg', swatches: ['#a9cbb7', '#cdbfe6', '#f1e7d3'] },
    { name: 'Moonbeam Headphones', price: 129, image: 'headphones.jpg', swatches: ['#c9bde8', '#f1e7d3', '#a9cbb7'] },
    { name: 'Handheld Pixel Console', price: 89, image: 'console.jpg', swatches: ['#a9cbb7', '#f4c6a8'] },
  ],
  cta = 'Shop new in',
}) {
  const c = config.colors;
  const items = products.slice(0, 3);
  const shots = items.map((p) => image(p.image));
  const n = items.length;
  const per = Math.round(5400 / n + T);
  // Text from props is sized with fit(), so longer languages shrink instead of overflowing
  const fs = (text, width, max, min, className, lines = 1) => fit(text, { width, lines, max, min, className }).fontSize;
  // The "New" tag and prices sit on the background: primary if it stands out there, else the text colour
  const hl = Math.abs(brightness(c.primary) - brightness(c.background)) > 0.25 ? 'primary' : 'foreground';

  const Brand = ({ tw, onPrimary }) => (
    <div style={tw('flex items-center gap-3 morph-[brand]')}>
      <div style={tw(`flex w-10 h-10 rounded-full items-center justify-center ${onPrimary ? 'bg-primary-foreground' : 'bg-primary'}`)}>
        <div style={tw(`flex w-3 h-3 rounded-full ${onPrimary ? 'bg-primary' : 'bg-primary-foreground'}`)} />
      </div>
      <span style={{ ...tw(`font-bold tracking-tight ${onPrimary ? 'text-primary-foreground' : 'text-foreground'}`), fontSize: fs(brand, 560, 34, 20, 'font-bold tracking-tight') }}>{brand}</span>
    </div>
  );

  const Swatches = ({ tw, list = [], size = 38 }) => (
    <div style={tw('flex items-center gap-3')}>
      {list.map((hex, i) => (
        <div
          key={i}
          style={{
            ...tw('flex rounded-full'),
            width: size,
            height: size,
            backgroundColor: hex,
            border: `3px solid ${c.background}`,
            boxShadow: i === 0 ? `0 0 0 2px ${c.foreground}` : `0 0 0 1px ${c.border || c.muted}`,
          }}
        />
      ))}
    </div>
  );

  const productScenes = items.map((p, i) => ({
    duration: per,
    transition: i === 0 ? 'fade' : 'push-up',
    render: ({ tw, progress }) => (
      <div style={{ ...tw('flex flex-col w-full h-full bg-background'), paddingLeft: X, paddingRight: X, paddingTop: 150 }}>
        <div style={tw('flex items-center justify-between')}>
          <Brand tw={tw} />
          <span style={tw('text-3xl font-bold text-muted-foreground tracking-wide')}>
            {String(i + 1).padStart(2, '0')} / {String(n).padStart(2, '0')}
          </span>
        </div>
        <div
          style={{
            ...tw(`flex mt-10 bg-card overflow-hidden relative ${i === 0 ? 'morph-[p0]' : ''}`),
            width: SAFE_W,
            height: 1060,
            borderRadius: `${SAFE_W / 2}px ${SAFE_W / 2}px 40px 40px`,
          }}
        >
          {/* Slow push-in over the shot */}
          <img src={shots[i]} style={{ width: '100%', height: '100%', objectFit: 'cover', transform: `scale(${1 + 0.06 * progress})` }} />
        </div>
        <span style={{ ...tw(`font-bold text-${hl} mt-10 ease-out enter-fade-in-up/100/600`), fontSize: fs(tag, 400, 34, 20, 'font-bold') }}>{tag}</span>
        <div style={tw('flex items-end justify-between mt-2 ease-out enter-fade-in-up/180/700')}>
          <div style={{ ...tw('flex'), width: 680 }}>
            <span style={fit(p.name, { width: 680, lines: 2, max: 68, min: 36, className: 'font-bold tracking-tight text-foreground leading-tight' })}>{p.name}</span>
          </div>
          <span style={tw('text-6xl font-bold text-foreground')}>{money(p.price)}</span>
        </div>
        <div style={tw('flex mt-5 ease-out enter-fade-in-up/280/700')}>
          <Swatches tw={tw} list={p.swatches || []} />
        </div>
      </div>
    ),
  }));

  return scenes(
    [
      {
        // 1. Hook on the brand colour; the first product rises in under its arch
        duration: 1800,
        render: ({ tw, split }) => (
          <div style={tw('flex flex-col w-full h-full bg-primary relative overflow-hidden')}>
            <div style={{ ...tw('flex'), marginTop: 150, marginLeft: X }}>
              <Brand tw={tw} onPrimary />
            </div>
            <div style={{ ...tw('flex font-bold text-primary-foreground tracking-tighter'), marginLeft: X, marginTop: 80, fontSize: fs(hook, SAFE_W, 250, 90, 'font-bold tracking-tighter'), lineHeight: 0.95 }}>
              {split(hook, { by: 'chars', preset: 'rise', start: 80, stagger: 45 })}
            </div>
            <div style={{ ...tw('flex ease-out enter-fade-in/600/600'), marginLeft: X, marginTop: 24, width: SAFE_W }}>
              <span style={fit(label, { width: SAFE_W, lines: 2, max: 44, min: 24, className: 'text-primary-foreground/80 leading-snug' })}>{label}</span>
            </div>
            <div
              style={{
                ...tw('flex absolute bg-card overflow-hidden morph-[p0] ease-out enter-fade-in-up/150/900'),
                left: X + 60,
                top: 900,
                width: SAFE_W - 120,
                height: 1100,
                borderRadius: `${(SAFE_W - 120) / 2}px ${(SAFE_W - 120) / 2}px 0 0`,
              }}
            >
              <img src={shots[0]} style={{ width: '100%', height: '100%', objectFit: 'cover' }} />
            </div>
          </div>
        ),
      },
      ...productScenes,
      {
        // Last: all the new products side by side with the CTA
        duration: 2600,
        transition: 'fade',
        render: ({ tw }) => {
          const colW = Math.floor((SAFE_W - (n - 1) * 20) / n);
          return (
            <div style={{ ...tw('flex flex-col w-full h-full bg-background'), paddingLeft: X, paddingRight: X, paddingTop: 150 }}>
              <Brand tw={tw} />
              <div style={{ ...tw('flex mt-14 ease-out enter-fade-in-up/0/700'), width: SAFE_W }}>
                <span style={fit(hook, { width: SAFE_W, lines: 1, max: 190, min: 72, className: 'font-bold tracking-tighter text-foreground leading-none' })}>{hook}</span>
              </div>
              <div style={{ ...tw('flex mt-6 ease-out enter-fade-in-up/100/700'), width: SAFE_W }}>
                <span style={fit(label, { width: SAFE_W, lines: 2, max: 40, min: 22, className: 'text-muted-foreground leading-snug' })}>{label}</span>
              </div>
              <div style={tw('flex gap-5 mt-14')}>
                {items.map((p, i) => (
                  <div key={i} style={{ ...tw(`flex flex-col ease-out enter-fade-in-up/${200 + i * 90}/700`), width: colW }}>
                    <div style={{ ...tw('flex bg-card overflow-hidden'), width: colW, height: Math.round(colW * 1.9), borderRadius: `${colW / 2}px ${colW / 2}px 24px 24px` }}>
                      <img src={shots[i]} style={{ width: '100%', height: '100%', objectFit: 'cover' }} />
                    </div>
                    <span style={{ ...tw('font-bold text-foreground mt-4'), fontSize: fs(p.name, colW, 28, 16, 'font-bold', 2), lineHeight: 1.2 }}>{p.name}</span>
                    <span style={tw(`text-2xl font-bold text-${hl} mt-1`)}>{money(p.price)}</span>
                  </div>
                ))}
              </div>
              <div style={tw('flex items-center self-start gap-4 mt-16 px-12 py-7 rounded-full bg-primary ease-spring enter-zoom-in/650/700')}>
                <span style={{ ...tw('font-bold text-primary-foreground'), fontSize: fs(cta, 700, 40, 22, 'font-bold') }}>{cta}</span>
                <svg width="38" height="38" viewBox="0 0 24 24">
                  <path d="M5 12 H18 M13 6 L19 12 L13 18" stroke={c['primary-foreground']} strokeWidth="2.6" fill="none" strokeLinecap="round" strokeLinejoin="round" />
                </svg>
              </div>
            </div>
          );
        },
      },
    ],
    { transition: 'fade', transitionDuration: T, loop: true }
  );
}
