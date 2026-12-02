export const meta = {
  name: 'youtube-banner',
  description: 'Dark channel art with the channel name and upload schedule inside the safe area that shows on every device',
  type: 'image',
  size: { width: 2048, height: 1152 },
  props: {
    channel: 'string?',
    host: 'string?',
    tagline: 'string?',
    schedule: 'string?',
    latest: 'string?',
    accent: 'string?',
  },
};

// Safe area (visible on every device): 1235 x 338, centered
const SAFE = { x: 406, y: 407, w: 1235, h: 338 };

// Dark channel art. Everything that matters sits inside the central safe area;
// the ruler marks outside it are decoration that can be cropped on TV/desktop/mobile.
export default function YoutubeBanner({
  tw,
  channel = 'Workbench',
  host = 'with Theo Marsh',
  tagline = 'Furniture made by hand, start to finish.',
  schedule = 'Every Thursday, 18:00 GMT',
  latest = 'Latest  ·  Walnut writing desk, part 3',
  accent = '#e11d48',
}) {
  const ticks = [];
  for (let i = 0; i <= 120; i++) {
    const x = 64 + i * 16;
    const h = i % 10 === 0 ? 28 : i % 5 === 0 ? 18 : 10;
    ticks.push(<line key={i} x1={x} y1={0} x2={x} y2={h} stroke="#333333" strokeWidth="1.5" />);
  }
  return (
    <div style={{ ...tw('flex w-full h-full'), backgroundColor: '#0a0a0a', position: 'relative' }}>
      {/* Rulers above and below the safe area (decorative) */}
      <div style={{ display: 'flex', position: 'absolute', left: 0, top: SAFE.y - 64, width: 2048, height: 30 }}>
        <svg width="2048" height="30" viewBox="0 0 2048 30">
          <line x1="0" y1="0" x2="2048" y2="0" stroke="#262626" strokeWidth="1" />
          {ticks}
        </svg>
      </div>
      <div style={{ display: 'flex', position: 'absolute', left: 0, top: SAFE.y + SAFE.h + 34, width: 2048, height: 30, transform: 'scaleY(-1)' }}>
        <svg width="2048" height="30" viewBox="0 0 2048 30">
          <line x1="0" y1="0" x2="2048" y2="0" stroke="#262626" strokeWidth="1" />
          {ticks}
        </svg>
      </div>

      {/* Safe area content */}
      <div
        style={{
          display: 'flex',
          position: 'absolute',
          left: SAFE.x,
          top: SAFE.y,
          width: SAFE.w,
          height: SAFE.h,
          alignItems: 'center',
          justifyContent: 'space-between',
        }}
      >
        <div style={{ display: 'flex', flexDirection: 'column', width: 720 }}>
          <span style={{ fontSize: 26, color: '#a1a1a1', letterSpacing: 0.3 }}>{host}</span>
          <span style={{ fontSize: 128, fontWeight: 700, color: '#fafafa', letterSpacing: -5.5, lineHeight: 1, marginTop: 6 }}>
            {channel}
          </span>
          <span style={{ fontSize: 30, color: '#d4d4d4', marginTop: 22, letterSpacing: -0.3 }}>{tagline}</span>
        </div>

        <div style={{ display: 'flex', width: 1, height: 230, backgroundColor: '#262626' }} />
        <div style={{ display: 'flex', flexDirection: 'column', width: 380 }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
            <svg width="28" height="20" viewBox="0 0 28 20">
              <rect width="28" height="20" rx="5" fill={accent} />
              <path d="M11 5.5 L18 10 L11 14.5 Z" fill="#ffffff" />
            </svg>
            <span style={{ fontSize: 20, color: '#a1a1a1', letterSpacing: 2 }}>NEW BUILDS</span>
          </div>
          <span style={{ fontSize: 40, fontWeight: 700, color: '#fafafa', letterSpacing: -1.2, lineHeight: 1.1, marginTop: 18 }}>{schedule}</span>
          <span style={{ fontSize: 20, color: '#8a8a8a', marginTop: 18 }}>{latest}</span>
        </div>
      </div>
    </div>
  );
}
