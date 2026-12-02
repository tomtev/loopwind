export const meta = {
  name: 'product-feature',
  type: 'image',
  size: { width: 1600, height: 1000 },
  props: {
    eyebrow: 'string?',
    headline: 'string?',
    description: 'string?',
    bullets: 'string[]?',
    accent: 'string?',
  },
};

function CheckIcon({ color }) {
  return (
    <svg width="28" height="28" viewBox="0 0 24 24" fill="none">
      <circle cx="12" cy="12" r="11" fill={color} opacity="0.15" />
      <path d="M7 12.5l3.2 3.2L17 9" stroke={color} strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  );
}

function Stat({ label, value, delta, up }) {
  return (
    <div style={{ display: 'flex', flexDirection: 'column', flex: 1, padding: '22px 24px', borderRadius: 18, backgroundColor: '#161616', border: '1px solid #262626' }}>
      <span style={{ fontSize: 18, color: '#a1a1a1' }}>{label}</span>
      <span style={{ fontSize: 38, fontWeight: 700, color: '#fafafa', marginTop: 6, letterSpacing: -1 }}>{value}</span>
      <span style={{ fontSize: 17, fontWeight: 600, color: up ? '#34d399' : '#f87171', marginTop: 4 }}>{delta}</span>
    </div>
  );
}

export default function ProductFeature({
  tw,
  eyebrow = 'Analytics',
  headline = 'Every metric that matters, live',
  description = 'Live dashboards that update as your customers move. No SQL, no spreadsheets, no waiting for the weekly report.',
  bullets = ['Live charts that refresh every second', 'Smart alerts when numbers drift', 'Share dashboards with one link'],
  accent = '#22c55e',
}) {
  // Chart data
  const data = [32, 38, 35, 46, 42, 55, 51, 62, 58, 70, 66, 78, 84];
  const W = 660;
  const H = 260;
  const max = 90;
  const pts = data.map((v, i) => [(i / (data.length - 1)) * (W - 16), H - (v / max) * (H - 20)]);
  const line = pts.map((p, i) => `${i === 0 ? 'M' : 'L'}${p[0].toFixed(1)} ${p[1].toFixed(1)}`).join(' ');
  const last = pts[pts.length - 1];
  const area = `${line} L${last[0]} ${H} L0 ${H} Z`;

  return (
    <div style={{ display: 'flex', width: '100%', height: '100%', backgroundColor: '#0a0a0a', position: 'relative', overflow: 'hidden' }}>
      <div
        style={{
          display: 'flex',
          position: 'absolute',
          top: -200,
          left: 700,
          width: 1200,
          height: 1200,
          backgroundImage: `radial-gradient(circle, ${accent}26 0%, ${accent}00 60%)`,
        }}
      />

      {/* Copy */}
      <div style={{ display: 'flex', flexDirection: 'column', justifyContent: 'center', width: 640, paddingLeft: 100 }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
          <div style={{ display: 'flex', width: 10, height: 10, borderRadius: 5, backgroundColor: accent }} />
          <span style={{ fontSize: 20, fontWeight: 600, color: accent, textTransform: 'uppercase', letterSpacing: 3 }}>{eyebrow}</span>
        </div>
        <span style={{ fontSize: 60, fontWeight: 800, color: '#fafafa', lineHeight: 1.08, letterSpacing: -2, marginTop: 24 }}>{headline}</span>
        <span style={{ fontSize: 24, color: '#a1a1a1', lineHeight: 1.5, marginTop: 28 }}>{description}</span>
        <div style={{ display: 'flex', flexDirection: 'column', gap: 18, marginTop: 40 }}>
          {bullets.map((b, i) => (
            <div key={i} style={{ display: 'flex', alignItems: 'center', gap: 16 }}>
              <CheckIcon color={accent} />
              <span style={{ fontSize: 22, color: '#ededed' }}>{b}</span>
            </div>
          ))}
        </div>
      </div>

      {/* Dashboard panel */}
      <div style={{ display: 'flex', flex: 1, alignItems: 'center', justifyContent: 'center', paddingLeft: 60, paddingRight: 80 }}>
        <div
          style={{
            display: 'flex',
            flexDirection: 'column',
            width: 760,
            padding: 40,
            borderRadius: 28,
            backgroundColor: '#111111',
            border: '1px solid #262626',
          }}
        >
          {/* Panel header */}
          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
            <div style={{ display: 'flex', flexDirection: 'column' }}>
              <span style={{ fontSize: 18, color: '#a1a1a1' }}>Revenue</span>
              <div style={{ display: 'flex', alignItems: 'center', gap: 16, marginTop: 4 }}>
                <span style={{ fontSize: 48, fontWeight: 800, color: '#fafafa', letterSpacing: -1.5 }}>$48,290</span>
                <div style={{ display: 'flex', padding: '4px 12px', borderRadius: 999, backgroundColor: `${accent}22` }}>
                  <span style={{ fontSize: 18, fontWeight: 700, color: accent }}>+24.6%</span>
                </div>
              </div>
            </div>
            <div style={{ display: 'flex', padding: 4, borderRadius: 12, backgroundColor: '#1a1a1a', border: '1px solid #262626' }}>
              {['1D', '1W', '1M', '1Y'].map((t) => (
                <div
                  key={t}
                  style={{
                    display: 'flex',
                    padding: '8px 14px',
                    borderRadius: 9,
                    backgroundColor: t === '1M' ? '#2a2a2a' : 'transparent',
                    fontSize: 16,
                    fontWeight: 600,
                    color: t === '1M' ? '#fafafa' : '#737373',
                  }}
                >
                  {t}
                </div>
              ))}
            </div>
          </div>

          {/* Chart */}
          <div style={{ display: 'flex', position: 'relative', width: W, height: H, marginTop: 36 }}>
            <svg width={W} height={H} viewBox={`0 0 ${W} ${H}`} style={{ position: 'absolute', top: 0, left: 0 }}>
              <defs>
                <linearGradient id="fill" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="0%" stopColor={accent} stopOpacity="0.35" />
                  <stop offset="100%" stopColor={accent} stopOpacity="0" />
                </linearGradient>
              </defs>
              {[0.25, 0.5, 0.75].map((f) => (
                <path key={f} d={`M0 ${H * f} L${W} ${H * f}`} stroke="#222222" strokeWidth="1" strokeDasharray="4 6" />
              ))}
              <path d={area} fill="url(#fill)" />
              <path d={line} stroke={accent} strokeWidth="4" fill="none" strokeLinejoin="round" strokeLinecap="round" />
              <circle cx={last[0]} cy={last[1]} r="14" fill={accent} opacity="0.25" />
              <circle cx={last[0]} cy={last[1]} r="7" fill={accent} />
            </svg>
          </div>
          <div style={{ display: 'flex', justifyContent: 'space-between', marginTop: 14 }}>
            {['Mar 1', 'Mar 8', 'Mar 15', 'Mar 22', 'Mar 29'].map((d) => (
              <span key={d} style={{ fontSize: 15, color: '#737373' }}>{d}</span>
            ))}
          </div>

          {/* Stats */}
          <div style={{ display: 'flex', gap: 16, marginTop: 32 }}>
            <Stat label="Active users" value="12.4k" delta="+8.1%" up />
            <Stat label="Conversion" value="4.7%" delta="+0.9%" up />
            <Stat label="Churn" value="1.2%" delta="-0.3%" up />
          </div>
        </div>
      </div>
    </div>
  );
}
