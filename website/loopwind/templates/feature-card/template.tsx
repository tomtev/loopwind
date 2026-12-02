export const meta = {
  name: 'feature-card',
  description: 'Dark changelog card with the feature name, version and date, and a small product UI beside it',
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

const LINE = '#262626';

function Toggle({ on, accent }) {
  return (
    <div
      style={{
        display: 'flex',
        width: 38,
        height: 22,
        borderRadius: 11,
        padding: 3,
        backgroundColor: on ? accent : '#2e2e2e',
        justifyContent: on ? 'flex-end' : 'flex-start',
      }}
    >
      <div style={{ display: 'flex', width: 16, height: 16, borderRadius: 8, backgroundColor: on ? '#0a0a0a' : '#737373' }} />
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
  accent = '#4ade80',
}) {
  return (
    <div style={{ ...tw('flex w-full h-full'), backgroundColor: '#0a0a0a', position: 'relative' }}>
      <div style={{ display: 'flex', position: 'absolute', left: 64, right: 64, top: 112, height: 1, backgroundColor: LINE }} />

      {/* Top row */}
      <div style={{ display: 'flex', position: 'absolute', left: 64, right: 64, top: 46, alignItems: 'center', justifyContent: 'space-between' }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
          <svg width="28" height="28" viewBox="0 0 28 28">
            <rect x="0" y="0" width="28" height="28" rx="7" fill="#fafafa" />
            <rect x="6" y="8" width="16" height="3" rx="1.5" fill="#0a0a0a" />
            <rect x="6" y="13" width="16" height="3" rx="1.5" fill="#0a0a0a" />
            <rect x="6" y="18" width="10" height="3" rx="1.5" fill="#0a0a0a" />
          </svg>
          <span style={{ fontSize: 24, fontWeight: 700, color: '#fafafa', letterSpacing: -0.5 }}>{brand}</span>
          <span style={{ fontSize: 22, color: '#737373', marginLeft: 6 }}>Changelog</span>
        </div>
        <div style={{ display: 'flex', alignItems: 'center', gap: 14 }}>
          <span style={{ fontSize: 19, color: '#ededed' }}>{version}</span>
          <div style={{ display: 'flex', width: 1, height: 16, backgroundColor: '#404040' }} />
          <span style={{ fontSize: 19, color: '#a1a1a1' }}>{date}</span>
        </div>
      </div>

      {/* Left: feature */}
      <div style={{ display: 'flex', flexDirection: 'column', position: 'absolute', left: 64, top: 112, bottom: 0, width: 480, justifyContent: 'center' }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
          <div style={{ display: 'flex', width: 8, height: 8, borderRadius: 4, backgroundColor: accent }} />
          <span style={{ fontSize: 19, color: accent, fontWeight: 700 }}>New</span>
        </div>
        <span style={{ fontSize: 70, fontWeight: 700, color: '#fafafa', lineHeight: 1.0, letterSpacing: -3, marginTop: 20 }}>{feature}</span>
        <span style={{ fontSize: 23, color: '#a1a1a1', lineHeight: 1.42, marginTop: 24, width: 440 }}>{description}</span>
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
          backgroundColor: '#121212',
          border: `1px solid ${LINE}`,
        }}
      >
        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', padding: '22px 26px' }}>
          <span style={{ fontSize: 20, fontWeight: 700, color: '#fafafa' }}>Schedules</span>
          <div style={{ display: 'flex', alignItems: 'center', gap: 8, padding: '7px 14px', borderRadius: 8, backgroundColor: '#fafafa' }}>
            <svg width="12" height="12" viewBox="0 0 12 12">
              <path d="M6 1 V11 M1 6 H11" stroke="#0a0a0a" strokeWidth="2" strokeLinecap="round" />
            </svg>
            <span style={{ fontSize: 15, fontWeight: 700, color: '#0a0a0a' }}>New schedule</span>
          </div>
        </div>
        {schedules.map((s) => (
          <div key={s.name} style={{ display: 'flex', flexDirection: 'column' }}>
            <div style={{ display: 'flex', height: 1, backgroundColor: LINE }} />
            <div style={{ display: 'flex', alignItems: 'center', padding: '20px 26px' }}>
              <div style={{ display: 'flex', flexDirection: 'column', flex: 1 }}>
                <span style={{ fontSize: 18, color: s.on ? '#ededed' : '#737373' }}>{s.name}</span>
                <span style={{ fontSize: 15, color: '#737373', marginTop: 4 }}>{s.when}</span>
              </div>
              <div style={{ display: 'flex', padding: '4px 10px', borderRadius: 6, border: `1px solid ${LINE}`, marginRight: 22 }}>
                <span style={{ fontSize: 14, color: '#a1a1a1' }}>{s.to}</span>
              </div>
              <Toggle on={s.on} accent={accent} />
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
