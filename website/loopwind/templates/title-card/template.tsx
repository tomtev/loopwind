export const meta = {
  name: 'title-card',
  description: 'Classic video opener: eyebrow, big title and subtitle, then the title morphs into a header as a short intro paragraph appears',
  type: 'video',
  size: { width: 1200, height: 630 },
  // 2800 + 3800 - 600 (transition overlap) = 6000ms
  video: { fps: 30, duration: 6 },
  props: {
    eyebrow: 'string?',
    title: 'string?',
    subtitle: 'string?',
    paragraph: 'string?',
    episode: 'string?',
  },
};

export default function TitleCard({
  scenes,
  eyebrow = 'Episode 04',
  title = 'Designing for Motion',
  subtitle = 'How small animations make interfaces feel alive',
  paragraph = 'In this episode we break down timing, easing and choreography, and show how a few well-placed transitions can guide attention without getting in the way.',
  episode = 'Northwind Studio',
  config,
}) {
  return scenes(
    [
      {
        // Scene 1: centered title card. The title has no enter animation: with
        // loop: true it morphs back in from scene 2, so it must be visible at frame 0.
        duration: 2800,
        render: ({ tw }) => (
          <div style={tw('flex flex-col w-full h-full items-center justify-center px-20')}>
            <div style={tw('flex items-center gap-3 px-5 py-2 rounded-full border border-border bg-card ease-out enter-fade-in/100/500 enter-slide-down/100/500')}>
              <div style={tw('flex w-2.5 h-2.5 rounded-full bg-primary')} />
              <span style={tw('text-xl font-medium text-muted-foreground tracking-wide')}>{eyebrow}</span>
            </div>
            <span style={tw('text-8xl font-bold text-foreground tracking-tight mt-8 morph-[title]')}>
              {title}
            </span>
            <span style={tw('text-3xl text-muted-foreground mt-6 ease-out enter-fade-in/750/600 enter-slide-up/750/600')}>
              {subtitle}
            </span>
          </div>
        ),
      },
      {
        // Scene 2: title morphs to the top-left; paragraph reveals
        duration: 3800,
        transition: 'fade',
        transitionDuration: 600,
        morphDuration: 900,
        render: ({ tw }) => (
          <div style={tw('flex flex-col w-full h-full px-20 py-16')}>
            <div style={tw('flex items-center justify-between')}>
              <span style={tw('text-5xl font-bold text-foreground tracking-tight morph-[title]')}>{title}</span>
              <span style={tw('text-xl text-muted-foreground ease-out enter-fade-in/900/500')}>{eyebrow}</span>
            </div>
            <div style={{ ...tw('flex mt-8 bg-primary ease-out enter-fade-in/900/300 enter-slide-left/900/600'), height: 3, width: 96 }} />
            <div style={tw('flex flex-1 items-center')}>
              <span style={tw('text-4xl text-foreground leading-snug ease-out enter-fade-in/1100/600 enter-slide-up/1100/600')}>
                {paragraph}
              </span>
            </div>
            <div style={tw('flex items-center gap-4 ease-out enter-fade-in/1500/600')}>
              <div style={tw('flex w-10 h-10 rounded-full bg-card border border-border items-center justify-center')}>
                <svg width="16" height="16" viewBox="0 0 16 16">
                  <path d="M4 2.5 L13 8 L4 13.5 Z" fill={config?.colors?.primary} />
                </svg>
              </div>
              <span style={tw('text-2xl text-muted-foreground')}>{episode}</span>
            </div>
          </div>
        ),
      },
    ],
    { background: 'bg-background', loop: true, transitionDuration: 600 }
  );
}
