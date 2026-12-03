export const meta = {
  name: 'webinar-countdown-card',
  description: 'A live webinar announcement with a ticking days-hours-minutes-seconds countdown; a pointer clicks Save your seat and the button turns into a confirmation',
  type: 'video',
  size: { width: 1200, height: 630 },
  video: { fps: 30, duration: 8 },
  props: {
    kicker: 'string?',
    title: 'string?',
    when: 'string?',
    speakers: { type: 'list', optional: true, max: 3, item: { name: 'string', role: 'string' } },
    startsIn: 'string?',
    days: 'number?',
    hours: 'number?',
    minutes: 'number?',
    seconds: 'number?',
    units: 'string[]?',
    registered: 'string?',
    cta: 'string?',
    done: 'string?',
  },
};

const clamp = (v: number) => Math.max(0, Math.min(1, v));
const inOut = (t: number) => (t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2);
const outCubic = (t: number) => 1 - Math.pow(1 - t, 3);
const outBack = (t: number) => 1 + 2.4 * Math.pow(t - 1, 3) + 1.4 * Math.pow(t - 1, 2);
const pad = (n: number) => String(n).padStart(2, '0');

const defaultSpeakers = [
  { name: 'Mara Lindqvist', role: 'Head of Product' },
  { name: 'Dev Okafor', role: 'Solutions Engineer' },
];

export default function WebinarCountdownCard({
  tw,
  fit,
  pointer,
  frame,
  config,
  kicker = 'Live webinar · Free',
  title = 'Automate your month-end close in one afternoon',
  when = 'Thursday, January 22 · 17:00 CET',
  speakers = defaultSpeakers,
  startsIn = 'Starts in',
  days = 3,
  hours = 14,
  minutes = 0,
  seconds = 4,
  units = ['Days', 'Hours', 'Min', 'Sec'],
  registered = '1,248 people registered',
  cta = 'Save your seat',
  done = "You're in. See you there.",
}) {
  const c = config?.colors || {};
  const ms = (frame / 30) * 1000;
  const k = (d: number, dur = 550) => outCubic(clamp((ms - d) / dur));
  const out = 1 - inOut(clamp((ms - 7520) / 450));

  // Countdown: one tick per second of video
  const start = ((days * 24 + hours) * 60 + minutes) * 60 + seconds;
  const tick = Math.floor(ms / 1000);
  const frac = (ms % 1000) / 1000;
  const split = (t: number) => {
    const s = Math.max(0, t);
    return [Math.floor(s / 86400), Math.floor((s % 86400) / 3600), Math.floor((s % 3600) / 60), s % 60];
  };
  const now = split(start - tick);
  const prev = split(start - tick + 1);
  const roll = tick === 0 ? 1 : inOut(clamp(frac / 0.35));

  const CLICK = 4300;
  const clicked = clamp((ms - CLICK) / 350);
  const press = ms > CLICK - 120 && ms < CLICK + 120 ? 0.96 : 1;

  return (
    <div style={tw('flex w-full h-full bg-background relative')}>
      <div style={{ ...tw('flex w-full h-full px-[56px] py-[52px] gap-[48px]'), opacity: out }}>
        {/* Left: event */}
        <div style={tw('flex flex-col flex-1')}>
          <div style={{ ...tw('flex items-center gap-3'), opacity: k(0) }}>
            <div style={{ ...tw('flex w-3 h-3 rounded-full bg-primary'), opacity: 0.45 + 0.55 * (0.5 + 0.5 * Math.cos((ms / 1000) * Math.PI * 2)) }} />
            <span style={fit(kicker, { width: 500, height: 36, max: 26, min: 13, className: 'font-medium text-primary' })}>{kicker}</span>
          </div>
          <div style={{ ...tw('flex mt-6 h-[190px] items-start'), opacity: k(120, 700), transform: `translateY(${(1 - k(120, 700)) * 20}px)` }}>
            <span style={fit(title, { width: 580, height: 190, lines: 3, max: 58, min: 30, className: 'font-bold text-foreground tracking-tight leading-tight text-balance' })}>{title}</span>
          </div>
          <div style={{ ...tw('flex items-center gap-3 mt-4'), opacity: k(400) }}>
            <svg width="24" height="24" viewBox="0 0 24 24">
              <rect x="2" y="4" width="20" height="18" rx="4" fill="none" stroke={c['muted-foreground']} strokeWidth="2" />
              <line x1="2" y1="10" x2="22" y2="10" stroke={c['muted-foreground']} strokeWidth="2" />
              <line x1="8" y1="2" x2="8" y2="6" stroke={c['muted-foreground']} strokeWidth="2" strokeLinecap="round" />
              <line x1="16" y1="2" x2="16" y2="6" stroke={c['muted-foreground']} strokeWidth="2" strokeLinecap="round" />
            </svg>
            <span style={fit(when, { width: 540, max: 24, min: 13, className: 'text-muted-foreground' })}>{when}</span>
          </div>
          <div style={tw('flex flex-col flex-1 justify-end gap-4')}>
            {speakers.slice(0, 3).map((s, i) => {
              const initials = s.name.split(' ').map((w) => w[0]).slice(0, 2).join('');
              return (
                <div key={i} style={{ ...tw('flex items-center gap-4'), opacity: k(600 + i * 150), transform: `translateX(${(1 - k(600 + i * 150)) * -16}px)` }}>
                  <div style={tw('flex w-[52px] h-[52px] rounded-full bg-secondary items-center justify-center')}>
                    <span style={tw('text-[18px] font-semibold text-secondary-foreground')}>{initials}</span>
                  </div>
                  <div style={tw('flex flex-col')}>
                    <span style={fit(s.name, { width: 420, max: 22, min: 14, className: 'font-semibold text-foreground' })}>{s.name}</span>
                    <span style={fit(s.role, { width: 420, max: 18, min: 12, className: 'text-muted-foreground' })}>{s.role}</span>
                  </div>
                </div>
              );
            })}
          </div>
        </div>

        {/* Right: countdown card */}
        <div style={{ ...tw('flex flex-col w-[480px] bg-card border border-border rounded-[28px] p-8'), opacity: k(250, 650), transform: `translateY(${(1 - k(250, 650)) * 24}px)` }}>
          <span style={fit(startsIn, { width: 400, max: 22, min: 13, className: 'font-medium text-muted-foreground' })}>{startsIn}</span>
          <div style={tw('flex gap-3 mt-5')}>
            {now.map((v, i) => {
              const changed = v !== prev[i] && tick > 0;
              const r = changed ? roll : 1;
              return (
                <div key={i} style={tw('flex flex-col flex-1 items-center')}>
                  <div style={tw('flex w-full h-[124px] rounded-2xl bg-muted items-center justify-center overflow-hidden relative')}>
                    {changed && r < 1 && (
                      <span style={{ position: 'absolute', fontSize: 60, fontWeight: 700, color: c.foreground, letterSpacing: -1, top: 24 - r * 70, opacity: 1 - r }}>{pad(prev[i])}</span>
                    )}
                    <span style={{ position: 'absolute', fontSize: 60, fontWeight: 700, color: i === 3 ? c.primary : c.foreground, letterSpacing: -1, top: 24 + (1 - r) * 70, opacity: r }}>{pad(v)}</span>
                  </div>
                  <span style={fit(units[i] || '', { width: 90, max: 17, min: 11, className: 'text-muted-foreground mt-3' })}>{units[i]}</span>
                </div>
              );
            })}
          </div>
          <div style={tw('flex flex-1 items-center gap-4')}>
            <div style={tw('flex')}>
              {[0, 1, 2, 3, 4].map((i) => (
                <div key={i} style={{ display: 'flex', width: 30, height: 30, borderRadius: 15, marginLeft: i ? -9 : 0, border: `3px solid ${c.card}`, backgroundColor: i % 2 ? c['muted-foreground'] : c.secondary }} />
              ))}
            </div>
            <span style={fit(registered, { width: 300, max: 19, min: 12, className: 'text-muted-foreground' })}>{registered}</span>
          </div>
          {/* Button / confirmation */}
          <div style={{ ...tw('flex relative h-[72px]'), transform: `scale(${press})` }}>
            <div style={{ ...tw('flex absolute inset-0 rounded-2xl bg-primary items-center justify-center'), opacity: 1 - clamp(clicked * 1.6) }}>
              <span style={fit(cta, { width: 360, max: 26, min: 15, className: 'font-semibold text-primary-foreground' })}>{cta}</span>
            </div>
            <div style={{ ...tw('flex absolute inset-0 rounded-2xl bg-secondary items-center justify-center gap-3'), opacity: clamp((clicked - 0.3) / 0.7) }}>
              <div style={{ ...tw('flex w-8 h-8 rounded-full bg-primary items-center justify-center'), transform: `scale(${clicked > 0.3 ? outBack(clamp((ms - CLICK - 100) / 450)) : 0})` }}>
                <svg width="18" height="18" viewBox="0 0 18 18">
                  <path d="M4 9.5 L7.5 13 L14 5.5" stroke={c['primary-foreground']} strokeWidth="2.6" fill="none" strokeLinecap="round" strokeLinejoin="round" />
                </svg>
              </div>
              <span style={fit(done, { width: 330, max: 22, min: 13, className: 'font-semibold text-secondary-foreground' })}>{done}</span>
            </div>
          </div>
        </div>
      </div>

      {pointer(
        [
          { x: 1240, y: 700 },
          { x: 1240, y: 700, at: 2900 },
          { x: 960, y: 548, at: CLICK, click: true },
          { x: 1240, y: 700, at: 6200 },
        ],
        { size: 30, color: c.foreground, outline: c.background, rippleColor: c.primary, type: 'hand' }
      )}
    </div>
  );
}
