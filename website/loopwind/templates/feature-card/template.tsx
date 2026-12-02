export const meta = {
  name: 'feature-card',
  type: 'image',
  size: { width: 1200, height: 676 },
  props: {
    feature: 'string',
    description: 'string',
    version: 'string',
  },
};

export default function FeatureCard({ tw, feature = 'Video loops', description = 'Animate templates with Tailwind-style classes and render to MP4.', version = 'v1.0' }) {
  return (
    <div style={tw('flex w-full h-full bg-background')}>
      <div style={tw('flex flex-col p-16 flex-1')}>
        {/* Version badge */}
        <div style={tw('flex items-center gap-4 mb-8')}>
          <div style={tw('flex px-3 py-1.5 bg-primary rounded-md')}>
            <span style={tw('text-sm font-bold text-primary-foreground')}>{version}</span>
          </div>
          <span style={tw('text-sm font-medium text-muted-foreground uppercase tracking-wider')}>New Feature</span>
        </div>

        {/* Feature name */}
        <h1 style={tw('text-6xl font-bold text-foreground leading-tight mb-6 text-balance')}>
          {feature}
        </h1>

        {/* Description */}
        <p style={tw('text-2xl text-muted-foreground leading-relaxed max-w-2xl mb-auto')}>
          {description}
        </p>

        {/* Divider */}
        <div style={tw('flex w-full h-px bg-border mt-12')} />

        {/* Footer */}
        <div style={tw('flex items-center justify-between pt-8')}>
          <div style={tw('flex items-center gap-3')}>
            <svg width="36" height="36" viewBox="0 0 100 100" fill="none">
              <path
                d="M50 15 C20 15, 10 45, 30 65 C45 80, 70 75, 75 55 C80 35, 60 25, 50 35 C40 45, 45 60, 55 60 C65 60, 70 50, 65 42"
                stroke="#fafafa"
                strokeWidth="8"
                strokeLinecap="round"
                fill="none"
              />
            </svg>
            <span style={tw('text-2xl font-semibold text-foreground')}>
              loopwind
            </span>
          </div>
          <span style={tw('text-muted-foreground')}>loopwind.dev</span>
        </div>
      </div>
    </div>
  );
}
