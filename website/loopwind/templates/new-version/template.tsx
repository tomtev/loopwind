export const meta = {
  name: 'new-version',
  description: 'A centered “New version” intro that pushes into a bullet list of what\'s new, built with scenes',
  type: 'video',
  size: { width: 1200, height: 630 },
  video: { fps: 30, duration: 6 },
  props: {
    product: 'string?',
    version: 'string?',
    items: 'string[]?',
  },
};

const defaultItems = [
  'Faster renders with a new cache',
  'Dark mode for every template',
  'Export straight to GIF',
  'Smarter text wrapping',
];

export default function NewVersion({
  scenes,
  product = 'Acme',
  version = 'v2.4',
  items = defaultItems,
}) {
  // 2300 + 4300 - 600 (overlap) = 6000ms = meta.video.duration
  return scenes(
    [
      {
        // Scene 1: centered "New version". Its slow exit (1600–2300ms) runs past the
        // scene's end and overlaps scene 2.
        duration: 2300,
        render: ({ tw }) => (
          <div style={tw('flex flex-col w-full h-full items-center justify-center ease-in exit-fade-out/1600/700 exit-scale-out/1600/700')}>
            <div style={tw('flex mb-6 ease-out enter-fade-in/100/500 enter-slide-up/100/500')}>
              <div style={tw('flex items-center gap-3 px-5 py-2 rounded-full border border-border bg-card')}>
                <div style={tw('flex w-2.5 h-2.5 rounded-full bg-primary')} />
                <span style={tw('text-xl font-medium text-muted-foreground')}>{product}</span>
              </div>
            </div>
            <span style={tw('text-8xl font-bold text-foreground tracking-tight ease-spring enter-fade-in/250/500 enter-scale-in/250/700')}>
              New version
            </span>
            {/* morph-[version] flies this into the badge in scene 2 */}
            <div style={tw('flex mt-4 ease-out enter-fade-in/600/500 enter-slide-up/600/500')}>
              <div style={tw('flex px-4 py-1 rounded-lg bg-card morph-[version]')}>
                <span style={tw('text-4xl font-semibold text-muted-foreground')}>{version}</span>
              </div>
            </div>
          </div>
        ),
      },
      {
        // Scene 2: bullet list (animation times are relative to this scene)
        duration: 4300,
        transition: 'slide-up',
        transitionDuration: 600,
        morphDuration: 900,
        render: ({ tw }) => (
          <div style={tw('flex flex-col w-full h-full justify-center px-24')}>
            <div style={tw('flex items-center gap-4 mb-10')}>
              <div style={tw('flex px-3 py-1 rounded-md bg-primary morph-[version]')}>
                <span style={tw('text-xl font-bold text-primary-foreground')}>{version}</span>
              </div>
              <span style={tw('text-5xl font-bold text-foreground tracking-tight ease-out enter-fade-in/700/500 enter-slide-up/700/500')}>What's new</span>
            </div>
            <div style={tw('flex flex-col gap-6')}>
              {items.map((item, i) => {
                const start = 1000 + i * 300;
                return (
                  <div key={i} style={tw(`flex items-center gap-5 ease-out enter-fade-in/${start}/450 enter-slide-left/${start}/450`)}>
                    <div style={tw(`flex w-3 h-3 rounded-full bg-primary ease-spring enter-scale-in/${start}/500`)} />
                    <span style={tw('text-4xl font-medium text-foreground')}>{item}</span>
                  </div>
                );
              })}
            </div>
          </div>
        ),
      },
    ],
    { transition: 'fade', transitionDuration: 500, loop: true, background: 'bg-background' }
  );
}
