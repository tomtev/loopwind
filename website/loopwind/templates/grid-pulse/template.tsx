export const meta = {
  name: 'grid-pulse',
  description: 'A dot grid with ripples of size, opacity and accent colour moving outward from the centre',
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

function mix(hex, k) {
  const h = hex.replace('#', '');
  const n = parseInt(h.length === 3 ? h.split('').map((c) => c + c).join('') : h, 16);
  const rgb = [(n >> 16) & 255, (n >> 8) & 255, n & 255];
  const base = 250;
  const [r, g, b] = rgb.map((c) => Math.round(base + (c - base) * k));
  return `rgb(${r},${g},${b})`;
}

export default function GridPulse({ tw, frame = 0, spacing = 42, waves = 2, accent = '#38bdf8', text = '' }) {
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
            backgroundColor: mix(accent, Math.min(1, v * v * 1.2)),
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
