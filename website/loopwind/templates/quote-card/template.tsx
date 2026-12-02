export const meta = {
  name: 'quote-card',
  type: 'image',
  size: { width: 1080, height: 1080 },
  props: {
    quote: 'string?',
    author: 'string?',
    role: 'string?',
    handle: 'string?',
  },
};

export default function QuoteCard({
  tw,
  quote = 'Simplicity is not the absence of detail. It is the presence of only what matters.',
  author = 'Alex Rivera',
  role = 'Product Designer',
  handle = '@alexrivera',
}) {
  return (
    <div style={tw('flex w-full h-full bg-background p-16')}>
      <div style={tw('flex flex-col flex-1 justify-between p-16 rounded-3xl bg-card border border-border')}>
        {/* Quote mark */}
        <div style={tw('flex')}>
          <svg width="96" height="76" viewBox="0 0 96 76" fill="none">
            <path
              d="M0 76V44C0 18 14 3 38 0l4 10C28 14 21 23 20 36h20v40H0zm54 0V44C54 18 68 3 92 0l4 10C82 14 75 23 74 36h20v40H54z"
              fill="#f59e0b"
            />
          </svg>
        </div>

        {/* Quote */}
        <div style={tw('flex text-7xl font-semibold text-foreground leading-tight tracking-tight')}>
          {quote}
        </div>

        {/* Attribution */}
        <div style={tw('flex items-center justify-between')}>
          <div style={tw('flex items-center gap-5')}>
            <div style={{ display: 'flex', width: 6, height: 72, borderRadius: 3, backgroundColor: '#f59e0b' }} />
            <div style={tw('flex flex-col')}>
              <span style={tw('text-3xl font-bold text-foreground')}>{author}</span>
              <span style={tw('text-2xl text-muted-foreground mt-1')}>{role}</span>
            </div>
          </div>
          <span style={tw('text-2xl text-muted-foreground')}>{handle}</span>
        </div>
      </div>
    </div>
  );
}
