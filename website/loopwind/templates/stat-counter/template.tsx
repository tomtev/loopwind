export const meta = {
  name: 'stat-counter',
  description: 'Key metrics count up inside clean cards to show traction at a glance',
  type: 'video',
  size: { width: 1200, height: 630 },
  video: { fps: 30, duration: 4 },
  props: {
    eyebrow: 'string?',
    title: 'string?',
    stats: '{value: number, decimals?: number, prefix?: string, suffix?: string, label: string}[]?',
  },
};

const defaultStats = [
  { value: 12400, suffix: '+', label: 'Active users' },
  { value: 99.9, decimals: 1, suffix: '%', label: 'Uptime' },
  { value: 4.8, decimals: 1, suffix: '/5', label: 'Average rating' },
];

export default function StatCounter({
  tw,
  count,
  eyebrow = 'Acme in numbers',
  title = 'Trusted by teams everywhere',
  stats = defaultStats,
}) {
  return (
    <div style={tw('flex flex-col w-full h-full bg-background items-center justify-center px-16')}>
      <span style={tw('text-lg font-medium text-muted-foreground uppercase tracking-widest mb-3 ease-out enter-fade-in/0/500 enter-slide-up/0/500')}>
        {eyebrow}
      </span>
      <span style={tw('text-5xl font-bold text-foreground tracking-tight mb-14 ease-out enter-fade-in/150/600 enter-slide-up/150/600')}>
        {title}
      </span>
      <div style={tw('flex gap-6 w-full')}>
        {stats.map((stat, i) => {
          const start = 400 + i * 200;
          return (
            <div
              key={i}
              style={tw(`flex flex-col flex-1 items-center bg-card border border-border rounded-3xl py-10 ease-out enter-fade-in/${start - 100}/500 enter-slide-up/${start - 100}/500`)}
            >
              <div style={tw('flex text-6xl font-black text-foreground tracking-tight')}>
                {count(stat.value, { start, duration: 1800, decimals: stat.decimals || 0, prefix: stat.prefix, suffix: stat.suffix })}
              </div>
              <span style={tw('text-xl text-muted-foreground mt-3')}>{stat.label}</span>
            </div>
          );
        })}
      </div>
    </div>
  );
}
