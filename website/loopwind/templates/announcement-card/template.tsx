export const meta = {
  name: 'announcement-card',
  description: 'Dark release announcement with version, headline, three numbered highlights and a call to action. Colours come from loopwind.json (the darker of background and foreground is the canvas)',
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
  accent,
  config,
}) {
  const c = config.colors;
  // Designed dark: the darker of the brand's background and foreground is the canvas
  const dark = brightness(c.background) <= brightness(c.foreground);
  const BG = dark ? c.background : c.foreground;
  const INK = dark ? c.foreground : c.background;
  const LINE = dark ? c.border : mix(BG, INK, 0.16);
  const DIM = dark ? c['muted-foreground'] : mix(INK, BG, 0.42);
  const FAINT = mix(DIM, BG, 0.3);
  // Accent: the prop, else primary when it stands out on the canvas, else the text colour
  accent = accent || (Math.abs(brightness(c.primary) - brightness(BG)) > 0.25 ? c.primary : INK);
  const items = highlights.slice(0, 3);
  return (
    <div style={{ ...tw('flex w-full h-full'), backgroundColor: BG, position: 'relative' }}>
      {/* Masthead */}
      <div style={{ display: 'flex', position: 'absolute', left: 64, right: 64, top: 46, alignItems: 'center', justifyContent: 'space-between' }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
          <svg width="28" height="28" viewBox="0 0 28 28">
            <rect x="0" y="0" width="28" height="28" rx="7" fill={INK} />
            <path d="M8 19 L14 8 L20 19" stroke={BG} strokeWidth="2.6" fill="none" strokeLinecap="round" strokeLinejoin="round" />
          </svg>
          <span style={{ fontSize: 24, fontWeight: 700, color: INK, letterSpacing: -0.5 }}>{brand}</span>
          <span style={{ fontSize: 22, color: FAINT, marginLeft: 6 }}>Release notes</span>
        </div>
        <div style={{ display: 'flex', alignItems: 'center', gap: 14 }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: 9 }}>
            <div style={{ display: 'flex', width: 8, height: 8, borderRadius: 4, backgroundColor: accent }} />
            <span style={{ fontSize: 19, color: INK }}>{label}</span>
          </div>
          <div style={{ display: 'flex', width: 1, height: 16, backgroundColor: mix(BG, INK, 0.25) }} />
          <span style={{ fontSize: 19, color: DIM }}>{date}</span>
        </div>
      </div>
      <div style={{ display: 'flex', position: 'absolute', left: 64, right: 64, top: 108, height: 1, backgroundColor: LINE }} />

      {/* Headline */}
      <div style={{ display: 'flex', flexDirection: 'column', position: 'absolute', left: 64, top: 172, width: 1072 }}>
        <span style={{ fontSize: 22, fontWeight: 700, color: accent }}>{version}</span>
        <span style={{ fontSize: 68, fontWeight: 700, color: INK, lineHeight: 1.02, letterSpacing: -2.8, marginTop: 14 }}>{title}</span>
        <span style={{ fontSize: 23, color: DIM, lineHeight: 1.4, marginTop: 20, width: 700 }}>{description}</span>
      </div>

      {/* Highlights */}
      <div style={{ display: 'flex', position: 'absolute', left: 64, right: 64, top: 444, height: 1, backgroundColor: LINE }} />
      <div style={{ display: 'flex', position: 'absolute', left: 64, right: 64, top: 444, height: 186 }}>
        {items.map((h, i) => (
          <div key={h} style={{ display: 'flex' }}>
            {i > 0 && <div style={{ display: 'flex', width: 1, height: 122, backgroundColor: LINE }} />}
            <div style={{ display: 'flex', flexDirection: 'column', width: 272, paddingLeft: i > 0 ? 24 : 0, paddingTop: 30 }}>
              <span style={{ fontSize: 15, color: FAINT, letterSpacing: 1 }}>{String(i + 1).padStart(2, '0')}</span>
              <span style={{ fontSize: 20, color: INK, marginTop: 10 }}>{h}</span>
            </div>
          </div>
        ))}
        <div style={{ display: 'flex', flex: 1 }} />
        <div style={{ display: 'flex', alignItems: 'center', gap: 10, alignSelf: 'flex-start', marginTop: 62 }}>
          <span style={{ fontSize: 20, fontWeight: 700, color: INK }}>{cta}</span>
          <svg width="20" height="16" viewBox="0 0 20 16">
            <path d="M1 8 H18 M12 2 L18 8 L12 14" stroke={INK} strokeWidth="2.2" fill="none" strokeLinecap="round" strokeLinejoin="round" />
          </svg>
        </div>
      </div>
    </div>
  );
}
