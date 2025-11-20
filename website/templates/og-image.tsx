// Standard loopwind template - no imports needed
// The tw, config, qr, template functions are injected by loopwind at runtime

interface OgImageProps {
  title: string;
  description?: string;
}

// Standard loopwind template metadata
export const meta = {
  name: 'loopwind-og',
  description: 'OG image template for loopwind documentation',
  type: 'image' as const,
  size: {
    width: 1200,
    height: 630,
  },
  props: {
    title: 'string',
    description: 'string?',
  },
};

// Standard loopwind template component
export default function OgImage({ tw, title, description }: OgImageProps & { tw?: (classes: string) => any }) {
  return (
    <div style={tw!('flex flex-col w-full h-full bg-background p-16 justify-between')}>
      {/* Header with logo */}
      <div style={tw!('flex items-center gap-3')}>
        <div style={tw!('w-12 h-12 rounded-xl bg-gradient-to-br from-blue-500 via-indigo-500 to-purple-600 flex items-center justify-center shadow-lg')}>
          <div style={tw!('w-6 h-6 rounded-md bg-background')} />
        </div>
        <span style={tw!('text-muted-foreground text-2xl font-semibold tracking-tight')}>loopwind</span>
      </div>

      {/* Title and description */}
      <div style={tw!('flex flex-col gap-6 max-w-5xl')}>
        <h1 style={tw!('text-7xl font-bold text-foreground leading-tight tracking-tight')}>
          {title}
        </h1>
        {description && (
          <p style={tw!('text-3xl text-muted-foreground leading-relaxed')}>
            {description}
          </p>
        )}
      </div>

      {/* Footer */}
      <div style={tw!('flex items-center justify-between')}>
        <div style={tw!('text-muted-foreground text-xl')}>
          Generate images & videos from React + Tailwind
        </div>
        <div style={tw!('flex items-center gap-2')}>
          <div style={tw!('w-2 h-2 rounded-full bg-brand')} />
          <span style={tw!('text-muted-foreground text-lg font-medium')}>loopwind.dev</span>
        </div>
      </div>
    </div>
  );
}
