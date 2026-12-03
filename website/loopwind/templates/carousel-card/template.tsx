export const meta = {
  name: 'carousel-card',
  description: 'A square Facebook and Instagram carousel card video: the product photo swipes in from the right and slowly pushes in, the tag springs on and the active carousel dot stretches, the name rises in, the old price appears and is struck through as the price counts down to the sale price, the benefit check draws itself and the swipe arrow keeps nudging right. Holds, then fades out so the loop restarts. Render it once per product by changing index and the product props. Colours from loopwind.json: background, foreground, card, primary, secondary, muted',
  type: 'video',
  size: { width: 1080, height: 1080, scale: 1 },
  // everything has arrived by ~2.8s, fade out from 5.4s
  video: { fps: 30, duration: 6 },
  props: {
    saveLabel: 'string?',
    index: 'number?',
    total: 'number?',
    tag: 'string?',
    name: 'string?',
    price: 'number?',
    oldPrice: 'number?',
    benefit: 'string?',
    photo: { type: 'image', optional: true },
  },
};

const money = (n) => '$' + (Number.isInteger(n) ? n : n.toFixed(2));
const clamp = (t) => Math.min(1, Math.max(0, t));
const easeOut = (t) => 1 - Math.pow(1 - clamp(t), 3);

export default function CarouselCard({
  tw,
  image,
  fit,
  config,
  split,
  count,
  frame,
  saveLabel = 'Save {n}%',
  index = 1,
  total = 5,
  tag = 'Bestseller',
  name = 'Creamwave Low-Profile Keyboard',
  price = 119,
  oldPrice = 159,
  benefit = 'Hot-swap switches · 3-device Bluetooth',
  photo = 'keyboard.jpg',
}) {
  const c = config.colors;
  // Text from props is sized with fit(), so longer languages shrink instead of overflowing
  const fs = (text, width, max, min, className, lines = 1) => fit(text, { width, lines, max, min, className }).fontSize;
  const shot = image(photo);
  const ms = (frame / 30) * 1000;
  const save = oldPrice ? String(saveLabel).replace('{n}', String(Math.round((1 - price / oldPrice) * 100))) : '';
  const decimals = Number.isInteger(price) && Number.isInteger(oldPrice || 0) ? 0 : 2;
  // The active dot stretches out once the card has landed
  const dotW = 12 + 28 * easeOut((ms - 900) / 500);
  const strike = easeOut((ms - 1700) / 350);
  // The swipe arrow nudges right every 1.5s
  const nudge = Math.max(0, Math.sin(((ms % 1500) / 1500) * Math.PI * 2)) * 8 * (ms > 2600 ? 1 : 0);

  return (
    <div style={tw('flex w-full h-full bg-background')}>
    <div style={tw('flex flex-col w-full h-full p-12 exit-fade-out/5400/500')}>
      {/* Photo */}
      <div style={tw('flex w-full h-[640px] rounded-[40px] bg-secondary overflow-hidden relative ease-out enter-fade-in-left/0/900')}>
        <img src={shot} style={{ width: '100%', height: '100%', objectFit: 'cover', transform: `scale(${1 + 0.06 * (ms / 6000)})` }} />
        {tag ? (
          <div style={tw('flex absolute top-8 left-8 items-center gap-2 px-5 py-3 rounded-full bg-primary ease-spring enter-zoom-in/700/600')}>
            <svg width="22" height="22" viewBox="0 0 24 24">
              <path d="M12 2.5 L14.9 8.6 L21.5 9.4 L16.6 13.9 L17.9 20.5 L12 17.2 L6.1 20.5 L7.4 13.9 L2.5 9.4 L9.1 8.6 Z" fill={c['primary-foreground']} />
            </svg>
            <span style={{ ...tw('font-bold text-primary-foreground'), fontSize: fs(tag, 380, 24, 14, 'font-bold') }}>{tag}</span>
          </div>
        ) : null}
        <div style={tw('flex absolute top-8 right-8 px-5 py-3 rounded-full bg-background/90 ease-out enter-fade-in/800/500')}>
          <span style={tw('text-2xl font-bold text-foreground')}>{index}</span>
          <span style={tw('text-2xl text-muted-foreground')}>&nbsp;/ {total}</span>
        </div>
        {/* Carousel dots */}
        <div style={tw('flex absolute bottom-8 left-0 right-0 justify-center')}>
          <div style={tw('flex gap-3 px-4 py-3 rounded-full bg-background/85 ease-out enter-fade-in/700/500')}>
            {Array.from({ length: total }).map((_, i) => (
              <div
                key={i}
                style={{ ...tw(`flex h-3 rounded-full ${i + 1 === index ? 'bg-foreground' : 'bg-foreground/25'}`), width: i + 1 === index ? dotW : 12 }}
              />
            ))}
          </div>
        </div>
      </div>

      {/* Info */}
      <div style={tw('flex flex-1 items-center justify-between pt-9')}>
        <div style={tw('flex flex-col w-[800px] h-full justify-between')}>
          <div style={tw('flex w-[800px] h-[68px] items-center')}>
            <span style={{ ...fit(name, { width: 800, lines: 1, max: 60, min: 34, className: 'font-bold tracking-tight text-foreground' }), ...tw('ease-out enter-fade-in-up/1000/700') }}>{name}</span>
          </div>
          <div style={tw('flex items-center gap-4 ease-out enter-fade-in-up/1300/600')}>
            <span style={tw('flex text-6xl font-bold text-foreground')}>
              {oldPrice ? count(price, { from: oldPrice, prefix: '$', decimals, start: 1750, duration: 900, ease: 'out-cubic' }) : money(price)}
            </span>
            {oldPrice ? (
              <div style={tw('flex relative items-center')}>
                <span style={tw('text-4xl text-muted-foreground')}>{money(oldPrice)}</span>
                <div style={{ ...tw('flex absolute left-0 h-[3px] bg-muted-foreground'), width: `${strike * 100}%`, top: '52%' }} />
              </div>
            ) : null}
            {oldPrice ? (
              <div style={tw('flex ml-2 ease-out enter-fade-in-left/2500/500')}>
                <span style={{ ...tw('font-bold text-primary'), fontSize: fs(save, 220, 24, 16, 'font-bold') }}>{save}</span>
              </div>
            ) : null}
          </div>
          <div style={tw('flex items-center gap-3 ease-out enter-fade-in/2200/500')}>
            <svg width="30" height="30" viewBox="0 0 24 24">
              <circle cx="12" cy="12" r="10" fill={c.primary} />
              <path d="M7.5 12.5 L10.5 15.5 L16.5 9" stroke={c['primary-foreground']} strokeWidth="2.4" fill="none" strokeLinecap="round" strokeLinejoin="round" strokeDasharray="14" strokeDashoffset={14 - 14 * easeOut((ms - 2300) / 450)} />
            </svg>
            <span style={fit(benefit, { lines: 1, max: 30, min: 18, width: 740, className: 'text-muted-foreground' })}>{benefit}</span>
          </div>
        </div>
        <div style={tw('flex w-28 h-28 rounded-full bg-primary items-center justify-center ease-spring enter-zoom-in/2400/600')}>
          <svg width="48" height="48" viewBox="0 0 24 24" style={{ transform: `translateX(${nudge}px)` }}>
            <path d="M5 12 H18 M13 6 L19 12 L13 18" stroke={c['primary-foreground']} strokeWidth="2.4" fill="none" strokeLinecap="round" strokeLinejoin="round" />
          </svg>
        </div>
      </div>
    </div>
    </div>
  );
}
