export const meta = {
  name: 'limited-stock-story',
  description: 'A 9:16 scarcity story ad in your brand colours: the product lifts in under a live Selling fast line with a pulsing dot, the stock counter ticks down to "Only 12 left" as a bar drains, then it settles into an end card with price and a buy button. Colours come from loopwind.json: secondary/secondary-foreground for the canvas, card for the product, primary for the stock alert, primary/primary-foreground for the button',
  type: 'video',
  size: { width: 1080, height: 1920 },
  // 4400 + 2600 - 500 (transition overlap) = 6500ms
  video: { fps: 30, duration: 6.5 },
  props: {
    brand: 'string?',
    product: '{name: string, price: number, image: string}?',
    stockFrom: 'number?',
    stockLeft: 'number?',
    alert: 'string?',
    cta: 'string?',
    note: 'string?',
  },
};

const W = 1080;
const money = (n) => '$' + (Number.isInteger(n) ? n : n.toFixed(2));
const clamp = (x) => Math.max(0, Math.min(1, x));
const outQuart = (t) => 1 - Math.pow(1 - t, 4);

// Perceived brightness 0-1 of a hex colour (non-hex colours count as light)
function brightness(color) {
  const h = String(color || '').replace('#', '');
  if (!/^[0-9a-f]{3}([0-9a-f]{3})?$/i.test(h)) return 1;
  const f = h.length === 3 ? h.split('').map((x) => x + x).join('') : h;
  const [r, g, b] = [0, 2, 4].map((i) => parseInt(f.slice(i, i + 2), 16) / 255);
  return 0.299 * r + 0.587 * g + 0.114 * b;
}

export default function LimitedStockStory({
  scenes,
  image,
  fit,
  config,
  brand = 'Northwind',
  product = { name: 'Pocket Arcade Dock', price: 89, image: 'arcade-dock.jpg' },
  stockFrom = 48,
  stockLeft = 12,
  alert = 'Selling fast',
  cta = 'Get yours',
  note = 'Free shipping · 30-day returns',
}) {
  const photo = image(product.image || 'arcade-dock.jpg');
  const c = config.colors;
  // Scarcity is shown in the brand colour when it stands out on the secondary canvas, else the text colour
  const hl = Math.abs(brightness(c.primary) - brightness(c.secondary)) > 0.25 ? 'primary' : 'secondary-foreground';
  // Text from props is sized with fit(), so longer languages shrink instead of overflowing
  const size = (text, width, max, min, className, lines = 1) => fit(text, { width, lines, max, min, className }).fontSize;

  const Pill = ({ tw, className = '' }) => (
    <div style={tw(`flex items-center gap-4 ${className}`)}>
      <div style={tw('flex w-5 h-5 items-center justify-center relative')}>
        <div style={tw(`flex absolute w-5 h-5 rounded-full bg-${hl} loop-ping/1400`)} />
        <div style={tw(`flex w-5 h-5 rounded-full bg-${hl}`)} />
      </div>
      <span style={{ ...tw(`font-bold tracking-tight text-${hl}`), fontSize: size(alert, 420, 36, 20, 'font-bold tracking-tight') }}>{alert}</span>
    </div>
  );

  const Header = ({ tw }) => (
    <div style={{ ...tw('flex absolute items-center justify-between'), top: 250, left: 90, width: W - 180 }}>
      <span style={{ ...tw('font-bold tracking-tight text-secondary-foreground morph-[brand]'), fontSize: size(brand, 400, 36, 20, 'font-bold tracking-tight') }}>{brand}</span>
      <div style={tw('flex morph-[pill]')}>
        <Pill tw={tw} />
      </div>
    </div>
  );

  return scenes(
    [
      {
        // 1. Product lifts in, the stock counter ticks down as the bar drains
        duration: 4400,
        render: ({ tw, count, frame }) => {
          const ms = (frame / 30) * 1000;
          const t = outQuart(clamp((ms - 1000) / 2400));
          const value = stockFrom - (stockFrom - stockLeft) * t;
          return (
            <div style={tw('flex w-full h-full relative')}>
              <div style={tw('flex ease-out enter-fade-in-down/0/700')}>
                <Header tw={tw} />
              </div>
              <div
                style={{
                  ...tw('flex absolute rounded-[56px] bg-card overflow-hidden ease-out enter-fade-in-up/150/900 morph-[hero]'),
                  left: 90,
                  top: 370,
                  width: 900,
                  height: 820,
                  boxShadow: '0 40px 90px rgba(0,0,0,0.16)',
                }}
              >
                <img src={photo} style={{ width: 900, height: 820, objectFit: 'cover' }} />
              </div>
              <div style={{ ...tw('flex absolute items-end justify-between ease-out enter-fade-in-up/400/800'), left: 90, top: 1230, width: 900 }}>
                <div style={{ ...tw('flex'), width: 620 }}>
                  <span style={{ ...fit(product.name, { width: 620, lines: 2, max: 64, min: 36, className: 'font-bold tracking-tight text-secondary-foreground leading-tight' }), maxWidth: 620 }}>{product.name}</span>
                </div>
                <span style={tw('text-6xl font-bold tracking-tight text-secondary-foreground')}>{money(product.price)}</span>
              </div>
              <div style={{ ...tw('flex flex-col absolute ease-out enter-fade-in-up/650/800'), left: 90, top: 1350, width: 900 }}>
                <div style={tw('flex items-end gap-3')}>
                  <span style={tw('text-5xl font-bold text-secondary-foreground')}>Only</span>
                  <div style={tw(`flex text-5xl font-bold text-${hl}`)}>
                    {count(stockLeft, { from: stockFrom, start: 1000, duration: 2400, ease: 'out-quart' })}
                  </div>
                  <span style={tw('text-5xl font-bold text-secondary-foreground')}>left in stock</span>
                </div>
                <div style={{ ...tw('flex w-full mt-6 rounded-full bg-secondary-foreground/15'), height: 22 }}>
                  <div style={{ ...tw(`flex rounded-full bg-${hl}`), width: 900 * (value / stockFrom), height: 22 }} />
                </div>
                <span style={tw('text-3xl text-secondary-foreground/60 mt-5')}>{Math.round(stockFrom * 4.5)} people viewing this right now</span>
              </div>
            </div>
          );
        },
      },
      {
        // 2. End card: product, price, scarcity line and the buy button
        duration: 2600,
        render: ({ tw }) => (
          <div style={tw('flex w-full h-full relative')}>
            <Header tw={tw} />
            <div
              style={{
                ...tw('flex absolute rounded-[56px] bg-card overflow-hidden morph-[hero]'),
                left: 190,
                top: 380,
                width: 700,
                height: 640,
                boxShadow: '0 40px 90px rgba(0,0,0,0.16)',
              }}
            >
              <img src={photo} style={{ width: 700, height: 640, objectFit: 'cover' }} />
            </div>
            <div style={{ ...tw('flex flex-col absolute items-center'), left: 0, top: 1070, width: W }}>
              <div style={{ ...tw('flex justify-center ease-out enter-fade-in-up/100/700'), width: 900 }}>
                <span style={fit(product.name, { width: 900, lines: 1, max: 64, min: 36, className: 'font-bold tracking-tight text-secondary-foreground' })}>{product.name}</span>
              </div>
              <span style={{ ...tw('font-bold tracking-tight text-secondary-foreground'), fontSize: 96, lineHeight: 1.1 }}>{money(product.price)}</span>
              <div style={tw('flex items-end gap-3 mt-2')}>
                <span style={tw('text-4xl font-bold text-secondary-foreground')}>Only</span>
                <span style={tw(`text-4xl font-bold text-${hl}`)}>{stockLeft}</span>
                <span style={tw('text-4xl font-bold text-secondary-foreground')}>left in stock</span>
              </div>
              <div style={tw('flex items-center gap-4 mt-12 px-20 py-8 rounded-full bg-primary ease-spring enter-zoom-in/450/700')}>
                <span style={{ ...tw('font-bold text-primary-foreground'), fontSize: size(cta, 640, 48, 24, 'font-bold') }}>{cta}</span>
                <svg width="46" height="46" viewBox="0 0 24 24">
                  <path d="M5 12 H18 M13 6 L19 12 L13 18" stroke={c['primary-foreground']} strokeWidth="2.6" fill="none" strokeLinecap="round" strokeLinejoin="round" />
                </svg>
              </div>
              <span style={{ ...tw('text-secondary-foreground/60 mt-8 ease-out enter-fade-in/800/500'), fontSize: size(note, 900, 30, 18, '', 2), textAlign: 'center', maxWidth: 900 }}>{note}</span>
            </div>
          </div>
        ),
      },
    ],
    { background: 'bg-secondary', transition: 'fade', transitionDuration: 500, loop: true }
  );
}
