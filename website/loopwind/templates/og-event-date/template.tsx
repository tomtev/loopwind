export const meta = {
  name: 'og-event-date',
  description: 'An animated link preview for an event: a calendar tile with the date, the event name, place and a register button on the left, and the day\'s schedule scrolling past on the right, lighting up each session as it crosses the middle. The schedule moves exactly one round per loop, so it never jumps.',
  type: 'video',
  size: { width: 1200, height: 630 },
  video: { fps: 30, duration: 8 },
  props: {
    organizer: 'string?',
    name: 'string?',
    month: 'string?',
    day: 'string?',
    weekday: 'string?',
    place: 'string?',
    cta: 'string?',
    schedule: '{time: string, title: string, speaker: string}[]?',
  },
};

const clamp = (v) => Math.max(0, Math.min(1, v));
function rgb(c) {
  const h = String(c || '').replace('#', '');
  const f = h.length === 3 ? h.split('').map((x) => x + x).join('') : h.slice(0, 6);
  return [0, 2, 4].map((i) => parseInt(f.slice(i, i + 2), 16) || 0);
}
function mix(a, b, t) {
  const [x, y] = [rgb(a), rgb(b)];
  return '#' + x.map((v, i) => Math.round(v + (y[i] - v) * t).toString(16).padStart(2, '0')).join('');
}
const brightness = (c) => {
  const [r, g, b] = rgb(c);
  return (0.299 * r + 0.587 * g + 0.114 * b) / 255;
};

const defaultSchedule = [
  { time: '09:30', title: 'Opening keynote', speaker: 'Ines Duarte' },
  { time: '10:15', title: 'Shipping on Fridays, safely', speaker: 'Kofi Mensah' },
  { time: '11:00', title: 'The boring database talk', speaker: 'Hanna Virtanen' },
  { time: '12:00', title: 'Lunch on the terrace', speaker: 'Everyone' },
  { time: '13:30', title: 'Design systems at 40 people', speaker: 'Leo Marchetti' },
  { time: '14:30', title: 'Live: build an app in 30 min', speaker: 'Sana Iqbal' },
  { time: '15:30', title: 'Founders panel', speaker: 'Four guests' },
  { time: '17:00', title: 'Drinks by the river', speaker: 'Everyone' },
];

export default function OgEventDate({
  tw,
  fit,
  progress,
  config,
  organizer = 'Northwind presents',
  name = 'Dev Day 2027: build less, ship more',
  month = 'Mar',
  day = '18',
  weekday = 'Thursday',
  place = 'Lisbon and online',
  cta = 'Register free',
  schedule = defaultSchedule,
}) {
  const c = config.colors;
  const hlCard = Math.abs(brightness(c.primary) - brightness(c.card)) > 0.25 ? 'primary' : 'foreground';
  const hlCardFg = hlCard === 'primary' ? 'primary-foreground' : 'background';
  const hl = Math.abs(brightness(c.primary) - brightness(c.background)) > 0.25 ? 'primary' : 'foreground';
  const hlFg = hl === 'primary' ? 'primary-foreground' : 'background';

  const list = schedule.slice(0, 10);
  const ROW = 86;
  const PH = 530;
  const loopH = list.length * ROW;
  const off = progress * loopH;
  const rows = [...list, ...list, ...list];
  const mid = PH / 2;

  return (
    <div style={tw('flex w-full h-full bg-background items-center px-16 gap-12')}>
      <div style={{ ...tw('flex flex-col'), width: 560, height: PH }}>
        <span style={fit(organizer, { width: 500, max: 24, min: 16, className: 'font-semibold text-muted-foreground' })}>{organizer}</span>
        <div style={{ ...tw('flex mt-3'), width: 560 }}>
          <span style={fit(name, { width: 560, height: 170, lines: 3, max: 64, min: 34, className: 'font-bold tracking-tight text-foreground text-balance', lineHeight: 1.04 })}>{name}</span>
        </div>
        <div style={tw('flex flex-1 items-center gap-7')}>
          {/* Calendar tile */}
          <div style={{ ...tw('flex flex-col rounded-3xl overflow-hidden bg-card'), width: 150, height: 164, border: `1px solid ${c.border}`, boxShadow: '0 16px 40px rgba(0,0,0,0.22)' }}>
            <div style={tw(`flex items-center justify-center h-11 bg-${hlCard}`)}>
              <span style={fit(month, { width: 120, max: 22, min: 14, className: `font-bold text-${hlCardFg}` })}>{month}</span>
            </div>
            <div style={tw('flex flex-1 items-center justify-center')}>
              <span style={fit(day, { width: 120, max: 76, min: 30, className: 'font-bold tracking-tighter text-card-foreground', lineHeight: 1 })}>{day}</span>
            </div>
          </div>
          <div style={tw('flex flex-col')}>
            <span style={fit(weekday, { width: 340, max: 32, min: 20, className: 'font-bold text-foreground' })}>{weekday}</span>
            <div style={tw('flex items-center gap-2 mt-2')}>
              <svg width="20" height="20" viewBox="0 0 24 24">
                <path d="M12 21 C12 21 5 14.5 5 9.5 A7 7 0 0 1 19 9.5 C19 14.5 12 21 12 21 Z" fill={c['muted-foreground']} />
                <circle cx="12" cy="9.5" r="2.6" fill={c.background} />
              </svg>
              <span style={fit(place, { width: 310, max: 24, min: 15, className: 'text-muted-foreground' })}>{place}</span>
            </div>
          </div>
        </div>
        <div style={tw('flex')}>
          <div style={tw(`flex items-center gap-3 px-8 py-4 rounded-2xl bg-${hl}`)}>
            <span style={fit(cta, { width: 260, max: 24, min: 16, className: `font-bold text-${hlFg}` })}>{cta}</span>
            <svg width="20" height="20" viewBox="0 0 24 24">
              <path d="M5 12 H18 M13 6 L19 12 L13 18" stroke={c[hlFg]} strokeWidth="2.8" fill="none" strokeLinecap="round" strokeLinejoin="round" />
            </svg>
          </div>
        </div>
      </div>

      {/* Schedule */}
      <div style={{ ...tw('flex flex-1 relative overflow-hidden rounded-[32px] bg-card'), height: PH, border: `1px solid ${c.border}` }}>
        <div style={{ ...tw('flex flex-col absolute left-0 right-0'), top: -off - loopH + mid - ROW / 2 }}>
          {rows.map((r, i) => {
            const y = i * ROW - off - loopH + mid;
            const d = Math.abs(y - mid + 0) / ROW;
            const on = clamp(1 - d);
            return (
              <div key={i} style={{ ...tw('flex items-center px-9 gap-6'), height: ROW }}>
                <span style={{ fontSize: 22, fontWeight: 700, width: 72, color: on > 0.5 ? c[hlCard] : c['muted-foreground'] }}>{r.time}</span>
                <div style={{ ...tw('flex flex-col'), width: 300 }}>
                  <span style={{ ...fit(r.title, { width: 300, max: 24, min: 15, className: 'font-bold' }), color: mix(c['muted-foreground'], c['card-foreground'], on) }}>{r.title}</span>
                  <span style={{ ...fit(r.speaker, { width: 300, max: 18, min: 13, className: '' }), color: c['muted-foreground'] }}>{r.speaker}</span>
                </div>
              </div>
            );
          })}
        </div>
        {/* Centre marker + soft edges */}
        <div style={{ ...tw('flex absolute rounded-full'), left: 14, top: mid - 22, width: 4, height: 44, backgroundColor: c[hlCard] }} />
        <div style={{ ...tw('flex absolute left-0 right-0 top-0'), height: 120, backgroundImage: `linear-gradient(to bottom, ${c.card}, ${c.card}00)` }} />
        <div style={{ ...tw('flex absolute left-0 right-0 bottom-0'), height: 120, backgroundImage: `linear-gradient(to top, ${c.card}, ${c.card}00)` }} />
      </div>
    </div>
  );
}
