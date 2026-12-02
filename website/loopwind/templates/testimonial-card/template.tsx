export const meta = {
  name: 'testimonial-card',
  type: 'image',
  size: { width: 1200, height: 630 },
  props: {
    quote: 'string?',
    name: 'string?',
    role: 'string?',
    company: 'string?',
    rating: 'number?',
  },
};

const Star = ({ filled }) => (
  <svg width="36" height="36" viewBox="0 0 24 24">
    <path
      d="M12 2.5l2.94 5.96 6.56.95-4.75 4.63 1.12 6.54L12 17.5l-5.87 3.08 1.12-6.54L2.5 9.41l6.56-.95L12 2.5z"
      fill={filled ? '#fbbf24' : '#262626'}
    />
  </svg>
);

export default function TestimonialCard({
  tw,
  quote = 'We replaced three internal tools with this in a single afternoon. Our team ships twice as fast and nobody wants to go back.',
  name = 'Alex Rivera',
  role = 'VP of Engineering',
  company = 'Brightline Studio',
  rating = 5,
}) {
  const initials = name
    .split(' ')
    .map((p) => p[0])
    .slice(0, 2)
    .join('');

  return (
    <div style={tw('flex w-full h-full bg-background p-14')}>
      <div style={tw('flex flex-col flex-1 justify-between p-14 rounded-3xl bg-card border border-border')}>
        {/* Stars */}
        <div style={tw('flex items-center justify-between')}>
          <div style={tw('flex gap-1')}>
            {[1, 2, 3, 4, 5].map((i) => (
              <Star key={i} filled={i <= rating} />
            ))}
          </div>
          <span style={tw('text-lg font-medium text-muted-foreground uppercase tracking-widest')}>Customer story</span>
        </div>

        {/* Quote */}
        <div style={tw('flex text-5xl font-medium text-foreground leading-tight tracking-tight')}>
          “{quote}”
        </div>

        {/* Person */}
        <div style={tw('flex items-center gap-5')}>
          <div
            style={{
              ...tw('flex items-center justify-center w-16 h-16 rounded-full'),
              backgroundImage: 'linear-gradient(135deg, #fbbf24, #f97316)',
            }}
          >
            <span style={tw('text-2xl font-bold text-primary-foreground')}>{initials}</span>
          </div>
          <div style={tw('flex flex-col')}>
            <span style={tw('text-2xl font-semibold text-foreground')}>{name}</span>
            <span style={tw('text-xl text-muted-foreground')}>
              {role} · {company}
            </span>
          </div>
        </div>
      </div>
    </div>
  );
}
