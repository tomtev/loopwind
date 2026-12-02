export const meta = {
  name: 'gradient-blobs',
  description: 'Soft coloured gradient blobs drift behind a headline, made for ambient hero backgrounds',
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

function hexToRgb(hex) {
  const h = hex.replace('#', '');
  const n = parseInt(h.length === 3 ? h.split('').map((c) => c + c).join('') : h, 16);
  return [(n >> 16) & 255, (n >> 8) & 255, n & 255];
}

export default function GradientBlobs({
  tw,
  frame = 0,
  colors = '#6366f1,#ec4899,#22d3ee,#a3a3a3',
  title = 'Ambient motion',
  subtitle = 'Seamless gradient loop',
}) {
  const t = (frame % TOTAL) / TOTAL;
  const TAU = Math.PI * 2;
  const W = 1200;
  const H = 630;
  const palette = colors.split(',').map((c) => c.trim()).filter(Boolean);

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
    const [cr, cg, cb] = hexToRgb(color);
    return (
      <div
        key={i}
        style={{
          ...tw('absolute rounded-full'),
          left: x - r,
          top: y - r,
          width: r * 2,
          height: r * 2,
          backgroundImage: `radial-gradient(circle, rgba(${cr},${cg},${cb},0.55) 0%, rgba(${cr},${cg},${cb},0.25) 35%, rgba(${cr},${cg},${cb},0) 70%)`,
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
