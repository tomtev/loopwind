export const meta = {
  name: 'changelog-ship-calendar',
  description: 'A month of shipping on a calendar: a cursor runs through the days like a time-lapse, every day something shipped fills in with a pop, the shipped count ticks up and the latest release name changes in a ticker under the grid. It clears at the end, so it loops.',
  type: 'video',
  size: { width: 1080, height: 1350 },
  video: { fps: 30, duration: 10 },
  props: {
    product: 'string?',
    month: 'string?',
    title: 'string?',
    firstWeekday: { type: 'number', label: 'First weekday (0 = Monday)', optional: true },
    days: { type: 'number', optional: true },
    weekdays: 'string[]?',
    ships: { type: 'list', label: 'Ships', optional: true, min: 1, max: 31, item: { day: 'number', title: 'string' } },
  },
};

const clamp = (v) => Math.max(0, Math.min(1, v));
const easeOut = (t) => 1 - Math.pow(1 - clamp(t), 3);
const inOut = (t) => {
  t = clamp(t);
  return t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2;
};
const backOut = (t) => {
  t = clamp(t);
  return 1 + 2.6 * Math.pow(t - 1, 3) + 1.6 * Math.pow(t - 1, 2);
};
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

const defaultShips = [
  { day: 2, title: 'Audit log export' },
  { day: 4, title: 'Slack alerts for failed jobs' },
  { day: 6, title: 'Faster cold starts' },
  { day: 9, title: 'Team-level API keys' },
  { day: 11, title: 'Retry button on every run' },
  { day: 13, title: 'Cron editor with previews' },
  { day: 16, title: 'Logs search by request ID' },
  { day: 18, title: 'Usage alerts by email' },
  { day: 19, title: 'Dark mode for the console' },
  { day: 23, title: 'Python SDK 2.0' },
  { day: 25, title: 'Region pinning in EU' },
  { day: 26, title: 'Fixed duplicate webhooks' },
  { day: 30, title: 'Billing page rebuilt' },
];

export default function ChangelogShipCalendar({
  tw,
  fit,
  frame,
  config,
  product = 'Cadence',
  month = 'November 2026',
  title = 'What we shipped',
  firstWeekday = 6,
  days = 30,
  weekdays = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'],
  ships = defaultShips,
}) {
  const c = config.colors;
  const hl = Math.abs(brightness(c.primary) - brightness(c.background)) > 0.2 ? c.primary : c.foreground;
  const hlFg = hl === c.primary ? c['primary-foreground'] : c.background;
  const ms = (frame / 30) * 1000;
  const nDays = Math.max(28, Math.min(31, days));
  const first = Math.max(0, Math.min(6, firstWeekday));
  const rows = Math.ceil((first + nDays) / 7);
  const byDay = {};
  ships.forEach((s) => (byDay[s.day] = s));

  const START = 700;
  const SW = 6200 / nDays;
  const OUT = 9200;
  const reset = inOut((ms - OUT) / 550);
  const cursor = (ms - START) / SW + 1; // fractional day the cursor is on
  const shipped = ships.filter((s) => cursor >= s.day && ms < OUT + 300).sort((a, b) => a.day - b.day);
  const passedShips = ships.filter((s) => cursor >= s.day).sort((a, b) => a.day - b.day);
  const latest = passedShips[passedShips.length - 1];
  const W = 920;
  const G = 12;
  const CW = (W - G * 6) / 7;
  const CH = Math.min(132, (700 - G * (rows - 1)) / rows);
  const cell = mix(c.background, c.foreground, 0.05);
  const cellNow = mix(c.background, c.foreground, 0.16);

  // ticker crossfade
  const latestAt = latest ? START + (latest.day - 1) * SW : 0;
  const tick = easeOut((ms - latestAt) / 350);

  return (
    <div style={tw('flex flex-col w-full h-full bg-background px-[80px] pt-[88px] pb-[80px]')}>
      <div style={tw('flex items-center justify-between')}>
        <span style={fit(product, { width: 460, max: 32, min: 18, className: 'font-bold text-foreground' })}>{product}</span>
        <span style={fit(month, { width: 420, max: 32, min: 18, className: 'text-muted-foreground' })}>{month}</span>
      </div>
      <div style={tw('flex items-end justify-between mt-8')}>
        <div style={{ display: 'flex', width: 640 }}>
          <span style={fit(title, { width: 640, lines: 2, max: 84, min: 40, className: 'font-bold tracking-tighter text-foreground', lineHeight: 1 })}>{title}</span>
        </div>
        <div style={{ display: 'flex', alignItems: 'flex-end', gap: 12 }}>
          <span style={{ fontSize: 110, fontWeight: 700, color: hl, lineHeight: 0.9, letterSpacing: -4 }}>{String(shipped.length)}</span>
        </div>
      </div>

      <div style={{ display: 'flex', marginTop: 48, gap: G }}>
        {weekdays.slice(0, 7).map((d, i) => (
          <div key={i} style={{ display: 'flex', width: CW, justifyContent: 'center' }}>
            <span style={fit(d, { width: CW - 8, max: 24, min: 12, className: 'text-muted-foreground' })}>{d}</span>
          </div>
        ))}
      </div>
      <div style={{ display: 'flex', flexDirection: 'column', gap: G, marginTop: 16 }}>
        {Array.from({ length: rows }).map((_, r) => (
          <div key={r} style={{ display: 'flex', gap: G }}>
            {Array.from({ length: 7 }).map((_, k) => {
              const d = r * 7 + k - first + 1;
              if (d < 1 || d > nDays) return <div key={k} style={{ display: 'flex', width: CW, height: CH }} />;
              const ship = byDay[d];
              const reached = clamp(cursor - d + 1) > 0 && ms < OUT + 300;
              const now = Math.floor(cursor) === d && ms < START + nDays * SW + 100;
              const pop = ship ? backOut((ms - (START + (d - 1) * SW)) / 420) * (1 - reset) : 0;
              const passed = reached ? 1 - reset : 0;
              return (
                <div key={k} style={{ display: 'flex', position: 'relative', width: CW, height: CH, borderRadius: 16, backgroundColor: now ? cellNow : cell, overflow: 'hidden' }}>
                  {ship && (
                    <div style={{ display: 'flex', position: 'absolute', left: 0, top: 0, width: CW, height: CH, borderRadius: 16, backgroundColor: hl, transform: `scale(${pop})`, opacity: clamp(pop * 2) }} />
                  )}
                  <span style={{ position: 'absolute', left: 14, top: 10, fontSize: 26, fontWeight: 700, color: ship && pop > 0.5 ? hlFg : mix(c['muted-foreground'], c.foreground, passed * 0.8) }}>{String(d)}</span>
                  {ship && (
                    <div style={{ display: 'flex', position: 'absolute', right: 14, bottom: 14, opacity: clamp(pop * 1.5 - 0.5) }}>
                      <svg width="26" height="26" viewBox="0 0 24 24"><path d="M5 12.5 L10 17 L19 7.5" stroke={hlFg} strokeWidth="3" fill="none" strokeLinecap="round" strokeLinejoin="round" /></svg>
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        ))}
      </div>

      {/* Ticker */}
      <div style={{ ...tw('flex items-center mt-auto rounded-2xl bg-card border border-border px-8'), height: 108, gap: 22 }}>
        <div style={{ display: 'flex', width: 12, height: 12, borderRadius: 6, backgroundColor: hl, opacity: latest ? 1 - 0.7 * reset : 0.3 }} />
        <div style={{ display: 'flex', flexDirection: 'column', flex: 1, opacity: latest ? tick * (1 - reset) : 0, transform: `translateY(${(1 - tick) * 16}px)` }}>
          <span style={{ fontSize: 22, color: c['muted-foreground'] }}>{latest ? `${month.split(' ')[0]} ${latest.day}` : ' '}</span>
          <span style={fit(latest ? latest.title : ' ', { width: 760, max: 36, min: 20, className: 'font-bold tracking-tight text-card-foreground' })}>{latest ? latest.title : ' '}</span>
        </div>
      </div>
    </div>
  );
}
