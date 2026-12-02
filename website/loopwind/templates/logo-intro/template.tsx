export const meta = {
  name: 'logo-intro',
  type: 'video',
  size: { width: 1200, height: 630 },
  // 2200 + 3600 + 3000 - 600 - 600 (transition overlaps) = 7600ms
  video: { fps: 30, duration: 7.6 },
  props: {
    name: 'string?',
    headline: 'string?',
    subline: 'string?',
    features: 'string[]?',
    command: 'string?',
  },
};

const LOGO_PATH =
  'M50 15 C20 15, 10 45, 30 65 C45 80, 70 75, 75 55 C80 35, 60 25, 50 35 C40 45, 45 60, 55 60 C65 60, 70 50, 65 42';

function Logo({ tw, size, morph = true }) {
  return (
    <div style={{ ...tw(`flex items-center justify-center ${morph ? 'morph-[logo]' : ''}`), width: size, height: size }}>
      <svg width={size} height={size} viewBox="0 0 100 100" fill="none">
        <path d={LOGO_PATH} stroke="#fafafa" strokeWidth="8" strokeLinecap="round" fill="none" />
      </svg>
    </div>
  );
}

function Header({ tw, name }) {
  return (
    <div style={tw('flex items-center gap-4')}>
      <Logo tw={tw} size={56} />
      <span style={tw('text-4xl font-semibold text-foreground tracking-tight morph-[name]')}>{name}</span>
    </div>
  );
}

export default function LogoIntro({
  scenes,
  name = 'loopwind',
  headline = 'Dynamic images & video loops from code',
  subline = 'React + Tailwind templates, rendered by a fast CLI.',
  features = ['Images', 'Video loops', 'Scenes', 'Morphing'],
  command = 'curl -fsSL https://loopwind.dev/install.sh | bash',
}) {
  return scenes(
    [
      {
        // Scene 1: big centered logo
        duration: 2200,
        render: ({ tw }) => (
          <div style={tw('flex flex-col w-full h-full items-center justify-center gap-8')}>
            <div style={tw('flex ease-spring enter-scale-in/0/900 enter-fade-in/0/400')}>
              <Logo tw={tw} size={200} />
            </div>
            <span style={tw('text-7xl font-semibold text-foreground tracking-tight morph-[name] ease-out enter-fade-in/400/600 enter-slide-up/400/600')}>
              {name}
            </span>
          </div>
        ),
      },
      {
        // Scene 2: logo + name morph into the header; content animates in
        duration: 3600,
        transition: 'fade',
        transitionDuration: 600,
        morphDuration: 900,
        render: ({ tw }) => (
          <div style={tw('flex flex-col w-full h-full p-16')}>
            <Header tw={tw} name={name} />
            <div style={tw('flex flex-col mt-auto')}>
              <span style={tw('text-6xl font-bold text-foreground tracking-tight leading-tight ease-out enter-fade-in/700/600 enter-slide-up/700/600')}>
                {headline}
              </span>
              <span style={tw('text-3xl text-muted-foreground mt-5 ease-out enter-fade-in/950/600 enter-slide-up/950/600')}>
                {subline}
              </span>
              <div style={tw('flex gap-3 mt-10')}>
                {features.map((feature, i) => (
                  <div
                    key={feature}
                    style={tw(`flex px-5 py-2 rounded-full border border-border bg-card ease-spring enter-fade-in/${1250 + i * 120}/400 enter-scale-in/${1250 + i * 120}/600`)}
                  >
                    <span style={tw('text-2xl font-medium text-foreground')}>{feature}</span>
                  </div>
                ))}
              </div>
            </div>
          </div>
        ),
      },
      {
        // Scene 3: header stays; install command slides in
        duration: 3000,
        transition: 'slide-left',
        transitionDuration: 600,
        render: ({ tw }) => (
          <div style={tw('flex flex-col w-full h-full p-16')}>
            <Header tw={tw} name={name} />
            <div style={tw('flex flex-col mt-auto')}>
              <span style={tw('text-5xl font-bold text-foreground tracking-tight ease-out enter-fade-in/500/500 enter-slide-up/500/500')}>
                Install in one line
              </span>
              <div style={tw('flex flex-col mt-8 rounded-2xl border border-border bg-card ease-out enter-fade-in/750/500 enter-slide-up/750/500')}>
                <div style={tw('flex items-center gap-2 px-6 py-4')}>
                  <div style={tw('flex w-3 h-3 rounded-full bg-muted-foreground opacity-40')} />
                  <div style={tw('flex w-3 h-3 rounded-full bg-muted-foreground opacity-40')} />
                  <div style={tw('flex w-3 h-3 rounded-full bg-muted-foreground opacity-40')} />
                </div>
                <div style={{ display: 'flex', height: 1, backgroundColor: '#262626' }} />
                <div style={tw('flex items-center gap-4 px-8 py-7')}>
                  <span style={tw('text-3xl font-mono text-muted-foreground')}>$</span>
                  <span style={tw('text-3xl font-mono text-foreground')}>{command}</span>
                </div>
              </div>
            </div>
          </div>
        ),
      },
    ],
    { background: 'bg-background', loop: true, transitionDuration: 600 }
  );
}
