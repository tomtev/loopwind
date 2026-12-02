export const meta = {
  name: 'wave-bars',
  description: 'Audio-equaliser bars rise and fall in moving sine waves, with accent-tinted peaks',
  type: 'video',
  size: { width: 1200, height: 630 },
  video: { fps: 30, duration: 3 },
  props: {
    bars: 'number?',
    accent: 'string?',
    text: 'string?',
  },
};

const FPS = 30;
const DURATION = 3;
const TOTAL = FPS * DURATION;
const TAU = Math.PI * 2;

export default function WaveBars({ tw, frame = 0, bars = 48, accent = '#34d399', text = '' }) {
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
            ? `linear-gradient(180deg, ${accent} 0%, #fafafa 100%)`
            : 'linear-gradient(180deg, #fafafa 0%, #525252 100%)',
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
