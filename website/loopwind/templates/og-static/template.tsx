export const meta = {
  name: 'og-static',
  description: 'Dark site-wide share image with an oversized wordmark, tagline and a short spec list. Colours come from loopwind.json (the darker of background and foreground is the canvas)',
  type: 'image',
  size: { width: 1200, height: 630 },
  props: {
    brand: 'string?',
    tagline: 'string?',
    url: 'string?',
    specs: { type: 'list', label: 'Specs', optional: true, min: 1, max: 6, item: { label: 'string', value: 'string' } },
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


// Dark site-wide brand image: oversized wordmark bottom-left, a quiet spec list top-right.
export default function OGStatic({
  tw,
  brand = 'loopwind',
  tagline = 'Images and video loops rendered from React and Tailwind templates.',
  url = 'loopwind.dev',
  specs = [
    { label: 'Input', value: 'React + Tailwind' },
    { label: 'Output', value: 'PNG, WebP, MP4, GIF' },
    { label: 'Runs', value: 'Locally, from the CLI' },
  ],
  config,
}) {
  const c = config.colors;
  // Designed dark: the darker of the brand's background and foreground is the canvas
  const dark = brightness(c.background) <= brightness(c.foreground);
  const BG = dark ? c.background : c.foreground;
  const INK = dark ? c.foreground : c.background;
  const LINE = dark ? c.border : mix(BG, INK, 0.16);
  const DIM = dark ? c['muted-foreground'] : mix(INK, BG, 0.42);
  return (
    <div style={{ ...tw('flex w-full h-full'), backgroundColor: BG, position: 'relative' }}>
      {/* Hairline structure */}
      <div style={{ display: 'flex', position: 'absolute', left: 64, right: 64, top: 120, height: 1, backgroundColor: LINE }} />
      <div style={{ display: 'flex', position: 'absolute', left: 736, top: 120, width: 1, height: 238, backgroundColor: LINE }} />

      {/* Top row */}
      <div style={{ display: 'flex', position: 'absolute', left: 64, top: 52, alignItems: 'center', gap: 14 }}>
        <svg width="34" height="34" viewBox="0 0 100 100" fill="none">
          <path
            d="M50 15 C20 15, 10 45, 30 65 C45 80, 70 75, 75 55 C80 35, 60 25, 50 35 C40 45, 45 60, 55 60 C65 60, 70 50, 65 42"
            stroke={INK}
            strokeWidth="9"
            strokeLinecap="round"
            fill="none"
          />
        </svg>
        <span style={{ fontSize: 20, color: DIM }}>A CLI for developers and agents</span>
      </div>
      <span style={{ display: 'flex', position: 'absolute', right: 64, top: 56, fontSize: 20, color: DIM }}>{url}</span>

      {/* Tagline */}
      <span
        style={{
          display: 'flex',
          position: 'absolute',
          left: 64,
          top: 168,
          width: 600,
          fontSize: 32,
          color: INK,
          lineHeight: 1.3,
          letterSpacing: -0.6,
        }}
      >
        {tagline}
      </span>

      {/* Specs */}
      <div style={{ display: 'flex', flexDirection: 'column', position: 'absolute', left: 776, top: 160, width: 360 }}>
        {specs.map((s, i) => (
          <div key={s.label} style={{ display: 'flex', flexDirection: 'column' }}>
            {i > 0 && <div style={{ display: 'flex', height: 1, backgroundColor: LINE, marginTop: 16, marginBottom: 16 }} />}
            <div style={{ display: 'flex', justifyContent: 'space-between' }}>
              <span style={{ fontSize: 19, color: mix(DIM, BG, 0.3) }}>{s.label}</span>
              <span style={{ fontSize: 19, color: INK }}>{s.value}</span>
            </div>
          </div>
        ))}
      </div>

      {/* Wordmark */}
      <span
        style={{
          display: 'flex',
          position: 'absolute',
          left: 56,
          bottom: 34,
          fontSize: 210,
          fontWeight: 700,
          color: INK,
          letterSpacing: -11,
          lineHeight: 1,
        }}
      >
        {brand}
      </span>
    </div>
  );
}
