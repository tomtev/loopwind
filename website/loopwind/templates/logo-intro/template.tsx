export const meta = {
  name: 'logo-intro',
  description: 'A logo draws itself, flies into the header, code types in and morphs into the rendered result, then the logo returns for the outro. Built with scenes and morphing',
  type: 'video',
  size: { width: 1200, height: 630 },
  // 2400 + 3200 + 3200 + 2600 - 3 × 600 (transition overlaps) = 9600ms
  video: { fps: 30, duration: 9.6 },
  props: {
    name: 'string?',
    tagline: 'string?',
    url: 'string?',
  },
};

const LOGO_PATH =
  'M50 15 C20 15, 10 45, 30 65 C45 80, 70 75, 75 55 C80 35, 60 25, 50 35 C40 45, 45 60, 55 60 C65 60, 70 50, 65 42';

// Syntax colors for the code card
const C = {
  tag: '#7dd3fc',
  attr: '#c4b5fd',
  str: '#86efac',
  text: '#ededed',
  dim: '#6b7280',
};

function Logo({ tw, size, draw = '' }) {
  return (
    <div style={{ ...tw('flex items-center justify-center morph-[logo]'), width: size, height: size }}>
      <svg width={size} height={size} viewBox="0 0 100 100" fill="none">
        <path d={LOGO_PATH} stroke="#fafafa" strokeWidth="8" strokeLinecap="round" fill="none" style={draw ? tw(draw) : undefined} />
      </svg>
    </div>
  );
}

function Header({ tw, name }) {
  return (
    <div style={tw('flex items-center gap-3')}>
      <Logo tw={tw} size={40} />
      <span style={tw('text-3xl font-semibold text-foreground tracking-tight morph-[name]')}>{name}</span>
    </div>
  );
}

function Headline({ tw, words, start = 300 }) {
  return (
    <div style={tw('flex flex-wrap')}>
      {words.map((word, i) => (
        <span
          key={i}
          style={tw(
            `text-7xl font-semibold text-foreground tracking-tight leading-none mr-5 mb-3 ease-out enter-fade-in/${start + i * 110}/500 enter-slide-up/${start + i * 110}/600`
          )}
        >
          {word}
        </span>
      ))}
    </div>
  );
}

// One line of syntax-highlighted code; parts are [text, color]
function CodeLine({ tw, parts, indent = 0, at }) {
  return (
    <div style={tw(`flex ease-out enter-fade-in/${at}/350 enter-slide-left/${at}/350`)}>
      <span style={{ ...tw('text-[19px] leading-relaxed'), width: indent * 22 }} />
      {parts.map(([text, color], i) => (
        <span key={i} style={{ ...tw('text-[19px] leading-relaxed'), color, whiteSpace: 'pre' }}>
          {text}
        </span>
      ))}
    </div>
  );
}

function Dot({ tw, color }) {
  return <div style={{ ...tw('flex w-3 h-3 rounded-full'), backgroundColor: color }} />;
}

function Chip({ tw, label, at }) {
  return (
    <div style={tw(`flex px-4 py-2 rounded-lg border border-border bg-card ease-spring enter-fade-in/${at}/300 enter-scale-in/${at}/600`)}>
      <span style={tw('text-xl font-semibold text-foreground')}>{label}</span>
    </div>
  );
}

export default function LogoIntro({
  scenes,
  name = 'loopwind',
  tagline = 'Dynamic graphics & video loops from code',
  url = 'loopwind.dev',
}) {
  const letters = name.split('');

  return scenes(
    [
      {
        // 1. The logo draws itself; the name rises in letter by letter
        duration: 2400,
        render: ({ tw }) => (
          <div style={tw('flex flex-col w-full h-full items-center justify-center')}>
            <Logo tw={tw} size={180} draw="ease-in-out-cubic enter-stroke-dash-[260]/100/1200" />
            <div style={tw('flex mt-8 morph-[name]')}>
              {letters.map((letter, i) => (
                <span
                  key={i}
                  style={tw(`text-8xl font-semibold text-foreground tracking-tight ease-out enter-fade-in/${700 + i * 55}/400 enter-slide-up/${700 + i * 55}/500`)}
                >
                  {letter}
                </span>
              ))}
            </div>
          </div>
        ),
      },
      {
        // 2. Write: logo + name fly into the header, code types in
        duration: 3200,
        transition: 'fade',
        morphDuration: 900,
        render: ({ tw }) => (
          <div style={tw('flex flex-col w-full h-full p-14')}>
            <Header tw={tw} name={name} />
            <div style={tw('flex flex-1 items-center gap-12')}>
              <div style={tw('flex flex-col w-[420px]')}>
                <Headline tw={tw} words={['Write', 'a', 'template.']} start={500} />
                <span style={tw('text-2xl text-muted-foreground mt-4 ease-out enter-fade-in/900/500')}>
                  React + Tailwind. Nothing new to learn.
                </span>
              </div>
              <div style={tw('flex flex-col flex-1 h-[330px] rounded-2xl border border-border bg-card morph-[card]')}>
                <div style={tw('flex items-center gap-2 px-5 py-4')}>
                  <Dot tw={tw} color="#3f3f46" />
                  <Dot tw={tw} color="#3f3f46" />
                  <Dot tw={tw} color="#3f3f46" />
                  <span style={tw('text-base text-muted-foreground ml-3')}>launch/template.tsx</span>
                </div>
                <div style={{ display: 'flex', height: 1, backgroundColor: '#262626' }} />
                <div style={tw('flex flex-col px-6 py-5')}>
                  <CodeLine tw={tw} at={600} parts={[['export default ', C.dim], ['function ', C.tag], ['Launch', C.text], ['({ tw }) {', C.text]]} />
                  <CodeLine tw={tw} at={800} indent={1} parts={[['return ', C.tag], ['(', C.text]]} />
                  <CodeLine tw={tw} at={1000} indent={2} parts={[['<div ', C.tag], ['style', C.attr], ['={tw(', C.text], ["'flex enter-fade-in'", C.str], [')}>', C.text]]} />
                  <CodeLine tw={tw} at={1200} indent={3} parts={[['<h1 ', C.tag], ['style', C.attr], ['={tw(', C.text], ["'text-8xl'", C.str], [')}>', C.text]]} />
                  <CodeLine tw={tw} at={1400} indent={4} parts={[['Launch week', C.text]]} />
                  <CodeLine tw={tw} at={1550} indent={3} parts={[['</h1>', C.tag]]} />
                  <CodeLine tw={tw} at={1700} indent={2} parts={[['</div>', C.tag]]} />
                </div>
              </div>
            </div>
          </div>
        ),
      },
      {
        // 3. Render: the code card morphs into the rendered output
        duration: 3200,
        transition: 'fade',
        morphDuration: 900,
        render: ({ tw }) => (
          <div style={tw('flex flex-col w-full h-full p-14')}>
            <Header tw={tw} name={name} />
            <div style={tw('flex flex-1 items-center gap-12')}>
              <div style={tw('flex flex-col w-[420px]')}>
                <Headline tw={tw} words={['Render', 'anything.']} start={500} />
                <div style={tw('flex items-center gap-3 mt-4 ease-out enter-fade-in/900/400')}>
                  <span style={tw('text-2xl text-muted-foreground')}>$</span>
                  <span style={tw('text-2xl text-foreground')}>loopwind render launch</span>
                </div>
                <div style={tw('flex gap-3 mt-6')}>
                  <Chip tw={tw} label="PNG" at={1200} />
                  <Chip tw={tw} label="MP4" at={1320} />
                  <Chip tw={tw} label="GIF" at={1440} />
                </div>
              </div>
              {/* The rendered output: a launch card */}
              <div style={tw('flex flex-col flex-1 h-[300px] rounded-2xl overflow-hidden bg-primary morph-[card]')}>
                <div style={tw('flex flex-col flex-1 p-8 justify-between')}>
                  <div style={tw('flex')}>
                    <div style={tw('flex px-3 py-1 rounded-full bg-primary-foreground')}>
                      <span style={tw('text-base font-semibold text-primary')}>Dec 9–13</span>
                    </div>
                  </div>
                  <span style={tw('text-7xl font-bold text-primary-foreground tracking-tight leading-none')}>Launch week</span>
                  <div style={tw('flex items-center justify-between')}>
                    <span style={tw('text-xl text-primary-foreground opacity-60')}>5 days · 5 launches</span>
                    <div style={tw('flex w-10 h-10 rounded-full bg-primary-foreground')} />
                  </div>
                </div>
              </div>
            </div>
          </div>
        ),
      },
      {
        // 4. Outro: the logo flies back to the center
        duration: 2600,
        transition: 'fade',
        morphDuration: 900,
        render: ({ tw }) => (
          <div style={tw('flex flex-col w-full h-full items-center justify-center')}>
            <Logo tw={tw} size={120} />
            <span style={tw('text-5xl font-semibold text-foreground tracking-tight mt-8 ease-out enter-fade-in/600/500 enter-slide-up/600/500')}>
              {tagline}
            </span>
            <div style={tw('flex mt-8 px-5 py-2 rounded-full border border-border bg-card ease-spring enter-fade-in/900/400 enter-scale-in/900/600')}>
              <span style={tw('text-2xl text-muted-foreground')}>{url}</span>
            </div>
          </div>
        ),
      },
    ],
    {
      loop: true,
      transitionDuration: 600,
      // Subtle dot grid with a soft spotlight
      background: ({ tw }) => (
        <div
          style={{
            ...tw('flex w-full h-full bg-background'),
            backgroundImage:
              'radial-gradient(circle at 50% 40%, rgba(255,255,255,0.06) 0%, rgba(10,10,10,0) 60%), radial-gradient(circle, #232323 1.2px, rgba(0,0,0,0) 1.2px)',
            backgroundSize: '100% 100%, 28px 28px',
          }}
        />
      ),
    }
  );
}
