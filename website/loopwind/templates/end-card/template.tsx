export const meta = {
  name: 'end-card',
  description: 'Closing card: logo and thanks, then the logo morphs into a header above a CTA button, URL and social handles',
  type: 'video',
  size: { width: 1200, height: 630 },
  // 2400 + 4400 - 700 (transition overlap) = 6100ms
  video: { fps: 30, duration: 6.1 },
  props: {
    brand: 'string?',
    thanks: 'string?',
    headline: 'string?',
    cta: 'string?',
    url: 'string?',
    handles: { type: 'list', label: 'Handles', optional: true, min: 1, max: 6, item: { icon: 'string', label: 'string' } },
  },
};

const defaultHandles = [
  { icon: 'play', label: '/harborlabs' },
  { icon: 'at', label: '@harborlabs' },
  { icon: 'chat', label: 'harbor.chat' },
];

// Colour helpers for the loopwind.json tokens (hex)
function rgb(c) {
  const h = String(c || '').replace('#', '');
  const f = h.length === 3 ? h.split('').map((x) => x + x).join('') : h.slice(0, 6);
  return [0, 2, 4].map((i) => parseInt(f.slice(i, i + 2), 16) || 0);
}
function mix(a, b, t) {
  const [x, y] = [rgb(a), rgb(b)];
  return '#' + x.map((v, i) => Math.round(v + (y[i] - v) * t).toString(16).padStart(2, '0')).join('');
}

function Logo({ tw, size, c }) {
  return (
    <div
      style={{
        ...tw('flex items-center justify-center morph-[logo]'),
        width: size,
        height: size,
        borderRadius: size * 0.28,
        backgroundImage: `linear-gradient(135deg, ${c.primary}, ${mix(c.primary, '#ffffff', 0.3)})`,
      }}
    >
      <svg width={size * 0.56} height={size * 0.56} viewBox="0 0 24 24" fill="none">
        <path d="M5 4v16M19 4v16M5 12h14" stroke={c['primary-foreground']} strokeWidth="3.2" strokeLinecap="round" />
      </svg>
    </div>
  );
}

function Icon({ name, color }) {
  const common = { stroke: color, strokeWidth: 2, fill: 'none', strokeLinecap: 'round', strokeLinejoin: 'round' };
  return (
    <svg width="28" height="28" viewBox="0 0 24 24">
      {name === 'play' && (
        <>
          <rect x="2" y="5" width="20" height="14" rx="4" {...common} />
          <path d="M10 9l5 3-5 3z" fill={color} stroke="none" />
        </>
      )}
      {name === 'at' && (
        <>
          <circle cx="12" cy="12" r="4" {...common} />
          <path d="M16 8v5c0 1.7 1.3 3 3 3s3-1.3 3-3v-1c0-5.5-4.5-10-10-10S2 6.5 2 12s4.5 10 10 10c2 0 3.8-.6 5.4-1.6" {...common} />
        </>
      )}
      {name === 'chat' && <path d="M4 5h16v11H10l-5 4v-4H4z" {...common} />}
    </svg>
  );
}

export default function EndCard({
  scenes,
  brand = 'Harbor Labs',
  thanks = 'Thanks for watching',
  headline = 'Build your first workflow today',
  cta = 'Start free trial',
  url = 'harborlabs.dev',
  handles = defaultHandles,
  config,
}) {
  const c = config?.colors || {};
  return scenes(
    [
      {
        // Scene 1: big logo + thanks. The logo is visible from frame 0, since the
        // loop morphs it back here from scene 2.
        duration: 2400,
        render: ({ tw }) => (
          <div style={tw('flex flex-col w-full h-full items-center justify-center')}>
            <Logo tw={tw} size={150} c={c} />
            <span style={tw('text-7xl font-bold text-foreground tracking-tight mt-10 ease-out enter-fade-in/250/500 enter-slide-up/250/600')}>
              {thanks}
            </span>
            <span style={tw('text-3xl text-muted-foreground mt-4 ease-out enter-fade-in/550/500')}>{brand}</span>
          </div>
        ),
      },
      {
        // Scene 2: logo morphs into the header; CTA, URL and handles appear
        duration: 4400,
        transition: 'fade',
        transitionDuration: 700,
        morphDuration: 900,
        render: ({ tw }) => (
          <div style={tw('flex flex-col w-full h-full items-center pt-14 pb-12')}>
            <div style={tw('flex items-center gap-4')}>
              <Logo tw={tw} size={60} c={c} />
              <span style={tw('text-4xl font-semibold text-foreground tracking-tight ease-out enter-fade-in/700/500 enter-fade-in-left/700/500')}>
                {brand}
              </span>
            </div>

            <div style={tw('flex flex-col flex-1 items-center justify-center')}>
              <span style={tw('text-6xl font-bold text-foreground tracking-tight ease-out enter-fade-in/900/500 enter-slide-up/900/600')}>
                {headline}
              </span>
              <div style={tw('flex items-center gap-6 mt-10')}>
                <div style={tw('flex items-center gap-3 px-9 py-4 rounded-full bg-primary ease-spring enter-fade-in/1200/400 enter-scale-in/1200/700')}>
                  <span style={tw('text-3xl font-semibold text-primary-foreground')}>{cta}</span>
                  <svg width="26" height="26" viewBox="0 0 24 24" fill="none">
                    <path d="M5 12h14M13 6l6 6-6 6" stroke={c['primary-foreground']} strokeWidth="2.6" strokeLinecap="round" strokeLinejoin="round" />
                  </svg>
                </div>
                <span style={tw('text-3xl font-mono text-muted-foreground ease-out enter-fade-in/1450/500')}>{url}</span>
              </div>
            </div>

            <div style={tw('flex items-center gap-10')}>
              {handles.map((h, i) => (
                <div
                  key={h.label}
                  style={tw(`flex items-center gap-3 ease-out enter-fade-in/${1700 + i * 150}/450 enter-slide-up/${1700 + i * 150}/450`)}
                >
                  <Icon name={h.icon} color={c['muted-foreground']} />
                  <span style={tw('text-2xl text-muted-foreground')}>{h.label}</span>
                </div>
              ))}
            </div>
          </div>
        ),
      },
    ],
    { background: 'bg-background', loop: true, transitionDuration: 700 }
  );
}
