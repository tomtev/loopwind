export const meta = {
  name: 'staggered-logo',
  description: 'Wordmark letters spring in one after another',
  type: 'video',
  size: { width: 1200, height: 630 },
  video: { fps: 60, duration: 3 },
  props: {
    text: 'string?',
  },
};

export default function StaggeredLogo({ config, tw, text = 'loopwind' }) {
  const letters = text.split('');
  return (
    <div style={tw('flex flex-col items-center justify-center w-full h-full bg-background')}>
      {/* Logo icon */}
      <div style={tw('flex mb-6 ease-spring enter-scale-in/0/600')}>
        <svg width="120" height="120" viewBox="0 0 100 100" fill="none">
          <path
            d="M50 15 C20 15, 10 45, 30 65 C45 80, 70 75, 75 55 C80 35, 60 25, 50 35 C40 45, 45 60, 55 60 C65 60, 70 50, 65 42"
            stroke={config.colors.foreground}
            strokeWidth="8"
            strokeLinecap="round"
            fill="none"
            style={tw('ease-out enter-stroke-dash-[250]/200/1000')}
          />
        </svg>
      </div>

      {/* Staggered letters */}
      <div style={tw('flex items-center')}>
        {letters.map((letter, i) => (
          <div
            key={i}
            style={tw(`flex text-8xl font-black text-foreground tracking-tight ease-spring/1/100/15 enter-fade-in/${200 + i * 80}/500 enter-slide-up/${200 + i * 80}/500`)}
          >
            {letter}
          </div>
        ))}
      </div>

      {/* Tagline */}
      <div style={tw('flex text-2xl text-muted-foreground mt-6 ease-spring enter-fade-in/1000/600')}>
        Generate images & videos with code
      </div>
    </div>
  );
}
