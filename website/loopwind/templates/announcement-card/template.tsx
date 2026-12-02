export const meta = {
  name: 'announcement-card',
  type: 'image',
  size: { width: 1200, height: 630 },
  props: {
    label: 'string?',
    version: 'string?',
    title: 'string?',
    description: 'string?',
    highlights: 'array?',
    cta: 'string?',
  },
};

const Logo = ({ size = 32 }) => (
  <svg width={size} height={size} viewBox="0 0 100 100" fill="none">
    <path
      d="M50 15 C20 15, 10 45, 30 65 C45 80, 70 75, 75 55 C80 35, 60 25, 50 35 C40 45, 45 60, 55 60 C65 60, 70 50, 65 42"
      stroke="#fafafa"
      strokeWidth="9"
      strokeLinecap="round"
      fill="none"
    />
  </svg>
);

export default function AnnouncementCard({
  tw,
  label = 'Now available',
  version = 'v2.0',
  title = 'Faster builds, smarter caching',
  description = 'Our biggest release yet: rebuilt from the ground up for speed.',
  highlights = ['3x faster renders', 'Incremental cache', 'New plugin API'],
  cta = 'Read the changelog',
}) {
  return (
    <div style={tw('flex w-full h-full bg-background')}>
      {/* Grid pattern */}
      <div
        style={{
          ...tw('absolute inset-0 flex'),
          backgroundImage:
            'linear-gradient(rgba(255,255,255,0.04) 1px, transparent 1px), linear-gradient(90deg, rgba(255,255,255,0.04) 1px, transparent 1px)',
          backgroundSize: '48px 48px',
        }}
      />
      {/* Glow */}
      <div
        style={{
          ...tw('absolute flex'),
          bottom: -260,
          left: 300,
          width: 700,
          height: 500,
          borderRadius: 9999,
          backgroundImage: 'radial-gradient(circle, rgba(236,72,153,0.22) 0%, rgba(236,72,153,0) 70%)',
        }}
      />

      <div style={tw('flex flex-col flex-1 p-16 justify-between')}>
        {/* Top row */}
        <div style={tw('flex items-center justify-between')}>
          <div style={tw('flex items-center gap-3')}>
            <div style={tw('flex items-center gap-2 px-4 py-2 rounded-full bg-pink-500/15 border border-pink-400/40')}>
              <div style={tw('flex w-2 h-2 rounded-full bg-pink-400')} />
              <span style={tw('text-base font-semibold text-pink-300 uppercase tracking-wider')}>{label}</span>
            </div>
            <div style={tw('flex px-4 py-2 rounded-full bg-primary')}>
              <span style={tw('text-base font-bold text-primary-foreground')}>{version}</span>
            </div>
          </div>
          <Logo />
        </div>

        {/* Headline */}
        <div style={tw('flex flex-col')}>
          <div style={tw('flex text-7xl font-bold text-foreground leading-tight tracking-tight')}>{title}</div>
          <div style={tw('flex text-2xl text-muted-foreground mt-5 max-w-3xl')}>{description}</div>
        </div>

        {/* Highlights + CTA */}
        <div style={tw('flex items-center justify-between')}>
          <div style={tw('flex gap-3')}>
            {highlights.map((h) => (
              <div key={h} style={tw('flex items-center gap-2 px-4 py-2.5 rounded-lg bg-card border border-border')}>
                <svg width="18" height="18" viewBox="0 0 24 24" fill="none">
                  <path d="M5 12.5l4.5 4.5L19 7.5" stroke="#f9a8d4" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round" />
                </svg>
                <span style={tw('text-lg text-foreground')}>{h}</span>
              </div>
            ))}
          </div>
          <div style={tw('flex items-center gap-2')}>
            <span style={tw('text-lg font-semibold text-foreground')}>{cta}</span>
            <svg width="20" height="20" viewBox="0 0 24 24" fill="none">
              <path d="M4 12h15M13 6l6 6-6 6" stroke="#ededed" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" />
            </svg>
          </div>
        </div>
      </div>
    </div>
  );
}
