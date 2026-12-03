export const meta = {
  name: 'last-chance-loop',
  description: 'A seamless 9:16 urgency loop on your brand\'s darkest colour: a huge headline, the product beating like a pulse, a clock whose second hand ticks a full turn per loop, the deadline and a pulsing CTA. The headline is a prop. Colours come from loopwind.json: background, foreground, primary, primary-foreground, muted and muted-foreground',
  type: 'video',
  size: { width: 1080, height: 1920 },
  // 12 clock ticks of 500ms = one full turn; the pulse beats every 1000ms
  video: { fps: 30, duration: 6 },
  props: {
    headline: 'string?',
    brand: 'string?',
    name: 'string?',
    price: 'string?',
    ends: 'string?',
    cta: 'string?',
    photo: 'string?',
  },
};

const W = 1080;
const PAD = 72;
const TICK = 500;
const BEAT = 1000;
const PHOTO = 560;

function brightness(color) {
  const h = String(color || '').replace('#', '');
  if (!/^[0-9a-f]{3}([0-9a-f]{3})?$/i.test(h)) return 1;
  const f = h.length === 3 ? h.split('').map((x) => x + x).join('') : h;
  const [r, g, b] = [0, 2, 4].map((i) => parseInt(f.slice(i, i + 2), 16) / 255);
  return 0.299 * r + 0.587 * g + 0.114 * b;
}

// A double heartbeat that is ~0 at the start and end of every beat, so the loop has no jump
function pulse(ms) {
  const x = ms % BEAT;
  return Math.exp(-Math.pow((x - 160) / 55, 2)) + 0.55 * Math.exp(-Math.pow((x - 360) / 60, 2));
}

export default function LastChanceLoop({
  tw,
  fit,
  image,
  config,
  frame,
  headline = 'Last chance.',
  brand = 'Northwind',
  name = 'Jelly Webcam Bar',
  price = '$59',
  ends = 'Sale ends tonight',
  cta = 'Get it before it’s gone',
  photo = 'jelly-webcam.jpg',
}) {
  const c = config.colors;
  const src = image(photo);
  const ms = (frame / 30) * 1000;

  // Urgency is dark: the darker of background/foreground is the canvas
  const darkBg = brightness(c.background) < brightness(c.foreground);
  const bg = darkBg ? 'background' : 'foreground';
  const ink = darkBg ? 'foreground' : 'background';
  // The brand colour carries the urgency when it stands out on the canvas, else the ink colour
  const urg = Math.abs(brightness(c.primary) - brightness(c[bg])) > 0.25 ? 'primary' : ink;
  const urgFg = urg === 'primary' ? 'primary-foreground' : bg;

  const beat = pulse(ms);
  // Second hand: 30° per tick with a quick overshoot settle
  const tick = Math.floor(ms / TICK);
  const within = (ms % TICK) / 120;
  const settle = within < 1 ? 1 - Math.exp(-within * 5) * Math.cos(within * 9) : 1;
  const angle = (tick - 1 + settle) * 30 + 30;

  const words = headline.split(' ').filter(Boolean);

  return (
    <div style={tw(`flex w-full h-full relative bg-${bg}`)}>
      <span style={{ ...fit(brand, { width: 600, lines: 1, max: 36, min: 22, className: `absolute font-bold tracking-tight text-${ink}` }), left: PAD, top: 230 }}>{brand}</span>

      {/* Headline, last word in the urgency colour */}
      <div style={{ ...tw('flex flex-wrap absolute items-end'), left: PAD, top: 290, width: W - PAD * 2, height: 370, alignContent: 'flex-end' }}>
        {(() => {
          const { fontSize } = fit(headline, { width: W - PAD * 2, height: 370, lines: 2, max: 210, min: 90, className: 'font-bold tracking-tighter leading-none' });
          return words.map((w, i) => (
            <span key={i} style={{ ...tw(`font-bold tracking-tighter text-${i === words.length - 1 ? urg : ink}`), fontSize, lineHeight: 1, marginRight: fontSize * 0.24 }}>
              {w}
            </span>
          ));
        })()}
      </div>

      {/* Product, beating */}
      <div
        style={{
          ...tw('flex absolute rounded-[48px] overflow-hidden bg-muted'),
          left: (W - PHOTO) / 2,
          top: 700,
          width: PHOTO,
          height: PHOTO,
          transform: `scale(${1 + beat * 0.028})`,
          boxShadow: '0 30px 80px rgba(0,0,0,0.45)',
        }}
      >
        <img src={src} style={{ width: PHOTO, height: PHOTO, objectFit: 'cover' }} />
      </div>

      {/* Clock + deadline */}
      <div style={{ ...tw('flex absolute items-center gap-6'), left: PAD, top: 1300 }}>
        <svg width="84" height="84" viewBox="0 0 84 84">
          <circle cx="42" cy="42" r="36" fill="none" stroke={c[ink]} strokeWidth="5" />
          {Array.from({ length: 12 }).map((_, i) => {
            const a = (i * Math.PI) / 6;
            return <line key={i} x1={42 + Math.sin(a) * 27} y1={42 - Math.cos(a) * 27} x2={42 + Math.sin(a) * 31} y2={42 - Math.cos(a) * 31} stroke={c[ink]} strokeWidth="3" strokeLinecap="round" />;
          })}
          <line x1="42" y1="42" x2={42 + Math.sin((angle * Math.PI) / 180) * 24} y2={42 - Math.cos((angle * Math.PI) / 180) * 24} stroke={c[urg]} strokeWidth="5" strokeLinecap="round" />
          <circle cx="42" cy="42" r="5" fill={c[urg]} />
        </svg>
        <div style={tw('flex flex-col')}>
          <span style={fit(ends, { width: 800, lines: 1, max: 48, min: 28, className: `font-bold tracking-tight text-${ink}` })}>{ends}</span>
          <span style={fit(`${name} · ${price}`, { width: 800, lines: 1, max: 30, min: 20, className: `text-${ink}/60 mt-2` })}>{name} · {price}</span>
        </div>
      </div>

      {/* CTA, beating with the product */}
      <div
        style={{
          ...tw(`flex absolute items-center justify-center gap-4 rounded-full bg-${urg}`),
          left: PAD,
          top: 1446,
          width: W - PAD * 2,
          height: 116,
          transform: `scale(${1 + beat * 0.03})`,
        }}
      >
        <span style={fit(cta, { width: W - PAD * 2 - 160, lines: 1, max: 46, min: 28, className: `font-bold text-${urgFg}` })}>{cta}</span>
        <svg width="36" height="36" viewBox="0 0 24 24">
          <path d="M5 12 H18 M13 6 L19 12 L13 18" stroke={c[urgFg]} strokeWidth="2.6" fill="none" strokeLinecap="round" strokeLinejoin="round" />
        </svg>
      </div>
    </div>
  );
}
