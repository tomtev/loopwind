export const meta = {
  name: 'og-static',
  type: 'image',
  size: { width: 1200, height: 630 },
  props: {},
};

export default function OGStatic({ tw }) {
  return (
    <div style={tw('flex flex-col items-center justify-center w-full h-full bg-background')}>
      {/* Logo icon */}
      <div style={tw('flex mb-6')}>
        <svg width="100" height="100" viewBox="0 0 100 100" fill="none">
          <path
            d="M50 15 C20 15, 10 45, 30 65 C45 80, 70 75, 75 55 C80 35, 60 25, 50 35 C40 45, 45 60, 55 60 C65 60, 70 50, 65 42"
            stroke="#fafafa"
            strokeWidth="8"
            strokeLinecap="round"
            fill="none"
          />
        </svg>
      </div>

      {/* Brand name */}
      <div style={tw('flex text-7xl font-black text-foreground tracking-tight')}>
        loopwind
      </div>

      {/* Tagline */}
      <div style={tw('flex text-2xl text-muted-foreground mt-4')}>
        Generate images & videos with code
      </div>

      {/* Domain */}
      <div style={tw('flex text-lg text-muted-foreground/60 mt-8')}>
        loopwind.dev
      </div>
    </div>
  );
}
