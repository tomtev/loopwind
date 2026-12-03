export const meta = {
  name: 'cover-youtube-channel-art',
  description: 'Animated YouTube channel art at 2560×1440: a grid of rounded tiles ripples outward from the centre in slow rings, with the crest of each ring picking up the brand colour. The channel name, tagline and upload schedule sit inside the 1546×423 area that every device shows, where the ripple calms down. The ripple completes whole cycles, so it loops seamlessly.',
  type: 'video',
  size: { width: 2560, height: 1440 },
  video: { fps: 30, duration: 8 },
  props: {
    channel: 'string?',
    tagline: 'string?',
    schedule: 'string?',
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

export default function CoverYoutubeChannelArt({
  tw,
  fit,
  progress,
  config,
  channel = 'Workbench',
  tagline = 'Building real products from scratch, one episode at a time',
  schedule = 'New episodes every Tuesday',
}) {
  const c = config.colors;
  const W = 2560;
  const H = 1440;
  // Safe area for text and logos on every device
  const SW = 1546;
  const SH = 423;
  const SX = (W - SW) / 2;
  const SY = (H - SH) / 2;
  const hl = Math.abs(brightness(c.primary) - brightness(c.background)) > 0.25 ? c.primary : c.foreground;
  const TAU = Math.PI * 2;
  const p = progress;

  const STEP = 80;
  const cols = Math.ceil(W / STEP);
  const rows = Math.ceil(H / STEP);
  const tiles = [];
  for (let r = 0; r < rows; r++) {
    for (let k = 0; k < cols; k++) {
      const cx = k * STEP + STEP / 2;
      const cy = r * STEP + STEP / 2;
      const dx = (cx - W / 2) / 1.6;
      const dy = cy - H / 2;
      const dist = Math.hypot(dx, dy);
      let v = (Math.sin(TAU * (dist / 520 - p * 2)) + 1) / 2;
      v = v * (0.75 + 0.25 * Math.sin(TAU * (Math.atan2(dy, dx) / TAU * 3 + p)));
      // Calm inside the safe area
      const inX = Math.max(0, Math.abs(cx - W / 2) - SW / 2 + 60) / 240;
      const inY = Math.max(0, Math.abs(cy - H / 2) - SH / 2 + 40) / 200;
      const calm = Math.min(1, Math.hypot(inX, inY));
      v *= 0.12 + 0.88 * calm;
      const s = STEP * (0.16 + 0.62 * v);
      const crest = Math.max(0, Math.min(1, (v - 0.8) / 0.12));
      tiles.push({
        x: cx - s / 2,
        y: cy - s / 2,
        s,
        color: mix(mix(c.background, c.foreground, 0.07 + 0.2 * v), hl, crest),
      });
    }
  }

  return (
    <div style={tw('flex w-full h-full bg-background relative overflow-hidden')}>
      <svg width={W} height={H} viewBox={`0 0 ${W} ${H}`} style={{ position: 'absolute', left: 0, top: 0 }}>
        {tiles.map((t, i) => (
          <rect key={i} x={t.x} y={t.y} width={t.s} height={t.s} rx={t.s * 0.28} fill={t.color} />
        ))}
      </svg>
      <div style={{ ...tw('flex absolute items-center'), left: SX, top: SY, width: SW, height: SH, gap: 64, paddingLeft: 40, paddingRight: 40 }}>
        <svg width="220" height="220" viewBox="0 0 220 220">
          <rect width="220" height="220" rx="56" fill={c.foreground} />
          <rect x="58" y="62" width="104" height="22" rx="11" fill={c.background} />
          <rect x="58" y="99" width="70" height="22" rx="11" fill={hl} />
          <rect x="58" y="136" width="104" height="22" rx="11" fill={c.background} />
        </svg>
        <div style={{ ...tw('flex flex-col'), width: SW - 80 - 64 - 220 }}>
          <span style={fit(channel, { width: SW - 364, max: 140, min: 60, className: 'font-bold tracking-tighter text-foreground', lineHeight: 1 })}>{channel}</span>
          <div style={{ ...tw('flex mt-5'), width: SW - 364 }}>
            <span style={fit(tagline, { width: SW - 364, lines: 2, max: 50, min: 28, className: 'font-semibold text-foreground', lineHeight: 1.2 })}>{tagline}</span>
          </div>
          <div style={tw('flex items-center gap-4 mt-6')}>
            <div style={{ ...tw('flex rounded-full'), width: 16, height: 16, backgroundColor: hl }} />
            <span style={fit(schedule, { width: SW - 420, max: 38, min: 22, className: 'text-muted-foreground' })}>{schedule}</span>
          </div>
        </div>
      </div>
    </div>
  );
}
