export const meta = {
  name: 'birthday-offer',
  description: 'A personal birthday offer video on the brand colour: confetti drifts down and keeps swaying, "Happy birthday," rises in word by word and the customer\'s name pops in letter by letter, the discount counts up, the gift photo swings in and floats, and the birthday code springs in before everything fades and the loop restarts. Colours come from loopwind.json: primary, primary-foreground, background and foreground',
  type: 'video',
  size: { width: 1080, height: 1080 },
  // everything has arrived by 2.6s, holds, then fades out from 5.4s so the loop restarts cleanly
  video: { fps: 30, duration: 6 },
  props: {
    greeting: 'string?',
    name: 'string?',
    giftLabel: 'string?',
    brand: 'string?',
    discount: 'string?',
    detail: 'string?',
    code: 'string?',
    expires: 'string?',
    photo: 'string?',
  },
};

// Confetti: [x, y, w, h, rotate, opacity]
const CONFETTI = [
  [610, 70, 18, 44, 24, 0.9], [760, 140, 14, 34, -30, 0.5], [930, 90, 20, 46, 60, 0.8], [990, 260, 14, 30, 15, 0.4],
  [520, 220, 12, 28, -50, 0.35], [880, 330, 16, 38, -12, 0.6], [470, 90, 12, 26, 80, 0.5], [1010, 520, 14, 34, 40, 0.5],
  [560, 1000, 16, 36, 35, 0.5],
];

export default function BirthdayOffer({
  tw,
  fit,
  image,
  split,
  count,
  frame,
  greeting = 'Happy birthday,',
  name = 'Jonas',
  giftLabel = 'Your gift this week:',
  brand = 'Lumen Skin',
  discount = '25% off',
  detail = 'anything you like, on us.',
  code = 'HBD-JONAS',
  expires = 'Valid all week',
  photo = 'candles.jpg',
}) {
  // Text from props is sized with fit(), so longer languages shrink instead of overflowing
  const fs = (text, width, max, min, className, lines = 1) => fit(text, { width, lines, max, min, className }).fontSize;
  const src = image(photo);
  const ms = (frame / 30) * 1000;
  // Lines drawn with split() are measured a little narrower than their box: split() puts a fixed
  // 0.25em gap between words, which runs a few px wider than the measured text
  // The name is the big line; the greeting reads as its lead-in, never bigger than ~55% of it
  const nameSize = fs(`${name}!`, 880, 170, 70, 'font-bold tracking-tighter');
  const greetSize = Math.min(fs(greeting, 870, 96, 44, 'font-bold tracking-tight'), Math.max(44, Math.round(nameSize * 0.56)));
  // The discount counts up when it starts with a number ("25% off" → 0…25 + "% off")
  const m = String(discount).match(/^(\D*)(\d+(?:\.\d+)?)(.*)$/);
  const discountNode = m
    ? count(parseFloat(m[2]), { from: 0, prefix: m[1], suffix: m[3], decimals: m[2].includes('.') ? 1 : 0, start: 1400, duration: 1000, ease: 'out-cubic' })
    : discount;
  const float = Math.sin((ms / 6000) * Math.PI * 2) * 8;

  return (
    <div style={tw('flex w-full h-full bg-primary')}>
    <div style={tw('flex flex-col w-full h-full relative px-20 pt-20 pb-20 exit-fade-out/5400/500')}>
      {CONFETTI.map(([x, y, w, h, r, o], i) => (
        <div key={i} style={{ ...tw(`flex absolute ease-out enter-fade-in-down/${150 + i * 70}/900`), left: x, top: y }}>
          <div style={{ ...tw('flex rounded-sm bg-primary-foreground'), width: w, height: h, opacity: o, transform: `rotate(${r + Math.sin(ms / 700 + i * 1.7) * 10}deg)` }} />
        </div>
      ))}

      <span style={{ ...tw('font-bold tracking-tight text-primary-foreground ease-out enter-fade-in/0/600'), fontSize: fs(brand, 920, 30, 18, 'font-bold tracking-tight') }}>{brand}</span>
      <div style={{ ...tw('flex font-bold tracking-tight text-primary-foreground mt-16'), width: 920, fontSize: greetSize, lineHeight: 1, fontStyle: 'italic', whiteSpace: 'nowrap' }}>
        {split(greeting, { by: 'words', preset: 'rise', start: 300, stagger: 90 })}
      </div>
      <div style={{ ...tw('flex mt-3 font-bold tracking-tighter text-primary-foreground leading-none'), width: 920, height: 170, alignItems: 'center', fontSize: nameSize, whiteSpace: 'nowrap' }}>
        {split(`${name}!`, { by: 'chars', preset: 'rise', start: 700, stagger: 45, ease: 'spring' })}
      </div>

      <div style={tw('flex flex-1')} />

      <div style={tw('flex items-end justify-between')}>
        <div style={tw('flex flex-col')}>
          <span style={{ ...tw('text-primary-foreground/80 ease-out enter-fade-in-up/1250/600'), fontSize: fs(giftLabel, 540, 30, 18, '') }}>{giftLabel}</span>
          <span style={{ ...tw('flex font-bold tracking-tighter text-primary-foreground ease-out enter-fade-in-up/1350/600'), fontSize: fs(discount, 540, 120, 56, 'font-bold tracking-tighter'), lineHeight: 1 }}>{discountNode}</span>
          <span style={{ ...tw('text-primary-foreground/80 mt-2 ease-out enter-fade-in-up/1700/600'), fontSize: fs(detail, 540, 30, 18, '', 2), maxWidth: 540 }}>{detail}</span>
          <div style={tw('flex items-center gap-6 mt-10 px-8 py-5 rounded-2xl bg-background self-start ease-spring enter-zoom-in/2000/700')}>
            <span style={{ ...tw('font-bold tracking-widest text-foreground'), fontSize: fs(code, 476, 40, 22, 'font-bold tracking-widest') }}>
              {split(code, { by: 'chars', preset: 'typewriter', start: 2200, stagger: 55 })}
            </span>
          </div>
          <span style={{ ...tw('text-primary-foreground/70 mt-4 ease-out enter-fade-in/2700/600'), fontSize: fs(expires, 540, 24, 16, '') }}>{expires}</span>
        </div>
        <div style={tw('flex ease-spring enter-fade-in-left/900/1000')}>
          <div
            style={{
              ...tw('flex rounded-3xl overflow-hidden'),
              width: 330,
              height: 410,
              transform: `translateY(${float}px) rotate(${4 + Math.sin((ms / 6000) * Math.PI * 2) * 1.5}deg)`,
              boxShadow: '0 30px 60px rgba(0,0,0,0.25)',
            }}
          >
            <img src={src} style={{ width: 330, height: 410, objectFit: 'cover' }} />
          </div>
        </div>
      </div>
    </div>
    </div>
  );
}
