export const meta = {
  name: 'blog-post-og',
  description: 'Light blog post image with a large title and a meta strip for author, role, date and reading time',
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

const INK = '#0a0a0a';
const SOFT = '#78716c';
const LINE = '#dcdad6';

function Meta({ label, value, width }) {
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
  accent = '#1d4ed8',
}) {
  return (
    <div style={{ ...tw('flex w-full h-full'), backgroundColor: '#f5f5f4', position: 'relative' }}>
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
        <Meta label="WRITTEN BY" value={author} width={250} />
        <div style={{ display: 'flex', width: 1, height: 64, backgroundColor: LINE, marginRight: 28 }} />
        <Meta label="ROLE" value={role} width={220} />
        <div style={{ display: 'flex', width: 1, height: 64, backgroundColor: LINE, marginRight: 28 }} />
        <Meta label="PUBLISHED" value={date} width={190} />
        <div style={{ display: 'flex', width: 1, height: 64, backgroundColor: LINE, marginRight: 28 }} />
        <Meta label="READING TIME" value={readingTime} width={150} />
        <div style={{ display: 'flex', flex: 1 }} />
        <span style={{ fontSize: 19, color: SOFT, marginTop: 29 }}>{site}</span>
      </div>
    </div>
  );
}
