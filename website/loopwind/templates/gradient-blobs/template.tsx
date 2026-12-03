export const meta = {
  name: 'gradient-blobs',
  description: 'Soft coloured gradient blobs drift behind a headline, made for ambient hero backgrounds. Colours come from loopwind.json (primary and accent blends) unless you pass colors',
  type: 'video',
  size: { width: 1200, height: 630 },
  video: { fps: 30, duration: 3 },
  props: {
    colors: 'string?',
    title: 'string?',
    subtitle: 'string?',
  },
};

const FPS = 30;
const DURATION = 3;
const TOTAL = FPS * DURATION;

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

// A hex colour at the given opacity, as rgba() (non-hex colours are returned unchanged)
function alpha(color, a) {
  const x = String(color).replace('#', '');
  const f = x.length === 3 ? x.split('').map((v) => v + v).join('') : x;
  if (!/^[0-9a-f]{6}$/i.test(f)) return color;
  const [r, g, b] = [0, 2, 4].map((i) => parseInt(f.slice(i, i + 2), 16));
  return `rgba(${r},${g},${b},${a})`;
}

export default function GradientBlobs({
  tw,
  config,
  frame = 0,
  colors,
  title = 'Ambient motion',
  subtitle = 'Seamless gradient loop',
}) {
  const t = (frame % TOTAL) / TOTAL;
  const TAU = Math.PI * 2;
  const W = 1200;
  const H = 630;
  const k = config.colors;
  // Default palette from the brand: primary, accent, and two blends between them and the foreground
  const palette = colors
    ? colors.split(',').map((c) => c.trim()).filter(Boolean)
    : [k.primary, k.accent, mix(k.primary, k.foreground, 0.35), mix(k.accent, k.primary, 0.5)];

  // Each blob drifts on a Lissajous path with integer frequencies => seamless loop
  const paths = [
    { x: 0.3, y: 0.35, ax: 180, ay: 90, fx: 1, fy: 1, p: 0.0, r: 360 },
    { x: 0.7, y: 0.6, ax: 160, ay: 110, fx: 1, fy: 2, p: 0.25, r: 340 },
    { x: 0.55, y: 0.25, ax: 220, ay: 70, fx: -1, fy: 1, p: 0.5, r: 300 },
    { x: 0.4, y: 0.75, ax: 200, ay: 80, fx: 2, fy: -1, p: 0.75, r: 320 },
    { x: 0.8, y: 0.3, ax: 120, ay: 100, fx: -1, fy: -1, p: 0.4, r: 280 },
  ];

  const blobs = palette.slice(0, paths.length).map((color, i) => {
    const b = paths[i];
    const x = W * b.x + Math.sin((t * b.fx + b.p) * TAU) * b.ax;
    const y = H * b.y + Math.cos((t * b.fy + b.p) * TAU) * b.ay;
    const r = b.r * (1 + 0.08 * Math.sin((t + b.p) * TAU));
    return (
      <div
        key={i}
        style={{
          ...tw('absolute rounded-full'),
          left: x - r,
          top: y - r,
          width: r * 2,
          height: r * 2,
          backgroundImage: `radial-gradient(circle, ${alpha(color, 0.55)} 0%, ${alpha(color, 0.25)} 35%, ${alpha(color, 0)} 70%)`,
        }}
      />
    );
  });

  return (
    <div style={tw('flex relative w-full h-full bg-background overflow-hidden')}>
      {blobs}
      {title || subtitle ? (
        <div style={tw('absolute inset-0 flex flex-col items-center justify-center')}>
          {title ? (
            <div style={tw('flex text-7xl font-bold text-foreground tracking-tight')}>{title}</div>
          ) : null}
          {subtitle ? (
            <div style={tw('flex text-2xl text-foreground/70 mt-4')}>{subtitle}</div>
          ) : null}
        </div>
      ) : null}
    </div>
  );
}
