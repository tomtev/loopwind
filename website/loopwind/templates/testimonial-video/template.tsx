export const meta = {
  name: 'testimonial-video',
  description: 'A customer quote fades in a few words at a time, followed by the author\'s initials, name and role',
  type: 'video',
  size: { width: 1200, height: 630 },
  video: { fps: 30, duration: 5 },
  props: {
    quote: 'string?',
    name: 'string?',
    role: 'string?',
    wordsPerGroup: 'number?',
  },
};

function initials(name) {
  return name
    .split(' ')
    .filter(Boolean)
    .slice(0, 2)
    .map((p) => p[0].toUpperCase())
    .join('');
}

export default function TestimonialVideo({
  tw,
  config,
  quote = 'Acme cut our release cycle from two weeks to two days. It is the first tool the whole team actually loves using.',
  name = 'Jordan Rivera',
  role = 'Head of Engineering, Northwind Labs',
  wordsPerGroup = 3,
}) {
  const words = quote.split(' ');
  const groups = [];
  for (let i = 0; i < words.length; i += wordsPerGroup) {
    groups.push(words.slice(i, i + wordsPerGroup).join(' '));
  }
  const step = Math.min(220, 2200 / Math.max(1, groups.length));
  const quoteEnd = 300 + groups.length * step;

  return (
    <div style={tw('flex flex-col w-full h-full bg-background justify-center px-24')}>
      <svg width="64" height="48" viewBox="0 0 64 48" fill="none" style={tw('mb-6 ease-out enter-fade-in/0/500 enter-slide-up/0/500')}>
        <path
          d="M0 48 V28 C0 12 8 2 24 0 V10 C15 12 12 18 12 24 H24 V48 Z M36 48 V28 C36 12 44 2 60 0 V10 C51 12 48 18 48 24 H60 V48 Z"
          fill={config.colors['muted-foreground']}
          opacity="0.5"
        />
      </svg>

      <div style={tw('flex flex-wrap mb-12')}>
        {groups.map((g, i) => (
          <span
            key={i}
            style={tw(`text-5xl font-semibold text-foreground leading-tight tracking-tight mr-3 ease-out enter-fade-in/${300 + i * step}/500 enter-translate-y-[12px]/${300 + i * step}/500`)}
          >
            {g}
          </span>
        ))}
      </div>

      <div style={tw(`flex items-center gap-5 ease-out enter-fade-in/${quoteEnd + 200}/600 enter-slide-up/${quoteEnd + 200}/600`)}>
        <div style={tw('flex items-center justify-center w-16 h-16 rounded-full bg-primary')}>
          <span style={tw('text-2xl font-bold text-primary-foreground')}>{initials(name)}</span>
        </div>
        <div style={tw('flex flex-col')}>
          <span style={tw('text-2xl font-semibold text-foreground')}>{name}</span>
          <span style={tw('text-lg text-muted-foreground')}>{role}</span>
        </div>
      </div>
    </div>
  );
}
