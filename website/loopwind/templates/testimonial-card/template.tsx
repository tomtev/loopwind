export const meta = {
  name: 'testimonial-card',
  description: 'Light customer quote with company, star rating and a headline result. Colours come from loopwind.json',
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


const Star = ({ filled, color, empty }) => (
  <svg width="22" height="22" viewBox="0 0 24 24">
    <path
      d="M12 2.5l2.94 5.96 6.56.95-4.75 4.63 1.12 6.54L12 17.5l-5.87 3.08 1.12-6.54L2.5 9.41l6.56-.95L12 2.5z"
      fill={filled ? color : empty}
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
  accent,
  config,
}) {
  const c = config.colors;
  const INK = c.foreground;
  const MUTED = c['muted-foreground'];
  const SOFT = mix(c['muted-foreground'], c.background, 0.2);
  const LINE = c.border;
  // Accent: the prop, else primary when it stands out on the background, else the text colour
  accent = accent || (Math.abs(brightness(c.primary) - brightness(c.background)) > 0.25 ? c.primary : c.foreground);
  return (
    <div style={{ ...tw('flex w-full h-full'), backgroundColor: c.background, position: 'relative' }}>
      <div style={{ display: 'flex', position: 'absolute', left: 352, top: 56, width: 1, height: 518, backgroundColor: LINE }} />

      {/* Fact column */}
      <div style={{ display: 'flex', flexDirection: 'column', position: 'absolute', left: 64, top: 56, bottom: 56, width: 248 }}>
        <span style={{ fontSize: 15, color: SOFT, letterSpacing: 1.2 }}>CUSTOMER STORY</span>
        <span style={{ fontSize: 26, fontWeight: 700, color: INK, letterSpacing: -0.6, marginTop: 10 }}>{company}</span>
        <div style={{ display: 'flex', alignItems: 'center', gap: 3, marginTop: 22 }}>
          {[1, 2, 3, 4, 5].map((i) => (
            <Star key={i} filled={i <= rating} color={accent} empty={c.border} />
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
