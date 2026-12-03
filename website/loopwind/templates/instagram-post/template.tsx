export const meta = {
  name: 'instagram-post',
  description: 'A monochrome 4:5 carousel cover with an editorial headline, a pricing-table sketch and a swipe cue. Colours come from loopwind.json',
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

// Three-tier pricing wireframe used as a quiet illustration
function PricingSketch({ c }) {
  const INK = c.foreground;
  const BG = c.background;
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
            backgroundColor: t.featured ? INK : c.card,
            border: t.featured ? `1px solid ${INK}` : `1px solid ${c.border}`,
            boxShadow: t.featured ? '0 2px 6px rgba(0,0,0,0.12)' : '0 1px 2px rgba(0,0,0,0.04)',
          }}
        >
          <span style={{ fontSize: 20, color: t.featured ? mix(BG, INK, 0.45) : c['muted-foreground'] }}>{t.name}</span>
          <div style={{ display: 'flex', alignItems: 'baseline', gap: 6, marginTop: 8 }}>
            <span style={{ fontSize: 44, fontWeight: 700, letterSpacing: -1.5, color: t.featured ? BG : c['card-foreground'] }}>{t.price}</span>
            <span style={{ fontSize: 18, color: t.featured ? mix(BG, INK, 0.45) : mix(c['muted-foreground'], c.card, 0.35) }}>/mo</span>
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
                  backgroundColor: t.featured ? mix(INK, BG, 0.2) : mix(c.card, c['card-foreground'], 0.1),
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
  config,
}) {
  const c = config.colors;
  const line = c.border;
  return (
    <div style={{ ...tw('flex flex-col w-full h-full'), backgroundColor: c.background, padding: 80 }}>
      {/* Top bar */}
      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', paddingBottom: 32, borderBottom: `1px solid ${line}` }}>
        <span style={{ fontSize: 26, fontWeight: 700, color: c.foreground, letterSpacing: -0.6 }}>{brand}</span>
        <div style={{ display: 'flex', alignItems: 'center', gap: 16 }}>
          <span style={{ fontSize: 22, color: c['muted-foreground'] }}>{series}</span>
          <div style={{ display: 'flex', width: 1, height: 18, backgroundColor: c.border }} />
          <span style={{ fontSize: 22, color: c['muted-foreground'] }}>{page}</span>
        </div>
      </div>

      {/* Headline */}
      <span style={{ fontSize: 104, fontWeight: 700, color: c.foreground, lineHeight: 1.0, letterSpacing: -4.5, marginTop: 88 }}>
        {headline}
      </span>
      <span style={{ fontSize: 30, color: c['muted-foreground'], lineHeight: 1.4, marginTop: 36, width: 760 }}>{subline}</span>

      {/* Illustration */}
      <div style={{ display: 'flex', marginTop: 'auto', marginBottom: 72 }}>
        <PricingSketch c={c} />
      </div>

      {/* Footer */}
      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', paddingTop: 32, borderTop: `1px solid ${line}` }}>
        <div style={{ display: 'flex', flexDirection: 'column' }}>
          <span style={{ fontSize: 22, fontWeight: 700, color: c.foreground }}>{author}</span>
          <span style={{ fontSize: 20, color: c['muted-foreground'], marginTop: 4 }}>{role}</span>
        </div>
        <div style={{ display: 'flex', alignItems: 'center', gap: 14, padding: '14px 22px', borderRadius: 999, backgroundColor: c.foreground }}>
          <span style={{ fontSize: 22, fontWeight: 700, color: c.background }}>Swipe</span>
          <svg width="22" height="16" viewBox="0 0 22 16">
            <path d="M1 8 H20 M13 1 L20 8 L13 15" stroke={c.background} strokeWidth="2.2" fill="none" strokeLinecap="round" strokeLinejoin="round" />
          </svg>
        </div>
      </div>
    </div>
  );
}
