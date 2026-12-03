export const meta = {
  name: 'sunset-migration-notice',
  description: 'A sunset and migration notice: a timeline draws from today to the shutdown date, a code diff swaps the old calls for the new ones line by line, and the migration steps tick in beside it',
  type: 'video',
  size: { width: 1920, height: 1080 },
  video: { fps: 30, duration: 10 },
  props: {
    product: 'string?',
    title: 'string?',
    sub: 'string?',
    milestones: { type: 'list', optional: true, min: 2, max: 4, item: { date: 'string', label: 'string' } },
    todayLabel: 'string?',
    fileName: 'string?',
    removed: 'string[]?',
    added: 'string[]?',
    stepsTitle: 'string?',
    steps: 'string[]?',
  },
};

const clamp = (v: number) => Math.max(0, Math.min(1, v));
const inOut = (t: number) => (t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2);
const outCubic = (t: number) => 1 - Math.pow(1 - t, 3);
const outBack = (t: number) => 1 + 2.4 * Math.pow(t - 1, 3) + 1.4 * Math.pow(t - 1, 2);

const defaultMilestones = [
  { date: 'Today', label: 'v1 is deprecated' },
  { date: 'March 1', label: 'No new v1 keys' },
  { date: 'June 30', label: 'v1 switched off' },
];

export default function SunsetMigrationNotice({
  tw,
  fit,
  frame,
  config,
  product = 'Coldframe API',
  title = 'API v1 retires on June 30',
  sub = 'v2 is faster, paginates everything and uses the same keys. Most teams move over in an afternoon.',
  milestones = defaultMilestones,
  todayLabel = 'You are here',
  fileName = 'billing.ts',
  removed = ["const client = new Coldframe({ version: 'v1' })", "await client.charges.list({ page: 2 })"],
  added = ["const client = new Coldframe({ version: 'v2' })", 'await client.charges.list({ cursor })'],
  stepsTitle = 'Migrate in three steps',
  steps = ['Update the SDK to 4.0', 'Switch the version to v2', 'Swap page numbers for cursors'],
}) {
  const c = config?.colors || {};
  const ms = (frame / 30) * 1000;
  const k = (d: number, dur = 600) => outCubic(clamp((ms - d) / dur));
  const out = 1 - inOut(clamp((ms - 9450) / 500));
  const list = milestones.slice(0, 4);

  // Timeline
  const TX = 120;
  const TW = 1680;
  const TY = 410;
  const draw = inOut(clamp((ms - 700) / 1700));
  const mx = (i: number) => TX + (list.length === 1 ? 0 : (i / (list.length - 1)) * TW);
  const todayPulse = 0.5 + 0.5 * Math.cos((ms / 1100) * Math.PI * 2);

  // Diff
  const D0 = 2700;
  const rows = [
    ...removed.slice(0, 3).map((t, i) => ({ t, kind: '-', at: D0 + i * 260 })),
    ...added.slice(0, 3).map((t, i) => ({ t, kind: '+', at: D0 + 900 + i * 550 })),
  ];

  return (
    <div style={tw('flex w-full h-full bg-background')}>
      <div style={{ ...tw('flex flex-col w-full h-full px-[120px] pt-[90px]'), opacity: out }}>
        <div style={{ ...tw('flex items-center gap-4'), opacity: k(0, 400) }}>
          <div style={tw('flex w-11 h-11 rounded-xl bg-foreground items-center justify-center')}>
            <svg width="22" height="22" viewBox="0 0 22 22">
              <path d="M4 7 L11 3 L18 7 V15 L11 19 L4 15 Z" fill="none" stroke={c.background} strokeWidth="2.5" strokeLinejoin="round" />
            </svg>
          </div>
          <span style={fit(product, { width: 600, height: 44, max: 32, min: 18, className: 'font-semibold text-foreground tracking-tight' })}>{product}</span>
        </div>
        <div style={{ ...tw('flex mt-10 items-end justify-between gap-16'), opacity: k(120, 700), transform: `translateY(${(1 - k(120, 700)) * 20}px)` }}>
          <span style={fit(title, { width: 1000, height: 100, max: 88, min: 44, className: 'font-bold text-foreground tracking-tighter leading-none' })}>{title}</span>
          <div style={tw('flex w-[600px]')}>
            <span style={fit(sub, { width: 600, lines: 3, max: 28, min: 16, className: 'text-muted-foreground leading-snug' })}>{sub}</span>
          </div>
        </div>
      </div>

      {/* Timeline */}
      <div style={{ display: 'flex', position: 'absolute', left: TX, top: TY - 2, width: TW, height: 4, borderRadius: 2, backgroundColor: c.border, opacity: out * k(300) }}>
        <div style={{ display: 'flex', width: `${draw * 100}%`, height: 4, borderRadius: 2, backgroundColor: c['muted-foreground'] }} />
      </div>
      {list.map((m, i) => {
        const p = list.length === 1 ? 0 : i / (list.length - 1);
        const a = clamp((draw - p + 0.12) / 0.12);
        if (a <= 0 && i > 0) return null;
        const last = i === list.length - 1;
        const first = i === 0;
        const align = first ? 'flex-start' : last ? 'flex-end' : 'center';
        const x = mx(i);
        return (
          <div key={i} style={{ display: 'flex', position: 'absolute', left: 0, top: 0, opacity: out }}>
            {first && (
              <div style={{ display: 'flex', position: 'absolute', left: x - 22 - 10 * todayPulse, top: TY - 22 - 10 * todayPulse, width: 44 + 20 * todayPulse, height: 44 + 20 * todayPulse, borderRadius: 40, backgroundColor: c.primary, opacity: 0.18 * (1 - todayPulse) * k(600) }} />
            )}
            <div
              style={{
                display: 'flex',
                position: 'absolute',
                left: x - 13,
                top: TY - 13,
                width: 26,
                height: 26,
                borderRadius: 13,
                backgroundColor: first ? c.primary : last ? c.foreground : c.background,
                border: `4px solid ${first ? c.primary : c.foreground}`,
                transform: `scale(${first ? k(500, 500) : outBack(a)})`,
              }}
            />
            <div style={{ display: 'flex', flexDirection: 'column', position: 'absolute', left: first ? x - 13 : last ? x - 487 : x - 250, top: TY + 34, width: 500, alignItems: align, opacity: first ? k(600) : a }}>
              <span style={{ ...fit(m.date, { width: 480, height: 44, max: 34, min: 18, className: 'font-bold tracking-tight' }), color: first ? c.primary : c.foreground }}>{m.date}</span>
              <span style={fit(m.label, { width: 480, height: 36, max: 26, min: 14, className: 'text-muted-foreground mt-1' })}>{m.label}</span>
            </div>
            {first && (
              <div style={{ display: 'flex', position: 'absolute', left: x - 13, top: TY - 66, opacity: k(900) }}>
                <span style={fit(todayLabel, { width: 400, height: 32, max: 22, min: 13, className: 'font-medium text-muted-foreground' })}>{todayLabel}</span>
              </div>
            )}
          </div>
        );
      })}

      {/* Diff card */}
      <div style={{ ...tw('flex flex-col absolute left-[120px] top-[620px] w-[1060px] h-[350px] bg-card border border-border rounded-[28px] overflow-hidden'), opacity: out * k(2300, 600), transform: `translateY(${(1 - k(2300, 600)) * 30}px)` }}>
        <div style={tw('flex items-center gap-3 px-8 h-[64px] border-b border-border')}>
          {[0, 1, 2].map((i) => (
            <div key={i} style={{ display: 'flex', width: 12, height: 12, borderRadius: 6, backgroundColor: c['muted-foreground'], opacity: 0.4 }} />
          ))}
          <span style={{ fontSize: 20, color: c['muted-foreground'], fontFamily: 'monospace', marginLeft: 10 }}>{fileName}</span>
        </div>
        <div style={tw('flex flex-col py-5')}>
          {rows.map((r, i) => {
            const a = clamp((ms - r.at) / 300);
            if (a <= 0) return null;
            const isAdd = r.kind === '+';
            const typed = isAdd ? Math.floor(r.t.length * clamp((ms - r.at) / 450)) : r.t.length;
            return (
              <div key={i} style={{ display: 'flex', alignItems: 'center', height: 54, paddingLeft: 32, paddingRight: 32, backgroundColor: isAdd ? `${c.primary}1f` : 'transparent', opacity: a }}>
                <span style={{ width: 36, fontSize: 24, fontFamily: 'monospace', color: isAdd ? c.primary : c['muted-foreground'] }}>{r.kind}</span>
                <span style={{ fontSize: 24, fontFamily: 'monospace', whiteSpace: 'pre', color: isAdd ? c['card-foreground'] : c['muted-foreground'], textDecoration: isAdd ? 'none' : 'line-through', opacity: isAdd ? 1 : 0.75 }}>{r.t.slice(0, typed)}</span>
              </div>
            );
          })}
        </div>
      </div>

      {/* Steps */}
      <div style={{ ...tw('flex flex-col absolute left-[1240px] top-[620px] w-[560px]'), opacity: out }}>
        <span style={{ ...fit(stepsTitle, { width: 560, height: 44, max: 34, min: 18, className: 'font-bold text-foreground tracking-tight' }), opacity: k(4600) }}>{stepsTitle}</span>
        <div style={tw('flex flex-col mt-6 gap-5')}>
          {steps.slice(0, 4).map((s, i) => {
            const a = k(4900 + i * 350, 500);
            const done = clamp((ms - 5300 - i * 350) / 300);
            return (
              <div key={i} style={{ ...tw('flex items-center gap-5 h-[84px] border-b border-border'), opacity: a, transform: `translateX(${(1 - a) * 24}px)` }}>
                <div style={{ display: 'flex', width: 44, height: 44, borderRadius: 12, alignItems: 'center', justifyContent: 'center', backgroundColor: done > 0 ? c.primary : c.muted }}>
                  {done > 0 ? (
                    <svg width="22" height="22" viewBox="0 0 22 22" style={{ transform: `scale(${outBack(done)})` }}>
                      <path d="M5 11.5 L9.5 16 L17 7" stroke={c['primary-foreground']} strokeWidth="3" fill="none" strokeLinecap="round" strokeLinejoin="round" />
                    </svg>
                  ) : (
                    <span style={{ fontSize: 22, fontWeight: 700, color: c['muted-foreground'] }}>{String(i + 1)}</span>
                  )}
                </div>
                <span style={fit(s, { width: 480, height: 44, max: 30, min: 16, className: 'font-medium text-foreground' })}>{s}</span>
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
}
