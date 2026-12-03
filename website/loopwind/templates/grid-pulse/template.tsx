export const meta = {
  name: 'grid-pulse',
  description: 'A dot grid with ripples of size, opacity and accent colour moving outward from the centre. Colours come from loopwind.json: foreground dots that light up in primary',
  type: 'video',
  size: { width: 1200, height: 630 },
  video: { fps: 30, duration: 3 },
  props: {
    spacing: 'number?',
    waves: 'number?',
    accent: 'string?',
    text: 'string?',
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

export default function GridPulse({ tw, config, frame = 0, spacing = 42, waves = 2, accent, text = '' }) {
  // Dots go from the foreground colour at rest to the accent (default: primary) at the crest of a ripple
  const base = config.colors.foreground;
  accent = accent || config.colors.primary;
  const t = (frame % TOTAL) / TOTAL;
  const W = 1200;
  const H = 630;
  const gap = Math.max(24, spacing);
  const cols = Math.floor(W / gap);
  const rows = Math.floor(H / gap);
  const offX = (W - (cols - 1) * gap) / 2;
  const offY = (H - (rows - 1) * gap) / 2;
  const cx = W / 2;
  const cy = H / 2;
  const maxD = Math.sqrt(cx * cx + cy * cy);
  const cycles = 2; // ripples emitted per loop (integer => seamless)

  const cells = [];
  for (let r = 0; r < rows; r++) {
    for (let c = 0; c < cols; c++) {
      const x = offX + c * gap;
      const y = offY + r * gap;
      const d = Math.sqrt((x - cx) ** 2 + (y - cy) ** 2) / maxD;
      // Ripple travels outward from center
      const phase = (t * cycles - d * waves) * Math.PI * 2;
      const raw = 0.5 + 0.5 * Math.cos(phase);
      const v = Math.pow(raw, 3); // sharpen crest
      const size = 4 + v * 12;
      const fade = 1 - d * 0.55;
      const opacity = (0.12 + v * 0.88) * fade;
      cells.push(
        <div
          key={`${r}-${c}`}
          style={{
            ...tw('absolute'),
            left: x - size / 2,
            top: y - size / 2,
            width: size,
            height: size,
            borderRadius: 2 + v * 2,
            opacity,
            backgroundColor: mix(base, accent, Math.min(1, v * v * 1.2)),
          }}
        />
      );
    }
  }

  return (
    <div style={tw('flex relative w-full h-full bg-background overflow-hidden')}>
      {cells}
      {text ? (
        <div style={tw('absolute inset-0 flex items-center justify-center')}>
          <div style={tw('flex px-8 py-4 rounded-2xl bg-background border border-border text-5xl font-bold text-foreground tracking-tight')}>
            {text}
          </div>
        </div>
      ) : null}
    </div>
  );
}
