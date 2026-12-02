export const meta = {
  name: 'instagram-post',
  description: 'A monochrome 4:5 carousel cover with an editorial headline, a pricing-table sketch and a swipe cue',
  type: 'image',
  size: { width: 1080, height: 1350 },
  props: {
    brand: 'string?',
    series: 'string?',
    page: 'string?',
    headline: 'string?',
    subline: 'string?',
    author: 'string?',
    role: 'string?',
  },
};

// Three-tier pricing wireframe used as a quiet illustration
function PricingSketch() {
  const tiers = [
    { name: 'Starter', price: '$0', featured: false, rows: 3 },
    { name: 'Team', price: '$24', featured: true, rows: 5 },
    { name: 'Scale', price: '$79', featured: false, rows: 4 },
  ];
  return (
    <div style={{ display: 'flex', flex: 1, gap: 20, alignItems: 'flex-end' }}>
      {tiers.map((t) => (
        <div
          key={t.name}
          style={{
            display: 'flex',
            flexDirection: 'column',
            flex: 1,
            padding: 26,
            borderRadius: 16,
            backgroundColor: t.featured ? '#0a0a0a' : '#ffffff',
            border: t.featured ? '1px solid #0a0a0a' : '1px solid #e2e1de',
            boxShadow: t.featured ? '0 2px 6px rgba(0,0,0,0.12)' : '0 1px 2px rgba(0,0,0,0.04)',
          }}
        >
          <span style={{ fontSize: 20, color: t.featured ? '#a8a29e' : '#78716c' }}>{t.name}</span>
          <div style={{ display: 'flex', alignItems: 'baseline', gap: 6, marginTop: 8 }}>
            <span style={{ fontSize: 44, fontWeight: 700, letterSpacing: -1.5, color: t.featured ? '#fafafa' : '#0a0a0a' }}>{t.price}</span>
            <span style={{ fontSize: 18, color: t.featured ? '#a8a29e' : '#a8a29e' }}>/mo</span>
          </div>
          <div style={{ display: 'flex', flexDirection: 'column', gap: 12, marginTop: 22 }}>
            {Array.from({ length: t.rows }).map((_, i) => (
              <div
                key={i}
                style={{
                  display: 'flex',
                  height: 9,
                  width: `${92 - ((i * 23) % 40)}%`,
                  borderRadius: 5,
                  backgroundColor: t.featured ? '#2e2e2e' : '#ecebe8',
                }}
              />
            ))}
          </div>
        </div>
      ))}
    </div>
  );
}

// Light carousel cover: editorial headline, monochrome, swipe cue at the bottom.
export default function InstagramPost({
  tw,
  brand = 'Hollis & Pine',
  series = 'Pricing teardown',
  page = '1 / 7',
  headline = 'Six pricing page mistakes we fix every week.',
  subline = 'What we learned tearing down 40 SaaS pricing pages, with the fix for each one.',
  author = 'Ines Okafor',
  role = 'Design lead, Hollis & Pine',
}) {
  const line = '#e2e1de';
  return (
    <div style={{ ...tw('flex flex-col w-full h-full'), backgroundColor: '#f5f5f4', padding: 80 }}>
      {/* Top bar */}
      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', paddingBottom: 32, borderBottom: `1px solid ${line}` }}>
        <span style={{ fontSize: 26, fontWeight: 700, color: '#0a0a0a', letterSpacing: -0.6 }}>{brand}</span>
        <div style={{ display: 'flex', alignItems: 'center', gap: 16 }}>
          <span style={{ fontSize: 22, color: '#57534e' }}>{series}</span>
          <div style={{ display: 'flex', width: 1, height: 18, backgroundColor: '#c7c5c0' }} />
          <span style={{ fontSize: 22, color: '#57534e' }}>{page}</span>
        </div>
      </div>

      {/* Headline */}
      <span style={{ fontSize: 104, fontWeight: 700, color: '#0a0a0a', lineHeight: 1.0, letterSpacing: -4.5, marginTop: 88 }}>
        {headline}
      </span>
      <span style={{ fontSize: 30, color: '#57534e', lineHeight: 1.4, marginTop: 36, width: 760 }}>{subline}</span>

      {/* Illustration */}
      <div style={{ display: 'flex', marginTop: 'auto', marginBottom: 72 }}>
        <PricingSketch />
      </div>

      {/* Footer */}
      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', paddingTop: 32, borderTop: `1px solid ${line}` }}>
        <div style={{ display: 'flex', flexDirection: 'column' }}>
          <span style={{ fontSize: 22, fontWeight: 700, color: '#0a0a0a' }}>{author}</span>
          <span style={{ fontSize: 20, color: '#78716c', marginTop: 4 }}>{role}</span>
        </div>
        <div style={{ display: 'flex', alignItems: 'center', gap: 14, padding: '14px 22px', borderRadius: 999, backgroundColor: '#0a0a0a' }}>
          <span style={{ fontSize: 22, fontWeight: 700, color: '#fafafa' }}>Swipe</span>
          <svg width="22" height="16" viewBox="0 0 22 16">
            <path d="M1 8 H20 M13 1 L20 8 L13 15" stroke="#fafafa" strokeWidth="2.2" fill="none" strokeLinecap="round" strokeLinejoin="round" />
          </svg>
        </div>
      </div>
    </div>
  );
}
