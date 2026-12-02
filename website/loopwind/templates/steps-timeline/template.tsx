export const meta = {
  name: 'steps-timeline',
  description: 'A how-it-works walkthrough where the active step circle morphs along a timeline',
  type: 'video',
  size: { width: 1200, height: 630 },
  // 2400 * 3 + 2800 - 600 * 3 (transition overlaps) = 8200ms
  video: { fps: 30, duration: 8.2 },
  props: {
    eyebrow: 'string?',
    finale: 'string?',
    steps: { type: 'list', label: 'Steps', optional: true, min: 1, max: 6, item: { title: 'string', description: 'string' } },
  },
};

const defaultSteps = [
  { title: 'Connect your data', description: 'Link your sources in a couple of clicks.' },
  { title: 'Pick a template', description: 'Choose a layout and make it your own.' },
  { title: 'Ship it', description: 'Publish everywhere with a single command.' },
];

const GREEN = '#34d399';
const LINE_Y = 250;
const X0 = 180;
const X1 = 1020;
const stepX = (i, n) => X0 + ((X1 - X0) / Math.max(1, n - 1)) * i;

function Check({ size }) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="none">
      <path d="M5 12.5l4.5 4.5L19 7.5" stroke="#0a0a0a" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  );
}

function Circle({ tw, x, size, children, style, morph }) {
  return (
    <div
      style={{
        ...tw(`flex items-center justify-center rounded-full ${morph ? `morph-[${morph}]` : ''}`),
        position: 'absolute',
        left: x - size / 2,
        top: LINE_Y - size / 2,
        width: size,
        height: size,
        ...style,
      }}
    >
      {children}
    </div>
  );
}

// The timeline: track, progress fill, and a circle per step.
// `active` is the highlighted step (-1 for none); steps before it are done.
function Timeline({ tw, steps, active, allDone = false }) {
  const n = steps.length;
  const fillTo = allDone ? X1 : stepX(Math.max(active, 0), n);
  return (
    <div style={{ display: 'flex', position: 'absolute', top: 0, left: 0, width: 1200, height: 630 }}>
      <div style={{ display: 'flex', position: 'absolute', left: X0, top: LINE_Y - 2, width: X1 - X0, height: 4, borderRadius: 2, backgroundColor: '#262626' }} />
      <div style={{ display: 'flex', position: 'absolute', left: X0, top: LINE_Y - 2, width: fillTo - X0, height: 4, borderRadius: 2, backgroundColor: GREEN }} />
      {steps.map((_, i) => {
        const x = stepX(i, n);
        const done = allDone || i < active;
        if (i === active) {
          // The active circle morphs along the line from scene to scene
          return (
            <Circle
              key={i}
              tw={tw}
              x={x}
              size={104}
              morph="active"
              style={{ backgroundColor: '#fafafa', border: `6px solid ${GREEN}` }}
            >
              <span style={tw('text-5xl font-bold text-primary-foreground')}>{i + 1}</span>
            </Circle>
          );
        }
        if (done) {
          return (
            <Circle key={i} tw={tw} x={x} size={60} style={{ backgroundColor: GREEN }}>
              <Check size={30} />
            </Circle>
          );
        }
        return (
          <Circle key={i} tw={tw} x={x} size={60} style={{ backgroundColor: '#111111', border: '2px solid #333' }}>
            <span style={tw('text-2xl font-semibold text-muted-foreground')}>{i + 1}</span>
          </Circle>
        );
      })}
    </div>
  );
}

function Eyebrow({ tw, text }) {
  return (
    <div style={{ display: 'flex', position: 'absolute', top: 70, left: 0, width: 1200, justifyContent: 'center' }}>
      <span style={tw('text-2xl font-semibold text-muted-foreground uppercase tracking-widest')}>{text}</span>
    </div>
  );
}

export default function StepsTimeline({
  scenes,
  eyebrow = 'How it works',
  finale = 'Up and running in minutes',
  steps = defaultSteps,
}) {
  const n = steps.length;
  const stepScenes = steps.map((step, i) => ({
    duration: 2400,
    render: ({ tw }) => (
      <div style={tw('flex w-full h-full')}>
        <Eyebrow tw={tw} text={eyebrow} />
        <Timeline tw={tw} steps={steps} active={i} />
        <div style={{ ...tw('flex flex-col items-center'), position: 'absolute', top: 375, left: 0, width: 1200 }}>
          <span style={tw('text-2xl font-semibold text-muted-foreground ease-out enter-fade-in/250/450 enter-slide-up/250/450')}>
            {`Step ${i + 1}`}
          </span>
          <span style={tw('text-6xl font-bold text-foreground tracking-tight mt-3 ease-out enter-fade-in/350/500 enter-slide-up/350/500')}>
            {step.title}
          </span>
          <span style={tw('text-3xl text-muted-foreground mt-5 ease-out enter-fade-in/550/500 enter-slide-up/550/500')}>
            {step.description}
          </span>
        </div>
      </div>
    ),
  }));

  return scenes(
    [
      ...stepScenes,
      {
        // Finale: every step done; the active circle settles on the last step,
        // then flies back to step 1 as the video loops.
        duration: 2800,
        render: ({ tw }) => (
          <div style={tw('flex w-full h-full')}>
            <Eyebrow tw={tw} text={eyebrow} />
            <Timeline tw={tw} steps={steps} active={n - 1} allDone />
            {steps.map((step, i) => (
              <div
                key={i}
                style={{
                  ...tw(`flex justify-center ease-out enter-fade-in/${200 + i * 120}/450 enter-slide-up/${200 + i * 120}/450`),
                  position: 'absolute',
                  top: LINE_Y + 72,
                  left: stepX(i, n) - 160,
                  width: 320,
                }}
              >
                <span style={tw('text-2xl font-semibold text-foreground')}>{step.title}</span>
              </div>
            ))}
            <div style={{ ...tw('flex justify-center'), position: 'absolute', top: 465, left: 0, width: 1200 }}>
              <span style={tw('text-6xl font-bold text-foreground tracking-tight ease-out enter-fade-in/600/500 enter-slide-up/600/500')}>
                {finale}
              </span>
            </div>
          </div>
        ),
      },
    ],
    { background: 'bg-background', loop: true, transition: 'fade', transitionDuration: 600, morphDuration: 700 }
  );
}
