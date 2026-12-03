export const meta = {
  name: 'wave-bars',
  description: 'Audio-equaliser bars rise and fall in moving sine waves, with accent-tinted peaks. Colours come from loopwind.json',
  type: 'video',
  size: { width: 1200, height: 630 },
  video: { fps: 30, duration: 3 },
  props: {
    bars: 'number?',
    accent: 'string?',
    text: 'string?',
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

const FPS = 30;
const DURATION = 3;
const TOTAL = FPS * DURATION;
const TAU = Math.PI * 2;

export default function WaveBars({ tw, config, frame = 0, bars = 48, accent, text = '' }) {
  const k = config.colors;
  // Peaks: the accent prop, else the brand accent when it stands out on the background, else primary
  accent = accent || (Math.abs(brightness(k.accent) - brightness(k.background)) > 0.25 ? k.accent : k.primary);
  const fg = k.foreground;
  const low = mix(k.foreground, k.background, 0.65);
  const t = (frame % TOTAL) / TOTAL;
  const n = Math.max(8, Math.min(120, Math.round(bars)));
  const areaW = 1000;
  const gap = 6;
  const barW = (areaW - gap * (n - 1)) / n;
  const maxH = text ? 300 : 380;

  const els = [];
  for (let i = 0; i < n; i++) {
    const x = i / n;
    // Sum of travelling sines with integer cycles per loop => seamless
    const a = Math.sin((x * 2 - t * 2) * TAU);
    const b = Math.sin((x * 3 + t * 3) * TAU + 1.3);
    const c = Math.sin((x * 7 - t * 1) * TAU + 0.4);
    const v = (a * 0.5 + b * 0.3 + c * 0.2 + 1) / 2; // 0..1
    // Taper toward the edges
    const env = Math.pow(Math.sin(((i + 0.5) / n) * Math.PI), 0.6);
    const h = 10 + v * env * maxH;
    const hot = v * env > 0.62;
    els.push(
      <div
        key={i}
        style={{
          ...tw('flex rounded-full'),
          width: barW,
          height: h,
          backgroundImage: hot
            ? `linear-gradient(180deg, ${accent} 0%, ${fg} 100%)`
            : `linear-gradient(180deg, ${fg} 0%, ${low} 100%)`,
          opacity: 0.35 + 0.65 * v,
        }}
      />
    );
  }

  return (
    <div style={tw('flex flex-col items-center justify-center w-full h-full bg-background')}>
      <div style={{ ...tw('flex items-center justify-between'), width: areaW, height: maxH + 20 }}>{els}</div>
      {text ? (
        <div style={tw('flex mt-10 text-4xl font-bold text-foreground tracking-tight')}>{text}</div>
      ) : null}
    </div>
  );
}
