export const meta = {
  name: 'new-arrival-drop-date',
  description: 'A 9:16 drop-countdown story in your brand colours: "Dropping Friday." on the brand colour over a blurred, hidden product while the hours tick down 72, 48, 24, then the background turns, the product comes into focus under "Out now." with its name, price and Shop the drop, and the brand colour wipes back down to loop. Text stays clear of the story UI. Colours come from loopwind.json: primary, primary-foreground, background, foreground, card and muted-foreground',
  type: 'video',
  size: { width: 1080, height: 1920 },
  video: { fps: 30, duration: 7.5 },
  props: {
    brand: 'string?',
    teaser: 'string?',
    countdown: 'number[]?',
    unit: 'string?',
    until: 'string?',
    launched: 'string?',
    name: 'string?',
    price: 'number?',
    photo: 'string?',
    cta: 'string?',
  },
};

const money = (n) => '$' + (Number.isInteger(n) ? n : n.toFixed(2));
const clamp = (x) => Math.max(0, Math.min(1, x));
const easeOut = (t) => 1 - Math.pow(1 - t, 3);
const easeInOut = (t) => (t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2);
const spring = (t) => (t >= 1 ? 1 : 1 - Math.pow(1 - t, 3) * Math.cos(t * Math.PI * 2.2) * (1 - t * 0.2));

const FPS = 30;
const TOTAL = 7500;
// Timeline (ms)
const TICK = { start: 900, step: 750 };
const REVEAL = 3300; // background turns and the product comes into focus
const WIPE_BACK = TOTAL - 550; // the brand colour wipes back down for the loop
// Story safe area
const X = 72;
const W = 1080 - 2 * X;
const ARCH = { y: 590, h: 750 };

export default function NewArrivalDropDate({
  tw,
  fit,
  image,
  config,
  frame,
  brand = 'Pastel Desk Co.',
  teaser = 'Dropping Friday.',
  countdown = [72, 48, 24],
  unit = 'h',
  until = 'until the drop',
  launched = 'Out now.',
  name = 'Tiny Retro PC Case',
  price = 149,
  photo = 'pc-case.jpg',
  cta = 'Shop the drop',
}) {
  const c = config.colors;
  const src = image(photo);
  const ms = ((frame / FPS) * 1000) % TOTAL;
  const fs = (text, width, max, min, className, lines = 1) => fit(text, { width, lines, max, min, className }).fontSize;

  const revealed = ms >= REVEAL;
  const turn = easeInOut(clamp((ms - REVEAL) / 650)); // background turns from primary to background
  const focus = easeOut(clamp((ms - REVEAL - 100) / 900)); // blur clears
  const back = easeInOut(clamp((ms - WIPE_BACK) / 500)); // primary wipes down over everything
  const intro = easeOut(clamp(ms / 600));

  // Countdown: which number is showing, and its pop
  const ticks = countdown.slice(0, 4);
  const k = Math.min(ticks.length - 1, Math.max(0, Math.floor((ms - TICK.start) / TICK.step)));
  const tickT = clamp((ms - TICK.start - k * TICK.step) / 350);
  const tickOut = clamp((ms - (REVEAL - 250)) / 250);
  const tickVis = ms >= TICK.start ? 1 - tickOut : 0;

  const ink = revealed && turn > 0.5 ? 'foreground' : 'primary-foreground';
  const headSize = fs(teaser, W, 136, 60, 'font-bold tracking-tighter', 2);
  const launchSize = fs(launched, W, 190, 72, 'font-bold tracking-tighter');

  const rise = (delay) => {
    const t = easeOut(clamp((ms - REVEAL - 350 - delay) / 650));
    return { opacity: t, transform: `translateY(${(1 - t) * 30}px)` };
  };

  return (
    <div style={tw('flex w-full h-full bg-primary relative overflow-hidden')}>
      {/* The background turns: it rises up from the bottom over the brand colour */}
      <div style={{ ...tw('flex absolute left-0 w-full bg-background'), top: 1920 * (1 - turn), height: 1920 }} />

      {/* Brand */}
      <div style={{ ...tw('flex items-center gap-3 absolute'), left: X, top: 150, opacity: intro }}>
        <div style={tw(`flex w-10 h-10 rounded-full items-center justify-center ${ink === 'foreground' ? 'bg-primary' : 'bg-primary-foreground'}`)}>
          <div style={tw(`flex w-3 h-3 rounded-full ${ink === 'foreground' ? 'bg-primary-foreground' : 'bg-primary'}`)} />
        </div>
        <span style={{ ...tw(`font-bold tracking-tight text-${ink}`), fontSize: fs(brand, 600, 34, 20, 'font-bold tracking-tight') }}>{brand}</span>
      </div>

      {/* Headline: the teaser, then "Out now." */}
      <div style={{ ...tw('flex absolute'), left: X, top: 240, width: W, height: 300, alignItems: 'flex-start' }}>
        {!revealed || turn < 0.5 ? (
          <span
            style={{
              ...tw('font-bold tracking-tighter text-primary-foreground'),
              fontSize: headSize,
              lineHeight: 0.98,
              opacity: intro * (1 - clamp((ms - REVEAL) / 250)),
              transform: `translateY(${(1 - intro) * 40}px)`,
            }}
          >
            {teaser}
          </span>
        ) : (
          <span
            style={{
              ...tw('font-bold tracking-tighter text-foreground'),
              fontSize: launchSize,
              lineHeight: 1,
              opacity: easeOut(clamp((ms - REVEAL - 300) / 500)),
              transform: `scale(${0.9 + 0.1 * spring(clamp((ms - REVEAL - 300) / 700))})`,
              transformOrigin: 'left top',
            }}
          >
            {launched}
          </span>
        )}
      </div>

      {/* The product: blurred and hidden behind the brand colour, then in focus */}
      <div
        style={{
          ...tw('flex absolute overflow-hidden bg-card'),
          left: X,
          top: ARCH.y + (1 - intro) * 80,
          width: W,
          height: ARCH.h,
          borderRadius: `${W / 2}px ${W / 2}px 40px 40px`,
          opacity: intro,
        }}
      >
        <img
          src={src}
          style={{
            position: 'absolute',
            left: 0,
            top: (ARCH.h - W * 1.25) / 2,
            width: W,
            height: W * 1.25,
            objectFit: 'cover',
            filter: `blur(${(1 - focus) * 36}px)`,
            transform: `scale(${1.12 - 0.12 * focus})`,
          }}
        />
        <div style={{ ...tw('flex absolute inset-0 bg-primary'), opacity: 0.55 * (1 - focus) }} />
        {/* Countdown over the hidden product */}
        <div style={{ ...tw('flex flex-col absolute inset-0 items-center justify-center'), opacity: tickVis }}>
          <div style={{ ...tw('flex items-baseline'), transform: `scale(${0.7 + 0.3 * spring(tickT)})` }}>
            <span style={{ ...tw('font-bold tracking-tighter text-primary-foreground'), fontSize: 260, lineHeight: 1 }}>{ticks[k]}</span>
            <span style={{ ...tw('font-bold text-primary-foreground'), fontSize: 120, lineHeight: 1 }}>{unit}</span>
          </div>
          <span style={{ ...tw('text-primary-foreground mt-2'), fontSize: fs(until, W - 120, 44, 24, '') }}>{until}</span>
        </div>
      </div>

      {/* After the reveal: name, price and CTA */}
      <div style={{ ...tw('flex flex-col absolute'), left: X, top: ARCH.y + ARCH.h + 40, width: W }}>
        <div style={{ ...tw('flex items-end justify-between'), width: W }}>
          <div style={{ ...tw('flex'), width: 660, ...rise(0) }}>
            <span style={fit(name, { width: 660, lines: 1, max: 64, min: 32, className: 'font-bold tracking-tight text-foreground' })}>{name}</span>
          </div>
          <span style={{ ...tw('text-6xl font-bold text-foreground'), ...rise(60) }}>{money(price)}</span>
        </div>
        <div style={{ ...tw('flex items-center self-start gap-4 mt-8 px-12 py-6 rounded-full bg-primary'), ...rise(160) }}>
          <span style={{ ...tw('font-bold text-primary-foreground'), fontSize: fs(cta, 600, 38, 22, 'font-bold') }}>{cta}</span>
          <svg width="36" height="36" viewBox="0 0 24 24">
            <path d="M5 12 H18 M13 6 L19 12 L13 18" stroke={c['primary-foreground']} strokeWidth="2.6" fill="none" strokeLinecap="round" strokeLinejoin="round" />
          </svg>
        </div>
      </div>

      {/* Loop: the brand colour wipes back down over everything, which is where the video starts */}
      <div style={{ ...tw('flex absolute left-0 w-full bg-primary'), top: -1920 * (1 - back), height: 1920 }} />
    </div>
  );
}
