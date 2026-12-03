export const meta = {
  name: 'og-video',
  description: 'The Open Graph layout with staggered entrance animations',
  type: 'video',
  size: { width: 1200, height: 630 },
  video: { fps: 60, duration: 3 },
  props: {
    title: 'string',
    description: 'string',
    cover: 'string?',
  },
};

export default function OGVideo({ config, tw, image, title, description, cover }) {
  const coverSrc = cover
    ? image('cover')
    : 'http://localhost:4321/og-cover.png';

  return (
    <div style={tw('flex w-full h-full bg-background')}>
      {/* Left side - Content */}
      <div style={tw('flex flex-col justify-between flex-1 p-12')}>
        {/* Logo */}
        <div style={tw('flex items-center gap-3 ease-out enter-fade-in/0/600 enter-slide-left/0/500')}>
          <svg width="40" height="40" viewBox="0 0 100 100" fill="none">
            <path
              d="M50 15 C20 15, 10 45, 30 65 C45 80, 70 75, 75 55 C80 35, 60 25, 50 35 C40 45, 45 60, 55 60 C65 60, 70 50, 65 42"
              stroke={config.colors.foreground}
              strokeWidth="8"
              strokeLinecap="round"
              fill="none"
            />
          </svg>
          <span style={tw('text-2xl font-black text-foreground tracking-tight')}>loopwind</span>
        </div>

        {/* Content */}
        <div style={tw('flex flex-col')}>
          {/* Badge */}
          <div style={tw('flex items-center gap-2 mb-4 ease-out enter-fade-in/200/600 enter-slide-left/200/500')}>
            <div style={tw('relative flex items-center')}>
              <div style={tw('absolute w-2 h-2 bg-primary rounded-full loop-ping/1000')} />
              <div style={tw('w-2 h-2 bg-primary rounded-full')} />
            </div>
            <span style={tw('text-sm font-medium text-primary')}>Version 1.0 is out</span>
          </div>
          <h1 style={tw('text-5xl font-bold text-foreground leading-tight mb-4 text-balance ease-out enter-fade-in/300/800 enter-slide-left/300/600')}>
            {title}
          </h1>
          <p style={tw('text-xl text-muted-foreground leading-relaxed ease-out enter-fade-in/600/800 enter-slide-left/600/600')}>
            {description}
          </p>
        </div>

        {/* Domain */}
        <span style={tw('text-lg text-muted-foreground ease-out enter-fade-in/900/600')}>loopwind.dev</span>
      </div>

      {/* Right side - Cover image */}
      <div style={tw('flex w-[45%] ease-out enter-fade-in/200/1000')}>
        <img
          src={coverSrc}
          style={tw('w-full h-full object-cover')}
        />
      </div>
    </div>
  );
}
