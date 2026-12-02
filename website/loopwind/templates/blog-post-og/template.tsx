export const meta = {
  name: 'blog-post-og',
  type: 'image',
  size: { width: 1200, height: 630 },
  props: {
    title: 'string?',
    tag: 'string?',
    author: 'string?',
    date: 'string?',
    readingTime: 'string?',
    site: 'string?',
  },
};

const Logo = ({ size = 28 }) => (
  <svg width={size} height={size} viewBox="0 0 100 100" fill="none">
    <path
      d="M50 15 C20 15, 10 45, 30 65 C45 80, 70 75, 75 55 C80 35, 60 25, 50 35 C40 45, 45 60, 55 60 C65 60, 70 50, 65 42"
      stroke="#fafafa"
      strokeWidth="9"
      strokeLinecap="round"
      fill="none"
    />
  </svg>
);

export default function BlogPostOG({
  tw,
  title = 'Building a design system that scales with your team',
  tag = 'Engineering',
  author = 'Alex Rivera',
  date = 'Dec 2, 2026',
  readingTime = '8 min read',
  site = 'blog.example.com',
}) {
  const initials = author
    .split(' ')
    .map((p) => p[0])
    .slice(0, 2)
    .join('');

  return (
    <div style={tw('flex w-full h-full bg-background p-16')}>
      {/* Accent glow */}
      <div
        style={{
          ...tw('absolute flex'),
          top: -200,
          right: -160,
          width: 620,
          height: 620,
          borderRadius: 9999,
          backgroundImage: 'radial-gradient(circle, rgba(139,92,246,0.28) 0%, rgba(139,92,246,0) 70%)',
        }}
      />

      <div style={tw('flex flex-col flex-1 justify-between')}>
        {/* Header */}
        <div style={tw('flex items-center justify-between')}>
          <div style={tw('flex items-center gap-3')}>
            <Logo />
            <span style={tw('text-xl font-semibold text-foreground')}>{site}</span>
          </div>
          <div style={tw('flex px-4 py-2 rounded-full border border-violet-400/40 bg-violet-500/15')}>
            <span style={tw('text-base font-semibold text-violet-300 uppercase tracking-wider')}>{tag}</span>
          </div>
        </div>

        {/* Title */}
        <div style={tw('flex text-7xl font-bold text-foreground leading-tight tracking-tight max-w-5xl')}>
          {title}
        </div>

        {/* Footer */}
        <div style={{ ...tw('flex items-center justify-between pt-8'), borderTop: '1px solid #262626' }}>
          <div style={tw('flex items-center gap-4')}>
            <div style={tw('flex items-center justify-center w-14 h-14 rounded-full bg-primary')}>
              <span style={tw('text-xl font-bold text-primary-foreground')}>{initials}</span>
            </div>
            <div style={tw('flex flex-col')}>
              <span style={tw('text-2xl font-semibold text-foreground')}>{author}</span>
              <span style={tw('text-lg text-muted-foreground')}>{date}</span>
            </div>
          </div>
          <div style={tw('flex items-center gap-3 px-5 py-3 rounded-xl bg-card border border-border')}>
            <div style={tw('flex w-2 h-2 rounded-full bg-violet-400')} />
            <span style={tw('text-xl text-muted-foreground')}>{readingTime}</span>
          </div>
        </div>
      </div>
    </div>
  );
}
