export const meta = {
  name: 'social-card',
  description: 'Light editorial card with a tag, issue number, headline, author and reading time. Colours come from loopwind.json',
  type: 'image',
  size: { width: 1200, height: 676 },
  props: {
    title: 'string?',
    subtitle: 'string?',
    tag: 'string?',
    brand: 'string?',
    number: 'string?',
    date: 'string?',
    author: 'string?',
    readTime: 'string?',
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


// Light editorial card: a narrow index column with the issue number, the headline in the main column.
export default function SocialCard({
  tw,
  title = 'How we cut our onboarding email from 900 words to 90',
  subtitle = 'A line-by-line edit of the first message every new customer gets, and what it did to activation.',
  tag = 'Guide',
  brand = 'Halftone',
  number = '14',
  date = 'December 2026',
  author = 'Maren Holt',
  readTime = '6 min read',
  accent,
  config,
}) {
  const c = config.colors;
  const INK = c.foreground;
  const MUTED = c['muted-foreground'];
  const SOFT = mix(c['muted-foreground'], c.background, 0.2);
  const LINE = c.border;
  // Tag colour: the accent prop, else primary when it stands out on the background, else the text colour
  accent = accent || (Math.abs(brightness(c.primary) - brightness(c.background)) > 0.25 ? c.primary : c.foreground);
  return (
    <div style={{ ...tw('flex w-full h-full'), backgroundColor: c.background, position: 'relative' }}>
      {/* Hairlines */}
      <div style={{ display: 'flex', position: 'absolute', left: 64, right: 64, top: 112, height: 1, backgroundColor: LINE }} />
      <div style={{ display: 'flex', position: 'absolute', left: 64, right: 64, top: 572, height: 1, backgroundColor: LINE }} />
      <div style={{ display: 'flex', position: 'absolute', left: 304, top: 112, width: 1, height: 460, backgroundColor: LINE }} />

      {/* Top row */}
      <div style={{ display: 'flex', position: 'absolute', left: 64, right: 64, top: 48, alignItems: 'center', justifyContent: 'space-between' }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
          <svg width="26" height="26" viewBox="0 0 26 26">
            <circle cx="13" cy="13" r="12" fill={INK} />
            <circle cx="9" cy="9" r="2" fill={c.background} />
            <circle cx="15" cy="9" r="1.6" fill={c.background} />
            <circle cx="9" cy="15" r="1.6" fill={c.background} />
            <circle cx="15" cy="15" r="1.2" fill={c.background} />
            <circle cx="19.5" cy="12" r="0.9" fill={c.background} />
            <circle cx="12" cy="19.5" r="0.9" fill={c.background} />
          </svg>
          <span style={{ fontSize: 24, fontWeight: 700, color: INK, letterSpacing: -0.6 }}>{brand}</span>
        </div>
        <span style={{ fontSize: 19, color: SOFT }}>{date}</span>
      </div>

      {/* Index column */}
      <div style={{ display: 'flex', flexDirection: 'column', position: 'absolute', left: 64, top: 152, width: 210, height: 390 }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
          <div style={{ display: 'flex', width: 10, height: 10, backgroundColor: accent }} />
          <span style={{ fontSize: 19, fontWeight: 700, color: accent }}>{tag}</span>
        </div>
        <div style={{ display: 'flex', flex: 1 }} />
        <span style={{ fontSize: 15, color: SOFT, letterSpacing: 1.2 }}>NO.</span>
        <span style={{ fontSize: 132, fontWeight: 700, color: INK, letterSpacing: -7, lineHeight: 0.9, marginLeft: -6 }}>{number}</span>
      </div>

      {/* Main column */}
      <div style={{ display: 'flex', flexDirection: 'column', position: 'absolute', left: 344, top: 146, width: 792 }}>
        <span style={{ fontSize: 66, fontWeight: 700, color: INK, lineHeight: 1.03, letterSpacing: -2.8 }}>{title}</span>
        <span style={{ fontSize: 24, color: MUTED, lineHeight: 1.42, marginTop: 26, width: 680 }}>{subtitle}</span>
      </div>

      {/* Footer */}
      <div style={{ display: 'flex', position: 'absolute', left: 64, right: 64, top: 600, alignItems: 'center' }}>
        <span style={{ fontSize: 19, color: SOFT, width: 280 }}>Written by</span>
        <span style={{ fontSize: 19, fontWeight: 700, color: INK }}>{author}</span>
        <div style={{ display: 'flex', flex: 1 }} />
        <span style={{ fontSize: 19, color: SOFT }}>{readTime}</span>
      </div>
    </div>
  );
}
