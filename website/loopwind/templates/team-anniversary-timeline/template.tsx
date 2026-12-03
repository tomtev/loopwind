export const meta = {
  name: 'team-anniversary-timeline',
  description: 'A company anniversary: the camera pans along a timeline year by year, the big year rolls forward with each milestone, and a grid of people fills in as the team grows, ending on a thank-you',
  type: 'video',
  size: { width: 1080, height: 1350 },
  video: { fps: 30, duration: 10 },
  props: {
    product: 'string?',
    occasion: 'string?',
    years: { type: 'list', optional: true, min: 2, max: 7, item: { year: 'number', text: 'string', team: 'number' } },
    teamLabel: 'string?',
    closing: 'string?',
  },
};

const clamp = (v: number) => Math.max(0, Math.min(1, v));
const inOut = (t: number) => (t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2);
const outCubic = (t: number) => 1 - Math.pow(1 - t, 3);
const outBack = (t: number) => 1 + 2.4 * Math.pow(t - 1, 3) + 1.4 * Math.pow(t - 1, 2);

const defaultYears = [
  { year: 2021, text: 'Two founders, one kitchen table', team: 2 },
  { year: 2022, text: 'First paying customer in Lisbon', team: 7 },
  { year: 2023, text: 'Seed round and a real office', team: 18 },
  { year: 2024, text: 'Launched the mobile app', team: 36 },
  { year: 2025, text: '1,000 companies on board', team: 61 },
  { year: 2026, text: 'Teams in 40 countries', team: 88 },
];

export default function TeamAnniversaryTimeline({
  tw,
  fit,
  counter,
  frame,
  config,
  product = 'Fernhill',
  occasion = 'Five years',
  years = defaultYears,
  teamLabel = 'people on the team',
  closing = 'Thank you for building this with us.',
}) {
  const c = config?.colors || {};
  const ms = (frame / 30) * 1000;
  const k = (d: number, dur = 600) => outCubic(clamp((ms - d) / dur));
  const out = 1 - inOut(clamp((ms - 9500) / 480));
  const list = years.slice(0, 7);
  const n = list.length;
  const S0 = 500;
  const STEP = Math.min(1300, 6600 / n);
  const END = S0 + n * STEP + 300;

  // Continuous position along the timeline (0 … n-1), easing between stops
  let pos = 0;
  for (let i = 1; i < n; i++) pos += inOut(clamp((ms - S0 - i * STEP) / 650));
  const prevPos = (() => {
    let p = 0;
    for (let i = 1; i < n; i++) p += inOut(clamp((ms - 33.3 - S0 - i * STEP) / 650));
    return p;
  })();
  const idx = Math.round(pos);
  const valAt = (p: number, key: string) => {
    const i = Math.min(n - 2, Math.floor(p));
    const r = p - i;
    return list[i][key] + (list[i + 1][key] - list[i][key]) * r;
  };
  const year = Math.round(valAt(pos, 'year'));
  const team = Math.round(valAt(pos, 'team'));
  const teamPrev = Math.round(valAt(prevPos, 'team'));
  const closingK = outCubic(clamp((ms - END) / 600));

  const GAP = 300;
  const TY = 550;

  // People grid
  const COLS = 12;
  const ROWS = 8;
  const CELL = 936 / COLS;

  return (
    <div style={tw('flex w-full h-full bg-background relative overflow-hidden')}>
      <div style={{ display: 'flex', position: 'absolute', inset: 0, opacity: out }}>
        {/* Header */}
        <div style={{ ...tw('flex absolute left-[72px] right-[72px] top-[64px] items-center justify-between'), opacity: k(0, 400) }}>
          <span style={fit(product, { width: 460, height: 40, max: 28, min: 16, className: 'font-semibold text-foreground tracking-tight' })}>{product}</span>
          <span style={fit(occasion, { width: 400, height: 40, max: 26, min: 14, className: 'font-medium text-primary text-right' })}>{occasion}</span>
        </div>

        {/* Big year */}
        <div style={{ ...tw('flex absolute left-[72px] top-[150px] text-[220px] font-bold text-foreground tracking-tighter leading-none'), opacity: k(100, 500) * (1 - clamp((ms - END + 350) / 300)), transform: `translateY(${-clamp((ms - END + 350) / 300) * 20}px)` }}>
          {counter(year, { previous: Math.round(valAt(prevPos, 'year')), separator: '' })}
        </div>
        <div style={{ ...tw('flex absolute left-[72px] top-[180px] w-[936px]'), opacity: closingK, transform: `translateY(${(1 - closingK) * 20}px)` }}>
          <span style={fit(closing, { width: 936, height: 230, lines: 3, max: 84, min: 40, className: 'font-bold text-foreground tracking-tighter leading-none text-balance' })}>{closing}</span>
        </div>

        {/* Timeline track, panned so the current year sits in the middle */}
        <div style={{ display: 'flex', position: 'absolute', left: 540 - pos * GAP - 2000, top: TY - 2, width: (n - 1) * GAP + 4000, height: 4, backgroundColor: c.border, opacity: k(300) }} />
        {list.map((y, i) => {
          const x = 540 + (i - pos) * GAP;
          const d = Math.abs(i - pos);
          const active = d < 0.5;
          const near = clamp(1 - d);
          return (
            <div key={i} style={{ display: 'flex', position: 'absolute', left: 0, top: 0, opacity: k(300 + i * 60, 500) }}>
              <div style={{ display: 'flex', position: 'absolute', left: x - 12, top: TY - 12, width: 24, height: 24, borderRadius: 12, backgroundColor: i <= pos + 0.01 ? c.primary : c.background, border: `4px solid ${i <= pos + 0.01 ? c.primary : c['muted-foreground']}`, transform: `scale(${1 + 0.35 * near})` }} />
              <span style={{ position: 'absolute', left: x - 60, width: 120, top: TY - 58, fontSize: 24, fontWeight: active ? 700 : 500, textAlign: 'center', color: active ? c.foreground : c['muted-foreground'] }}>{String(y.year)}</span>
              <div style={{ ...tw('flex justify-center absolute'), left: x - 210, top: TY + 34, width: 420, opacity: clamp(1 - d * 2.2) * (1 - closingK) }}>
                <span style={fit(y.text, { width: 400, lines: 2, max: 30, min: 16, className: 'font-medium text-foreground text-center leading-snug text-balance' })}>{y.text}</span>
              </div>
            </div>
          );
        })}

        {/* People grid */}
        <div style={{ display: 'flex', position: 'absolute', left: 72, top: 730, width: 936, height: ROWS * CELL * 0.72, opacity: k(400) }}>
          {Array.from({ length: COLS * ROWS }, (_, i) => {
            const col = i % COLS;
            const row = Math.floor(i / COLS);
            const on = i < team;
            const fresh = on && i >= (list[Math.max(0, idx - 1)]?.team ?? 0) && idx > 0 && closingK < 1;
            const pop = on ? outBack(clamp((team - i) / 3)) : 0;
            const size = CELL * 0.56;
            return (
              <div
                key={i}
                style={{
                  display: 'flex',
                  position: 'absolute',
                  left: col * CELL + (CELL - size) / 2,
                  top: row * CELL * 0.72,
                  width: size,
                  height: size,
                  borderRadius: size,
                  backgroundColor: on ? (fresh ? c.primary : c.foreground) : c['muted-foreground'],
                  opacity: on ? 1 : 0.16 * k(400),
                  transform: `scale(${on ? 0.6 + 0.4 * pop : 0.6})`,
                }}
              />
            );
          })}
        </div>
        <div style={{ ...tw('flex absolute left-[72px] bottom-[64px] items-baseline gap-4'), opacity: k(600) }}>
          <div style={tw('flex text-[56px] font-bold text-foreground tracking-tighter leading-none')}>{counter(team, { previous: teamPrev })}</div>
          <span style={fit(teamLabel, { width: 600, height: 44, max: 28, min: 15, className: 'text-muted-foreground' })}>{teamLabel}</span>
        </div>
      </div>
    </div>
  );
}
