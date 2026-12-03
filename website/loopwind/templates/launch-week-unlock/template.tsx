export const meta = {
  name: 'launch-week-unlock',
  description: 'Launch week calendar: five locked day cards flip open one after another, the newest one filled in the brand colour, each revealing that day\'s launch; then they lock again for the loop',
  type: 'video',
  size: { width: 1080, height: 1080 },
  video: { fps: 30, duration: 10 },
  props: {
    product: 'string?',
    edition: 'string?',
    dates: 'string?',
    days: '{day: string, date: string, title: string}[]?',
    url: 'string?',
  },
};

function rgb(c) {
  const h = String(c || '').replace('#', '');
  if (!/^[0-9a-f]{3}([0-9a-f]{3})?$/i.test(h)) return [128, 128, 128];
  const f = h.length === 3 ? h.split('').map((x) => x + x).join('') : h;
  return [0, 2, 4].map((i) => parseInt(f.slice(i, i + 2), 16));
}
const brightness = (c) => { const [r, g, b] = rgb(c); return (0.299 * r + 0.587 * g + 0.114 * b) / 255; };
const clamp = (v) => Math.max(0, Math.min(1, v));
const ease = (t) => 1 - Math.pow(1 - clamp(t), 3);
const inOut = (t) => { t = clamp(t); return t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2; };

const DEFAULT_DAYS = [
  { day: 'Mon', date: '17', title: 'Branches for every database' },
  { day: 'Tue', date: '18', title: 'Restore to any second' },
  { day: 'Wed', date: '19', title: 'Read replicas in 14 regions' },
  { day: 'Thu', date: '20', title: 'Query insights' },
  { day: 'Fri', date: '21', title: 'One more thing' },
];

const PAD = 70, GAP = 16, TOP = 330, H = 580;

function Lock({ open, color, size = 46 }) {
  // shackle lifts and swings open
  const lift = open * 10;
  return (
    <svg width={size} height={size * 1.2} viewBox="0 0 40 48">
      <path d={`M12 ${22 - lift} V${14 - lift} A8 8 0 0 1 28 ${14 - lift} V${open > 0.5 ? 12 - lift : 22 - lift}`} stroke={color} strokeWidth="4" fill="none" strokeLinecap="round" />
      <rect x="6" y="22" width="28" height="22" rx="6" fill={color} />
    </svg>
  );
}

export default function LaunchWeekUnlock({
  tw, fit, frame, config,
  product = 'Quarry',
  edition = 'Launch Week 04',
  dates = '17 – 21 November',
  days = DEFAULT_DAYS,
  url = 'quarry.dev/launch-week',
}) {
  const c = config?.colors || {};
  const ms = (frame / 30) * 1000;
  const hl = Math.abs(brightness(c.primary) - brightness(c.background)) > 0.2 ? c.primary : c.foreground;
  const hlInk = hl === c.primary ? c['primary-foreground'] : c.background;
  const n = Math.max(1, days.length);
  const CW = (1080 - PAD * 2 - GAP * (n - 1)) / n;
  const STEP = 1250, U0 = 900;
  const unlockAt = (i) => U0 + i * STEP;
  const relockAt = (i) => 8300 + (n - 1 - i) * 110;
  const current = ms >= relockAt(n - 1) ? -1 : days.reduce((a, _, i) => (ms >= unlockAt(i) + 250 ? i : a), -1);
  const openCount = days.filter((_, i) => ms >= unlockAt(i) + 250 && ms < relockAt(i) + 200).length;

  return (
    <div style={tw('flex w-full h-full bg-background')}>
      <div style={{ display: 'flex', position: 'relative', width: 1080, height: 1080 }}>
        {/* Header */}
        <div style={{ display: 'flex', alignItems: 'center', gap: 12, position: 'absolute', left: PAD, top: 70 }}>
          <div style={{ display: 'flex', width: 30, height: 30, borderRadius: 8, backgroundColor: c.foreground }} />
          <span style={tw('text-3xl font-bold text-foreground tracking-tight')}>{product}</span>
        </div>
        <div style={{ display: 'flex', flexDirection: 'column', position: 'absolute', left: PAD, top: 138, width: 1080 - PAD * 2 }}>
          <span style={fit(edition, { width: 1080 - PAD * 2, max: 96, min: 44, className: 'font-bold text-foreground tracking-tighter leading-none' })}>{edition}</span>
          <span style={{ ...tw('text-3xl text-muted-foreground'), marginTop: 10 }}>{dates}</span>
        </div>

        {days.map((d, i) => {
          const x = PAD + i * (CW + GAP);
          const flip = inOut((ms - unlockAt(i)) / 500);
          const unflip = inOut((ms - relockAt(i)) / 400);
          const p = clamp(flip - unflip); // 0 locked, 1 open
          const showOpen = p > 0.5;
          const sx = Math.abs(Math.cos(Math.PI * p));
          const lockOpen = ease((ms - unlockAt(i) + 300) / 300) * (1 - unflip);
          const active = i === current;
          const bg = showOpen ? (active ? hl : c.card) : c.card;
          const ink = showOpen && active ? hlInk : c.foreground;
          const sub = showOpen && active ? hlInk : c['muted-foreground'];
          return (
            <div key={i} style={{ display: 'flex', flexDirection: 'column', justifyContent: 'space-between', position: 'absolute', left: x, top: TOP, width: CW, height: H, padding: 18, borderRadius: 22, backgroundColor: bg, border: `1px solid ${showOpen && active ? hl : c.border}`, transform: `scaleX(${Math.max(0.02, sx)})` }}>
              <div style={tw('flex flex-col')}>
                <span style={{ fontSize: 22, color: sub }}>{d.day}</span>
                <span style={{ fontSize: 56, fontWeight: 700, letterSpacing: -2, color: ink, lineHeight: 1.05 }}>{d.date}</span>
              </div>
              {showOpen ? (
                <div style={tw('flex flex-col')}>
                  <span style={{ fontSize: 18, color: sub }}>{`Day ${i + 1}`}</span>
                  <span style={{ ...fit(d.title, { width: CW - 36, lines: 4, max: 30, min: 15, className: 'font-semibold tracking-tight leading-tight' }), color: ink, marginTop: 8 }}>{d.title}</span>
                </div>
              ) : (
                <div style={tw('flex flex-col items-center pb-10')}>
                  <Lock open={lockOpen} color={c['muted-foreground']} />
                  <span style={{ fontSize: 17, color: c['muted-foreground'], marginTop: 12 }}>Locked</span>
                </div>
              )}
            </div>
          );
        })}

        {/* Footer progress */}
        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', position: 'absolute', left: PAD, top: TOP + H + 50, width: 1080 - PAD * 2 }}>
          <span style={tw('text-2xl text-muted-foreground')}>{`${openCount} of ${n} unlocked`}</span>
          <span style={tw('text-2xl font-semibold text-foreground')}>{url}</span>
        </div>
      </div>
    </div>
  );
}
