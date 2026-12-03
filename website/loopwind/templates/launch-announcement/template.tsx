export const meta = {
  name: 'launch-announcement',
  description: 'A launch-day reveal with a live badge, a large product name, a tagline and a launch date',
  type: 'video',
  size: { width: 1200, height: 630 },
  video: { fps: 30, duration: 4 },
  props: {
    badge: 'string?',
    productName: 'string?',
    tagline: 'string?',
    date: 'string?',
    url: 'string?',
  },
};

export default function LaunchAnnouncement({
  tw,
  config,
  frame = 0,
  badge = 'Launching today',
  productName = 'Acme Studio',
  tagline = 'The fastest way to design, build and ship your next idea.',
  date = 'March 12, 2026',
  url = 'acme.dev',
}) {
  // Glow in the brand's primary (hex), falling back to a soft white for other colour formats
  const glow = (a) => {
    const h = String(config.colors.primary || '').replace('#', '');
    if (!/^[0-9a-f]{6}$/i.test(h)) return `rgba(255,255,255,${a})`;
    return `rgba(${parseInt(h.slice(0, 2), 16)},${parseInt(h.slice(2, 4), 16)},${parseInt(h.slice(4, 6), 16)},${a})`;
  };
  // Slowly rotating glow behind the product name
  const angle = (frame / 120) * Math.PI * 2;
  const glowX = 600 + Math.cos(angle) * 60;
  const glowY = 300 + Math.sin(angle) * 30;

  return (
    <div style={tw('flex flex-col w-full h-full bg-background items-center justify-center relative')}>
      <div
        style={{
          ...tw('absolute inset-0 enter-fade-in/0/1200'),
          backgroundImage: `radial-gradient(circle at ${glowX}px ${glowY}px, ${glow(0.18)} 0%, ${glow(0.05)} 30%, ${glow(0)} 60%)`,
        }}
      />
      <div style={tw('flex items-center gap-3 px-5 py-2 rounded-full border border-border bg-card mb-8 ease-out enter-fade-in/0/500 enter-slide-down/0/500')}>
        <div style={tw('relative flex items-center')}>
          <div style={tw('absolute w-2 h-2 bg-primary rounded-full loop-ping/1000')} />
          <div style={tw('w-2 h-2 bg-primary rounded-full')} />
        </div>
        <span style={tw('text-lg font-medium text-foreground')}>{badge}</span>
      </div>

      <span style={tw('text-8xl font-black text-foreground tracking-tighter ease-out-cubic enter-fade-in/300/700 enter-scale-in/300/800')}>
        {productName}
      </span>

      <span style={tw('text-2xl text-muted-foreground mt-6 text-center w-[720px] leading-relaxed ease-out enter-fade-in/900/700 enter-slide-up/900/600')}>
        {tagline}
      </span>

      <div style={tw('flex items-center gap-4 mt-12')}>
        <div style={tw('flex items-center gap-3 px-6 py-3 rounded-xl bg-primary ease-out enter-fade-in/1400/500 enter-slide-up/1400/500')}>
          <svg width="20" height="20" viewBox="0 0 24 24" fill="none">
            <rect x="3" y="5" width="18" height="16" rx="3" stroke={config.colors['primary-foreground']} strokeWidth="2" />
            <path d="M3 10 H21 M8 3 V7 M16 3 V7" stroke={config.colors['primary-foreground']} strokeWidth="2" strokeLinecap="round" />
          </svg>
          <span style={tw('text-xl font-semibold text-primary-foreground')}>{date}</span>
        </div>
        <div style={tw('flex items-center px-6 py-3 rounded-xl border border-border bg-card ease-out enter-fade-in/1600/500 enter-slide-up/1600/500')}>
          <span style={tw('text-xl font-semibold text-foreground')}>{url}</span>
        </div>
      </div>
    </div>
  );
}
