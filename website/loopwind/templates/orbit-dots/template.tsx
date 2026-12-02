export const meta = {
  name: 'orbit-dots',
  description: 'Dots orbit a glowing core on concentric rings that turn in alternating directions, in a seamless loop',
  type: 'video',
  size: { width: 1200, height: 630 },
  video: { fps: 30, duration: 3 },
  props: {
    rings: 'number?',
    accent: 'string?',
    text: 'string?',
  },
};

const FPS = 30;
const DURATION = 3;
const TOTAL = FPS * DURATION;

export default function OrbitDots({ tw, frame = 0, rings = 4, accent = '#a78bfa', text = '' }) {
  // Loop phase 0..1 (excludes 1, so the last frame flows into the first)
  const t = (frame % TOTAL) / TOTAL;
  const W = 1200;
  const H = 630;
  const cx = W / 2;
  const cy = H / 2;
  const count = Math.max(1, Math.min(6, Math.round(rings)));

  const ringEls = [];
  const dotEls = [];

  for (let r = 0; r < count; r++) {
    const radius = 70 + r * 62;
    // Alternate direction; inner rings make more turns. Integer turns => seamless.
    const turnsInt = (r % 2 === 0 ? 1 : -1) * (r === 0 ? 2 : 1);
    const dots = 3 + r * 2;
    const size = Math.max(8, 18 - r * 3);

    ringEls.push(
      <div
        key={`ring-${r}`}
        style={{
          ...tw('absolute rounded-full'),
          left: cx - radius,
          top: cy - radius,
          width: radius * 2,
          height: radius * 2,
          border: '1px solid rgba(255,255,255,0.09)',
        }}
      />
    );

    for (let d = 0; d < dots; d++) {
      const angle = (d / dots + t * turnsInt + r * 0.13) * Math.PI * 2;
      const x = cx + Math.cos(angle) * radius;
      const y = cy + Math.sin(angle) * radius;
      const isAccent = d === 0;
      const s = isAccent ? size + 4 : size;
      dotEls.push(
        <div
          key={`dot-${r}-${d}`}
          style={{
            ...tw('absolute rounded-full'),
            left: x - s / 2,
            top: y - s / 2,
            width: s,
            height: s,
            backgroundColor: isAccent ? accent : `rgba(250,250,250,${0.9 - r * 0.15})`,
            boxShadow: isAccent ? `0 0 24px ${accent}` : 'none',
          }}
        />
      );
    }
  }

  // Center core gently breathes (2 full cycles per loop)
  const pulse = 0.5 + 0.5 * Math.sin(t * Math.PI * 2 * 2);
  const core = 26 + pulse * 8;
  const halo = 60 + pulse * 30;

  return (
    <div style={tw('flex relative w-full h-full bg-background overflow-hidden')}>
      {ringEls}
      <div
        style={{
          ...tw('absolute rounded-full'),
          left: cx - halo,
          top: cy - halo,
          width: halo * 2,
          height: halo * 2,
          backgroundImage: `radial-gradient(circle, rgba(255,255,255,${0.18 + pulse * 0.1}) 0%, rgba(255,255,255,0) 70%)`,
        }}
      />
      <div
        style={{
          ...tw('absolute rounded-full bg-primary'),
          left: cx - core / 2,
          top: cy - core / 2,
          width: core,
          height: core,
        }}
      />
      {dotEls}
      {text ? (
        <div style={tw('absolute bottom-12 left-0 right-0 flex justify-center')}>
          <div style={tw('flex text-2xl font-semibold text-foreground tracking-tight')}>{text}</div>
        </div>
      ) : null}
    </div>
  );
}
