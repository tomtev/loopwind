export const meta = {
  name: 'how-it-works-steps',
  description: 'A 4:5 explainer ad: How it works rises in, then three numbered steps follow, each with a big step number, a title, a line of copy and a product shot that morphs from step to step while progress dots fill, ending on all three shots in a row with a headline and Shop now. Colours come from loopwind.json: background, foreground, muted-foreground, card and primary',
  type: 'video',
  size: { width: 1080, height: 1350 },
  // 2000 + 3 x 2600 + 2800 - 4 x 500 (transition overlaps) = 10600ms
  video: { fps: 30, duration: 10.6 },
  props: {
    brand: 'string?',
    headline: 'string?',
    subline: 'string?',
    steps: { type: 'list', label: 'Steps', optional: true, min: 3, max: 3, item: { title: 'string', text: 'string', image: 'string' } },
    endline: 'string?',
    cta: 'string?',
  },
};

function brightness(color) {
  const h = String(color || '').replace('#', '');
  if (!/^[0-9a-f]{3}([0-9a-f]{3})?$/i.test(h)) return 1;
  const f = h.length === 3 ? h.split('').map((x) => x + x).join('') : h;
  const [r, g, b] = [0, 2, 4].map((i) => parseInt(f.slice(i, i + 2), 16) / 255);
  return 0.299 * r + 0.587 * g + 0.114 * b;
}

export default function HowItWorksSteps({
  scenes,
  image,
  fit,
  config,
  brand = 'Petal',
  headline = 'How it works',
  subline = 'A tidy, wireless desk in three steps',
  steps = [
    { title: 'Dock it', text: 'One cable powers your laptop, screen and phone.', image: 'dock.jpg' },
    { title: 'Clip on the cam', text: 'A 4K webcam that sits flush on any monitor.', image: 'webcam.jpg' },
    { title: 'Fold and go', text: 'The keyboard folds flat and pairs with three devices.', image: 'keyboard.jpg' },
  ],
  endline = 'Set up in under five minutes',
  cta = 'Shop the desk kit',
}) {
  const list = [0, 1, 2].map((i) => steps[i % steps.length]);
  const shots = list.map((s) => image(s.image));
  const c = config.colors;
  // Text from props is sized with fit(), so longer languages shrink instead of overflowing
  const fs = (text, width, max, min, className, lines = 1) => fit(text, { width, lines, max, min, className }).fontSize;
  const hl = Math.abs(brightness(c.primary) - brightness(c.background)) > 0.25 ? 'primary' : 'foreground';
  const hlFg = hl === 'primary' ? 'primary-foreground' : 'background';

  const Brand = ({ tw }) => (
    <div style={tw('flex items-center gap-3')}>
      <div style={tw(`flex w-9 h-9 rounded-full bg-${hl} items-center justify-center`)}>
        <div style={tw(`flex w-3 h-3 rounded-full bg-${hlFg}`)} />
      </div>
      <span style={{ ...tw('font-bold tracking-tight text-foreground'), fontSize: fs(brand, 700, 30, 18, 'font-bold tracking-tight') }}>{brand}</span>
    </div>
  );

  // Progress: a thin track with one segment per step, filled up to the current step
  const Progress = ({ tw, step }) => (
    <div style={tw('flex gap-3 morph-[progress]')}>
      {[0, 1, 2].map((i) => (
        <div key={i} style={{ ...tw(`flex h-2 rounded-full ${i <= step ? `bg-${hl}` : 'bg-muted-foreground/25'}`), width: 90 }} />
      ))}
    </div>
  );

  const stepScenes = list.map((s, i) => ({
    duration: 2600,
    render: ({ tw }) => (
      <div style={tw('flex w-full h-full relative')}>
        <div style={tw('flex absolute top-16 left-[80px]')}>
          <Brand tw={tw} />
        </div>
        <div style={tw('flex absolute top-[78px] right-[80px]')}>
          <Progress tw={tw} step={i} />
        </div>
        <div
          style={{
            ...tw(`flex absolute rounded-3xl overflow-hidden bg-card morph-[shot${i}] ${i === 0 ? 'ease-out enter-fade-in-up/0/800' : ''}`),
            left: 80,
            top: 190,
            width: 920,
            height: 770,
            boxShadow: '0 30px 60px rgba(0,0,0,0.10)',
          }}
        >
          <img src={shots[i]} style={{ width: 920, height: 770, objectFit: 'cover' }} />
        </div>
        <div style={tw('flex items-start absolute left-[80px] top-[1020px]')}>
          <span style={{ ...tw(`flex font-bold text-${hl} ease-out enter-fade-in-up/100/700`), fontSize: 150, lineHeight: 0.85, letterSpacing: '-0.05em', width: 250 }}>
            {String(i + 1).padStart(2, '0')}
          </span>
          <div style={{ ...tw('flex flex-col ml-6 mt-2'), width: 640 }}>
            <span style={{ ...tw('ease-out enter-fade-in-up/200/700'), ...fit(s.title, { lines: 1, max: 64, min: 36, width: 640, className: 'font-bold tracking-tight text-foreground' }) }}>{s.title}</span>
            <span style={{ ...tw('ease-out enter-fade-in-up/320/700 mt-3'), ...fit(s.text, { lines: 3, max: 34, min: 24, width: 640, className: 'text-muted-foreground leading-snug' }) }}>{s.text}</span>
          </div>
        </div>
      </div>
    ),
  }));

  return scenes(
    [
      {
        // 1. Hook
        duration: 2000,
        render: ({ tw, split }) => (
          <div style={tw('flex flex-col w-full h-full items-center justify-center relative')}>
            <div style={tw('flex absolute top-16 ease-out enter-fade-in/0/600')}>
              <Brand tw={tw} />
            </div>
            <div style={{ ...tw('flex font-bold text-foreground tracking-tighter'), fontSize: fs(headline, 940, 132, 56, 'font-bold tracking-tighter'), lineHeight: 1 }}>
              {split(headline, { by: 'words', preset: 'rise', start: 100, stagger: 90, align: 'center' })}
            </div>
            <span style={{ ...tw('text-muted-foreground mt-8 ease-out enter-fade-in-up/450/700'), fontSize: fs(subline, 920, 36, 22, '', 2), textAlign: 'center', maxWidth: 920 }}>{subline}</span>
            <div style={tw('flex mt-16 ease-out enter-fade-in/700/600')}>
              <Progress tw={tw} step={-1} />
            </div>
          </div>
        ),
      },
      ...stepScenes,
      {
        // 5. All three shots in a row, headline and CTA
        duration: 2800,
        render: ({ tw }) => (
          <div style={tw('flex flex-col w-full h-full items-center relative')}>
            <div style={tw('flex absolute top-16')}>
              <Brand tw={tw} />
            </div>
            <div style={tw('flex gap-6 absolute top-[320px]')}>
              {shots.map((src, i) => (
                <div key={i} style={tw(`flex flex-col items-center ${i === 2 ? '' : `ease-out enter-fade-in-up/${i * 100}/700`}`)}>
                  <div style={{ ...tw(`flex rounded-3xl overflow-hidden bg-card morph-[shot${i}]`), width: 290, height: 290, boxShadow: '0 20px 40px rgba(0,0,0,0.10)' }}>
                    <img src={src} style={{ width: 290, height: 290, objectFit: 'cover' }} />
                  </div>
                  <span style={tw('text-2xl font-bold text-foreground mt-5')}>
                    <span style={tw(`text-${hl} mr-2`)}>{String(i + 1).padStart(2, '0')}</span>
                    {list[i].title}
                  </span>
                </div>
              ))}
            </div>
            <div style={{ ...tw('flex justify-center absolute top-[790px] ease-out enter-fade-in-up/250/700'), width: 920 }}>
              <span style={fit(endline, { lines: 2, max: 80, min: 44, width: 920, className: 'font-bold tracking-tight text-foreground text-center leading-tight' })}>{endline}</span>
            </div>
            <div style={tw(`flex items-center gap-3 px-12 py-6 rounded-full bg-${hl} absolute top-[1080px] ease-out enter-fade-in-up/450/700`)}>
              <span style={{ ...tw(`font-bold text-${hlFg}`), fontSize: fs(cta, 760, 36, 22, 'font-bold') }}>{cta}</span>
              <svg width="34" height="34" viewBox="0 0 24 24">
                <path d="M5 12 H18 M13 6 L19 12 L13 18" stroke={c[hlFg]} strokeWidth="2.6" fill="none" strokeLinecap="round" strokeLinejoin="round" />
              </svg>
            </div>
          </div>
        ),
      },
    ],
    { background: 'bg-background', transition: 'fade', transitionDuration: 500, loop: true }
  );
}
