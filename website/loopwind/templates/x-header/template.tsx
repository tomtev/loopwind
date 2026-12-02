export const meta = {
  name: 'x-header',
  description: 'A light, editorial X/Twitter profile header with a headline column and a product note card, keeping the profile-photo corner clear',
  type: 'image',
  size: { width: 1500, height: 500 },
  props: {
    brand: 'string?',
    headline: 'string?',
    subline: 'string?',
    url: 'string?',
    accent: 'string?',
  },
};

// Light, editorial X header. The bottom-left corner (profile photo) is left empty.
export default function XHeader({
  tw,
  brand = 'Fieldnote',
  headline = 'Research notes that keep their context.',
  subline = 'Interviews, highlights and decisions in one shared notebook.',
  url = 'fieldnote.app',
  accent = '#2563eb',
}) {
  const line = '#e2e1de';
  return (
    <div style={{ ...tw('flex w-full h-full'), backgroundColor: '#f5f5f4', position: 'relative' }}>
      {/* Hairline grid */}
      {[500, 1120].map((x) => (
        <div key={x} style={{ display: 'flex', position: 'absolute', left: x, top: 0, width: 1, height: 500, backgroundColor: line }} />
      ))}
      <div style={{ display: 'flex', position: 'absolute', left: 0, top: 112, width: 1500, height: 1, backgroundColor: line }} />

      {/* Top row: wordmark + meta */}
      <div style={{ display: 'flex', position: 'absolute', left: 64, top: 44, alignItems: 'center', gap: 14 }}>
        <svg width="30" height="30" viewBox="0 0 30 30">
          <rect x="1" y="1" width="28" height="28" rx="7" fill="#0a0a0a" />
          <path d="M10 9h11M10 15h8M10 21h5" stroke="#f5f5f4" strokeWidth="2.4" strokeLinecap="round" />
        </svg>
        <span style={{ fontSize: 26, fontWeight: 700, color: '#0a0a0a', letterSpacing: -0.6 }}>{brand}</span>
      </div>
      <div style={{ display: 'flex', position: 'absolute', left: 540, top: 50, alignItems: 'center', gap: 10 }}>
        <div style={{ display: 'flex', width: 8, height: 8, borderRadius: 4, backgroundColor: accent }} />
        <span style={{ fontSize: 18, color: '#57534e', letterSpacing: 0.2 }}>Public beta</span>
      </div>
      <span style={{ display: 'flex', position: 'absolute', left: 1160, top: 50, fontSize: 18, color: '#57534e' }}>{url}</span>

      {/* Headline column */}
      <div style={{ display: 'flex', flexDirection: 'column', position: 'absolute', left: 540, top: 168, width: 540 }}>
        <span style={{ fontSize: 58, fontWeight: 700, color: '#0a0a0a', lineHeight: 1.04, letterSpacing: -2.4 }}>{headline}</span>
        <span style={{ fontSize: 22, color: '#57534e', lineHeight: 1.4, marginTop: 24, width: 440 }}>{subline}</span>
      </div>

      {/* Note card */}
      <div
        style={{
          display: 'flex',
          flexDirection: 'column',
          position: 'absolute',
          left: 1160,
          top: 168,
          width: 276,
          padding: 22,
          borderRadius: 14,
          backgroundColor: '#ffffff',
          border: `1px solid ${line}`,
          boxShadow: '0 1px 2px rgba(0,0,0,0.05)',
        }}
      >
        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
          <span style={{ fontSize: 13, color: '#78716c', letterSpacing: 0.6 }}>INTERVIEW 14</span>
          <span style={{ fontSize: 13, color: '#a8a29e' }}>Mar 12</span>
        </div>
        <span style={{ fontSize: 17, color: '#1c1917', lineHeight: 1.4, marginTop: 14 }}>
          “We export to a spreadsheet every Friday just to find what we decided.”
        </span>
        <div style={{ display: 'flex', gap: 8, marginTop: 18 }}>
          <div style={{ display: 'flex', padding: '5px 10px', borderRadius: 6, backgroundColor: '#eff4ff' }}>
            <span style={{ fontSize: 13, color: accent, fontWeight: 700 }}>Pain point</span>
          </div>
          <div style={{ display: 'flex', padding: '5px 10px', borderRadius: 6, border: `1px solid ${line}` }}>
            <span style={{ fontSize: 13, color: '#57534e' }}>Onboarding</span>
          </div>
        </div>
      </div>
    </div>
  );
}
