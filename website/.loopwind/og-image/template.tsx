export const meta = {
  name: 'og-image',
  type: 'image',
  size: { width: 1200, height: 630 },
  props: {
    title: 'string',
    description: 'string',
  },
};

export default function OGImage({ tw, title, description }) {
  return (
    <div style={tw('flex w-full h-full bg-background')}>
      {/* Left side - Content */}
      <div style={tw('flex flex-col justify-center flex-1 p-16')}>
        {/* Title */}
        <h1 style={tw('text-6xl font-bold text-foreground leading-tight mb-6')}>
          {title}
        </h1>

        {/* Description */}
        <p style={tw('text-2xl text-muted-foreground leading-relaxed mb-8')}>
          {description}
        </p>

        {/* Domain */}
        <div style={tw('flex items-center gap-2')}>
          <span style={tw('text-lg text-muted-foreground')}>loopwind.dev</span>
        </div>
      </div>

      {/* Right side - Logo sidebar */}
      <div style={tw('flex flex-col items-center justify-center w-[35%] bg-card')}>
        <svg width="140" height="140" viewBox="0 0 100 100" fill="none">
          <path
            d="M50 15 C20 15, 10 45, 30 65 C45 80, 70 75, 75 55 C80 35, 60 25, 50 35 C40 45, 45 60, 55 60 C65 60, 70 50, 65 42"
            stroke="#2dd4bf"
            strokeWidth="8"
            strokeLinecap="round"
            fill="none"
          />
        </svg>
        <span style={tw('text-3xl font-black text-foreground tracking-tight mt-4')}>loopwind</span>
      </div>
    </div>
  );
}
