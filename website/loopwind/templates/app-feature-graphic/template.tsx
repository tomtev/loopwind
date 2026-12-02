export const meta = {
  name: 'app-feature-graphic',
  type: 'image',
  size: { width: 1024, height: 500 },
  props: {
    appName: 'string?',
    tagline: 'string?',
    accent: 'string?',
    accent2: 'string?',
  },
};

function AppMark({ size, from, to }) {
  return (
    <div
      style={{
        display: 'flex',
        width: size,
        height: size,
        borderRadius: size * 0.225,
        alignItems: 'center',
        justifyContent: 'center',
        backgroundImage: `linear-gradient(145deg, ${from}, ${to})`,
      }}
    >
      <svg width={size * 0.6} height={size * 0.6} viewBox="0 0 100 100" fill="none">
        <path d="M50 8c3 22 12 31 34 34-22 3-31 12-34 34-3-22-12-31-34-34 22-3 31-12 34-34z" fill="#fff" transform="translate(0 8)" />
        <path d="M80 10c1.2 7 4 9.8 11 11-7 1.2-9.8 4-11 11-1.2-7-4-9.8-11-11 7-1.2 9.8-4 11-11z" fill="#fff" opacity="0.7" />
      </svg>
    </div>
  );
}

function Row({ title, time, color, done }) {
  return (
    <div style={{ display: 'flex', alignItems: 'center', gap: 10, padding: '11px 12px', borderRadius: 14, backgroundColor: '#18181d' }}>
      <div
        style={{
          display: 'flex',
          width: 16,
          height: 16,
          borderRadius: 8,
          backgroundColor: done ? color : 'transparent',
          border: done ? 'none' : '2px solid #3a3a44',
        }}
      />
      <div style={{ display: 'flex', flexDirection: 'column', flex: 1 }}>
        <span style={{ fontSize: 12, fontWeight: 600, color: done ? '#71717a' : '#f4f4f5' }}>{title}</span>
        <span style={{ fontSize: 10, color: '#71717a' }}>{time}</span>
      </div>
      <div style={{ display: 'flex', width: 6, height: 22, borderRadius: 3, backgroundColor: color }} />
    </div>
  );
}

function Phone({ accent, accent2, rotate, top, left, title, children }) {
  return (
    <div
      style={{
        display: 'flex',
        position: 'absolute',
        top,
        left,
        width: 250,
        height: 520,
        borderRadius: 40,
        padding: 8,
        backgroundColor: '#2a2a30',
        border: '2px solid #3f3f46',
        transform: `rotate(${rotate}deg)`,
      }}
    >
      <div style={{ display: 'flex', flexDirection: 'column', flex: 1, borderRadius: 33, backgroundColor: '#0c0c0f', padding: '14px 14px', overflow: 'hidden' }}>
        <div style={{ display: 'flex', justifyContent: 'center' }}>
          <div style={{ display: 'flex', width: 70, height: 20, borderRadius: 10, backgroundColor: '#000' }} />
        </div>
        <span style={{ fontSize: 24, fontWeight: 800, color: '#fafafa', marginTop: 14, marginBottom: 12 }}>{title}</span>
        {children}
      </div>
    </div>
  );
}

export default function AppFeatureGraphic({
  tw,
  appName = 'Nimbo',
  tagline = 'Your day, beautifully planned.',
  accent = '#8b5cf6',
  accent2 = '#ec4899',
}) {
  return (
    <div style={{ display: 'flex', width: '100%', height: '100%', position: 'relative', overflow: 'hidden', backgroundColor: '#0a0a0c' }}>
      <div
        style={{
          display: 'flex',
          position: 'absolute',
          top: -350,
          left: 380,
          width: 1000,
          height: 1000,
          backgroundImage: `radial-gradient(circle, ${accent}55 0%, ${accent}00 60%)`,
        }}
      />
      <div
        style={{
          display: 'flex',
          position: 'absolute',
          top: 100,
          left: 650,
          width: 700,
          height: 700,
          backgroundImage: `radial-gradient(circle, ${accent2}44 0%, ${accent2}00 60%)`,
        }}
      />

      {/* Copy */}
      <div style={{ display: 'flex', flexDirection: 'column', justifyContent: 'center', paddingLeft: 72, width: 520 }}>
        <AppMark size={96} from={accent} to={accent2} />
        <span style={{ fontSize: 64, fontWeight: 800, color: '#fafafa', marginTop: 28, letterSpacing: -2 }}>{appName}</span>
        <span style={{ fontSize: 28, color: '#a1a1aa', marginTop: 8, lineHeight: 1.3 }}>{tagline}</span>
      </div>

      {/* Phones */}
      <Phone accent={accent} accent2={accent2} rotate={-8} top={70} left={560} title="Week">
        <div style={{ display: 'flex', alignItems: 'flex-end', gap: 8, height: 110, padding: 12, borderRadius: 16, backgroundColor: '#18181d' }}>
          {[40, 65, 52, 80, 70, 95, 60].map((h, i) => (
            <div
              key={i}
              style={{
                display: 'flex',
                flex: 1,
                height: `${h}%`,
                borderRadius: 5,
                backgroundImage: i === 5 ? `linear-gradient(180deg, ${accent2}, ${accent})` : 'linear-gradient(180deg, #3f3f46, #27272a)',
              }}
            />
          ))}
        </div>
        <div style={{ display: 'flex', flexDirection: 'column', gap: 8, marginTop: 12 }}>
          <Row title="Plan sprint" time="Mon · 9:00" color="#a78bfa" done />
          <Row title="Team review" time="Wed · 14:00" color="#38bdf8" />
          <Row title="Ship v2.0" time="Fri · 10:00" color="#f472b6" />
        </div>
      </Phone>

      <Phone accent={accent} accent2={accent2} rotate={6} top={40} left={770} title="Today">
        <div
          style={{
            display: 'flex',
            flexDirection: 'column',
            padding: 14,
            borderRadius: 16,
            backgroundImage: `linear-gradient(135deg, ${accent}, ${accent2})`,
          }}
        >
          <span style={{ fontSize: 26, fontWeight: 800, color: '#fff' }}>68%</span>
          <span style={{ fontSize: 11, color: 'rgba(255,255,255,0.85)' }}>5 of 8 tasks done</span>
          <div style={{ display: 'flex', height: 6, borderRadius: 3, backgroundColor: 'rgba(255,255,255,0.3)', marginTop: 10 }}>
            <div style={{ display: 'flex', width: '68%', height: 6, borderRadius: 3, backgroundColor: '#fff' }} />
          </div>
        </div>
        <div style={{ display: 'flex', flexDirection: 'column', gap: 8, marginTop: 12 }}>
          <Row title="Review board" time="9:30 AM" color="#a78bfa" done />
          <Row title="Design sync" time="11:00 AM" color="#38bdf8" />
          <Row title="Launch notes" time="2:00 PM" color="#f472b6" />
          <Row title="Evening run" time="6:30 PM" color="#34d399" />
        </div>
      </Phone>
    </div>
  );
}
