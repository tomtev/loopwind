export const meta = {
  name: 'we-miss-you',
  description: 'A personal win-back link video: the customer\'s name pops in letter by letter, "it\'s been a while." rises in word by word, three recommended products rise in one after another and float gently while their prices count up, then the comeback code appears and a cursor clicks Come back. Holds, then fades out so the loop restarts. Colours come from loopwind.json: background, foreground, primary, primary-foreground, card, muted-foreground and border',
  type: 'video',
  size: { width: 1200, height: 628 },
  // everything has arrived by ~2.6s, the cursor clicks at 3.2s, fade out from 5.4s
  video: { fps: 30, duration: 6 },
  props: {
    name: 'string?',
    headline: 'string?',
    joiner: 'string?',
    brand: 'string?',
    line: 'string?',
    offer: 'string?',
    code: 'string?',
    cta: 'string?',
    products: { type: 'list', label: 'Products', optional: true, min: 1, max: 3, item: { name: 'string', price: { type: 'number' }, image: 'string' } },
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

// Three staggered product cards: [left, top]
const SPOTS = [[0, 40], [192, 0], [384, 60]];

export default function WeMissYou({
  tw,
  fit,
  image,
  config,
  split,
  count,
  pointer,
  frame,
  name = 'Emma',
  headline = "it's been a while.",
  joiner = 'with',
  brand = 'Lumen Skin',
  line = "We kept a few things aside we think you'll love.",
  offer = '15% off your comeback order',
  code = 'MISSYOU15',
  cta = 'Come back',
  products = [
    { name: 'Daily Cleanser', price: 24, image: 'cleanser.jpg' },
    { name: 'Glow Serum', price: 48, image: 'serum.jpg' },
    { name: 'Barrier Cream', price: 38, image: 'cream.jpg' },
  ],
}) {
  const c = config.colors;
  // Text from props is sized with fit(), so longer languages shrink instead of overflowing
  const fs = (text, width, max, min, className, lines = 1) => fit(text, { width, lines, max, min, className }).fontSize;
  const hl = Math.abs(brightness(c.primary) - brightness(c.background)) > 0.25 ? 'primary' : 'foreground';
  const shots = products.map((p) => image(p.image));
  const ms = (frame / 30) * 1000;
  // Lines drawn with split() are measured a little narrower than their box: split() puts a fixed
  // 0.25em gap between words, which runs a few px wider than the measured text
  const nameSize = fs(`${name},`, 445, 76, 40, 'font-bold tracking-tight');
  // The headline under the name: up to 2 lines, never bigger than the name
  const headSize = Math.min(fs(headline, 445, 54, 28, 'font-bold tracking-tight leading-none', 2), nameSize);
  const offerSize = fs(`${offer} ${joiner} ${code}`, 440, 20, 13, '');
  const CLICK = 3200;
  const pressed = ms > CLICK - 60 && ms < CLICK + 160;

  return (
    <div style={tw('flex w-full h-full bg-background')}>
    <div style={tw('flex w-full h-full px-16 py-14 relative exit-fade-out/5400/500')}>
      <div style={{ ...tw('flex flex-col'), width: 470 }}>
        <span style={{ ...tw('font-bold tracking-tight text-foreground ease-out enter-fade-in/0/600'), fontSize: fs(brand, 470, 24, 16, 'font-bold tracking-tight') }}>{brand}</span>
        <div style={{ ...tw(`flex mt-10 font-bold tracking-tight text-${hl} leading-none`), width: 470, height: 78, alignItems: 'center', fontSize: nameSize, whiteSpace: 'nowrap' }}>
          {split(`${name},`, { by: 'chars', preset: 'rise', start: 200, stagger: 45, ease: 'spring' })}
        </div>
        <div style={{ ...tw('flex flex-wrap font-bold tracking-tight text-foreground'), width: 470, fontSize: headSize, lineHeight: 1.02 }}>
          {split(headline, { by: 'words', preset: 'rise', start: 550, stagger: 90 })}
        </div>
        <span style={{ ...tw('text-muted-foreground mt-5 leading-snug ease-out enter-fade-in-up/1000/700'), fontSize: fs(line, 470, 24, 16, 'leading-snug', 3) }}>{line}</span>
        <div style={tw('flex flex-1')} />
        <div style={tw('flex items-baseline gap-2 ease-out enter-fade-in/2200/600')}>
          <span style={{ ...tw('text-muted-foreground'), fontSize: offerSize, whiteSpace: 'nowrap' }}>{offer} {joiner}</span>
          <span style={{ ...tw('font-bold text-foreground'), fontSize: offerSize, whiteSpace: 'nowrap' }}>{code}</span>
        </div>
        <div style={tw('flex self-start ease-spring enter-zoom-in/2400/600')}>
        <div style={{ ...tw('flex items-center gap-3 mt-4 px-8 py-4 rounded-full bg-primary'), transform: pressed ? 'scale(0.94)' : 'none' }}>
          <span style={{ ...tw('font-bold text-primary-foreground'), fontSize: fs(cta, 360, 24, 16, 'font-bold') }}>{cta}</span>
          <svg width="22" height="22" viewBox="0 0 24 24">
            <path d="M5 12 H18 M13 6 L19 12 L13 18" stroke={c['primary-foreground']} strokeWidth="2.8" fill="none" strokeLinecap="round" strokeLinejoin="round" />
          </svg>
        </div>
        </div>
      </div>

      <div style={{ ...tw('flex relative ml-auto'), width: 554, height: 500 }}>
        {products.slice(0, 3).map((p, i) => (
          <div key={i} style={{ ...tw(`flex absolute ease-out enter-fade-in-up/${700 + i * 180}/900`), left: SPOTS[i][0], top: SPOTS[i][1] }}>
          <div
            style={{
              ...tw('flex flex-col rounded-3xl overflow-hidden bg-card'),
              width: 170,
              height: 410,
              boxShadow: '0 20px 40px rgba(0,0,0,0.10)',
              transform: `translateY(${Math.sin((ms / 6000) * Math.PI * 2 + i * 2.1) * 6}px)`,
            }}
          >
            <img src={shots[i]} style={{ width: 170, height: 300, objectFit: 'cover' }} />
            <div style={tw('flex flex-col px-5 pt-4')}>
              <span style={fit(p.name, { width: 116, lines: 1, max: 22, min: 15, className: 'font-bold text-card-foreground' })}>{p.name}</span>
              <span style={tw('flex text-xl text-muted-foreground mt-1')}>{count(p.price, { from: 0, prefix: '$', start: 800 + i * 180, duration: 1000, ease: 'out-cubic' })}</span>
            </div>
          </div>
          </div>
        ))}
      </div>
      {pointer([{ x: 520, y: 700 }, { x: 170, y: 548, at: CLICK, click: true }, { x: 420, y: 720, at: 4600 }], { size: 34 })}
    </div>
    </div>
  );
}
