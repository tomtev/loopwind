export const meta = {
  name: 'limited-edition-loop',
  description: "A seamless square small-batch loop on your darkest brand colour: the product breathes beneath a big headline while its serial number spins like a slot machine, locks in digit by digit (No. 0388 / 1000), holds, then releases and spins again. Headline and numbers are editable.",
  type: 'video',
  size: { width: 1080, height: 1080 },
  // Digits lock 250–850ms, hold, unlock 4300–4700ms and roll into the loop point
  video: { fps: 30, duration: 5 },
  props: {
    headline: 'string?',
    number: 'number?',
    total: 'number?',
    note: 'string?',
    photo: 'string?',
  },
};

const W = 1080;
const PAD = 72;
const DUR = 5000;
const PHOTO = 500;

const clamp = (x) => Math.max(0, Math.min(1, x));
const seg = (ms, a, b) => clamp((ms - a) / (b - a));
const outQuart = (t) => 1 - Math.pow(1 - t, 4);

function brightness(color) {
  const h = String(color || '').replace('#', '');
  if (!/^[0-9a-f]{3}([0-9a-f]{3})?$/i.test(h)) return 1;
  const f = h.length === 3 ? h.split('').map((x) => x + x).join('') : h;
  const [r, g, b] = [0, 2, 4].map((i) => parseInt(f.slice(i, i + 2), 16) / 255);
  return 0.299 * r + 0.587 * g + 0.114 * b;
}

export default function LimitedEditionLoop({
  tw,
  fit,
  image,
  config,
  frame,
  headline = 'Small batch.',
  number = 388,
  total = 1000,
  note = 'Each one numbered. Never remade.',
  photo = 'floppy-reader.jpg',
}) {
  const c = config.colors;
  const src = image(photo);
  const ms = (frame / 30) * 1000;

  const darkBg = brightness(c.background) < brightness(c.foreground);
  const bg = darkBg ? 'background' : 'foreground';
  const ink = darkBg ? 'foreground' : 'background';
  const hl = Math.abs(brightness(c.primary) - brightness(c[bg])) > 0.25 ? 'primary' : ink;

  const width = String(total).length;
  const digits = String(number).padStart(width, '0').split('');
  const totalText = ` / ${total}`;

  // Digit box size: the widest digit string at the size fit() allows
  const DIGIT_H = 150;
  const digitSize = fit('0'.repeat(digits.length) + totalText, { width: W - PAD * 2 - 120, height: DIGIT_H, lines: 1, max: 140, min: 60, className: 'font-bold tracking-tight' }).fontSize;
  const cellW = digitSize * 0.68;

  // The product breathes once per loop
  const breathe = 1 + 0.025 * (0.5 - 0.5 * Math.cos((2 * Math.PI * ms) / DUR));

  return (
    <div style={tw(`flex w-full h-full relative bg-${bg}`)}>
      <div
        style={{
          ...tw('flex absolute rounded-[40px] overflow-hidden bg-muted'),
          left: (W - PHOTO) / 2,
          top: 72,
          width: PHOTO,
          height: PHOTO,
          transform: `scale(${breathe})`,
          boxShadow: '0 30px 80px rgba(0,0,0,0.45)',
        }}
      >
        <img src={src} style={{ width: PHOTO, height: PHOTO, objectFit: 'cover' }} />
      </div>

      <div style={{ ...tw('flex absolute justify-center'), left: PAD, top: 616, width: W - PAD * 2, height: 120 }}>
        <span style={fit(headline, { width: W - PAD * 2, height: 120, lines: 1, max: 120, min: 56, className: `font-bold tracking-tighter leading-none text-${ink}` })}>{headline}</span>
      </div>

      {/* Serial: each digit rolls, then locks; they unlock right to left at the end */}
      <div style={{ ...tw('flex absolute items-end justify-center'), left: PAD, top: 760, width: W - PAD * 2, height: DIGIT_H }}>
        <span style={{ ...tw(`font-bold text-${ink}/50`), fontSize: digitSize * 0.42, lineHeight: 1, marginRight: 18, marginBottom: digitSize * 0.12 }}>No.</span>
        {digits.map((d, i) => {
          const lockAt = 250 + i * 180;
          const unlockAt = 4300 + (digits.length - 1 - i) * 110;
          const locked = ms >= lockAt && ms < unlockAt;
          const settle = outQuart(seg(ms, lockAt, lockAt + 220));
          // Rolling digit: changes every 2 frames, deterministic per frame and position
          const rolled = String((Math.floor(frame / 2) * 7 + i * 3 + 5) % 10);
          return (
            <div key={i} style={{ ...tw('flex justify-center'), width: cellW }}>
              <span
                style={{
                  ...tw(`font-bold tracking-tight text-${hl}`),
                  fontSize: digitSize,
                  lineHeight: 1,
                  opacity: locked ? 1 : 0.4,
                  transform: `translateY(${locked ? -18 * (1 - settle) : 0}px)`,
                }}
              >
                {locked ? d : rolled}
              </span>
            </div>
          );
        })}
        <span style={{ ...tw(`font-bold tracking-tight text-${ink}/50`), fontSize: digitSize * 0.5, lineHeight: 1, marginLeft: 12, marginBottom: digitSize * 0.08 }}>{totalText}</span>
      </div>

      <div style={{ ...tw('flex absolute justify-center'), left: PAD, top: 950, width: W - PAD * 2 }}>
        <span style={fit(note, { width: W - PAD * 2, lines: 1, max: 32, min: 20, className: `text-${ink}/60` })}>{note}</span>
      </div>
    </div>
  );
}
