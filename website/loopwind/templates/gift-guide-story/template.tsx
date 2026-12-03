export const meta = {
  name: 'gift-guide-story',
  description: 'A 9:16 holiday gift guide story ad in your brand colours: a ribbon-wrapped card opens the guide, then it morphs through price tiers (Under $50, Under $100, Splurge), each with a product and price tag, before all the picks line up above a Shop all gifts button. Colours come from loopwind.json: background/foreground for the canvas, card for products, primary/primary-foreground for ribbons, tags and the button, muted-foreground for small print',
  type: 'video',
  size: { width: 1080, height: 1920 },
  // 2000 + 3 x 2100 + 2600 - 4 x 500 (transition overlaps) = 8900ms
  video: { fps: 30, duration: 8.9 },
  props: {
    brand: 'string?',
    title: 'string?',
    kicker: 'string?',
    tiers: { type: 'list', label: 'Tiers', optional: true, min: 1, max: 3, item: { label: 'string', name: 'string', price: { type: 'number' }, image: 'string' } },
    cta: 'string?',
    note: 'string?',
  },
};

const W = 1080;
const CARD = { x: 130, y: 600, size: 820 };
const money = (n) => '$' + (Number.isInteger(n) ? n : n.toFixed(2));

export default function GiftGuideStory({
  scenes,
  image,
  fit,
  config,
  brand = 'Northwind',
  title = 'Gift Guide',
  kicker = 'The 2026',
  tiers = [
    { label: 'Under $50', name: 'Ember Candle Trio', price: 38, image: 'candles.jpg' },
    { label: 'Under $100', name: 'Round Tortoise Shades', price: 89, image: 'sunglasses-round.jpg' },
    { label: 'Splurge', name: 'Field Watch', price: 299, image: 'watch.jpg' },
  ],
  cta = 'Shop all gifts',
  note = 'Free gift wrap · Order by Dec 20',
}) {
  const shots = tiers.map((t) => image(t.image));
  const c = config.colors;
  // Text from props is sized with fit(), so longer languages shrink instead of overflowing
  const fs = (text, width, max, min, className, lines = 1) => fit(text, { width, lines, max, min, className }).fontSize;

  const Header = ({ tw, index }) => (
    <div style={{ ...tw('flex absolute items-center justify-between'), top: 260, left: CARD.x, width: CARD.size }}>
      <span style={{ ...tw('font-bold tracking-tight text-foreground morph-[title]'), fontSize: fs(title, 600, 36, 20, 'font-bold tracking-tight') }}>{title}</span>
      <span style={tw('text-3xl font-bold text-muted-foreground')}>
        {index + 1} / {tiers.length}
      </span>
    </div>
  );

  const tierScene = (t, i) => ({
    duration: 2100,
    render: ({ tw }) => (
      <div style={tw('flex w-full h-full relative')}>
        <Header tw={tw} index={i} />
        <div style={{ ...tw('flex absolute flex-col'), top: 370, left: CARD.x, width: CARD.size }}>
          <div style={tw('flex ease-out enter-fade-in-up/80/700 exit-fade-out/1550/300')}>
            <span style={{ ...fit(t.label, { width: CARD.size, lines: 1, max: 140, min: 80, className: 'font-bold tracking-tighter text-foreground' }), lineHeight: 1.05 }}>{t.label}</span>
          </div>
        </div>
        <div
          style={{
            ...tw('flex absolute rounded-[56px] bg-card overflow-hidden morph-[card]'),
            left: CARD.x,
            top: CARD.y,
            width: CARD.size,
            height: CARD.size,
            boxShadow: '0 40px 90px rgba(0,0,0,0.16)',
          }}
        >
          <img src={shots[i]} style={{ width: CARD.size, height: CARD.size, objectFit: 'cover' }} />
        </div>
        <div style={{ ...tw('flex absolute px-8 py-4 rounded-full bg-primary morph-[tag]'), left: CARD.x + 36, top: CARD.y + CARD.size - 124 }}>
          <span style={tw('text-5xl font-bold tracking-tight text-primary-foreground')}>{money(t.price)}</span>
        </div>
        <div style={{ ...tw('flex absolute ease-out enter-fade-in-up/250/700 exit-fade-out/1550/300'), top: CARD.y + CARD.size + 40, left: CARD.x, width: CARD.size }}>
          <span style={fit(t.name, { width: CARD.size, lines: 2, max: 60, min: 36, className: 'font-bold tracking-tight text-foreground leading-tight' })}>{t.name}</span>
        </div>
      </div>
    ),
  });

  return scenes(
    [
      {
        // 1. A ribbon-wrapped card opens the guide
        duration: 2000,
        render: ({ tw, split }) => (
          <div style={tw('flex w-full h-full relative')}>
            <div style={{ ...tw('flex absolute flex-col items-center'), top: 280, left: 0, width: W }}>
              <span style={{ ...tw('font-bold tracking-tight text-foreground ease-out enter-fade-in/0/600'), fontSize: fs(brand, 820, 36, 20, 'font-bold tracking-tight') }}>{brand}</span>
            </div>
            <div
              style={{
                ...tw('flex absolute rounded-[56px] bg-card overflow-hidden morph-[card] ease-out enter-scale-in/0/900'),
                left: CARD.x + 110,
                top: 440,
                width: CARD.size - 220,
                height: CARD.size - 220,
                boxShadow: '0 40px 90px rgba(0,0,0,0.16)',
              }}
            >
              {/* Ribbon cross */}
              <div style={{ ...tw('flex absolute bg-primary'), left: (CARD.size - 220) / 2 - 36, top: 0, width: 72, height: CARD.size - 220 }} />
              <div style={{ ...tw('flex absolute bg-primary'), top: (CARD.size - 220) / 2 - 36, left: 0, height: 72, width: CARD.size - 220 }} />
            </div>
            {/* Bow */}
            <div style={{ ...tw('flex absolute ease-spring enter-bounce-in/350/800'), left: W / 2 - 110, top: 440 + (CARD.size - 220) / 2 - 90 }}>
              <svg width="220" height="180" viewBox="0 0 220 180">
                <path d="M110 90 C70 10 10 20 20 70 C28 110 80 100 110 90 Z" fill={c.primary} stroke={c['primary-foreground']} strokeWidth="6" strokeLinejoin="round" />
                <path d="M110 90 C150 10 210 20 200 70 C192 110 140 100 110 90 Z" fill={c.primary} stroke={c['primary-foreground']} strokeWidth="6" strokeLinejoin="round" />
                <circle cx="110" cy="90" r="26" fill={c.primary} stroke={c['primary-foreground']} strokeWidth="6" />
              </svg>
            </div>
            <div style={{ ...tw('flex absolute flex-col items-center'), top: 1100, left: 0, width: W }}>
              <span style={{ ...tw('text-muted-foreground ease-out enter-fade-in-up/400/700'), fontSize: fs(kicker, 900, 48, 24, '') }}>{kicker}</span>
              <div style={tw('flex morph-[title]')}>
                <div style={{ ...tw('flex font-bold tracking-tighter text-foreground'), fontSize: fs(title, 900, 150, 60, 'font-bold tracking-tighter'), lineHeight: 1.05 }}>
                  {split(title, { by: 'chars', preset: 'rise', start: 500, stagger: 35, align: 'center' })}
                </div>
              </div>
              <span style={tw('text-4xl text-muted-foreground mt-6 ease-out enter-fade-in/1000/600')}>Something for everyone on your list</span>
            </div>
          </div>
        ),
      },
      ...tiers.slice(0, 3).map(tierScene),
      {
        // 5. Every pick lines up above the CTA
        duration: 2600,
        render: ({ tw }) => {
          const n = Math.min(3, tiers.length);
          const size = 290;
          const gap = 32;
          return (
            <div style={tw('flex w-full h-full relative')}>
              <div style={{ ...tw('flex absolute flex-col items-center'), top: 300, left: 0, width: W }}>
                <span style={{ ...tw('font-bold tracking-tight text-foreground'), fontSize: fs(brand, 820, 36, 20, 'font-bold tracking-tight') }}>{brand}</span>
                <span style={{ ...tw('font-bold tracking-tighter text-foreground morph-[title]'), fontSize: fs(title, 900, 130, 50, 'font-bold tracking-tighter'), lineHeight: 1.1, marginTop: 16 }}>{title}</span>
              </div>
              <div style={{ ...tw('flex absolute'), top: 640, left: (W - (n * size + (n - 1) * gap)) / 2, gap }}>
                {tiers.slice(0, 3).map((t, i) => (
                  <div key={i} style={tw(`flex flex-col items-center ease-out enter-fade-in-up/${i * 110}/800`)}>
                    <div
                      style={{
                        ...tw(`flex rounded-[36px] bg-card overflow-hidden ${i === n - 1 ? 'morph-[card]' : ''}`),
                        width: size,
                        height: size,
                        boxShadow: '0 24px 60px rgba(0,0,0,0.14)',
                      }}
                    >
                      <img src={shots[i]} style={{ width: size, height: size, objectFit: 'cover' }} />
                    </div>
                    <span style={{ ...tw('font-bold text-muted-foreground mt-6'), fontSize: fs(t.label, size, 30, 16, 'font-bold') }}>{t.label}</span>
                    <span style={tw('text-5xl font-bold tracking-tight text-foreground mt-1')}>{money(t.price)}</span>
                  </div>
                ))}
              </div>
              <div style={{ ...tw('flex absolute flex-col items-center'), top: 1220, left: 0, width: W }}>
                <div style={tw('flex items-center gap-4 px-20 py-8 rounded-full bg-primary ease-spring enter-zoom-in/450/700')}>
                  <span style={{ ...tw('font-bold text-primary-foreground'), fontSize: fs(cta, 640, 48, 24, 'font-bold') }}>{cta}</span>
                  <svg width="46" height="46" viewBox="0 0 24 24">
                    <path d="M5 12 H18 M13 6 L19 12 L13 18" stroke={c['primary-foreground']} strokeWidth="2.6" fill="none" strokeLinecap="round" strokeLinejoin="round" />
                  </svg>
                </div>
                <span style={{ ...tw('text-muted-foreground mt-8 ease-out enter-fade-in/800/500'), fontSize: fs(note, 900, 30, 18, '', 2), textAlign: 'center', maxWidth: 900 }}>{note}</span>
              </div>
            </div>
          );
        },
      },
    ],
    { background: 'bg-background', transition: 'fade', transitionDuration: 500, loop: true }
  );
}
