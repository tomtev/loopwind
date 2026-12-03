export const meta = {
  name: 'back-in-stock',
  description: 'A square restock video on your primary colour: "Back in stock." slams in word by word, the tilted product photo swings in and keeps floating, the flame on the Sold out 3x line flickers, the name and price rise in, a live dot pulses beside the low-stock line and Shop now springs in and is pressed. Holds, then fades out so the loop restarts. Colours come from loopwind.json: primary, primary-foreground, background and foreground',
  type: 'video',
  size: { width: 1080, height: 1080 },
  // everything has arrived by ~2.4s, Shop now is pressed at 3.4s, fade out from 5.4s
  video: { fps: 30, duration: 6 },
  props: {
    brand: 'string?',
    headline: 'string?',
    proof: 'string?',
    product: 'string?',
    price: 'number?',
    stock: 'string?',
    photo: 'string?',
    cta: 'string?',
  },
};

export default function BackInStock({
  tw,
  fit,
  image,
  config,
  split,
  frame,
  brand = 'Courtside',
  headline = 'Back in stock.',
  proof = 'Sold out 3x this year',
  product = 'Court Classic Low',
  price = 129,
  stock = 'Only 48 pairs left',
  photo = 'sneaker-court.jpg',
  cta = 'Shop now',
}) {
  const c = config.colors;
  // Text from props is sized with fit(), so longer languages shrink instead of overflowing
  const fs = (text, width, max, min, className, lines = 1) => fit(text, { width, lines, max, min, className }).fontSize;
  const src = image(photo);
  const fg = c['primary-foreground'];
  const ms = (frame / 30) * 1000;
  const PRESS = 3400;
  const pressed = ms > PRESS - 80 && ms < PRESS + 160;
  const wave = Math.sin((ms / 6000) * Math.PI * 2);
  // The flame flickers: two quick sines, kept small
  const flicker = 1 + 0.07 * Math.sin(ms / 90) * Math.sin(ms / 230);
  const headStyle = fit(headline, { width: 952, height: 200, lines: 2, max: 170, min: 80, className: 'font-bold tracking-tighter text-primary-foreground leading-none' });

  return (
    <div style={tw('flex w-full h-full bg-primary')}>
    <div style={tw('flex flex-col w-full h-full relative overflow-hidden exit-fade-out/5400/500')}>
      {/* Soft rings behind the photo */}

      {/* Top bar */}
      <div style={tw('flex items-center justify-between px-16 pt-14 ease-out enter-fade-in/0/600')}>
        <span style={{ ...tw('font-bold tracking-tight text-primary-foreground'), fontSize: fs(brand, 600, 30, 18, 'font-bold tracking-tight') }}>{brand}</span>
      </div>

      {/* Headline */}
      <div style={{ ...tw('flex px-16 mt-8'), width: 1080, height: 200 }}>
        {/* split() words run a few px wider than the measured text: a little allowance keeps one-line headlines on one line */}
        <div style={{ ...headStyle, display: 'flex', flexWrap: 'wrap', whiteSpace: 'normal', alignContent: 'flex-start', width: 1000, flexShrink: 0 }}>
          {split(headline, { by: 'words', preset: 'rise', start: 150, stagger: 120, ease: 'spring' })}
        </div>
      </div>

      {/* Details */}
      <div style={{ ...tw('flex flex-col absolute'), left: 64, top: 440, width: 440 }}>
        <div style={tw('flex items-center gap-3 ease-out enter-fade-in-up/900/600')}>
          <svg width="30" height="30" viewBox="5 2 14 16" style={{ transform: `scale(${flicker})` }}>
            <path d="M12 2.5c.5 3.5 4.5 5.5 4.5 10a4.5 4.5 0 0 1-9 0c0-2 1-3.5 2-4.5.2 1.5 1 2.5 2 2.5 0-3 .5-5.5.5-8z" fill={fg} />
          </svg>
          <span style={{ ...tw('font-bold text-primary-foreground'), fontSize: fs(proof, 390, 30, 16, 'font-bold'), whiteSpace: 'nowrap' }}>{proof}</span>
        </div>
        <span style={{ ...fit(product, { width: 440, lines: 2, max: 46, min: 28, className: 'font-bold text-primary-foreground/80 mt-12 leading-tight' }), ...tw('ease-out enter-fade-in-up/1150/600') }}>{product}</span>
        <span style={{ ...tw('font-bold text-primary-foreground tracking-tight mt-2 ease-out enter-fade-in-up/1300/600'), fontSize: fs(`$${price}`, 440, 64, 36, 'font-bold tracking-tight'), lineHeight: 1.1 }}>${price}</span>
        <div style={tw('flex self-start items-center gap-3 mt-10 ease-out enter-fade-in/1600/600')}>
          <div style={tw('flex relative w-3 h-3 items-center justify-center')}>
            <div style={tw('flex absolute w-3 h-3 rounded-full bg-primary-foreground loop-ping/1400')} />
            <div style={tw('flex w-3 h-3 rounded-full bg-primary-foreground')} />
          </div>
          <span style={{ ...tw('font-bold text-primary-foreground'), fontSize: fs(stock, 420, 24, 14, 'font-bold') }}>{stock}</span>
        </div>

        <div style={tw('flex self-start mt-12 ease-spring enter-zoom-in/1900/600')}>
        <div style={{ ...tw('flex items-center gap-3 px-10 py-5 rounded-full bg-primary-foreground'), transform: pressed ? 'scale(0.94)' : 'none' }}>
          <span style={{ ...tw('font-bold text-primary'), fontSize: fs(cta, 380, 30, 18, 'font-bold') }}>{cta}</span>
          <svg width="28" height="28" viewBox="0 0 24 24">
            <path d="M5 12 H18 M13 6 L19 12 L13 18" stroke={c.primary} strokeWidth="2.6" fill="none" strokeLinecap="round" strokeLinejoin="round" />
          </svg>
        </div>
        </div>
      </div>

      {/* Product photo: swings in, then floats */}
      <div style={{ ...tw('flex absolute ease-spring enter-fade-in-up/500/1000'), left: 540, top: 330 }}>
      <div
        style={{
          ...tw('flex overflow-hidden bg-background'),
          width: 480,
          height: 640,
          borderRadius: 40,
          transform: `translateY(${wave * 10}px) rotate(${4 + wave * 1.2}deg)`,
          border: `8px solid ${fg}`,
          boxShadow: '0 30px 70px rgba(0,0,0,0.28)',
        }}
      >
        <img src={src} style={{ width: 480, height: 640, objectFit: 'cover' }} />
      </div>
      </div>
    </div>
    </div>
  );
}
