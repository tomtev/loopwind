export const meta = {
  name: 'app-feature-graphic',
  description: 'A dark Play Store feature graphic with a glossy app icon, a confident tagline and a running-app phone mockup with a floating achievement card',
  type: 'image',
  size: { width: 1024, height: 500 },
  props: {
    appName: 'string?',
    tagline: 'string?',
    accent: 'string?',
    rating: 'string?',
  },
};

// Mix two hex colours: t=0 → a, t=1 → b
function mix(a, b, t) {
  const p = (h) => [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16));
  const [x, y] = [p(a), p(b)];
  return '#' + x.map((v, i) => Math.round(v + (y[i] - v) * t).toString(16).padStart(2, '0')).join('');
}

// App icon with a Dock-style finish: bright rim at the top fading down, soft top sheen,
// slightly darker bottom edge, small drop shadow.
function GlossIcon({ size, color, children }) {
  const r = size * 0.225;
  const rim = Math.max(1, Math.round(size * 0.02));
  const inner = size - rim * 2;
  return (
    <div
      style={{
        display: 'flex',
        position: 'relative',
        width: size,
        height: size,
        flexShrink: 0,
        borderRadius: r,
        backgroundImage: `linear-gradient(180deg, ${mix(color, '#ffffff', 0.55)} 0%, ${mix(color, '#ffffff', 0.1)} 22%, ${mix(color, '#000000', 0.12)} 78%, ${mix(color, '#000000', 0.4)} 100%)`,
        boxShadow: `0 ${Math.round(size * 0.03)}px ${Math.round(size * 0.06)}px rgba(0,0,0,0.16), 0 ${Math.round(size * 0.08)}px ${Math.round(size * 0.16)}px rgba(0,0,0,0.12)`,
      }}
    >
      <div
        style={{
          display: 'flex',
          position: 'absolute',
          top: rim,
          left: rim,
          width: inner,
          height: inner,
          borderRadius: r - rim,
          overflow: 'hidden',
          alignItems: 'center',
          justifyContent: 'center',
          backgroundImage: `linear-gradient(180deg, ${mix(color, '#ffffff', 0.1)} 0%, ${mix(color, '#000000', 0.12)} 100%)`,
        }}
      >
        {children}
        <div style={{ display: 'flex', position: 'absolute', top: 0, left: 0, width: inner, height: inner * 0.46, backgroundImage: 'linear-gradient(180deg, rgba(255,255,255,0.18) 0%, rgba(255,255,255,0.06) 55%, rgba(255,255,255,0) 100%)' }} />
        <div style={{ display: 'flex', position: 'absolute', bottom: 0, left: 0, width: inner, height: inner * 0.14, backgroundImage: 'linear-gradient(180deg, rgba(0,0,0,0) 0%, rgba(0,0,0,0.1) 100%)' }} />
      </div>
    </div>
  );
}

function AppMark({ size, accent }) {
  return (
    <GlossIcon size={size} color={accent}>
      {/* Runner's route: a single bold stroke with a start dot */}
      <svg width={size * 0.62} height={size * 0.62} viewBox="0 0 100 100" fill="none">
        <path d="M22 74 C22 52, 46 60, 50 42 C53 28, 70 24, 78 30" stroke="#fff" strokeWidth="11" strokeLinecap="round" />
        <circle cx="22" cy="74" r="9" fill="#fff" />
      </svg>
    </GlossIcon>
  );
}

function Stat({ label, value, unit }) {
  return (
    <div style={{ display: 'flex', flexDirection: 'column', flex: 1, gap: 2 }}>
      <span style={{ fontSize: 9, color: '#8a8a8a', letterSpacing: 0.3 }}>{label}</span>
      <div style={{ display: 'flex', alignItems: 'baseline', gap: 2 }}>
        <span style={{ fontSize: 17, fontWeight: 700, color: '#f5f5f5', letterSpacing: -0.4 }}>{value}</span>
        <span style={{ fontSize: 9, color: '#8a8a8a' }}>{unit}</span>
      </div>
    </div>
  );
}

function RunRow({ day, dist, pace, last }) {
  return (
    <div style={{ display: 'flex', alignItems: 'center', padding: '9px 0', borderBottom: last ? 'none' : '1px solid #1f1f1f' }}>
      <div style={{ display: 'flex', flexDirection: 'column', flex: 1, gap: 1 }}>
        <span style={{ fontSize: 11, color: '#f5f5f5' }}>{day}</span>
        <span style={{ fontSize: 9, color: '#737373' }}>{pace}</span>
      </div>
      <span style={{ fontSize: 12, fontWeight: 700, color: '#f5f5f5' }}>{dist}</span>
    </div>
  );
}

export default function AppFeatureGraphic({
  tw,
  appName = 'Stride',
  tagline = 'Every run, measured simply.',
  accent = '#ea580c',
  rating = '4.8',
}) {
  const bars = [38, 0, 62, 44, 0, 100, 30];
  const days = ['M', 'T', 'W', 'T', 'F', 'S', 'S'];

  return (
    <div style={{ display: 'flex', width: '100%', height: '100%', position: 'relative', overflow: 'hidden', backgroundColor: '#0a0a0a' }}>
      {/* Copy */}
      <div style={{ display: 'flex', flexDirection: 'column', justifyContent: 'center', paddingLeft: 80, width: 560 }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: 16 }}>
          <AppMark size={60} accent={accent} />
          <span style={{ fontSize: 30, fontWeight: 700, color: '#fafafa', letterSpacing: -0.8 }}>{appName}</span>
        </div>
        <span style={{ fontSize: 54, fontWeight: 700, color: '#fafafa', marginTop: 34, letterSpacing: -2.2, lineHeight: 1.05, maxWidth: 440 }}>
          {tagline}
        </span>
        <div style={{ display: 'flex', alignItems: 'center', gap: 10, marginTop: 26 }}>
          <span style={{ fontSize: 17, color: '#a3a3a3' }}>{rating} rating</span>
          <div style={{ display: 'flex', width: 3, height: 3, borderRadius: 2, backgroundColor: '#525252' }} />
          <span style={{ fontSize: 17, color: '#a3a3a3' }}>Free on Android</span>
        </div>
      </div>

      {/* Phone, cropped by the bottom edge */}
      <div
        style={{
          display: 'flex',
          position: 'absolute',
          top: 52,
          left: 640,
          width: 270,
          height: 560,
          borderRadius: 42,
          padding: 7,
          backgroundColor: '#262626',
          backgroundImage: 'linear-gradient(180deg, #4d4d4d 0%, #2a2a2a 5%, #262626 100%)',
          border: '1px solid #333',
        }}
      >
        <div style={{ display: 'flex', flexDirection: 'column', flex: 1, borderRadius: 36, backgroundColor: '#111111', padding: '0 18px', overflow: 'hidden' }}>
          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', height: 34, padding: '0 6px' }}>
            <span style={{ fontSize: 10, fontWeight: 700, color: '#f5f5f5' }}>9:41</span>
            <div style={{ display: 'flex', width: 8, height: 8, borderRadius: 4, backgroundColor: '#000', border: '1px solid #262626' }} />
            <div style={{ display: 'flex', width: 16, height: 7, borderRadius: 2, border: '1px solid #8a8a8a' }} />
          </div>

          <span style={{ fontSize: 9, fontWeight: 700, color: accent, marginTop: 10, letterSpacing: 0.4 }}>THIS WEEK</span>
          <div style={{ display: 'flex', alignItems: 'baseline', gap: 4, marginTop: 2 }}>
            <span style={{ fontSize: 34, fontWeight: 700, color: '#fafafa', letterSpacing: -1.4 }}>32.4</span>
            <span style={{ fontSize: 13, color: '#8a8a8a' }}>km</span>
          </div>

          {/* Weekly bars */}
          <div style={{ display: 'flex', alignItems: 'flex-end', gap: 8, height: 86, marginTop: 14 }}>
            {bars.map((h, i) => (
              <div key={i} style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', flex: 1, gap: 6 }}>
                <div
                  style={{
                    display: 'flex',
                    width: '100%',
                    height: Math.max(h * 0.66, 3),
                    borderRadius: 3,
                    backgroundColor: i === 5 ? accent : h === 0 ? '#262626' : '#404040',
                  }}
                />
                <span style={{ fontSize: 8, color: i === 5 ? '#f5f5f5' : '#737373' }}>{days[i]}</span>
              </div>
            ))}
          </div>

          <div style={{ display: 'flex', marginTop: 16, padding: '12px 14px', borderRadius: 12, backgroundColor: '#1a1a1a' }}>
            <Stat label="RUNS" value="5" unit="" />
            <Stat label="AVG PACE" value="5:12" unit="/km" />
            <Stat label="TIME" value="2:48" unit="h" />
          </div>

          <span style={{ fontSize: 9, fontWeight: 700, color: '#737373', marginTop: 16, letterSpacing: 0.4 }}>RECENT</span>
          <div style={{ display: 'flex', flexDirection: 'column', marginTop: 2 }}>
            <RunRow day="Saturday · Long run" pace="5:31 /km · 1:07:42" dist="12.3 km" />
            <RunRow day="Thursday · Tempo" pace="4:48 /km · 35:02" dist="7.3 km" />
            <RunRow day="Wednesday · Easy" pace="5:40 /km · 57:48" dist="10.2 km" last />
          </div>
        </div>
      </div>

      {/* Floating achievement card */}
      <div
        style={{
          display: 'flex',
          position: 'absolute',
          top: 270,
          left: 556,
          alignItems: 'center',
          gap: 12,
          padding: '12px 18px 12px 12px',
          borderRadius: 16,
          backgroundColor: '#fafafa',
          boxShadow: '0 8px 24px rgba(0,0,0,0.35)',
        }}
      >
        <div style={{ display: 'flex', width: 36, height: 36, borderRadius: 10, backgroundColor: accent, alignItems: 'center', justifyContent: 'center' }}>
          <svg width="20" height="20" viewBox="0 0 24 24" fill="none">
            <path d="M5 18 L10 12 L13.5 15 L19 7" stroke="#fff" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round" />
          </svg>
        </div>
        <div style={{ display: 'flex', flexDirection: 'column' }}>
          <span style={{ fontSize: 13, fontWeight: 700, color: '#0a0a0a' }}>New 10K best</span>
          <span style={{ fontSize: 11, color: '#737373' }}>48:12 · 41s faster</span>
        </div>
      </div>
    </div>
  );
}
