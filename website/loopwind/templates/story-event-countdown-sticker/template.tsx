export const meta = {
  name: 'story-event-countdown-sticker',
  description: 'A 9:16 event story with a countdown sticker: the event title stacks in over a grid of seats that fill up as people say they are going, then a solid rectangular countdown card swings in with days, hours, minutes and seconds ticking in tiles. A finger taps its reminder row, which flips on. Generic story chrome stays in the safe zones. Event, time and counts are props.',
  type: 'video',
  size: { width: 1080, height: 1920 },
  video: { fps: 30, duration: 9 },
  props: {
    account: 'string?',
    time: 'string?',
    title: 'string?',
    subtitle: 'string?',
    when: 'string?',
    going: 'number?',
    goingLabel: 'string?',
    stickerTitle: 'string?',
    days: 'number?',
    hours: 'number?',
    minutes: 'number?',
    seconds: 'number?',
    unitLabels: 'string[]?',
    remind: 'string?',
    reminded: 'string?',
    replyPlaceholder: 'string?',
  },
};

const FRAMES = 270;
const X = 72;
const W = 936;

function rgb(c) {
  const h = String(c || '').replace('#', '');
  const f = h.length === 3 ? h.split('').map((x) => x + x).join('') : h.slice(0, 6);
  return [0, 2, 4].map((i) => parseInt(f.slice(i, i + 2), 16) || 0);
}
const brightness = (c) => {
  const [r, g, b] = rgb(c);
  return (0.299 * r + 0.587 * g + 0.114 * b) / 255;
};
const clamp = (x) => Math.max(0, Math.min(1, x));
const easeOut = (t) => 1 - Math.pow(1 - clamp(t), 3);
const easeIn = (t) => Math.pow(clamp(t), 2.4);
const back = (t) => {
  t = clamp(t);
  return 1 + 2.4 * Math.pow(t - 1, 3) + 1.4 * Math.pow(t - 1, 2);
};

export default function StoryEventCountdownSticker({
  tw,
  fit,
  config,
  frame,
  pointer,
  counter,
  account = 'northloop',
  time = '45m',
  title = 'Live Q&A with the founders',
  subtitle = 'Bring your hardest questions about the 2.0 roadmap',
  when = 'Thu 14 March · 18:00 CET',
  going = 1240,
  goingLabel = 'going',
  stickerTitle = 'Live Q&A starts in',
  days = 1,
  hours = 6,
  minutes = 42,
  seconds = 9,
  unitLabels = ['days', 'hrs', 'min', 'sec'],
  remind = 'Remind me',
  reminded = 'Reminder on',
  replyPlaceholder = 'Send message',
}) {
  const c = config.colors;
  const f = frame % FRAMES;
  const hl = Math.abs(brightness(c.primary) - brightness(c.background)) > 0.22 ? 'primary' : 'foreground';
  const hlFg = hl === 'primary' ? 'primary-foreground' : 'background';
  const hlC = Math.abs(brightness(c.primary) - brightness(c.card)) > 0.22 ? 'primary' : 'card-foreground';
  const hlCFg = hlC === 'primary' ? 'primary-foreground' : 'card';

  const intro = easeOut(f / 8);
  const outro = easeIn((f - (FRAMES - 12)) / 12);
  const STK = 54;
  const swing = back((f - STK) / 18);
  const TAP = 150;
  const on = f >= TAP + 2;
  const knob = on ? back((f - TAP - 2) / 10) : 0;

  const start = ((days * 24 + hours) * 60 + minutes) * 60 + seconds;
  const tick = Math.floor(f / 30);
  const tt = start - tick;
  const parts = [Math.floor(tt / 86400), Math.floor((tt % 86400) / 3600), Math.floor((tt % 3600) / 60), tt % 60];
  const pulse = 1 + 0.06 * (1 - easeOut((f % 30) / 8));

  // Seats: a grid that fills as people join
  const COLS = 14;
  const ROWS = 6;
  const filled = Math.floor(clamp((f - 6) / 120) * COLS * ROWS * 0.82);

  const CARD = { x: 112, y: 1050, w: 856 };

  return (
    <div style={tw('flex w-full h-full bg-background relative overflow-hidden')}>
      <div style={{ ...tw('flex absolute w-full h-full'), opacity: intro * (1 - outro) }}>
        {/* Event */}
        <div style={{ ...tw('flex flex-col absolute'), left: X, top: 270, width: W }}>
          <span style={{ ...fit(when, { width: W, max: 36, min: 20, className: `font-bold text-${hl}` }), opacity: easeOut((f - 2) / 10) }}>{when}</span>
          <div style={{ ...tw('flex mt-4'), height: 300 }}>
            <span style={{ ...fit(title, { width: W, height: 300, lines: 3, max: 120, min: 52, className: 'font-bold tracking-tighter leading-none text-foreground' }), opacity: easeOut((f - 5) / 12), transform: `translateY(${(1 - easeOut((f - 5) / 14)) * 40}px)` }}>{title}</span>
          </div>
          <div style={{ ...tw('flex mt-4'), height: 90 }}>
            <span style={{ ...fit(subtitle, { width: W, height: 90, lines: 2, max: 34, min: 20, className: 'leading-snug text-muted-foreground' }), opacity: easeOut((f - 12) / 12) }}>{subtitle}</span>
          </div>
        </div>

        {/* Seats */}
        <div style={{ ...tw('flex flex-col absolute'), left: X, top: 760, width: W }}>
          <div style={{ ...tw('flex flex-wrap'), width: W, gap: 10 }}>
            {Array.from({ length: COLS * ROWS }, (_, k) => {
              const order = (k * 37) % (COLS * ROWS);
              const isOn = order < filled;
              return <div key={k} style={tw(`flex w-[57px] h-[24px] rounded-[7px] ${isOn ? 'bg-muted-foreground' : 'bg-muted'}`)} />;
            })}
          </div>
        </div>
        <div style={{ ...tw('flex items-baseline gap-3 absolute'), left: X, top: 990, width: W, opacity: easeOut((f - 8) / 10) }}>
          <span style={tw('flex text-[44px] font-bold text-foreground')}>{counter(going * clamp((f - 6) / 120) ** 0.8, { decimals: 0 })}</span>
          <span style={fit(goingLabel, { width: 300, max: 32, min: 18, className: 'text-muted-foreground' })}>{goingLabel}</span>
        </div>

        {/* Countdown sticker */}
        <div
          style={{
            ...tw('flex flex-col absolute rounded-[40px] bg-card p-10'),
            left: CARD.x,
            top: CARD.y + 40,
            width: CARD.w,
            opacity: clamp(swing * 2),
            transform: `rotate(${2 - (1 - swing) * 14}deg) scale(${0.75 + 0.25 * swing})`,
            boxShadow: '0 30px 70px rgba(0,0,0,0.4)',
          }}
        >
          <span style={{ ...fit(stickerTitle, { width: CARD.w - 80, max: 42, min: 22, className: 'font-bold text-card-foreground' }), alignSelf: 'center' }}>{stickerTitle}</span>
          <div style={tw('flex gap-4 mt-8')}>
            {parts.map((v, k) => (
              <div key={k} style={tw('flex flex-col items-center flex-1 gap-2')}>
                <div style={tw(`flex items-center justify-center w-full h-[150px] rounded-[24px] ${k === 3 ? `bg-${hlC}` : 'bg-secondary'}`)}>
                  <span style={{ fontSize: 88, fontWeight: 700, letterSpacing: -3, color: k === 3 ? c[hlCFg] : c['secondary-foreground'], transform: k === 3 ? `scale(${pulse})` : 'none' }}>{String(v).padStart(2, '0')}</span>
                </div>
                <span style={tw('text-[26px] text-muted-foreground')}>{unitLabels[k] || ''}</span>
              </div>
            ))}
          </div>
          <div style={tw('flex items-center justify-between mt-8 px-8 h-[104px] rounded-[24px] bg-secondary')}>
            <span style={fit(on ? reminded : remind, { width: 520, max: 36, min: 20, className: 'font-bold text-secondary-foreground' })}>{on ? reminded : remind}</span>
            <div style={{ ...tw(`flex items-center rounded-full ${on ? `bg-${hlC}` : 'bg-border'}`), width: 96, height: 56, padding: 6 }}>
              <div style={{ ...tw(`flex rounded-full ${on ? `bg-${hlCFg}` : 'bg-muted-foreground'}`), width: 44, height: 44, transform: `translateX(${40 * knob}px)` }} />
            </div>
          </div>
        </div>

        <div style={{ ...tw('flex absolute w-full h-full'), left: 0, top: 0, opacity: easeOut((f - TAP + 26) / 8) * (1 - easeOut((f - TAP - 18) / 10)) }}>
          {pointer([
            { x: 900, y: 1720 },
            { x: 900, y: 1720, at: ((TAP - 26) / 30) * 1000 },
            { x: 820, y: CARD.y + 40 + 470, at: (TAP / 30) * 1000, click: true },
            { x: 900, y: 1740, at: ((TAP + 28) / 30) * 1000 },
          ], { type: 'touch', size: 64, color: c.foreground, outline: c.background })}
        </div>
      </div>

      {/* Story chrome */}
      <div style={{ ...tw('flex absolute h-[8px] rounded-full overflow-hidden'), left: 32, top: 40, width: 1016 }}>
        <div style={{ ...tw('flex absolute w-full h-full bg-foreground'), left: 0, top: 0, opacity: 0.25 }} />
        <div style={{ ...tw('flex h-full bg-foreground'), width: `${(f / FRAMES) * 100}%` }} />
      </div>
      <div style={{ ...tw('flex items-center gap-5 absolute'), left: 32, top: 82, width: 1016 }}>
        <div style={tw(`flex items-center justify-center w-[76px] h-[76px] rounded-[22px] bg-${hl}`)}>
          <span style={tw(`text-[38px] font-bold text-${hlFg}`)}>{String(account)[0].toUpperCase()}</span>
        </div>
        <span style={fit(account, { width: 500, max: 36, min: 22, className: 'font-bold text-foreground' })}>{account}</span>
        <span style={tw('text-[32px] text-muted-foreground')}>{time}</span>
        <svg width="44" height="44" viewBox="0 0 24 24" style={{ marginLeft: 'auto' }}>
          <path d="M6 6l12 12M18 6L6 18" stroke={c.foreground} strokeWidth="2.2" strokeLinecap="round" />
        </svg>
      </div>
      <div style={{ ...tw('flex items-center gap-6 absolute'), left: 32, top: 1770, width: 1016 }}>
        <div style={tw('flex items-center flex-1 h-[100px] px-10 rounded-[32px] bg-card')}>
          <span style={fit(replyPlaceholder, { width: 600, max: 32, min: 20, className: 'text-muted-foreground' })}>{replyPlaceholder}</span>
        </div>
        <svg width="56" height="56" viewBox="0 0 24 24">
          <path d="M12 20s-7-4.4-7-10a4 4 0 0 1 7-2.6A4 4 0 0 1 19 10c0 5.6-7 10-7 10z" stroke={c.foreground} strokeWidth="1.8" fill="none" strokeLinejoin="round" />
        </svg>
        <svg width="56" height="56" viewBox="0 0 24 24">
          <path d="M21 3L10 14M21 3l-7 18-4-7-7-4z" stroke={c.foreground} strokeWidth="1.8" fill="none" strokeLinejoin="round" />
        </svg>
      </div>
    </div>
  );
}
