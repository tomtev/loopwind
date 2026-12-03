export const meta = {
  name: 'logo-pulse',
  description: 'A logo mark that breathes with a soft glow while staggered rings ripple outward in a seamless loop. Colours come from loopwind.json: the glow and rings use primary',
  type: 'video',
  size: { width: 1200, height: 630 },
  video: { fps: 30, duration: 3 },
  props: {
    name: 'string?',
    tagline: 'string?',
  },
};

// A hex colour at the given opacity, as rgba() (non-hex colours are returned unchanged)
function alpha(color, a) {
  const x = String(color).replace('#', '');
  const f = x.length === 3 ? x.split('').map((v) => v + v).join('') : x;
  if (!/^[0-9a-f]{6}$/i.test(f)) return color;
  const [r, g, b] = [0, 2, 4].map((i) => parseInt(f.slice(i, i + 2), 16));
  return `rgba(${r},${g},${b},${a})`;
}

const FPS = 30;
const DURATION = 3;
const W = 1200;
const H = 630;
const CX = W / 2;
const CY = 260;
const RINGS = 3;
const BASE = 160;

export default function LogoPulse({
  tw,
  config,
  frame = 0,
  name = 'Acme Studio',
  tagline = 'Always on. Always in sync.',
}) {
  const c = config.colors;
  const total = FPS * DURATION;
  const t = (frame % total) / total;

  // Breathing glow + mark, one full sine cycle per loop
  const breath = (1 - Math.cos(t * Math.PI * 2)) / 2; // 0 -> 1 -> 0
  const markScale = 1 + breath * 0.06;

  return (
    <div style={tw('flex flex-col items-center w-full h-full bg-background relative')}>
      {/* Glow */}
      <div
        style={{
          ...tw('absolute flex'),
          left: CX - 300,
          top: CY - 300,
          width: 600,
          height: 600,
          backgroundImage: `radial-gradient(circle, ${alpha(c.primary, 0.14 + breath * 0.12)} 0%, ${alpha(c.primary, 0)} 60%)`,
        }}
      />

      {/* Expanding rings, evenly staggered so the loop is seamless */}
      {Array.from({ length: RINGS }).map((_, i) => {
        const p = (t + i / RINGS) % 1;
        const scale = 1 + p * 2.2;
        const opacity = (1 - p) * (p < 0.08 ? p / 0.08 : 1) * 0.55;
        return (
          <div
            key={i}
            style={{
              ...tw('absolute flex rounded-full'),
              left: CX - BASE / 2,
              top: CY - BASE / 2,
              width: BASE,
              height: BASE,
              border: `${2 / scale + 0.5}px solid ${alpha(c.primary, opacity)}`,
              transform: `scale(${scale})`,
            }}
          />
        );
      })}

      {/* Logo mark */}
      <div
        style={{
          ...tw('absolute flex items-center justify-center rounded-full bg-card border border-border'),
          left: CX - BASE / 2,
          top: CY - BASE / 2,
          width: BASE,
          height: BASE,
          transform: `scale(${markScale})`,
          boxShadow: `0 0 ${40 + breath * 40}px ${alpha(c.primary, 0.1 + breath * 0.15)}`,
        }}
      >
        <svg width="88" height="88" viewBox="0 0 100 100" fill="none">
          <path
            d="M50 15 C20 15, 10 45, 30 65 C45 80, 70 75, 75 55 C80 35, 60 25, 50 35 C40 45, 45 60, 55 60 C65 60, 70 50, 65 42"
            stroke={c.foreground}
            strokeWidth="8"
            strokeLinecap="round"
            fill="none"
          />
        </svg>
      </div>

      {/* Wordmark */}
      <div style={{ ...tw('absolute flex flex-col items-center w-full'), top: 450 }}>
        <div style={tw('flex text-5xl font-black text-foreground tracking-tight')}>{name}</div>
        <div style={tw('flex text-xl text-muted-foreground mt-3')}>{tagline}</div>
      </div>
    </div>
  );
}
