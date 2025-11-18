export const meta = {
  name: 'og-loopwind',
  type: 'image',
  size: { width: 1200, height: 630 },
  props: {
    title: 'string',
    description: 'string'
  }
};

export default function OGLoopwind({ tw, title, description }) {
  return (
    <div style={tw('flex flex-row w-full h-full bg-background')}>
      <div style={tw('flex flex-col justify-between flex-1 p-16')}>
        {/* Top branding */}
        <div style={tw('flex text-sm text-muted-foreground')}>
          loopwind.dev
        </div>
        
        {/* Main content */}
        <div style={tw('flex flex-col')}>
          <h1 style={tw('text-7xl font-bold text-foreground mb-6 leading-tight')}>
            {title}
          </h1>
          <p style={tw('text-3xl text-muted-foreground leading-snug')}>
            {description}
          </p>
        </div>

        {/* Bottom logo */}
        <div style={tw('flex flex-row items-center gap-4')}>
          <span style={tw('text-6xl')}>↫</span>
          <span style={tw('text-4xl font-semibold bg-gradient-to-r from-brand-from to-brand-to bg-clip-text text-transparent')}>
            loopwind
          </span>
        </div>
      </div>
      
      {/* Right side gradient */}
      <div style={tw('flex w-1/3 bg-gradient-to-br from-brand-from to-brand-to opacity-20')} />
    </div>
  );
}

