export const meta = {
  name: 'product-showcase',
  description: 'A dashboard card morphs out of a grid of cards to fill the frame, gets callouts, then flies back into place',
  type: 'video',
  size: { width: 1200, height: 630 },
  // 2600 + 3600 + 2600 - 700 - 700 (transition overlaps) = 7400ms
  video: { fps: 30, duration: 7.4 },
  props: {
    product: 'string?',
    headline: 'string?',
    tagline: 'string?',
    callouts: 'string[]?',
  },
};

const ACCENT = '#818cf8';
const GREEN = '#34d399';

// The dashboard is designed at 1000 x 560 and drawn at any width (everything scales with it)
function Dashboard({ tw, width, morph = 'dash' }) {
  const s = width / 1000;
  const px = (n) => n * s;
  const bars = [42, 58, 50, 72, 64, 86, 78, 94, 70, 88, 100, 92];
  return (
    <div
      style={{
        ...tw(`flex rounded-2xl border border-border bg-card overflow-hidden morph-[${morph}]`),
        width,
        height: px(560),
        borderRadius: px(22),
      }}
    >
      {/* Sidebar */}
      <div style={{ display: 'flex', flexDirection: 'column', width: px(190), padding: px(24), gap: px(14), backgroundColor: '#0d0d0d' }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: px(10), marginBottom: px(16) }}>
          <div style={{ display: 'flex', width: px(26), height: px(26), borderRadius: px(8), backgroundColor: ACCENT }} />
          <div style={{ display: 'flex', width: px(80), height: px(12), borderRadius: px(6), backgroundColor: '#3a3a3a' }} />
        </div>
        {[1, 0, 0, 0, 0].map((active, i) => (
          <div
            key={i}
            style={{
              display: 'flex',
              alignItems: 'center',
              gap: px(10),
              padding: px(10),
              borderRadius: px(10),
              backgroundColor: active ? '#1f1f1f' : 'transparent',
            }}
          >
            <div style={{ display: 'flex', width: px(14), height: px(14), borderRadius: px(4), backgroundColor: active ? ACCENT : '#333' }} />
            <div style={{ display: 'flex', width: px(70 + (i % 3) * 14), height: px(10), borderRadius: px(5), backgroundColor: active ? '#555' : '#2a2a2a' }} />
          </div>
        ))}
      </div>
      {/* Main */}
      <div style={{ display: 'flex', flexDirection: 'column', flex: 1, padding: px(30), gap: px(22) }}>
        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
          <span style={{ fontSize: px(28), fontWeight: 700, color: '#ededed' }}>Overview</span>
          <div style={{ display: 'flex', width: px(120), height: px(34), borderRadius: px(17), backgroundColor: '#1f1f1f' }} />
        </div>
        <div style={{ display: 'flex', gap: px(16) }}>
          {[
            ['Revenue', '$48.2k', '+12%'],
            ['Active users', '8,431', '+8%'],
            ['Conversion', '3.9%', '+0.4'],
          ].map(([label, value, delta]) => (
            <div
              key={label}
              style={{
                display: 'flex',
                flexDirection: 'column',
                flex: 1,
                padding: px(18),
                gap: px(6),
                borderRadius: px(14),
                border: `${Math.max(1, px(1.5))}px solid #262626`,
                backgroundColor: '#151515',
              }}
            >
              <span style={{ fontSize: px(15), color: '#a1a1a1' }}>{label}</span>
              <div style={{ display: 'flex', alignItems: 'flex-end', gap: px(10) }}>
                <span style={{ fontSize: px(32), fontWeight: 700, color: '#ededed' }}>{value}</span>
                <span style={{ fontSize: px(15), fontWeight: 600, color: GREEN, marginBottom: px(5) }}>{delta}</span>
              </div>
            </div>
          ))}
        </div>
        <div
          style={{
            display: 'flex',
            flexDirection: 'column',
            flex: 1,
            padding: px(20),
            gap: px(14),
            borderRadius: px(14),
            border: `${Math.max(1, px(1.5))}px solid #262626`,
            backgroundColor: '#151515',
          }}
        >
          <span style={{ fontSize: px(16), color: '#a1a1a1' }}>Weekly growth</span>
          <div style={{ display: 'flex', flex: 1, alignItems: 'flex-end', gap: px(12) }}>
            {bars.map((h, i) => (
              <div
                key={i}
                style={{
                  display: 'flex',
                  flex: 1,
                  height: `${h}%`,
                  borderRadius: px(6),
                  backgroundColor: i === 10 ? ACCENT : '#2e2e3a',
                }}
              />
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}

// Placeholder cards around the dashboard in the grid
function GhostCard({ tw, variant, className }) {
  return (
    <div style={{ ...tw(`flex flex-col rounded-2xl border border-border bg-card p-5 gap-3 ${className}`), width: 340, height: 190 }}>
      <div style={tw('flex items-center gap-3')}>
        <div style={{ display: 'flex', width: 28, height: 28, borderRadius: 8, backgroundColor: variant % 2 ? '#1f2937' : '#262626' }} />
        <div style={{ display: 'flex', width: 110, height: 10, borderRadius: 5, backgroundColor: '#2a2a2a' }} />
      </div>
      {variant === 0 && (
        <div style={tw('flex flex-1 items-end gap-2')}>
          {[30, 55, 40, 70, 60, 85].map((h, i) => (
            <div key={i} style={{ display: 'flex', flex: 1, height: `${h}%`, borderRadius: 4, backgroundColor: '#222' }} />
          ))}
        </div>
      )}
      {variant === 1 && (
        <div style={tw('flex flex-col flex-1 justify-center gap-3')}>
          {[220, 260, 180, 240].map((w, i) => (
            <div key={i} style={{ display: 'flex', width: w, height: 9, borderRadius: 5, backgroundColor: '#222' }} />
          ))}
        </div>
      )}
      {variant === 2 && (
        <div style={tw('flex flex-1 items-center justify-center')}>
          <div style={{ display: 'flex', width: 96, height: 96, borderRadius: 48, border: '14px solid #222', borderTopColor: '#3a3a3a' }} />
        </div>
      )}
      {variant === 3 && (
        <div style={tw('flex flex-col flex-1 justify-center gap-3')}>
          {[0, 1, 2].map((i) => (
            <div key={i} style={tw('flex items-center gap-3')}>
              <div style={{ display: 'flex', width: 22, height: 22, borderRadius: 11, backgroundColor: '#262626' }} />
              <div style={{ display: 'flex', width: 160 + i * 30, height: 9, borderRadius: 5, backgroundColor: '#222' }} />
            </div>
          ))}
        </div>
      )}
    </div>
  );
}

function Grid({ tw, stagger }) {
  // Ghost cards animate in; the dashboard (morph target) has no entrance of its own
  const ghost = (variant, i) => (
    <GhostCard
      tw={tw}
      variant={variant}
      className={stagger ? `ease-out enter-fade-in/${100 + i * 90}/500 enter-slide-up/${100 + i * 90}/500` : ''}
    />
  );
  return (
    <div style={tw('flex flex-col gap-5')}>
      <div style={tw('flex gap-5')}>
        {ghost(0, 0)}
        {ghost(1, 1)}
        {ghost(2, 2)}
      </div>
      <div style={tw('flex gap-5')}>
        {ghost(3, 3)}
        <Dashboard tw={tw} width={340} />
        {ghost(1, 4)}
      </div>
    </div>
  );
}

function Callout({ tw, text, delay, fade, style }) {
  const base = tw(`flex items-center gap-3 px-5 py-3 rounded-full bg-primary ease-spring enter-fade-in/${delay}/400 enter-scale-in/${delay}/600`);
  return (
    <div
      style={{
        ...base,
        position: 'absolute',
        opacity: (base.opacity ?? 1) * fade,
        ...style,
      }}
    >
      <div style={{ display: 'flex', width: 12, height: 12, borderRadius: 6, backgroundColor: ACCENT }} />
      <span style={tw('text-2xl font-semibold text-primary-foreground')}>{text}</span>
    </div>
  );
}

export default function ProductShowcase({
  scenes,
  product = 'Flowboard',
  headline = 'One dashboard for every metric',
  tagline = 'Live numbers, zero setup.',
  callouts = ['Real-time revenue', 'Growth at a glance', 'Every team, one view'],
}) {
  return scenes(
    [
      {
        // Scene 1: the dashboard sits in a grid of cards
        duration: 2600,
        render: ({ tw }) => (
          <div style={tw('flex flex-col w-full h-full items-center justify-center gap-8')}>
            <span style={tw('text-4xl font-bold text-foreground tracking-tight ease-out enter-fade-in/0/500 enter-slide-up/0/500')}>
              {headline}
            </span>
            <Grid tw={tw} stagger />
          </div>
        ),
      },
      {
        // Scene 2: the dashboard morphs up to fill the frame; callouts pop in
        duration: 3600,
        transition: 'fade',
        transitionDuration: 700,
        morphDuration: 1000,
        render: ({ tw, frame }) => {
          // Callouts fade out just before the dashboard morphs back (scene 3 starts at 2900ms)
          const ms = (frame / 30) * 1000;
          const fade = Math.min(1, Math.max(0, (2850 - ms) / 350));
          return (
            <div style={tw('flex w-full h-full items-center justify-center')}>
              <Dashboard tw={tw} width={1000} />
              <Callout tw={tw} text={callouts[0]} delay={1100} fade={fade} style={{ top: 150, left: 330 }} />
              <Callout tw={tw} text={callouts[1]} delay={1400} fade={fade} style={{ top: 360, right: 90 }} />
              <Callout tw={tw} text={callouts[2]} delay={1700} fade={fade} style={{ top: 70, left: 40 }} />
            </div>
          );
        },
      },
      {
        // Scene 3: back into the grid, with the product name
        duration: 2600,
        transition: 'fade',
        transitionDuration: 700,
        morphDuration: 1000,
        render: ({ tw }) => (
          <div style={tw('flex flex-col w-full h-full items-center justify-center gap-8')}>
            <div style={tw('flex items-center gap-4 ease-out enter-fade-in/700/500 enter-slide-up/700/500')}>
              <div style={{ display: 'flex', width: 34, height: 34, borderRadius: 10, backgroundColor: ACCENT }} />
              <span style={tw('text-4xl font-bold text-foreground tracking-tight')}>{product}</span>
              <span style={tw('text-4xl text-muted-foreground')}>{tagline}</span>
            </div>
            <Grid tw={tw} />
          </div>
        ),
      },
    ],
    { background: 'bg-background', loop: true, transitionDuration: 700 }
  );
}
