export const meta = {
  name: 'facebook-group-cover',
  description: 'A dark community group cover with a bold title, member stats and a hairline route elevation profile. Colours come from loopwind.json (the darker of background and foreground is the canvas)',
  type: 'image',
  size: { width: 1640, height: 856 },
  props: {
    eyebrow: 'string?',
    title: 'string?',
    description: 'string?',
    stats: { type: 'list', label: 'Stats', optional: true, min: 1, max: 6, item: { value: 'string', label: 'string' } },
    peak: 'string?',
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

// Elevation profile, drawn in a 900 x 220 box
const PROFILE = [
  [0, 190], [60, 182], [120, 170], [170, 176], [230, 150], [290, 128], [340, 136], [400, 104],
  [450, 82], [500, 58], [540, 40], [580, 52], [630, 86], [680, 100], [730, 92], [780, 120],
  [830, 150], [870, 164], [900, 170],
];

// Dark group cover. Bottom-left is kept empty for the profile photo / group controls.
export default function FacebookGroupCover({
  tw,
  eyebrow = 'Public group  ·  Since 2017',
  title = 'Northside Trail Runners',
  description = 'Saturday long runs from the Larch Park gate at 07:00. Every pace welcome, nobody runs alone.',
  stats = [
    { value: '2,418', label: 'Members' },
    { value: '3', label: 'Group runs a week' },
    { value: '186 km', label: 'Mapped routes' },
  ],
  peak = 'Larch Ridge  ·  412 m',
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
  const FAINT = mix(DIM, BG, 0.3);
  // Accent: the prop, else primary when it stands out on the canvas, else the text colour
  accent = accent || (Math.abs(brightness(c.primary) - brightness(BG)) > 0.25 ? c.primary : INK);
  const d = PROFILE.map(([x, y], i) => `${i ? 'L' : 'M'}${x} ${y}`).join(' ');
  const area = `${d} L900 220 L0 220 Z`;
  return (
    <div style={{ ...tw('flex w-full h-full'), backgroundColor: BG, position: 'relative' }}>
      {/* Hairline frame lines */}
      <div style={{ display: 'flex', position: 'absolute', left: 96, top: 136, width: 1448, height: 1, backgroundColor: LINE }} />
      <div style={{ display: 'flex', position: 'absolute', left: 1104, top: 136, width: 1, height: 340, backgroundColor: LINE }} />

      {/* Top row */}
      <div style={{ display: 'flex', position: 'absolute', left: 96, top: 72, alignItems: 'center', gap: 14 }}>
        <svg width="28" height="28" viewBox="0 0 28 28">
          <path d="M2 23 L10 11 L15 17 L19 9 L26 23 Z" fill={accent} />
        </svg>
        <span style={{ fontSize: 22, color: DIM, letterSpacing: 0.4 }}>{eyebrow}</span>
      </div>
      <span style={{ display: 'flex', position: 'absolute', right: 96, top: 74, fontSize: 22, color: DIM }}>
        Next run  ·  Sat 07:00
      </span>

      {/* Title block */}
      <div style={{ display: 'flex', flexDirection: 'column', position: 'absolute', left: 96, top: 188, width: 940 }}>
        <span style={{ fontSize: 104, fontWeight: 700, color: INK, lineHeight: 0.98, letterSpacing: -4.5 }}>{title}</span>
        <span style={{ fontSize: 28, color: DIM, lineHeight: 1.45, marginTop: 32, width: 760 }}>{description}</span>
      </div>

      {/* Stats */}
      <div style={{ display: 'flex', flexDirection: 'column', position: 'absolute', left: 1104, top: 136, width: 440 }}>
        {stats.map((s, i) => (
          <div
            key={s.label}
            style={{
              display: 'flex',
              alignItems: 'baseline',
              justifyContent: 'space-between',
              paddingLeft: 48,
              height: 113,
              alignItems: 'center',
              borderBottom: i < stats.length - 1 ? `1px solid ${LINE}` : 'none',
            }}
          >
            <span style={{ fontSize: 22, color: DIM }}>{s.label}</span>
            <span style={{ fontSize: 44, fontWeight: 700, color: INK, letterSpacing: -1.5 }}>{s.value}</span>
          </div>
        ))}
      </div>

      {/* Elevation profile, bottom right */}
      <div style={{ display: 'flex', position: 'absolute', left: 644, top: 556, width: 900, height: 220 }}>
        <svg width="900" height="220" viewBox="0 0 900 220">
          <path d={area} fill={mix(BG, INK, 0.05)} />
          <path d={d} fill="none" stroke={accent} strokeWidth="3" strokeLinejoin="round" />
          <line x1="540" y1="40" x2="540" y2="220" stroke={mix(BG, INK, 0.22)} strokeWidth="1" strokeDasharray="4 6" />
          <circle cx="540" cy="40" r="8" fill={BG} stroke={accent} strokeWidth="3" />
        </svg>
      </div>
      <span style={{ display: 'flex', position: 'absolute', left: 1204, top: 548, fontSize: 20, color: INK }}>{peak}</span>
      <div style={{ display: 'flex', position: 'absolute', left: 644, top: 784, width: 900, justifyContent: 'space-between' }}>
        {['0 km', '5', '10', '15', '21.1 km'].map((t) => (
          <span key={t} style={{ fontSize: 16, color: FAINT }}>{t}</span>
        ))}
      </div>
    </div>
  );
}
