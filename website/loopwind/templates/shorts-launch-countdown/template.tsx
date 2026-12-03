export const meta = {
  name: 'shorts-launch-countdown',
  description: 'A 9:16 launch countdown for Shorts and Reels: days, hours, minutes and seconds stack as huge numbers, the seconds tick down with rolling digits and roll the minutes over near the end. A runway bar shows how close the launch is, and a finger taps Remind me, which turns into a confirmed reminder. The product, date and starting time are props.',
  type: 'video',
  size: { width: 1080, height: 1920 },
  video: { fps: 30, duration: 10 },
  props: {
    product: 'string?',
    tagline: 'string?',
    when: 'string?',
    days: 'number?',
    hours: 'number?',
    minutes: 'number?',
    seconds: 'number?',
    labels: 'string[]?',
    cta: 'string?',
    ctaDone: 'string?',
    progressLabel: 'string?',
  },
};

const FRAMES = 300;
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

export default function ShortsLaunchCountdown({
  tw,
  fit,
  config,
  frame,
  pointer,
  product = 'Fernway 3.0',
  tagline = 'The planning app, rebuilt from scratch',
  when = 'Thursday · 9:00 PT',
  days = 2,
  hours = 14,
  minutes = 37,
  seconds = 8,
  labels = ['days', 'hours', 'minutes', 'seconds'],
  cta = 'Remind me',
  ctaDone = 'Reminder set',
  progressLabel = 'Almost there',
}) {
  const c = config.colors;
  const f = frame % FRAMES;
  const hl = Math.abs(brightness(c.primary) - brightness(c.background)) > 0.22 ? 'primary' : 'foreground';
  const hlFg = hl === 'primary' ? 'primary-foreground' : 'background';

  // Ticks: one per second
  const tick = Math.floor(f / 30);
  const tickT = easeOut((f % 30) / 9);
  const toSec = (d, h, m, s) => ((d * 24 + h) * 60 + m) * 60 + s;
  const start = toSec(days, hours, minutes, seconds);
  const split = (t) => {
    const d = Math.floor(t / 86400);
    const h = Math.floor((t % 86400) / 3600);
    const m = Math.floor((t % 3600) / 60);
    const s = t % 60;
    return [d, h, m, s];
  };
  const now = split(Math.max(0, start - tick));
  const prev = split(Math.max(0, start - tick + 1));
  const intro = easeOut(f / 10);
  const outro = easeIn((f - (FRAMES - 14)) / 14);

  const TAP = 150;
  const done = f >= TAP;
  const pop = back((f - TAP) / 10);

  // Two rolling digits: the old one slides up and out, the new one comes in from below
  const Roll = ({ v, p, size, color }) => {
    const a = String(v).padStart(2, '0');
    const b = String(p).padStart(2, '0');
    const t = tick > 0 ? tickT : 1;
    return (
      <div style={tw('flex')}>
        {a.split('').map((ch, k) => {
          const changed = ch !== b[k] && t < 1;
          return (
            <div key={k} style={{ ...tw('flex relative overflow-hidden'), width: size * 0.62, height: size * 1.02 }}>
              {changed && (
                <span style={{ ...tw('absolute'), left: 0, top: 0, width: size * 0.62, textAlign: 'center', fontSize: size, fontWeight: 700, lineHeight: 1, letterSpacing: -4, color, transform: `translateY(${-t * size}px)`, opacity: 1 - t }}>{b[k]}</span>
              )}
              <span style={{ ...tw('absolute'), left: 0, top: 0, width: size * 0.62, textAlign: 'center', fontSize: size, fontWeight: 700, lineHeight: 1, letterSpacing: -4, color, transform: `translateY(${changed ? (1 - t) * size : 0}px)`, opacity: changed ? t : 1 }}>{ch}</span>
            </div>
          );
        })}
      </div>
    );
  };

  const BTN = { x: X, y: 1470, w: W, h: 130 };
  const runway = clamp(0.86 + (f / FRAMES) * 0.04);

  return (
    <div style={tw('flex w-full h-full bg-background relative overflow-hidden')}>
      <div style={{ ...tw('flex absolute w-full h-full'), opacity: intro * (1 - outro) }}>
        <div style={{ ...tw('flex items-center gap-5 absolute'), left: X, top: 200, width: W }}>
          <div style={tw(`flex items-center justify-center w-[88px] h-[88px] rounded-[24px] bg-${hl}`)}>
            <svg width="46" height="46" viewBox="0 0 24 24">
              <path d="M12 3c3 2 5 5.5 5 9.5L15 15H9l-2-2.5C7 8.5 9 5 12 3zM9 15l-2.5 3.5M15 15l2.5 3.5M12 15v5" stroke={c[hlFg]} strokeWidth="2" fill="none" strokeLinejoin="round" strokeLinecap="round" />
            </svg>
          </div>
          <div style={tw('flex flex-col flex-1')}>
            <span style={fit(product, { width: 800, max: 52, min: 28, className: 'font-bold tracking-tight text-foreground' })}>{product}</span>
            <span style={fit(tagline, { width: 800, max: 30, min: 18, className: 'text-muted-foreground' })}>{tagline}</span>
          </div>
        </div>

        {/* The countdown */}
        <div style={{ ...tw('flex flex-col absolute'), left: X, top: 400, width: W }}>
          {now.map((v, k) => {
            const ent = easeOut((f - 3 - k * 4) / 14);
            const last = k === 3;
            const size = last ? 250 : 200;
            return (
              <div key={k} style={{ ...tw('flex items-end justify-between'), height: last ? 270 : 214, opacity: ent, transform: `translateX(${(1 - ent) * -60}px)`, borderBottom: last ? 'none' : `2px solid ${c.border}` }}>
                <Roll v={v} p={prev[k]} size={size} color={last ? c[hl] : c.foreground} />
                <span style={{ ...fit(labels[k] || '', { width: 300, max: 44, min: 22, className: 'text-muted-foreground' }), marginBottom: 26 }}>{labels[k] || ''}</span>
              </div>
            );
          })}
        </div>

        {/* Runway */}
        <div style={{ ...tw('flex flex-col absolute'), left: X, top: 1330, width: W, opacity: easeOut((f - 20) / 12) }}>
          <div style={tw('flex justify-between')}>
            <span style={fit(when, { width: 560, max: 32, min: 18, className: 'font-bold text-foreground' })}>{when}</span>
            <span style={fit(progressLabel, { width: 340, max: 30, min: 18, className: 'text-muted-foreground' })}>{progressLabel}</span>
          </div>
          <div style={tw('flex w-full h-[12px] rounded-full bg-muted mt-4')}>
            <div style={{ ...tw(`flex h-full rounded-full bg-${hl}`), width: `${runway * 100 * easeOut((f - 20) / 30)}%` }} />
          </div>
        </div>

        {/* CTA */}
        <div
          style={{
            ...tw(`flex items-center justify-center gap-4 absolute rounded-[32px] ${done ? `bg-${hl}` : 'bg-card'}`),
            left: BTN.x,
            top: BTN.y,
            width: BTN.w,
            height: BTN.h,
            opacity: easeOut((f - 26) / 12),
            transform: `scale(${done ? 0.94 + 0.06 * pop : 1})`,
          }}
        >
          <svg width="44" height="44" viewBox="0 0 24 24">
            {done ? (
              <path d="M5 12.5l4.5 4.5L19 7.5" stroke={c[hlFg]} strokeWidth="3" fill="none" strokeLinecap="round" strokeLinejoin="round" />
            ) : (
              <path d="M6 16V11a6 6 0 0 1 12 0v5l1.5 2h-15zM10 20.5h4" stroke={c['card-foreground']} strokeWidth="2" fill="none" strokeLinejoin="round" strokeLinecap="round" />
            )}
          </svg>
          <span style={fit(done ? ctaDone : cta, { width: 600, max: 46, min: 24, className: `font-bold ${done ? `text-${hlFg}` : 'text-card-foreground'}` })}>{done ? ctaDone : cta}</span>
        </div>

        <div style={{ ...tw('flex absolute w-full h-full'), left: 0, top: 0, opacity: easeOut((f - TAP + 26) / 8) * (1 - easeOut((f - TAP - 18) / 10)) }}>
          {pointer([
            { x: 860, y: 1780 },
            { x: 860, y: 1780, at: ((TAP - 26) / 30) * 1000 },
            { x: 600, y: BTN.y + BTN.h / 2 + 10, at: (TAP / 30) * 1000, click: true },
            { x: 760, y: 1800, at: ((TAP + 28) / 30) * 1000 },
          ], { type: 'touch', size: 64, color: c.foreground, outline: c.background })}
        </div>
      </div>
    </div>
  );
}
