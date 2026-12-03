export const meta = {
  name: 'looping-logo',
  description: 'Logo mark and wordmark with a seamless looping animation',
  type: 'video',
  size: { width: 1200, height: 630 },
  video: { fps: 60, duration: 3 },
  props: {
    text: 'string?',
  },
};

export default function LoopingLogo({ config, tw, text = 'loopwind' }) {
  const letters = text.split('');
  return (
    <div style={tw('flex flex-col items-center justify-center w-full h-full bg-background')}>
      {/* Logo icon - static */}
      <div style={tw('flex mb-6')}>
        <svg width="120" height="120" viewBox="0 0 100 100" fill="none">
          <path
            d="M50 15 C20 15, 10 45, 30 65 C45 80, 70 75, 75 55 C80 35, 60 25, 50 35 C40 45, 45 60, 55 60 C65 60, 70 50, 65 42"
            stroke={config.colors.foreground}
            strokeWidth="8"
            strokeLinecap="round"
            fill="none"
          />
        </svg>
      </div>

      {/* Wave text - staggered loop with delay */}
      {/* 1000ms loop = 3 exact cycles in 3s video for seamless loop */}
      {/* 125ms stagger per letter = full wave spans one cycle */}
      <div style={tw('flex items-center')}>
        {letters.map((letter, i) => (
          <div
            key={i}
            style={tw(`flex text-8xl font-black text-foreground tracking-tight loop-float/1000/${i * 125}`)}
          >
            {letter}
          </div>
        ))}
      </div>

      {/* Tagline */}
      <div style={tw('flex text-2xl text-muted-foreground mt-6')}>
        Generate images & videos with code
      </div>
    </div>
  );
}
