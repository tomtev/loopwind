export const meta = {
  name: 'social-card',
  type: 'image',
  size: { width: 1200, height: 676 },
  props: {
    title: 'string',
    subtitle: 'string',
    tag: 'string',
  },
};

export default function SocialCard({ tw, title, subtitle, tag }) {
  return (
    <div style={tw('flex w-full h-full bg-background p-12')}>
      <div style={tw('flex flex-col justify-center flex-1 relative')}>
        {/* Tag */}
        <div style={tw('flex mb-6')}>
          <div style={tw('flex px-4 py-2 bg-primary/20 border border-primary/30 rounded-full')}>
            <span style={tw('text-sm font-medium text-primary uppercase tracking-wider')}>{tag}</span>
          </div>
        </div>

        {/* Title */}
        <h1 style={tw('text-7xl font-bold text-foreground leading-tight mb-6 text-balance')}>
          {title}
        </h1>

        {/* Subtitle */}
        <p style={tw('text-2xl text-muted-foreground leading-relaxed max-w-2xl')}>
          {subtitle}
        </p>

        {/* Brand footer */}
        <div style={tw('flex items-center gap-3 mt-auto pt-12')}>
          <span style={tw('text-4xl')}>↫</span>
          <span style={tw('text-2xl font-semibold text-primary')}>
            loopwind
          </span>
        </div>
      </div>
    </div>
  );
}
