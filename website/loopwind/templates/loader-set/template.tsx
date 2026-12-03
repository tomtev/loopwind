export const meta = {
  name: 'loader-set',
  description: 'Four looping loading indicators: spinner, bouncing dots, pulse ring and indeterminate progress bar. Colours come from loopwind.json',
  type: 'video',
  size: { width: 1200, height: 630 },
  video: { fps: 30, duration: 3 },
  props: {
    accent: 'string?',
    title: 'string?',
    showLabels: 'boolean?',
  },
};

const FPS = 30;
const DURATION = 3;
const TOTAL = FPS * DURATION;
const TAU = Math.PI * 2;

function easeInOut(x) {
  return x < 0.5 ? 4 * x * x * x : 1 - Math.pow(-2 * x + 2, 3) / 2;
}

export default function LoaderSet({ tw, config, frame = 0, accent, title = 'Loading states', showLabels = true }) {
  const c = config.colors;
  accent = accent || c.primary;
  const t = (frame % TOTAL) / TOTAL;

  // 1. Spinner arc: 3 rotations per loop
  const spinDeg = t * 3 * 360;
  const arcLen = 70 + 50 * Math.sin(t * 3 * TAU); // breathing arc length
  const R = 34;
  const C = 2 * Math.PI * R;

  // 2. Bouncing dots: 3 bounces per loop, staggered
  const dots = [0, 1, 2].map((i) => {
    const ph = (t * 3 - i * 0.15) % 1;
    const p = (ph + 1) % 1;
    const lift = p < 0.5 ? Math.sin(p * 2 * Math.PI) : 0;
    return { y: -lift * 26, o: 0.35 + 0.65 * Math.max(lift, 0) };
  });

  // 3. Ping rings: 2 ripples alive at once, 3 emitted per loop
  const pings = [0, 0.5].map((off) => ((t * 3 + off) % 1));

  // 4. Indeterminate bar: 2 sweeps per loop, eased
  const sx = (t * 2) % 1;
  const sweep = 0.4 * sx + 0.6 * easeInOut(sx);
  const barW = 220;
  const segW = 90;
  const segX = -segW + sweep * (barW + segW);

  const card = (key, label, content) => (
    <div key={key} style={tw('flex flex-col items-center')}>
      <div style={tw('flex items-center justify-center w-56 h-56 rounded-3xl bg-card border border-border')}>
        {content}
      </div>
      {showLabels ? (
        <div style={tw('flex mt-5 text-lg text-muted-foreground')}>{label}</div>
      ) : null}
    </div>
  );

  return (
    <div style={tw('flex flex-col items-center justify-center w-full h-full bg-background')}>
      {title ? (
        <div style={tw('flex text-4xl font-bold text-foreground tracking-tight mb-12')}>{title}</div>
      ) : null}
      <div style={tw('flex items-start gap-10')}>
        {card(
          'spin',
          'Spinner',
          <svg width="96" height="96" viewBox="0 0 96 96" style={{ transform: `rotate(${spinDeg}deg)` }}>
            <circle cx="48" cy="48" r={R} stroke={c.border} strokeWidth="8" fill="none" />
            <circle
              cx="48"
              cy="48"
              r={R}
              stroke={accent}
              strokeWidth="8"
              strokeLinecap="round"
              fill="none"
              strokeDasharray={`${arcLen} ${C}`}
            />
          </svg>
        )}
        {card(
          'dots',
          'Dots',
          <div style={tw('flex items-center gap-3')}>
            {dots.map((d, i) => (
              <div
                key={i}
                style={{
                  ...tw('flex w-5 h-5 rounded-full bg-primary'),
                  opacity: d.o,
                  transform: `translateY(${d.y}px)`,
                }}
              />
            ))}
          </div>
        )}
        {card(
          'ping',
          'Pulse',
          <div style={tw('flex relative w-32 h-32 items-center justify-center')}>
            {pings.map((p, i) => {
              const s = 24 + p * 104;
              return (
                <div
                  key={i}
                  style={{
                    ...tw('absolute rounded-full'),
                    left: 64 - s / 2,
                    top: 64 - s / 2,
                    width: s,
                    height: s,
                    border: `3px solid ${accent}`,
                    opacity: Math.sin(p * Math.PI) * (1 - p * 0.6),
                  }}
                />
              );
            })}
            <div style={tw('flex w-6 h-6 rounded-full bg-primary')} />
          </div>
        )}
        {card(
          'bar',
          'Progress',
          <div style={{ ...tw('flex relative h-2 rounded-full bg-secondary overflow-hidden'), width: barW }}>
            <div
              style={{
                ...tw('absolute top-0 h-2 rounded-full'),
                left: segX,
                width: segW,
                backgroundColor: c.foreground,
              }}
            />
          </div>
        )}
      </div>
    </div>
  );
}
