export const meta = {
  name: 'facebook-group-cover',
  description: 'A dark community group cover with a bold title, member stats and a hairline route elevation profile',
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
  accent = '#ea580c',
}) {
  const line = '#262626';
  const d = PROFILE.map(([x, y], i) => `${i ? 'L' : 'M'}${x} ${y}`).join(' ');
  const area = `${d} L900 220 L0 220 Z`;
  return (
    <div style={{ ...tw('flex w-full h-full'), backgroundColor: '#0a0a0a', position: 'relative' }}>
      {/* Hairline frame lines */}
      <div style={{ display: 'flex', position: 'absolute', left: 96, top: 136, width: 1448, height: 1, backgroundColor: line }} />
      <div style={{ display: 'flex', position: 'absolute', left: 1104, top: 136, width: 1, height: 340, backgroundColor: line }} />

      {/* Top row */}
      <div style={{ display: 'flex', position: 'absolute', left: 96, top: 72, alignItems: 'center', gap: 14 }}>
        <svg width="28" height="28" viewBox="0 0 28 28">
          <path d="M2 23 L10 11 L15 17 L19 9 L26 23 Z" fill={accent} />
        </svg>
        <span style={{ fontSize: 22, color: '#a1a1a1', letterSpacing: 0.4 }}>{eyebrow}</span>
      </div>
      <span style={{ display: 'flex', position: 'absolute', right: 96, top: 74, fontSize: 22, color: '#a1a1a1' }}>
        Next run  ·  Sat 07:00
      </span>

      {/* Title block */}
      <div style={{ display: 'flex', flexDirection: 'column', position: 'absolute', left: 96, top: 188, width: 940 }}>
        <span style={{ fontSize: 104, fontWeight: 700, color: '#fafafa', lineHeight: 0.98, letterSpacing: -4.5 }}>{title}</span>
        <span style={{ fontSize: 28, color: '#a1a1a1', lineHeight: 1.45, marginTop: 32, width: 760 }}>{description}</span>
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
              borderBottom: i < stats.length - 1 ? `1px solid ${line}` : 'none',
            }}
          >
            <span style={{ fontSize: 22, color: '#a1a1a1' }}>{s.label}</span>
            <span style={{ fontSize: 44, fontWeight: 700, color: '#fafafa', letterSpacing: -1.5 }}>{s.value}</span>
          </div>
        ))}
      </div>

      {/* Elevation profile, bottom right */}
      <div style={{ display: 'flex', position: 'absolute', left: 644, top: 556, width: 900, height: 220 }}>
        <svg width="900" height="220" viewBox="0 0 900 220">
          <path d={area} fill="#141414" />
          <path d={d} fill="none" stroke={accent} strokeWidth="3" strokeLinejoin="round" />
          <line x1="540" y1="40" x2="540" y2="220" stroke="#3a3a3a" strokeWidth="1" strokeDasharray="4 6" />
          <circle cx="540" cy="40" r="8" fill="#0a0a0a" stroke={accent} strokeWidth="3" />
        </svg>
      </div>
      <span style={{ display: 'flex', position: 'absolute', left: 1204, top: 548, fontSize: 20, color: '#ededed' }}>{peak}</span>
      <div style={{ display: 'flex', position: 'absolute', left: 644, top: 784, width: 900, justifyContent: 'space-between' }}>
        {['0 km', '5', '10', '15', '21.1 km'].map((t) => (
          <span key={t} style={{ fontSize: 16, color: '#737373' }}>{t}</span>
        ))}
      </div>
    </div>
  );
}
