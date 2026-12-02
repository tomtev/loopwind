export const meta = {
  name: 'event-card',
  type: 'image',
  size: { width: 1200, height: 630 },
  props: {
    eventType: 'string?',
    title: 'string?',
    month: 'string?',
    day: 'string?',
    weekday: 'string?',
    time: 'string?',
    location: 'string?',
    speakers: 'array?',
  },
};

export default function EventCard({
  tw,
  eventType = 'Live Webinar',
  title = 'Shipping AI features without breaking production',
  month = 'JAN',
  day = '14',
  weekday = 'Thursday',
  time = '5:00 PM CET',
  location = 'Online · Free',
  speakers = [
    { name: 'Alex Rivera', role: 'Staff Engineer' },
    { name: 'Jordan Lee', role: 'Head of Product' },
  ],
}) {
  const initials = (n) =>
    n
      .split(' ')
      .map((p) => p[0])
      .slice(0, 2)
      .join('');
  const avatarColors = ['bg-violet-500', 'bg-amber-500', 'bg-pink-500', 'bg-emerald-500'];

  return (
    <div style={tw('flex w-full h-full bg-background p-14 gap-10')}>
      {/* Left: content */}
      <div style={tw('flex flex-col flex-1 justify-between')}>
        <div style={tw('flex')}>
          <div style={tw('flex items-center gap-2 px-4 py-2 rounded-full bg-emerald-500/15 border border-emerald-400/40')}>
            <div style={tw('flex w-2 h-2 rounded-full bg-emerald-400')} />
            <span style={tw('text-base font-semibold text-emerald-300 uppercase tracking-wider')}>{eventType}</span>
          </div>
        </div>

        <div style={tw('flex text-6xl font-bold text-foreground leading-tight tracking-tight')}>{title}</div>

        {/* Speakers */}
        <div style={tw('flex flex-col gap-4')}>
          <span style={tw('text-sm font-semibold text-muted-foreground uppercase tracking-widest')}>Speakers</span>
          <div style={tw('flex gap-8')}>
            {speakers.map((s, i) => (
              <div key={s.name} style={tw('flex items-center gap-3')}>
                <div style={tw(`flex items-center justify-center w-14 h-14 rounded-full ${avatarColors[i % avatarColors.length]}`)}>
                  <span style={tw('text-lg font-bold text-white')}>{initials(s.name)}</span>
                </div>
                <div style={tw('flex flex-col')}>
                  <span style={tw('text-xl font-semibold text-foreground')}>{s.name}</span>
                  <span style={tw('text-base text-muted-foreground')}>{s.role}</span>
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* Right: date card */}
      <div style={tw('flex flex-col w-80 rounded-3xl bg-card border border-border overflow-hidden')}>
        <div style={tw('flex items-center justify-center py-4 bg-primary')}>
          <span style={tw('text-2xl font-bold text-primary-foreground tracking-widest')}>{month}</span>
        </div>
        <div style={tw('flex flex-col items-center justify-center flex-1')}>
          <span style={{ ...tw('font-black text-foreground leading-none tracking-tight'), fontSize: 150 }}>{day}</span>
          <span style={tw('text-2xl text-muted-foreground mt-2')}>{weekday}</span>
        </div>
        <div style={{ ...tw('flex flex-col gap-3 px-8 py-6'), borderTop: '1px solid #262626' }}>
          <div style={tw('flex items-center gap-3')}>
            <svg width="20" height="20" viewBox="0 0 24 24" fill="none">
              <circle cx="12" cy="12" r="9" stroke="#34d399" strokeWidth="2.5" />
              <path d="M12 7v5l3 2" stroke="#34d399" strokeWidth="2.5" strokeLinecap="round" />
            </svg>
            <span style={tw('text-lg text-foreground')}>{time}</span>
          </div>
          <div style={tw('flex items-center gap-3')}>
            <svg width="20" height="20" viewBox="0 0 24 24" fill="none">
              <path d="M12 21s-7-6.2-7-11.5A7 7 0 0 1 19 9.5C19 14.8 12 21 12 21z" stroke="#34d399" strokeWidth="2.5" strokeLinejoin="round" />
              <circle cx="12" cy="9.5" r="2.5" fill="#34d399" />
            </svg>
            <span style={tw('text-lg text-foreground')}>{location}</span>
          </div>
        </div>
      </div>
    </div>
  );
}
