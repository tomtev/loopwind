export const meta = {
  name: 'announcement-card',
  description: 'Dark release announcement with version, headline, three numbered highlights and a call to action',
  type: 'image',
  size: { width: 1200, height: 630 },
  props: {
    label: 'string?',
    version: 'string?',
    title: 'string?',
    description: 'string?',
    highlights: 'string[]?',
    cta: 'string?',
    brand: 'string?',
    date: 'string?',
    accent: 'string?',
  },
};

const LINE = '#262626';

// Dark release announcement: masthead, headline, numbered highlights in a hairline grid.
export default function AnnouncementCard({
  tw,
  label = 'Now available',
  version = 'v2.0',
  title = 'Faster builds, smarter caching',
  description = 'Our biggest release yet: the build engine is rewritten from the ground up for speed.',
  highlights = ['3× faster cold builds', 'Shared remote cache', 'New plugin API'],
  cta = 'Read the changelog',
  brand = 'Corvid CI',
  date = 'Dec 2, 2026',
  accent = '#fb923c',
}) {
  const items = highlights.slice(0, 3);
  return (
    <div style={{ ...tw('flex w-full h-full'), backgroundColor: '#0a0a0a', position: 'relative' }}>
      {/* Masthead */}
      <div style={{ display: 'flex', position: 'absolute', left: 64, right: 64, top: 46, alignItems: 'center', justifyContent: 'space-between' }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
          <svg width="28" height="28" viewBox="0 0 28 28">
            <rect x="0" y="0" width="28" height="28" rx="7" fill="#fafafa" />
            <path d="M8 19 L14 8 L20 19" stroke="#0a0a0a" strokeWidth="2.6" fill="none" strokeLinecap="round" strokeLinejoin="round" />
          </svg>
          <span style={{ fontSize: 24, fontWeight: 700, color: '#fafafa', letterSpacing: -0.5 }}>{brand}</span>
          <span style={{ fontSize: 22, color: '#737373', marginLeft: 6 }}>Release notes</span>
        </div>
        <div style={{ display: 'flex', alignItems: 'center', gap: 14 }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: 9 }}>
            <div style={{ display: 'flex', width: 8, height: 8, borderRadius: 4, backgroundColor: accent }} />
            <span style={{ fontSize: 19, color: '#ededed' }}>{label}</span>
          </div>
          <div style={{ display: 'flex', width: 1, height: 16, backgroundColor: '#404040' }} />
          <span style={{ fontSize: 19, color: '#a1a1a1' }}>{date}</span>
        </div>
      </div>
      <div style={{ display: 'flex', position: 'absolute', left: 64, right: 64, top: 108, height: 1, backgroundColor: LINE }} />

      {/* Headline */}
      <div style={{ display: 'flex', flexDirection: 'column', position: 'absolute', left: 64, top: 172, width: 1072 }}>
        <span style={{ fontSize: 22, fontWeight: 700, color: accent }}>{version}</span>
        <span style={{ fontSize: 68, fontWeight: 700, color: '#fafafa', lineHeight: 1.02, letterSpacing: -2.8, marginTop: 14 }}>{title}</span>
        <span style={{ fontSize: 23, color: '#a1a1a1', lineHeight: 1.4, marginTop: 20, width: 700 }}>{description}</span>
      </div>

      {/* Highlights */}
      <div style={{ display: 'flex', position: 'absolute', left: 64, right: 64, top: 444, height: 1, backgroundColor: LINE }} />
      <div style={{ display: 'flex', position: 'absolute', left: 64, right: 64, top: 444, height: 186 }}>
        {items.map((h, i) => (
          <div key={h} style={{ display: 'flex' }}>
            {i > 0 && <div style={{ display: 'flex', width: 1, height: 122, backgroundColor: LINE }} />}
            <div style={{ display: 'flex', flexDirection: 'column', width: 272, paddingLeft: i > 0 ? 24 : 0, paddingTop: 30 }}>
              <span style={{ fontSize: 15, color: '#737373', letterSpacing: 1 }}>{String(i + 1).padStart(2, '0')}</span>
              <span style={{ fontSize: 20, color: '#ededed', marginTop: 10 }}>{h}</span>
            </div>
          </div>
        ))}
        <div style={{ display: 'flex', flex: 1 }} />
        <div style={{ display: 'flex', alignItems: 'center', gap: 10, alignSelf: 'flex-start', marginTop: 62 }}>
          <span style={{ fontSize: 20, fontWeight: 700, color: '#fafafa' }}>{cta}</span>
          <svg width="20" height="16" viewBox="0 0 20 16">
            <path d="M1 8 H18 M12 2 L18 8 L12 14" stroke="#fafafa" strokeWidth="2.2" fill="none" strokeLinecap="round" strokeLinejoin="round" />
          </svg>
        </div>
      </div>
    </div>
  );
}
