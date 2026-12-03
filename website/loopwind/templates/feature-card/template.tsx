export const meta = {
  name: 'feature-card',
  description: 'Dark changelog card with the feature name, version and date, and a small product UI beside it. Colours come from loopwind.json (the darker of background and foreground is the canvas)',
  type: 'image',
  size: { width: 1200, height: 676 },
  props: {
    feature: 'string?',
    description: 'string?',
    version: 'string?',
    brand: 'string?',
    date: 'string?',
    schedules: { type: 'list', label: 'Schedules', optional: true, min: 1, max: 6, item: { name: 'string', when: 'string', to: 'string', on: { type: 'boolean' } } },
    accent: 'string?',
  },
};

// Mix two hex colours: t=0 → a, t=1 → b (non-hex colours are returned as a)
function mix(a, b, t) {
  const p = (h) => {
    const x = String(h).replace('#', '');
    const f = x.length === 3 ? x.split('').map((v) => v + v).join('') : x;
    return /^[0-9a-f]{6}$/i.test(f) ? [0, 2, 4].map((i) => parseInt(f.slice(i, i + 2), 16)) : null;
  };
  const [x, y] = [p(a), p(b)];
  if (!x || !y) return a;
  return '#' + x.map((v, i) => Math.round(v + (y[i] - v) * t).toString(16).padStart(2, '0')).join('');
}

// Perceived brightness 0-1 of a hex colour (non-hex colours count as light)
function brightness(color) {
  const h = String(color || '').replace('#', '');
  if (!/^[0-9a-f]{3}([0-9a-f]{3})?$/i.test(h)) return 1;
  const f = h.length === 3 ? h.split('').map((x) => x + x).join('') : h;
  const [r, g, b] = [0, 2, 4].map((i) => parseInt(f.slice(i, i + 2), 16) / 255);
  return 0.299 * r + 0.587 * g + 0.114 * b;
}


function Toggle({ on, accent, off, knob, knobOff }) {
  return (
    <div
      style={{
        display: 'flex',
        width: 38,
        height: 22,
        borderRadius: 11,
        padding: 3,
        backgroundColor: on ? accent : off,
        justifyContent: on ? 'flex-end' : 'flex-start',
      }}
    >
      <div style={{ display: 'flex', width: 16, height: 16, borderRadius: 8, backgroundColor: on ? knob : knobOff }} />
    </div>
  );
}

// Dark changelog card: feature name on the left, a small product UI on the right.
export default function FeatureCard({
  tw,
  feature = 'Scheduled exports',
  description = 'Send any report to Slack, email or S3 on a schedule you set once.',
  version = 'v4.2',
  brand = 'Pallet',
  date = 'Nov 18, 2026',
  schedules = [
    { name: 'Weekly revenue', when: 'Mondays, 08:00', to: 'Slack', on: true },
    { name: 'Churned accounts', when: '1st of the month', to: 'Email', on: true },
    { name: 'Raw events', when: 'Daily, 02:00', to: 'S3', on: false },
  ],
  accent,
  config,
}) {
  const c = config.colors;
  // Designed dark: the darker of the brand's background and foreground is the canvas
  const dark = brightness(c.background) <= brightness(c.foreground);
  const BG = dark ? c.background : c.foreground;
  const INK = dark ? c.foreground : c.background;
  const LINE = dark ? c.border : mix(BG, INK, 0.16);
  const DIM = dark ? c['muted-foreground'] : mix(INK, BG, 0.42);
  const CARD = dark ? c.card : mix(BG, INK, 0.05);
  const FAINT = mix(DIM, BG, 0.3);
  // Accent: the prop, else primary when it stands out on the canvas, else the text colour
  const hl = Math.abs(brightness(c.primary) - brightness(BG)) > 0.25 ? c.primary : INK;
  const knob = accent ? BG : hl === c.primary ? c['primary-foreground'] : BG;
  accent = accent || hl;
  return (
    <div style={{ ...tw('flex w-full h-full'), backgroundColor: BG, position: 'relative' }}>
      <div style={{ display: 'flex', position: 'absolute', left: 64, right: 64, top: 112, height: 1, backgroundColor: LINE }} />

      {/* Top row */}
      <div style={{ display: 'flex', position: 'absolute', left: 64, right: 64, top: 46, alignItems: 'center', justifyContent: 'space-between' }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
          <svg width="28" height="28" viewBox="0 0 28 28">
            <rect x="0" y="0" width="28" height="28" rx="7" fill={INK} />
            <rect x="6" y="8" width="16" height="3" rx="1.5" fill={BG} />
            <rect x="6" y="13" width="16" height="3" rx="1.5" fill={BG} />
            <rect x="6" y="18" width="10" height="3" rx="1.5" fill={BG} />
          </svg>
          <span style={{ fontSize: 24, fontWeight: 700, color: INK, letterSpacing: -0.5 }}>{brand}</span>
          <span style={{ fontSize: 22, color: FAINT, marginLeft: 6 }}>Changelog</span>
        </div>
        <div style={{ display: 'flex', alignItems: 'center', gap: 14 }}>
          <span style={{ fontSize: 19, color: INK }}>{version}</span>
          <div style={{ display: 'flex', width: 1, height: 16, backgroundColor: mix(BG, INK, 0.25) }} />
          <span style={{ fontSize: 19, color: DIM }}>{date}</span>
        </div>
      </div>

      {/* Left: feature */}
      <div style={{ display: 'flex', flexDirection: 'column', position: 'absolute', left: 64, top: 112, bottom: 0, width: 480, justifyContent: 'center' }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
          <div style={{ display: 'flex', width: 8, height: 8, borderRadius: 4, backgroundColor: accent }} />
          <span style={{ fontSize: 19, color: accent, fontWeight: 700 }}>New</span>
        </div>
        <span style={{ fontSize: 70, fontWeight: 700, color: INK, lineHeight: 1.0, letterSpacing: -3, marginTop: 20 }}>{feature}</span>
        <span style={{ fontSize: 23, color: DIM, lineHeight: 1.42, marginTop: 24, width: 440 }}>{description}</span>
      </div>

      {/* Right: product UI */}
      <div
        style={{
          display: 'flex',
          flexDirection: 'column',
          position: 'absolute',
          left: 600,
          right: 64,
          top: 224,
          borderRadius: 16,
          backgroundColor: CARD,
          border: `1px solid ${LINE}`,
        }}
      >
        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', padding: '22px 26px' }}>
          <span style={{ fontSize: 20, fontWeight: 700, color: INK }}>Schedules</span>
          <div style={{ display: 'flex', alignItems: 'center', gap: 8, padding: '7px 14px', borderRadius: 8, backgroundColor: INK }}>
            <svg width="12" height="12" viewBox="0 0 12 12">
              <path d="M6 1 V11 M1 6 H11" stroke={BG} strokeWidth="2" strokeLinecap="round" />
            </svg>
            <span style={{ fontSize: 15, fontWeight: 700, color: BG }}>New schedule</span>
          </div>
        </div>
        {schedules.map((s) => (
          <div key={s.name} style={{ display: 'flex', flexDirection: 'column' }}>
            <div style={{ display: 'flex', height: 1, backgroundColor: LINE }} />
            <div style={{ display: 'flex', alignItems: 'center', padding: '20px 26px' }}>
              <div style={{ display: 'flex', flexDirection: 'column', flex: 1 }}>
                <span style={{ fontSize: 18, color: s.on ? INK : FAINT }}>{s.name}</span>
                <span style={{ fontSize: 15, color: FAINT, marginTop: 4 }}>{s.when}</span>
              </div>
              <div style={{ display: 'flex', padding: '4px 10px', borderRadius: 6, border: `1px solid ${LINE}`, marginRight: 22 }}>
                <span style={{ fontSize: 14, color: DIM }}>{s.to}</span>
              </div>
              <Toggle on={s.on} accent={accent} off={mix(BG, INK, 0.18)} knob={knob} knobOff={FAINT} />
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
