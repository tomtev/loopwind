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

export default function SocialCard({ tw, title = 'Ship faster with templates', subtitle = 'Render on-brand images from code in milliseconds.', tag = 'Guide' }) {
  return (
    <div style={tw('flex w-full h-full bg-background p-12')}>
      <div style={tw('flex flex-col justify-center flex-1 relative')}>
        {/* Tag */}
        <div style={tw('flex mb-6')}>
          <div style={tw('flex px-4 py-2 bg-card border border-border rounded-full')}>
            <span style={tw('text-sm font-medium text-muted-foreground uppercase tracking-wider')}>{tag}</span>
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
      </div>
    </div>
  );
}
