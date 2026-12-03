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

// Colour helpers for the loopwind.json tokens (hex)
function rgb(c) {
  const h = String(c || '').replace('#', '');
  const f = h.length === 3 ? h.split('').map((x) => x + x).join('') : h.slice(0, 6);
  return [0, 2, 4].map((i) => parseInt(f.slice(i, i + 2), 16) || 0);
}
const alpha = (c, a) => `rgba(${rgb(c).join(', ')}, ${a})`;
function mix(a, b, t) {
  const [x, y] = [rgb(a), rgb(b)];
  return '#' + x.map((v, i) => Math.round(v + (y[i] - v) * t).toString(16).padStart(2, '0')).join('');
}

// Syntax colors for the code card, from loopwind.json
function syntax(c) {
  return {
    tag: c.primary,
    attr: c.accent && Math.abs(brightness(c.accent) - brightness(c.card)) > 0.25 ? c.accent : mix(c.primary, c.foreground, 0.5),
    str: mix(c.accent || c.primary, c.foreground, 0.55),
    text: c.foreground,
    dim: c['muted-foreground'],
  };
}

function brightness(c) {
  const [r, g, b] = rgb(c);
  return (0.299 * r + 0.587 * g + 0.114 * b) / 255;
}

function Logo({ tw, size, color, draw = '' }) {
  return (
    <div style={{ ...tw('flex items-center justify-center morph-[logo]'), width: size, height: size }}>
      <svg width={size} height={size} viewBox="0 0 100 100" fill="none">
        <path d={LOGO_PATH} stroke={color} strokeWidth="8" strokeLinecap="round" fill="none" style={draw ? tw(draw) : undefined} />
      </svg>
    </div>
  );
}

function Header({ tw, name, color }) {
  return (
    <div style={tw('flex items-center gap-3')}>
      <Logo tw={tw} size={40} color={color} />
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

function Dot({ tw }) {
  return <div style={tw('flex w-3 h-3 rounded-full bg-border')} />;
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
  config,
}) {
  const c = config?.colors || {};
  const C = syntax(c);
  const letters = name.split('');

  return scenes(
    [
      {
        // 1. The logo draws itself; the name rises in letter by letter
        duration: 2400,
        render: ({ tw }) => (
          <div style={tw('flex flex-col w-full h-full items-center justify-center')}>
            <Logo tw={tw} size={180} color={c.foreground} draw="ease-in-out-cubic enter-stroke-dash-[260]/100/1200" />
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
            <Header tw={tw} name={name} color={c.foreground} />
            <div style={tw('flex flex-1 items-center gap-12')}>
              <div style={tw('flex flex-col w-[420px]')}>
                <Headline tw={tw} words={['Write', 'a', 'template.']} start={500} />
                <span style={tw('text-2xl text-muted-foreground mt-4 ease-out enter-fade-in/900/500')}>
                  React + Tailwind. Nothing new to learn.
                </span>
              </div>
              <div style={tw('flex flex-col flex-1 h-[330px] rounded-2xl border border-border bg-card morph-[card]')}>
                <div style={tw('flex items-center gap-2 px-5 py-4')}>
                  <Dot tw={tw} />
                  <Dot tw={tw} />
                  <Dot tw={tw} />
                  <span style={tw('text-base text-muted-foreground ml-3')}>launch/template.tsx</span>
                </div>
                <div style={{ ...tw('flex bg-border'), height: 1 }} />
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
            <Header tw={tw} name={name} color={c.foreground} />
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
            <Logo tw={tw} size={120} color={c.foreground} />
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
              `radial-gradient(circle at 50% 40%, ${alpha(c.card, 0.9)} 0%, ${alpha(c.background, 0)} 60%), radial-gradient(circle, ${c.border} 1.2px, ${alpha(c.border, 0)} 1.2px)`,
            backgroundSize: '100% 100%, 28px 28px',
          }}
        />
      ),
    }
  );
}
