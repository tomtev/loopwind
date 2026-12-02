export const meta = {
  name: 'og-image',
  type: 'image',
  size: { width: 1200, height: 630 },
  props: {
    title: 'string',
    description: 'string',
    cover: 'string?',
  },
};

export default function OGImage({ tw, image, title, description, cover }) {
  const coverSrc = cover
    ? image('cover')
    : 'http://localhost:4321/og-cover.png';

  return (
    <div style={tw('flex w-full h-full bg-background')}>
      {/* Left side - Content */}
      <div style={tw('flex flex-col justify-between flex-1 p-12')}>
        {/* Logo */}
        <div style={tw('flex items-center gap-3')}>
          <svg width="40" height="40" viewBox="0 0 100 100" fill="none">
            <path
              d="M50 15 C20 15, 10 45, 30 65 C45 80, 70 75, 75 55 C80 35, 60 25, 50 35 C40 45, 45 60, 55 60 C65 60, 70 50, 65 42"
              stroke="#fafafa"
              strokeWidth="8"
              strokeLinecap="round"
              fill="none"
            />
          </svg>
          <span style={tw('text-2xl font-black text-foreground tracking-tight')}>loopwind</span>
        </div>

        {/* Content */}
        <div style={tw('flex flex-col')}>
          <h1 style={tw('text-5xl font-bold text-foreground leading-tight mb-4 text-balance')}>
            {title}
          </h1>
          <p style={tw('text-xl text-muted-foreground leading-relaxed')}>
            {description}
          </p>
        </div>

        {/* Domain */}
        <span style={tw('text-lg text-muted-foreground')}>loopwind.dev</span>
      </div>

      {/* Right side - Cover image */}
      <div style={tw('flex w-[45%]')}>
        <img
          src={coverSrc}
          style={tw('w-full h-full object-cover')}
        />
      </div>
    </div>
  );
}
