export const meta = {
  name: 'og-static',
  description: 'Dark site-wide share image with an oversized wordmark, tagline and a short spec list',
  type: 'image',
  size: { width: 1200, height: 630 },
  props: {
    brand: 'string?',
    tagline: 'string?',
    url: 'string?',
    specs: { type: 'list', label: 'Specs', optional: true, min: 1, max: 6, item: { label: 'string', value: 'string' } },
  },
};

const LINE = '#262626';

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
}) {
  return (
    <div style={{ ...tw('flex w-full h-full'), backgroundColor: '#0a0a0a', position: 'relative' }}>
      {/* Hairline structure */}
      <div style={{ display: 'flex', position: 'absolute', left: 64, right: 64, top: 120, height: 1, backgroundColor: LINE }} />
      <div style={{ display: 'flex', position: 'absolute', left: 736, top: 120, width: 1, height: 238, backgroundColor: LINE }} />

      {/* Top row */}
      <div style={{ display: 'flex', position: 'absolute', left: 64, top: 52, alignItems: 'center', gap: 14 }}>
        <svg width="34" height="34" viewBox="0 0 100 100" fill="none">
          <path
            d="M50 15 C20 15, 10 45, 30 65 C45 80, 70 75, 75 55 C80 35, 60 25, 50 35 C40 45, 45 60, 55 60 C65 60, 70 50, 65 42"
            stroke="#fafafa"
            strokeWidth="9"
            strokeLinecap="round"
            fill="none"
          />
        </svg>
        <span style={{ fontSize: 20, color: '#a1a1a1' }}>A CLI for developers and agents</span>
      </div>
      <span style={{ display: 'flex', position: 'absolute', right: 64, top: 56, fontSize: 20, color: '#a1a1a1' }}>{url}</span>

      {/* Tagline */}
      <span
        style={{
          display: 'flex',
          position: 'absolute',
          left: 64,
          top: 168,
          width: 600,
          fontSize: 32,
          color: '#ededed',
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
              <span style={{ fontSize: 19, color: '#737373' }}>{s.label}</span>
              <span style={{ fontSize: 19, color: '#ededed' }}>{s.value}</span>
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
          color: '#fafafa',
          letterSpacing: -11,
          lineHeight: 1,
        }}
      >
        {brand}
      </span>
    </div>
  );
}
