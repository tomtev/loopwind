export const meta = {
  name: 'blog-post-og',
  description: 'Light blog post image with a large title and a meta strip for author, role, date and reading time. Colours come from loopwind.json',
  type: 'image',
  size: { width: 1200, height: 630 },
  props: {
    title: 'string?',
    tag: 'string?',
    author: 'string?',
    role: 'string?',
    date: 'string?',
    readingTime: 'string?',
    site: 'string?',
    brand: 'string?',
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


function Meta({ label, value, width, INK, SOFT }) {
  return (
    <div style={{ display: 'flex', flexDirection: 'column', width }}>
      <span style={{ fontSize: 15, color: SOFT, letterSpacing: 1 }}>{label}</span>
      <span style={{ fontSize: 21, color: INK, marginTop: 8 }}>{value}</span>
    </div>
  );
}

// Light engineering-blog OG: masthead row, oversized title, a meta strip split by hairlines.
export default function BlogPostOG({
  tw,
  title = 'Building a design system that scales with your team',
  tag = 'Engineering',
  author = 'Jonas Ekberg',
  role = 'Staff engineer',
  date = 'Dec 2, 2026',
  readingTime = '8 min read',
  site = 'halyard.dev/blog',
  brand = 'Halyard',
  accent,
  config,
}) {
  const c = config.colors;
  const INK = c.foreground;
  const SOFT = c['muted-foreground'];
  const LINE = c.border;
  // Tag colour: the accent prop, else primary when it stands out on the background, else the text colour
  accent = accent || (Math.abs(brightness(c.primary) - brightness(c.background)) > 0.25 ? c.primary : c.foreground);
  return (
    <div style={{ ...tw('flex w-full h-full'), backgroundColor: c.background, position: 'relative' }}>
      {/* Masthead */}
      <div style={{ display: 'flex', position: 'absolute', left: 64, right: 64, top: 50, alignItems: 'center', justifyContent: 'space-between' }}>
        <div style={{ display: 'flex', alignItems: 'baseline', gap: 10 }}>
          <span style={{ fontSize: 26, fontWeight: 700, color: INK, letterSpacing: -0.8 }}>{brand}</span>
          <span style={{ fontSize: 22, color: SOFT }}>Engineering blog</span>
        </div>
        <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
          <div style={{ display: 'flex', width: 10, height: 10, backgroundColor: accent }} />
          <span style={{ fontSize: 19, fontWeight: 700, color: accent }}>{tag}</span>
        </div>
      </div>
      <div style={{ display: 'flex', position: 'absolute', left: 64, right: 64, top: 108, height: 2, backgroundColor: INK }} />

      {/* Title */}
      <span
        style={{
          display: 'flex',
          position: 'absolute',
          left: 60,
          bottom: 186,
          width: 1060,
          fontSize: 84,
          fontWeight: 700,
          color: INK,
          lineHeight: 1.02,
          letterSpacing: -3.8,
        }}
      >
        {title}
      </span>

      {/* Meta strip */}
      <div style={{ display: 'flex', position: 'absolute', left: 64, right: 64, top: 486, height: 1, backgroundColor: LINE }} />
      <div style={{ display: 'flex', position: 'absolute', left: 64, right: 64, top: 512, alignItems: 'flex-start' }}>
        <Meta label="WRITTEN BY" value={author} width={250} INK={INK} SOFT={SOFT} />
        <div style={{ display: 'flex', width: 1, height: 64, backgroundColor: LINE, marginRight: 28 }} />
        <Meta label="ROLE" value={role} width={220} INK={INK} SOFT={SOFT} />
        <div style={{ display: 'flex', width: 1, height: 64, backgroundColor: LINE, marginRight: 28 }} />
        <Meta label="PUBLISHED" value={date} width={190} INK={INK} SOFT={SOFT} />
        <div style={{ display: 'flex', width: 1, height: 64, backgroundColor: LINE, marginRight: 28 }} />
        <Meta label="READING TIME" value={readingTime} width={150} INK={INK} SOFT={SOFT} />
        <div style={{ display: 'flex', flex: 1 }} />
        <span style={{ fontSize: 19, color: SOFT, marginTop: 29 }}>{site}</span>
      </div>
    </div>
  );
}
