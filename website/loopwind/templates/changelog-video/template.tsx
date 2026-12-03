export const meta = {
  name: 'changelog-video',
  description: 'Version number and release items revealed in sequence',
  type: 'video',
  size: { width: 1200, height: 676 },
  video: { fps: 60, duration: 4 },
  props: {
    version: 'string',
    items: { type: 'list', label: 'Changes', min: 1, max: 6, item: { title: 'string', subtitle: { type: 'string', optional: true } } },
  },
};

export default function ChangelogVideo({ config, tw, version, items }) {
  return (
    <div style={tw('flex w-full h-full bg-background')}>
      {/* Left side - Changelog */}
      <div style={tw('flex flex-col flex-1 justify-center p-12 pl-20')}>
        {/* Version badge */}
        <div style={tw('flex mb-8 ease-out enter-fade-in/0/600 enter-slide-left/0/500')}>
          <div style={tw('flex px-6 py-3 bg-primary rounded-full')}>
            <span style={tw('text-2xl font-black text-primary-foreground')}>{version}</span>
          </div>
        </div>

        {/* Changelog items */}
        <div style={tw('flex flex-col gap-5')}>
          {items.map((item, i) => (
            <div
              key={i}
              style={tw(`flex items-center gap-5 ease-out enter-fade-in/${400 + i * 300}/800 enter-slide-left/${400 + i * 300}/700`)}
            >
              <div style={tw(`flex items-center justify-center w-12 h-12 bg-primary rounded-full ease-out enter-scale-in/${500 + i * 300}/500`)}>
                <span style={tw('text-primary-foreground font-black text-xl')}>{i + 1}</span>
              </div>
              <div style={tw('flex flex-col')}>
                <span style={tw('text-3xl text-foreground font-bold text-balance')}>{item.title}</span>
                <span style={tw('text-lg text-muted-foreground')}>{item.subtitle}</span>
              </div>
            </div>
          ))}
        </div>
      </div>

      {/* Right side - Logo sidebar */}
      <div style={tw('flex flex-col items-center justify-center w-[40%] bg-card ease-out enter-fade-in/600/800')}>
        <div style={tw('flex flex-col items-center justify-center ease-out enter-scale-in/800/600')}>
          <svg width="200" height="200" viewBox="0 0 100 100" fill="none">
            <path
              d="M50 15 C20 15, 10 45, 30 65 C45 80, 70 75, 75 55 C80 35, 60 25, 50 35 C40 45, 45 60, 55 60 C65 60, 70 50, 65 42"
              stroke={config.colors.foreground}
              strokeWidth="8"
              strokeLinecap="round"
              fill="none"
            />
          </svg>
          <span style={tw('text-4xl font-black text-foreground tracking-tight mt-4')}>loopwind</span>
        </div>
      </div>
    </div>
  );
}
