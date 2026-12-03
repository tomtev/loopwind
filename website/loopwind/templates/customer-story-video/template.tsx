export const meta = {
  name: 'customer-story-video',
  description: 'Case study loop: customer logo, the problem in one line, a big result metric, a quote and a link',
  type: 'video',
  size: { width: 1200, height: 630 },
  // 2600 + (3200 − 700) + (3400 − 600) + (3600 − 600) + (2800 − 700) = 13000ms
  video: { fps: 30, duration: 13 },
  props: {
    vendor: 'string?',
    customer: 'string?',
    industry: 'string?',
    problem: 'string?',
    context: { type: 'list', label: 'Context', optional: true, min: 1, max: 6, item: { label: 'string', value: 'string' } },
    metric: 'number?',
    metricSuffix: 'string?',
    metricLabel: 'string?',
    before: '{label: string, value: number, display: string}?',
    after: '{label: string, value: number, display: string}?',
    quote: 'string?',
    person: 'string?',
    title: 'string?',
    url: 'string?',
  },
};

// Colour helpers for the loopwind.json tokens (hex)
function rgb(c) {
  const h = String(c || '').replace('#', '');
  const f = h.length === 3 ? h.split('').map((x) => x + x).join('') : h.slice(0, 6);
  return [0, 2, 4].map((i) => parseInt(f.slice(i, i + 2), 16) || 0);
}
function mix(a, b, t) {
  const [x, y] = [rgb(a), rgb(b)];
  return '#' + x.map((v, i) => Math.round(v + (y[i] - v) * t).toString(16).padStart(2, '0')).join('');
}
const brightness = (c) => {
  const [r, g, b] = rgb(c);
  return (0.299 * r + 0.587 * g + 0.114 * b) / 255;
};

// Palette from loopwind.json. Designed dark: the darker of background/foreground is the canvas, primary the accent.
let BG, BONE, MUTED, RULE, BAR, BAR_BEFORE, ACCENT;
function setBrand(c) {
  const [canvas, ink] = brightness(c.background) <= brightness(c.foreground) ? [c.background, c.foreground] : [c.foreground, c.background];
  // primary unless it is too close to the canvas, then the text color
  const hl = Math.abs(brightness(c.primary) - brightness(canvas)) > 0.25 ? c.primary : ink;
  BG = canvas;
  BONE = ink;
  MUTED = mix(canvas, ink, 0.55);
  RULE = mix(canvas, ink, 0.14);
  BAR = mix(canvas, ink, 0.2);
  BAR_BEFORE = mix(canvas, ink, 0.3);
  ACCENT = hl;
}

const clamp = (v: number) => Math.max(0, Math.min(1, v));

// Weekly ticket volume over a year (0–1), with the November peak
const WEEKS = [
  0.22, 0.2, 0.19, 0.18, 0.2, 0.19, 0.18, 0.2, 0.21, 0.22, 0.24, 0.23, 0.25, 0.27, 0.26, 0.28, 0.3, 0.29, 0.31, 0.33,
  0.35, 0.34, 0.32, 0.3, 0.31, 0.3, 0.28, 0.29, 0.27, 0.26, 0.28, 0.3, 0.29, 0.31, 0.33, 0.34, 0.36, 0.38, 0.4, 0.42,
  0.45, 0.5, 0.58, 0.74, 0.88, 1, 0.97, 0.9, 0.7, 0.52, 0.4, 0.3,
];
const inOut = (t: number) => (t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2);

// Customer logo: two peaks and a wordmark, all divs so it can fly between scenes
function Logo({ tw, size, name }) {
  const W = size * 1.5;
  const peak = (h, cx, color) => {
    const a = h * Math.SQRT2;
    return (
      <div
        style={{
          display: 'flex',
          position: 'absolute',
          width: a,
          height: a,
          left: cx - a / 2,
          top: size - a / 2 - h + h,
          transform: 'rotate(45deg)',
          backgroundColor: color,
          borderRadius: size * 0.04,
        }}
      />
    );
  };
  return (
    <div style={tw('flex items-center morph-[logo]')}>
      <div style={{ display: 'flex', position: 'relative', width: W, height: size, overflow: 'hidden' }}>
        {peak(size, W * 0.42, BONE)}
        {peak(size * 0.62, W * 0.8, ACCENT)}
      </div>
      <span style={{ fontSize: size * 1.12, fontWeight: 700, color: BONE, letterSpacing: -size * 0.05, lineHeight: 1, marginLeft: size * 0.3 }}>
        {name.toLowerCase()}
      </span>
    </div>
  );
}

function Header({ tw, customer, label }) {
  return (
    <div style={tw('flex items-center justify-between')}>
      <Logo tw={tw} size={26} name={customer} />
      <span style={{ ...tw('ease-out enter-fade-in/300/400'), fontSize: 15, fontWeight: 700, color: MUTED, letterSpacing: 2.4 }}>{label}</span>
    </div>
  );
}

function Eyebrow({ tw, text, at = 300 }) {
  return (
    <div style={tw(`flex items-center gap-3 ease-out enter-fade-in/${at}/500`)}>
      <div style={{ display: 'flex', width: 22, height: 2, backgroundColor: ACCENT }} />
      <span style={{ fontSize: 16, fontWeight: 700, color: ACCENT, letterSpacing: 2.6 }}>{text}</span>
    </div>
  );
}

export default function CustomerStoryVideo({
  scenes,
  vendor = 'Kestrel',
  customer = 'Fjell Outdoor',
  industry = 'Outdoor retail · Nordics',
  problem = 'Every November, 14 agents were buried under 9,000 tickets a week.',
  context = [
    { label: 'Team', value: '14 agents' },
    { label: 'Channels', value: 'Email, chat, Instagram' },
    { label: 'Peak volume', value: '9,000 tickets / week' },
  ],
  metric = 62,
  metricSuffix = '%',
  metricLabel = 'faster first replies in peak season',
  before = { label: 'Before', value: 580, display: '9 h 40 min' },
  after = { label: 'With Kestrel', value: 221, display: '3 h 41 min' },
  quote = 'We went into November dreading it, and came out with the best satisfaction scores we’ve ever had.',
  person = 'Sigrid Haugen',
  title = 'Head of Customer Care',
  url = 'kestrel.so/customers/fjell',
  config,
}) {
  setBrand(config?.colors || {});
  const brand = customer.split(' ')[0];
  const initials = person
    .split(' ')
    .map((p) => p[0])
    .slice(0, 2)
    .join('');
  const label = `CUSTOMER STORY · ${vendor.toUpperCase()}`;

  return scenes(
    [
      {
        // 1. Who: the customer's logo, big
        duration: 2600,
        transitionDuration: 700,
        morphDuration: 900,
        render: ({ tw }) => (
          <div style={tw('flex flex-col w-full h-full items-center justify-center')}>
            <Logo tw={tw} size={96} name={brand} />
            <div style={{ ...tw('flex mt-12 ease-out enter-fade-in/700/500'), width: 80, height: 1, backgroundColor: RULE }} />
            <span style={{ ...tw('ease-out enter-fade-in/750/600'), fontSize: 16, fontWeight: 700, color: ACCENT, letterSpacing: 3, marginTop: 28 }}>
              {label}
            </span>
            <span style={{ ...tw('ease-out enter-fade-in/900/600'), fontSize: 20, color: MUTED, marginTop: 10 }}>{industry}</span>
          </div>
        ),
      },
      {
        // 2. The problem, in one line
        duration: 3200,
        transitionDuration: 700,
        morphDuration: 900,
        render: ({ tw, progress, durationMs }) => {
          const ms = progress * durationMs;
          return (
          <div style={tw('flex flex-col w-full h-full px-[80px] py-[56px]')}>
            <Header tw={tw} customer={brand} label={label} />
            <div style={tw('flex flex-col flex-1 justify-center')}>
              <Eyebrow tw={tw} text="THE PROBLEM" at={500} />
              <span style={{ ...tw('ease-out-cubic enter-fade-in-up/650/700'), fontSize: 58, fontWeight: 700, color: BONE, letterSpacing: -2.2, lineHeight: 1.08, marginTop: 20, maxWidth: 1000 }}>
                {problem}
              </span>
            </div>
            {/* Tickets per week across the year; the peak weeks in the accent */}
            <div style={tw('flex items-end gap-[4px] h-[64px] mb-5')}>
              {WEEKS.map((v, i) => {
                const g = clamp((ms - 900 - i * 18) / 500);
                const e = 1 - Math.pow(1 - g, 3);
                return (
                  <div
                    key={i}
                    style={{ display: 'flex', flex: 1, height: Math.max(2, 64 * v * e), backgroundColor: i >= 43 && i <= 48 ? ACCENT : BAR, borderRadius: 1 }}
                  />
                );
              })}
            </div>
            <div style={{ ...tw('flex ease-out enter-fade-in/1100/500'), height: 1, backgroundColor: RULE }} />
            <div style={tw('flex gap-14 pt-5')}>
              {context.map((c, i) => (
                <div key={i} style={tw(`flex flex-col ease-out enter-fade-in/${1200 + i * 120}/500`)}>
                  <span style={{ fontSize: 15, color: MUTED }}>{c.label}</span>
                  <span style={{ fontSize: 19, color: BONE, marginTop: 3 }}>{c.value}</span>
                </div>
              ))}
            </div>
          </div>
          );
        },
      },
      {
        // 3. The result: one big number and the before / after it comes from
        duration: 3400,
        transitionDuration: 600,
        render: ({ tw, count, progress, durationMs }) => {
          const ms = progress * durationMs;
          const max = Math.max(before.value, after.value);
          const grow = (at) => inOut(clamp((ms - at) / 900));
          const bar = (row, i, at) => {
            const w = 420 * (row.value / max);
            return (
              <div style={tw(`flex flex-col ease-out enter-fade-in/${at - 150}/400`)}>
                <div style={tw('flex justify-between')}>
                  <span style={{ fontSize: 16, color: MUTED }}>{row.label}</span>
                  <span style={{ fontSize: 16, fontWeight: 700, color: i ? ACCENT : BONE }}>{row.display}</span>
                </div>
                <div style={{ display: 'flex', width: 420, height: 10, marginTop: 10, backgroundColor: RULE, borderRadius: 2 }}>
                  <div style={{ display: 'flex', width: w * grow(at), height: 10, backgroundColor: i ? ACCENT : BAR_BEFORE, borderRadius: 2 }} />
                </div>
              </div>
            );
          };
          return (
            <div style={tw('flex flex-col w-full h-full px-[80px] py-[56px]')}>
              <Header tw={tw} customer={brand} label={label} />
              <div style={tw('flex flex-1 items-center justify-between')}>
                <div style={tw('flex flex-col')}>
                  <Eyebrow tw={tw} text="THE RESULT" at={550} />
                  <div style={{ ...tw('flex ease-out enter-fade-in/600/400'), fontSize: 220, fontWeight: 700, color: BONE, letterSpacing: -11, lineHeight: 1, marginTop: 14, marginLeft: -8 }}>
                    {count(metric, { duration: 1700, start: 650, suffix: metricSuffix })}
                  </div>
                  <span style={{ ...tw('ease-out enter-fade-in/1000/600'), fontSize: 28, color: BONE, marginTop: 6, letterSpacing: -0.5 }}>{metricLabel}</span>
                </div>
                <div style={tw('flex flex-col gap-8 pt-14')}>
                  <span style={{ ...tw('ease-out enter-fade-in/1050/400'), fontSize: 15, fontWeight: 700, color: MUTED, letterSpacing: 2.4 }}>MEDIAN FIRST REPLY</span>
                  {bar(before, 0, 1200)}
                  {bar(after, 1, 1450)}
                </div>
              </div>
            </div>
          );
        },
      },
      {
        // 4. In their words
        duration: 3600,
        transitionDuration: 600,
        render: ({ tw }) => (
          <div style={tw('flex flex-col w-full h-full px-[80px] py-[56px]')}>
            <Header tw={tw} customer={brand} label={label} />
            <div style={tw('flex flex-1 items-center')}>
              <div style={tw('flex')}>
                <div style={{ ...tw('flex ease-out enter-fade-in/550/500'), width: 3, backgroundColor: ACCENT, marginRight: 40 }} />
                <div style={tw('flex flex-col')}>
                  <span style={{ ...tw('ease-out-cubic enter-fade-in-up/600/700'), fontSize: 44, color: BONE, letterSpacing: -1.3, lineHeight: 1.22, maxWidth: 940 }}>
                    {`“${quote}”`}
                  </span>
                  <div style={tw('flex items-center gap-4 mt-10 ease-out enter-fade-in/1000/600')}>
                    <div style={{ display: 'flex', width: 50, height: 50, borderRadius: 25, backgroundColor: RULE, alignItems: 'center', justifyContent: 'center' }}>
                      <span style={{ fontSize: 17, fontWeight: 700, color: BONE }}>{initials}</span>
                    </div>
                    <div style={tw('flex flex-col')}>
                      <span style={{ fontSize: 20, fontWeight: 700, color: BONE }}>{person}</span>
                      <span style={{ fontSize: 17, color: MUTED, marginTop: 2 }}>{`${title}, ${customer}`}</span>
                    </div>
                  </div>
                </div>
              </div>
            </div>
          </div>
        ),
      },
      {
        // 5. Logo returns; where to read the rest
        duration: 2800,
        transitionDuration: 700,
        morphDuration: 900,
        render: ({ tw }) => (
          <div style={tw('flex flex-col w-full h-full items-center justify-center')}>
            <Logo tw={tw} size={64} name={brand} />
            <span style={{ ...tw('ease-out-cubic enter-fade-in-up/700/600'), fontSize: 30, fontWeight: 700, color: BONE, marginTop: 44, letterSpacing: -0.6 }}>
              Read the full story
            </span>
            <span style={{ ...tw('ease-out enter-fade-in/900/600'), fontSize: 21, color: MUTED, marginTop: 10 }}>{url}</span>
          </div>
        ),
      },
    ],
    {
      loop: true,
      transition: 'fade',
      background: () => <div style={{ display: 'flex', width: '100%', height: '100%', backgroundColor: BG }} />,
    }
  );
}
