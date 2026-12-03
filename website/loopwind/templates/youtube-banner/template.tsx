export const meta = {
  name: 'youtube-banner',
  description: 'Dark channel art with the channel name and upload schedule inside the safe area that shows on every device. Colours come from loopwind.json (the darker of background and foreground is the canvas)',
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
  // Ink on top of the accent colour
  const onAccent = accent ? '#ffffff' : Math.abs(brightness(c.primary) - brightness(BG)) > 0.25 ? c['primary-foreground'] : BG;
  accent = accent || (Math.abs(brightness(c.primary) - brightness(BG)) > 0.25 ? c.primary : INK);
  const ticks = [];
  for (let i = 0; i <= 120; i++) {
    const x = 64 + i * 16;
    const h = i % 10 === 0 ? 28 : i % 5 === 0 ? 18 : 10;
    ticks.push(<line key={i} x1={x} y1={0} x2={x} y2={h} stroke={mix(BG, INK, 0.2)} strokeWidth="1.5" />);
  }
  return (
    <div style={{ ...tw('flex w-full h-full'), backgroundColor: BG, position: 'relative' }}>
      {/* Rulers above and below the safe area (decorative) */}
      <div style={{ display: 'flex', position: 'absolute', left: 0, top: SAFE.y - 64, width: 2048, height: 30 }}>
        <svg width="2048" height="30" viewBox="0 0 2048 30">
          <line x1="0" y1="0" x2="2048" y2="0" stroke={LINE} strokeWidth="1" />
          {ticks}
        </svg>
      </div>
      <div style={{ display: 'flex', position: 'absolute', left: 0, top: SAFE.y + SAFE.h + 34, width: 2048, height: 30, transform: 'scaleY(-1)' }}>
        <svg width="2048" height="30" viewBox="0 0 2048 30">
          <line x1="0" y1="0" x2="2048" y2="0" stroke={LINE} strokeWidth="1" />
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
          <span style={{ fontSize: 26, color: DIM, letterSpacing: 0.3 }}>{host}</span>
          <span style={{ fontSize: 128, fontWeight: 700, color: INK, letterSpacing: -5.5, lineHeight: 1, marginTop: 6 }}>
            {channel}
          </span>
          <span style={{ fontSize: 30, color: mix(INK, BG, 0.15), marginTop: 22, letterSpacing: -0.3 }}>{tagline}</span>
        </div>

        <div style={{ display: 'flex', width: 1, height: 230, backgroundColor: LINE }} />
        <div style={{ display: 'flex', flexDirection: 'column', width: 380 }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
            <svg width="28" height="20" viewBox="0 0 28 20">
              <rect width="28" height="20" rx="5" fill={accent} />
              <path d="M11 5.5 L18 10 L11 14.5 Z" fill={onAccent} />
            </svg>
            <span style={{ fontSize: 20, color: DIM, letterSpacing: 2 }}>NEW BUILDS</span>
          </div>
          <span style={{ fontSize: 40, fontWeight: 700, color: INK, letterSpacing: -1.2, lineHeight: 1.1, marginTop: 18 }}>{schedule}</span>
          <span style={{ fontSize: 20, color: FAINT, marginTop: 18 }}>{latest}</span>
        </div>
      </div>
    </div>
  );
}
