export const meta = {
  name: 'bogo-offer',
  description: 'A square buy-one-get-one video ad in your brand colours: "Buy one, get one free" rises in over the product, a second one slides out from behind it wearing a FREE tag, the price math runs (2 × $40, total counts down to $40), then both settle into an end card with the offer and a Shop now button. Colours from loopwind.json: background, foreground, card, primary, secondary, muted',
  type: 'video',
  size: { width: 1080, height: 1080 },
  // 2200 + 3200 + 2600 - 2 x 500 (transition overlaps) = 7000ms
  video: { fps: 30, duration: 7 },
  props: {
    brand: 'string?',
    headline: 'string?',
    offer: 'string?',
    product: { type: 'text', label: 'Product name', optional: true },
    price: 'number?',
    photo: { type: 'image', optional: true },
    note: 'string?',
    cta: 'string?',
  },
};

const money = (n) => '$' + (Number.isInteger(n) ? n : n.toFixed(2));
const clamp = (x) => Math.max(0, Math.min(1, x));
const easeOut = (t) => 1 - Math.pow(1 - t, 4);

export default function BogoOffer({
  scenes,
  image,
  fit,
  config,
  brand = 'Northwind',
  headline = 'Buy one,',
  offer = 'get one free',
  product = 'Glow Serum 30ml',
  price = 40,
  photo = 'serum.jpg',
  note = 'Mix and match · Ends Sunday',
  cta = 'Shop now',
}) {
  const c = config.colors;
  // Text from props is sized with fit(), so longer languages shrink instead of overflowing
  const fs = (text, width, max, min, className, lines = 1) => fit(text, { width, lines, max, min, className }).fontSize;
  const shot = image(photo);

  const Card = ({ tw, size, name, className = '', style = {} }) => (
    <div
      style={{
        ...tw(`flex rounded-[40px] bg-card overflow-hidden ${name ? `morph-[${name}]` : ''} ${className}`),
        width: size,
        height: size * 1.15,
        boxShadow: '0 30px 60px rgba(0,0,0,0.18)',
        ...style,
      }}
    >
      <img src={shot} style={{ width: '100%', height: '100%', objectFit: 'cover' }} />
    </div>
  );

  const FreeTag = ({ tw, className = '', size = 1 }) => (
    <div
      style={{
        ...tw(`flex items-center px-6 py-3 rounded-full bg-primary morph-[free] ${className}`),
        transform: `rotate(-8deg) scale(${size})`,
        boxShadow: '0 10px 24px rgba(0,0,0,0.22)',
      }}
    >
      <span style={tw('text-4xl font-bold text-primary-foreground tracking-wide')}>FREE</span>
    </div>
  );

  const Brand = ({ tw }) => (
    <div style={tw('flex items-center gap-3 morph-[brand]')}>
      <div style={tw('flex w-9 h-9 rounded-full bg-primary items-center justify-center')}>
        <div style={tw('flex w-3 h-3 rounded-full bg-primary-foreground')} />
      </div>
      <span style={{ ...tw('font-bold tracking-tight text-foreground'), fontSize: fs(brand, 500, 30, 18, 'font-bold tracking-tight') }}>{brand}</span>
    </div>
  );

  return scenes(
    [
      {
        // 1. Hook over the product
        duration: 2200,
        render: ({ tw, split }) => (
          <div style={tw('flex flex-col w-full h-full items-center relative')}>
            <div style={tw('flex mt-16')}>
              <Brand tw={tw} />
            </div>
            <div style={{ ...tw('flex mt-10 font-bold text-foreground tracking-tighter morph-[h1]'), fontSize: fs(headline, 960, 120, 48, 'font-bold tracking-tighter'), lineHeight: 1 }}>
              {split(headline, { by: 'chars', preset: 'rise', start: 100, stagger: 35, align: 'center' })}
            </div>
            <div style={tw('flex mt-4 px-10 py-4 rounded-full bg-primary morph-[offer] ease-spring enter-zoom-in/600/700')}>
              <span style={{ ...tw('font-bold text-primary-foreground tracking-tight'), fontSize: fs(offer, 880, 72, 32, 'font-bold tracking-tight'), lineHeight: 1 }}>{offer}</span>
            </div>
            <div style={{ ...tw('flex absolute'), left: 320, top: 560 }}>
              <Card tw={tw} size={440} name="p1" />
            </div>
          </div>
        ),
      },
      {
        // 2. A second product slides out from behind with a FREE tag; the price math runs
        duration: 3200,
        render: ({ tw, frame, count }) => {
          const ms = (frame / 30) * 1000;
          const slide = easeOut(clamp((ms - 250) / 900));
          const strike = easeOut(clamp((ms - 1500) / 400));
          return (
            <div style={tw('flex flex-col w-full h-full items-center relative')}>
              <div style={tw('flex items-center gap-5 mt-16')}>
                <span style={{ ...tw('font-bold text-foreground tracking-tighter morph-[h1]'), fontSize: fs(headline, 440, 64, 28, 'font-bold tracking-tighter'), lineHeight: 1 }}>{headline}</span>
                <div style={tw('flex px-6 py-2 rounded-full bg-primary morph-[offer]')}>
                  <span style={{ ...tw('font-bold text-primary-foreground tracking-tight'), fontSize: fs(offer, 440, 48, 22, 'font-bold tracking-tight'), lineHeight: 1.1 }}>{offer}</span>
                </div>
              </div>
              {/* Products */}
              <div style={{ ...tw('flex absolute'), left: 0, top: 210, width: 1080, height: 540 }}>
                <div style={{ ...tw('flex absolute'), left: 315 + 235 * slide, top: 0, transform: `rotate(${6 * slide}deg)` }}>
                  <Card tw={tw} size={450} name="p2" />
                  <div style={tw('flex absolute top-[-24px] right-[-30px] ease-spring enter-zoom-in/900/600')}>
                    <FreeTag tw={tw} />
                  </div>
                </div>
                <div style={{ ...tw('flex absolute'), left: 315 - 235 * slide, top: 10, transform: `rotate(${-4 * slide}deg)` }}>
                  <Card tw={tw} size={450} name="p1" />
                </div>
              </div>
              {/* Price math */}
              <div style={{ ...tw('flex absolute items-center gap-8 ease-out enter-fade-in-up/1100/700'), top: 860 }}>
                <div style={tw('flex items-center relative')}>
                  <span style={tw('text-5xl font-bold text-muted-foreground')}>2 × {money(price)}</span>
                  <div style={{ ...tw('flex absolute h-1 bg-muted-foreground rounded-full'), left: -6, top: 30, width: `${strike * 104}%` }} />
                </div>
                <svg width="44" height="44" viewBox="0 0 24 24">
                  <path d="M5 12 H18 M13 6 L19 12 L13 18" stroke={c['muted-foreground']} strokeWidth="2.4" fill="none" strokeLinecap="round" strokeLinejoin="round" />
                </svg>
                <div style={tw('flex items-center px-8 py-3 rounded-3xl bg-secondary morph-[total]')}>
                  <div style={{ ...tw('flex font-bold text-secondary-foreground'), fontSize: 72, lineHeight: 1.1 }}>
                    {count(price, { from: price * 2, prefix: '$', start: 1500, duration: 1000 })}
                  </div>
                </div>
              </div>
            </div>
          );
        },
      },
      {
        // 3. End card
        duration: 2600,
        render: ({ tw, count }) => (
          <div style={tw('flex w-full h-full relative')}>
            <div style={{ ...tw('flex absolute'), left: 70, top: 270 }}>
              <Card tw={tw} size={320} name="p1" style={{ transform: 'rotate(-4deg)' }} />
            </div>
            <div style={{ ...tw('flex absolute'), left: 270, top: 360 }}>
              <Card tw={tw} size={320} name="p2" style={{ transform: 'rotate(6deg)' }} />
              <div style={tw('flex absolute top-[-20px] right-[-24px]')}>
                <FreeTag tw={tw} size={0.85} />
              </div>
            </div>
            <div style={{ ...tw('flex flex-col absolute items-start'), left: 660, top: 300, width: 380 }}>
              <Brand tw={tw} />
              <span style={{ ...tw('font-bold text-foreground tracking-tighter mt-8 morph-[h1]'), fontSize: fs(headline, 380, 72, 32, 'font-bold tracking-tighter', 2), lineHeight: 1, maxWidth: 380 }}>{headline}</span>
              <div style={tw('flex mt-3 px-6 py-2 rounded-full bg-primary morph-[offer]')}>
                <span style={{ ...tw('font-bold text-primary-foreground tracking-tight'), fontSize: fs(offer, 330, 48, 20, 'font-bold tracking-tight'), lineHeight: 1.1 }}>{offer}</span>
              </div>
              <div style={tw('flex mt-8 w-[380px]')}>
                <span style={fit(product, { width: 380, lines: 1, max: 34, min: 20, className: 'font-bold text-foreground' })}>{product}</span>
              </div>
              <div style={tw('flex items-center gap-3 mt-2')}>
                <span style={tw('text-3xl text-muted-foreground')}>2 for</span>
                <span style={tw('text-5xl font-bold text-foreground')}>{money(price)}</span>
              </div>
            </div>
            <div style={{ ...tw('flex absolute items-center gap-6 ease-out enter-fade-in-up/400/700'), left: 70, top: 860 }}>
              <div style={tw('flex items-center gap-4 px-12 py-6 rounded-full bg-primary')}>
                <span style={{ ...tw('font-bold text-primary-foreground'), fontSize: fs(cta, 420, 36, 20, 'font-bold') }}>{cta}</span>
                <svg width="36" height="36" viewBox="0 0 24 24">
                  <path d="M5 12 H18 M13 6 L19 12 L13 18" stroke={c['primary-foreground']} strokeWidth="2.6" fill="none" strokeLinecap="round" strokeLinejoin="round" />
                </svg>
              </div>
              <span style={{ ...tw('text-muted-foreground'), fontSize: fs(note, 500, 30, 16, '') }}>{note}</span>
            </div>
          </div>
        ),
      },
    ],
    { background: 'bg-background', transition: 'fade', transitionDuration: 500, loop: true }
  );
}
