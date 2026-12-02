export const meta = {
  name: 'stat-counter',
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

function format(n, decimals = 0) {
  const fixed = n.toFixed(decimals);
  const [int, dec] = fixed.split('.');
  const withCommas = int.replace(/\B(?=(\d{3})+(?!\d))/g, ',');
  return dec ? `${withCommas}.${dec}` : withCommas;
}

const easeOutCubic = (t) => 1 - Math.pow(1 - t, 3);

export default function StatCounter({
  tw,
  progress = 0,
  eyebrow = 'Acme in numbers',
  title = 'Trusted by teams everywhere',
  stats = defaultStats,
}) {
  const duration = 4000;
  const ms = progress * duration;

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
          const t = Math.min(1, Math.max(0, (ms - start) / 1800));
          const current = stat.value * easeOutCubic(t);
          return (
            <div
              key={i}
              style={tw(`flex flex-col flex-1 items-center bg-card border border-border rounded-3xl py-10 ease-out enter-fade-in/${start - 100}/500 enter-slide-up/${start - 100}/500`)}
            >
              <span style={tw('text-6xl font-black text-foreground tracking-tight')}>
                {`${stat.prefix || ''}${format(current, stat.decimals || 0)}${stat.suffix || ''}`}
              </span>
              <span style={tw('text-xl text-muted-foreground mt-3')}>{stat.label}</span>
            </div>
          );
        })}
      </div>
    </div>
  );
}
