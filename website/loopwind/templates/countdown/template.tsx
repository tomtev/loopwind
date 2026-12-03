export const meta = {
  name: 'countdown',
  description: 'A 3-2-1 countdown where each number springs in inside a draining progress ring',
  type: 'video',
  size: { width: 1200, height: 630 },
  video: { fps: 30, duration: 3 },
  props: {
    from: 'number?',
    label: 'string?',
  },
};

const FPS = 30;
const DURATION = 3;
const SIZE = 320;
const R = 148;
const CIRC = 2 * Math.PI * R;

const clamp = (v) => Math.max(0, Math.min(1, v));
const easeOutBack = (t) => {
  const c1 = 1.70158;
  const c3 = c1 + 1;
  return 1 + c3 * Math.pow(t - 1, 3) + c1 * Math.pow(t - 1, 2);
};

export default function Countdown({ tw, config, frame = 0, from = 3, label = 'Starting in' }) {
  const total = FPS * DURATION;
  const t = (frame % total) / total;
  const steps = Math.max(1, Math.floor(from));
  const slot = t * steps;
  const index = Math.floor(slot);
  const local = slot - index;
  const value = steps - index;

  const enter = clamp(local / 0.3);
  const exit = clamp((local - 0.82) / 0.18);
  const scale = (0.6 + 0.4 * easeOutBack(enter)) * (1 - exit * 0.25);
  const opacity = clamp(enter * 1.6) * (1 - exit);
  const blur = exit * 10;

  // Ring drains over each second
  const dashOffset = CIRC * local;

  return (
    <div style={tw('flex flex-col items-center justify-center w-full h-full bg-background')}>
      <div style={tw('flex text-lg font-medium text-muted-foreground tracking-widest uppercase mb-8')}>
        {label}
      </div>

      <div style={{ ...tw('flex items-center justify-center relative'), width: SIZE, height: SIZE }}>
        <svg
          width={SIZE}
          height={SIZE}
          viewBox={`0 0 ${SIZE} ${SIZE}`}
          style={{ position: 'absolute', left: 0, top: 0 }}
        >
          <circle cx={SIZE / 2} cy={SIZE / 2} r={R} stroke={config.colors.border} strokeWidth="6" fill="none" />
          <circle
            cx={SIZE / 2}
            cy={SIZE / 2}
            r={R}
            stroke={config.colors.primary}
            strokeWidth="6"
            strokeLinecap="round"
            fill="none"
            strokeDasharray={`${CIRC} ${CIRC}`}
            strokeDashoffset={dashOffset}
            transform={`rotate(-90 ${SIZE / 2} ${SIZE / 2})`}
          />
        </svg>

        <div
          style={{
            ...tw('flex text-[200px] font-black text-foreground leading-none'),
            opacity,
            transform: `scale(${scale})`,
            filter: `blur(${blur}px)`,
          }}
        >
          {String(value)}
        </div>
      </div>

      <div style={tw('flex items-center mt-10')}>
        {Array.from({ length: steps }).map((_, i) => (
          <div
            key={i}
            style={{
              ...tw(`flex w-2 h-2 rounded-full ${i > 0 ? 'ml-3' : ''}`),
              backgroundColor: i === index ? config.colors.primary : config.colors.border,
            }}
          />
        ))}
      </div>
    </div>
  );
}
