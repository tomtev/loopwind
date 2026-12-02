export const meta = {
  name: 'testimonial-card',
  description: 'Light customer quote with company, star rating and a headline result',
  type: 'image',
  size: { width: 1200, height: 630 },
  props: {
    quote: 'string?',
    name: 'string?',
    role: 'string?',
    company: 'string?',
    rating: 'number?',
    metric: 'string?',
    metricLabel: 'string?',
    accent: 'string?',
  },
};

const INK = '#0a0a0a';
const MUTED = '#57534e';
const SOFT = '#78716c';
const LINE = '#e2e1de';

const Star = ({ filled, color }) => (
  <svg width="22" height="22" viewBox="0 0 24 24">
    <path
      d="M12 2.5l2.94 5.96 6.56.95-4.75 4.63 1.12 6.54L12 17.5l-5.87 3.08 1.12-6.54L2.5 9.41l6.56-.95L12 2.5z"
      fill={filled ? color : '#dcdad6'}
    />
  </svg>
);

// Light customer story: a narrow fact column (company, rating, result) beside a large quote.
export default function TestimonialCard({
  tw,
  quote = 'We replaced three internal tools with this in a single afternoon. Our team ships twice as fast and nobody wants to go back.',
  name = 'Elena Marsh',
  role = 'VP of Engineering',
  company = 'Brightline Studio',
  rating = 5,
  metric = '2×',
  metricLabel = 'faster release cadence',
  accent = '#d97706',
}) {
  return (
    <div style={{ ...tw('flex w-full h-full'), backgroundColor: '#fafaf9', position: 'relative' }}>
      <div style={{ display: 'flex', position: 'absolute', left: 352, top: 56, width: 1, height: 518, backgroundColor: LINE }} />

      {/* Fact column */}
      <div style={{ display: 'flex', flexDirection: 'column', position: 'absolute', left: 64, top: 56, bottom: 56, width: 248 }}>
        <span style={{ fontSize: 15, color: SOFT, letterSpacing: 1.2 }}>CUSTOMER STORY</span>
        <span style={{ fontSize: 26, fontWeight: 700, color: INK, letterSpacing: -0.6, marginTop: 10 }}>{company}</span>
        <div style={{ display: 'flex', alignItems: 'center', gap: 3, marginTop: 22 }}>
          {[1, 2, 3, 4, 5].map((i) => (
            <Star key={i} filled={i <= rating} color={accent} />
          ))}
          <span style={{ fontSize: 17, color: MUTED, marginLeft: 10 }}>{Number(rating).toFixed(1)}</span>
        </div>

        <div style={{ display: 'flex', flex: 1 }} />

        <span style={{ fontSize: 96, fontWeight: 700, color: INK, letterSpacing: -4, lineHeight: 0.95, marginLeft: -4 }}>{metric}</span>
        <span style={{ fontSize: 19, color: MUTED, lineHeight: 1.35, marginTop: 12 }}>{metricLabel}</span>
      </div>

      {/* Quote column */}
      <div style={{ display: 'flex', flexDirection: 'column', position: 'absolute', left: 392, right: 64, top: 46, bottom: 56 }}>
        <div style={{ display: 'flex', position: 'relative' }}>
          <span style={{ position: 'absolute', left: -26, top: 0, fontSize: 54, fontWeight: 700, color: INK, lineHeight: 1.1 }}>“</span>
          <span style={{ fontSize: 54, fontWeight: 700, color: INK, lineHeight: 1.1, letterSpacing: -2 }}>{quote}”</span>
        </div>

        <div style={{ display: 'flex', flex: 1 }} />

        <div style={{ display: 'flex', height: 1, backgroundColor: LINE }} />
        <div style={{ display: 'flex', alignItems: 'baseline', gap: 12, marginTop: 22 }}>
          <span style={{ fontSize: 22, fontWeight: 700, color: INK }}>{name}</span>
          <span style={{ fontSize: 20, color: SOFT }}>
            {role}, {company}
          </span>
        </div>
      </div>
    </div>
  );
}
