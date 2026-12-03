export const meta = {
  name: 'new-arrival-feed',
  description: 'A 4:5 new-arrivals video ad in your brand colours: a JUST DROPPED hook on the brand colour with the first product rising in, then each new product pushes in under an arch with its name, price and colour swatches, and the drop ends on a grid of all of them with Shop new arrivals. Colours from loopwind.json: primary, primary-foreground, background, foreground, card, secondary, muted (swatches are per-product colours)',
  type: 'video',
  size: { width: 1080, height: 1350 },
  // 1800 + n x (4400 / n + 400) + 2400 - (n + 1) x 400 = 8200ms for any number of products
  video: { fps: 30, duration: 8.2 },
  props: {
    brand: 'string?',
    hook: 'string?',
    label: 'string?',
    products: {
      type: 'list',
      label: 'Products',
      optional: true,
      min: 1,
      max: 4,
      item: { name: 'string', price: { type: 'number' }, image: 'string', swatches: 'string[]?' },
    },
    cta: 'string?',
  },
};

const money = (n) => '$' + (Number.isInteger(n) ? n : n.toFixed(2));
const T = 400;

export default function NewArrivalFeed({
  scenes,
  image,
  fit,
  config,
  brand = 'Northwind Home',
  hook = 'Just dropped',
  label = 'New arrivals · Autumn edit',
  products = [
    { name: 'Dune Ceramic Vase', price: 68, image: 'vase.jpg', swatches: ['#d9c9b0', '#8a6f55', '#2f2a26'] },
    { name: 'Arc Table Lamp', price: 149, image: 'lamp.jpg', swatches: ['#efe8dc', '#c08a4b', '#1f1f1f'] },
    { name: 'Ember Candle Trio', price: 42, image: 'candles.jpg', swatches: ['#f2e6d8', '#b5835a'] },
    { name: 'Lounge Chair', price: 489, image: 'chair.jpg', swatches: ['#cbb89c', '#6b5a48', '#3a3f3a'] },
  ],
  cta = 'Shop new arrivals',
}) {
  const c = config.colors;
  const items = products.slice(0, 4);
  const shots = items.map((p) => image(p.image));
  const n = items.length;
  const per = Math.round(4400 / n + T);
  const words = hook.toUpperCase().split(' ');
  // Text from props is sized with fit(), so longer languages shrink instead of overflowing
  const fs = (text, width, max, min, className, lines = 1) => fit(text, { width, lines, max, min, className }).fontSize;
  const heroSize = Math.min(...words.map((w) => fs(w, 950, 190, 72, 'font-bold tracking-tighter')));

  const Brand = ({ tw, onPrimary }) => (
    <div style={tw('flex items-center gap-3 morph-[brand]')}>
      <div style={tw(`flex w-9 h-9 rounded-full items-center justify-center ${onPrimary ? 'bg-primary-foreground' : 'bg-primary'}`)}>
        <div style={tw(`flex w-3 h-3 rounded-full ${onPrimary ? 'bg-primary' : 'bg-primary-foreground'}`)} />
      </div>
      <span style={{ ...tw(`font-bold tracking-tight ${onPrimary ? 'text-primary-foreground' : 'text-foreground'}`), fontSize: fs(brand, 520, 30, 18, 'font-bold tracking-tight') }}>{brand}</span>
    </div>
  );

  const Swatches = ({ tw, list = [], size = 34 }) => (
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
    transition: i === 0 ? 'fade' : 'push-left',
    render: ({ tw }) => (
      <div style={tw('flex flex-col w-full h-full px-16 pt-14 bg-background')}>
        <div style={tw('flex items-center justify-between')}>
          <Brand tw={tw} />
          <span style={tw('text-2xl font-bold text-muted-foreground tracking-wide')}>
            {String(i + 1).padStart(2, '0')} / {String(n).padStart(2, '0')}
          </span>
        </div>
        <div
          style={{
            ...tw(`flex mt-10 bg-card overflow-hidden relative ${i === 0 ? 'morph-[p0]' : ''}`),
            width: 948,
            height: 980,
            borderRadius: '474px 474px 40px 40px',
          }}
        >
          <img src={shots[i]} style={{ width: '100%', height: '100%', objectFit: 'cover' }} />
          <div style={tw('flex absolute bottom-8 left-8 px-6 py-3 rounded-full bg-primary ease-spring enter-zoom-in/250/600')}>
            <span style={tw('text-2xl font-bold text-primary-foreground tracking-widest')}>NEW</span>
          </div>
        </div>
        <div style={tw('flex items-start justify-between mt-10')}>
          <div style={tw('flex flex-col w-[640px] ease-out enter-fade-in-up/150/700')}>
            <div style={tw('flex w-[640px]')}>
              <span style={fit(p.name, { width: 640, lines: 1, max: 60, min: 34, className: 'font-bold tracking-tight text-foreground' })}>{p.name}</span>
            </div>
            <div style={tw('flex mt-4')}>
              <Swatches tw={tw} list={p.swatches || []} />
            </div>
          </div>
          <span style={tw('text-6xl font-bold text-foreground ease-out enter-fade-in-up/250/700')}>{money(p.price)}</span>
        </div>
      </div>
    ),
  }));

  return scenes(
    [
      {
        // 1. Hook on the brand colour; the first product rises in
        duration: 1800,
        render: ({ tw, split }) => (
          <div style={tw('flex flex-col w-full h-full items-center bg-primary relative overflow-hidden')}>
            <div style={tw('flex mt-14')}>
              <Brand tw={tw} onPrimary />
            </div>
            <div style={tw('flex flex-col items-center mt-16')}>
              {words.map((w, i) => (
                <div key={i} style={{ ...tw('flex font-bold text-primary-foreground tracking-tighter'), fontSize: heroSize, lineHeight: 0.92 }}>
                  {split(w, { by: 'chars', preset: 'rise', start: 80 + i * 200, stagger: 40, align: 'center' })}
                </div>
              ))}
            </div>
            <span style={{ ...tw('text-primary-foreground/80 mt-8 ease-out enter-fade-in/600/600'), fontSize: fs(label, 900, 30, 18, '') }}>{label}</span>
            <div
              style={{
                ...tw('flex absolute bg-card overflow-hidden morph-[p0]'),
                left: 165,
                top: 740,
                width: 750,
                height: 700,
                borderRadius: '375px 375px 0 0',
              }}
            >
              <img src={shots[0]} style={{ width: '100%', height: '100%', objectFit: 'cover' }} />
            </div>
          </div>
        ),
      },
      ...productScenes,
      {
        // Last: everything in a grid with the CTA
        duration: 2400,
        transition: 'fade',
        render: ({ tw }) => (
          <div style={tw('flex flex-col w-full h-full px-16 pt-14 bg-background')}>
            <div style={tw('flex items-center justify-between')}>
              <Brand tw={tw} />
              <span style={{ ...tw('font-bold text-muted-foreground tracking-wide'), fontSize: fs(label, 440, 24, 14, 'font-bold tracking-wide') }}>{label}</span>
            </div>
            <span style={{ ...tw('font-bold text-foreground tracking-tighter mt-8 ease-out enter-fade-in-up/0/700'), fontSize: fs(hook, 950, 96, 40, 'font-bold tracking-tighter'), lineHeight: 1 }}>{hook}</span>
            <div style={tw('flex flex-wrap gap-6 mt-8')}>
              {items.map((p, i) => (
                <div key={i} style={tw(`flex flex-col ease-out enter-fade-in-up/${150 + i * 80}/700`)}>
                  <div style={{ ...tw('flex bg-card overflow-hidden'), width: 462, height: 380, borderRadius: i % 2 ? 28 : '231px 231px 28px 28px' }}>
                    <img src={shots[i]} style={{ width: '100%', height: '100%', objectFit: 'cover' }} />
                  </div>
                  <div style={tw('flex justify-between items-center mt-3 w-[462px]')}>
                    <span style={tw('text-2xl font-bold text-foreground')}>{p.name}</span>
                    <span style={tw('text-2xl text-muted-foreground')}>{money(p.price)}</span>
                  </div>
                </div>
              ))}
            </div>
            <div style={tw('flex items-center self-center gap-4 mt-10 px-12 py-6 rounded-full bg-primary ease-spring enter-zoom-in/600/700')}>
              <span style={{ ...tw('font-bold text-primary-foreground'), fontSize: fs(cta, 760, 36, 20, 'font-bold') }}>{cta}</span>
              <svg width="36" height="36" viewBox="0 0 24 24">
                <path d="M5 12 H18 M13 6 L19 12 L13 18" stroke={c['primary-foreground']} strokeWidth="2.6" fill="none" strokeLinecap="round" strokeLinejoin="round" />
              </svg>
            </div>
          </div>
        ),
      },
    ],
    { transition: 'fade', transitionDuration: T, loop: true }
  );
}
