export const meta = {
  name: 'cover-linkedin-contours',
  description: 'An animated LinkedIn banner: stacked contour lines ripple across the banner like a slow topographic map, with one line traced in the brand colour, behind a right-aligned headline and a line about what you offer. The left side stays clear for the profile photo, and the waves complete whole cycles, so it loops seamlessly.',
  type: 'video',
  size: { width: 1584, height: 396 },
  video: { fps: 30, duration: 8 },
  props: {
    headline: 'string?',
    detail: 'string?',
  },
};

function rgb(c) {
  const h = String(c || '').replace('#', '');
  const f = h.length === 3 ? h.split('').map((x) => x + x).join('') : h.slice(0, 6);
  return [0, 2, 4].map((i) => parseInt(f.slice(i, i + 2), 16) || 0);
}
function mix(a, b, t) {
  const [x, y] = [rgb(a), rgb(b)];
  return '#' + x.map((v, i) => Math.round(v + (y[i] - v) * t).toString(16).padStart(2, '0')).join('');
}
const brightness = (c) => {
  const [r, g, b] = rgb(c);
  return (0.299 * r + 0.587 * g + 0.114 * b) / 255;
};

export default function CoverLinkedinContours({
  tw,
  fit,
  progress,
  config,
  headline = 'I help B2B teams turn product data into decisions',
  detail = 'Writing The Weekly Metric, every Tuesday',
}) {
  const c = config.colors;
  const W = 1584;
  const H = 396;
  const hl = Math.abs(brightness(c.primary) - brightness(c.background)) > 0.25 ? c.primary : c.foreground;
  const TAU = Math.PI * 2;
  const p = progress;
  const LINES = 17;
  const ACCENT = 9;

  const lines = Array.from({ length: LINES }).map((_, i) => {
    const base = -30 + (i * (H + 60)) / (LINES - 1);
    const pts = [];
    for (let x = -20; x <= W + 20; x += 16) {
      const u = x / W;
      const y =
        base +
        26 * Math.sin(TAU * (u * 1.6 - p) + i * 0.18) +
        14 * Math.sin(TAU * (u * 3.1 + p * 2) + i * 0.22) +
        34 * Math.sin(TAU * (u * 0.7 + 0.2) + Math.sin(TAU * p + i * 0.08) * 0.6);
      pts.push(`${x.toFixed(1)},${y.toFixed(1)}`);
    }
    return pts.join(' ');
  });

  return (
    <div style={tw('flex w-full h-full bg-background relative overflow-hidden')}>
      <svg width={W} height={H} viewBox={`0 0 ${W} ${H}`} style={{ position: 'absolute', left: 0, top: 0 }}>
        {lines.map((pts, i) => (
          <polyline key={i} points={pts} fill="none" stroke={i === ACCENT ? hl : mix(c.background, c.foreground, 0.13 + 0.1 * Math.sin((i / LINES) * Math.PI))} strokeWidth={i === ACCENT ? 3.5 : 2} strokeLinejoin="round" />
        ))}
      </svg>
      {/* Fade the lines under the text */}
      <div style={{ ...tw('flex absolute top-0 bottom-0'), right: 0, width: 1060, backgroundImage: `linear-gradient(to right, ${c.background}00, ${c.background}f0 38%, ${c.background}f2)` }} />
      <div style={{ ...tw('flex flex-col absolute items-end justify-center'), right: 96, top: 0, height: H, width: 760 }}>
        <div style={{ ...tw('flex justify-end'), width: 760 }}>
          <span style={fit(headline, { width: 760, height: 170, lines: 2, max: 62, min: 30, className: 'font-bold tracking-tight text-foreground text-right text-balance', lineHeight: 1.06 })}>{headline}</span>
        </div>
        <div style={tw('flex items-center gap-3 mt-6')}>
          <div style={{ ...tw('flex rounded-full'), width: 10, height: 10, backgroundColor: hl }} />
          <span style={fit(detail, { width: 640, max: 26, min: 16, className: 'text-muted-foreground' })}>{detail}</span>
        </div>
      </div>
    </div>
  );
}
