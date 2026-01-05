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

export default function FeatureCard({ tw, feature, description, version }) {
  return (
    <div style={tw('flex w-full h-full bg-background')}>
      {/* Top accent bar */}
      <div style={tw('absolute top-0 left-0 w-full h-2 bg-primary')} />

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

        {/* Footer */}
        <div style={tw('flex items-center justify-between mt-12 pt-8 border-t border-border')}>
          <div style={tw('flex items-center gap-3')}>
            <span style={tw('text-4xl')}>↫</span>
            <span style={tw('text-2xl font-semibold text-primary')}>
              loopwind
            </span>
          </div>
          <span style={tw('text-muted-foreground')}>loopwind.dev</span>
        </div>
      </div>
    </div>
  );
}
