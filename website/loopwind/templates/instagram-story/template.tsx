export const meta = {
  name: 'instagram-story',
  description: 'An event story with a live-ticking countdown, an animated poll and a ticket call to action. Colours come from loopwind.json (the darker of background and foreground is the canvas)',
  type: 'video',
  // 1080 x 1920 aspect, rendered at 720 x 1280
  size: { width: 720, height: 1280 },
  // 2200 + 2800 + 2800 + 2200 - 3 x 500 (transition overlaps) = 8500ms
  video: { fps: 30, duration: 8.5 },
  props: {
    event: 'string?',
    when: 'string?',
    tagline: 'string?',
    countdown: 'object?',
    seatsLeft: 'string?',
    question: 'string?',
    options: { type: 'list', label: 'Options', optional: true, min: 1, max: 6, item: { label: 'string', votes: { type: 'number' } } },
    cta: 'string?',
    url: 'string?',
    accent: 'string?',
  },
};

// Mix two hex colours: t=0 → a, t=1 → b (non-hex colours are returned as a)
function mix(a, b, t) {
  const p = (h) => {
    const x = String(h).replace('#', '');
    const f = x.length === 3 ? x.split('').map((v) => v + v).join('') : x;
    return /^[0-9a-f]{6}$/i.test(f) ? [0, 2, 4].map((i) => parseInt(f.slice(i, i + 2), 16)) : null;
  };
  const [x, y] = [p(a), p(b)];
  if (!x || !y) return a;
  return '#' + x.map((v, i) => Math.round(v + (y[i] - v) * t).toString(16).padStart(2, '0')).join('');
}

// Perceived brightness 0-1 of a hex colour (non-hex colours count as light)
function brightness(color) {
  const h = String(color || '').replace('#', '');
  if (!/^[0-9a-f]{3}([0-9a-f]{3})?$/i.test(h)) return 1;
  const f = h.length === 3 ? h.split('').map((x) => x + x).join('') : h;
  const [r, g, b] = [0, 2, 4].map((i) => parseInt(f.slice(i, i + 2), 16) / 255);
  return 0.299 * r + 0.587 * g + 0.114 * b;
}

// A hex colour at the given opacity, as rgba() (non-hex colours are returned unchanged)
function alpha(color, a) {
  const x = String(color).replace('#', '');
  const f = x.length === 3 ? x.split('').map((v) => v + v).join('') : x;
  if (!/^[0-9a-f]{6}$/i.test(f)) return color;
  const [r, g, b] = [0, 2, 4].map((i) => parseInt(f.slice(i, i + 2), 16));
  return `rgba(${r},${g},${b},${a})`;
}

// The header morphs onto itself between scenes 2–4, so it stays put while content changes.
// Safe zone at 720 x 1280: profile bar on top (~154px) and reply bar at the bottom (~256px).
const PAD_X = 52;
const W = 720 - PAD_X * 2;

function Header({ tw, event, when, k }) {
  return (
    <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', position: 'absolute', left: PAD_X, top: 180, width: W }}>
      <span style={{ ...tw('morph-[title]'), fontSize: 30, fontWeight: 700, color: k.INK, letterSpacing: -1 }}>{event}</span>
      <span style={{ ...tw('morph-[when]'), fontSize: 20, color: k.DIM }}>{when}</span>
    </div>
  );
}

export default function InstagramStory({
  scenes,
  event = 'Field Day',
  when = 'Lisbon · 14 Mar 2027',
  tagline = 'One day, twelve talks and 400 product designers in a former tram depot.',
  countdown = { days: 12, hours: 4, minutes: 36, seconds: 42 },
  seatsLeft = '38 tickets left at the early-bird price',
  question = 'Which talk are you saving a seat for?',
  options = [
    { label: 'Designing for slow internet', votes: 46 },
    { label: 'Type systems that scale', votes: 31 },
    { label: 'Notes from a failed redesign', votes: 23 },
  ],
  cta = 'Get your ticket',
  url = 'fieldday.design',
  accent,
  config,
}) {
  const c = config.colors;
  // Designed dark: the darker of the brand's background and foreground is the canvas
  const dark = brightness(c.background) <= brightness(c.foreground);
  const BG = dark ? c.background : c.foreground;
  const INK = dark ? c.foreground : c.background;
  const LINE = dark ? c.border : mix(BG, INK, 0.16);
  const DIM = dark ? c['muted-foreground'] : mix(INK, BG, 0.42);
  const FAINT = mix(DIM, BG, 0.3);
  const CARD = dark ? c.card : mix(BG, INK, 0.05);
  // Accent: the prop, else primary when it stands out on the canvas, else the text colour
  const hl = Math.abs(brightness(c.primary) - brightness(BG)) > 0.25 ? c.primary : INK;
  const onAccent = accent ? '#ffffff' : hl === c.primary ? c['primary-foreground'] : BG;
  accent = accent || hl;
  const k = { INK, DIM };
  const pad = (n) => String(Math.max(0, n)).padStart(2, '0');
  return scenes(
    [
      {
        // Intro
        duration: 2200,
        render: ({ tw }) => (
          <div style={tw('flex w-full h-full')}>
            <div style={{ display: 'flex', flexDirection: 'column', position: 'absolute', left: PAD_X, top: 400, width: W }}>
              <span style={{ ...tw('self-start ease-out enter-fade-in/100/400'), fontSize: 26, color: DIM }}>{when}</span>
              <span style={{ ...tw('self-start ease-out enter-fade-in/150/450 enter-slide-up/150/500'), fontSize: 150, fontWeight: 700, color: INK, letterSpacing: -8, lineHeight: 0.92, marginTop: 20 }}>
                {event}
              </span>
              <div style={{ ...tw('flex ease-out enter-fade-in/450/400'), width: W, height: 1, backgroundColor: LINE, marginTop: 44 }} />
              <span style={{ ...tw('ease-out enter-fade-in/550/450 enter-slide-up/550/450'), fontSize: 32, color: mix(INK, BG, 0.15), lineHeight: 1.35, marginTop: 32, width: 540 }}>
                {tagline}
              </span>
            </div>
          </div>
        ),
      },
      {
        // Countdown (seconds tick down in real time)
        duration: 2800,
        transition: 'fade',
        render: ({ tw, frame }) => {
          const elapsed = Math.floor(frame / 30);
          const secs = countdown.seconds - elapsed;
          const tiles = [
            [pad(countdown.days), 'Days'],
            [pad(countdown.hours), 'Hours'],
            [pad(countdown.minutes), 'Min'],
            [pad(secs), 'Sec'],
          ];
          return (
            <div style={tw('flex w-full h-full')}>
              <Header tw={tw} event={event} when={when} k={k} />
              <div style={{ display: 'flex', flexDirection: 'column', position: 'absolute', left: PAD_X, top: 420, width: W }}>
                <span style={{ ...tw('ease-out enter-fade-in/300/400 enter-slide-up/300/400'), fontSize: 58, fontWeight: 700, color: INK, letterSpacing: -2.2 }}>
                  Doors open in
                </span>
                <div style={{ display: 'flex', gap: 12, marginTop: 36 }}>
                  {tiles.map(([v, l], i) => (
                    <div
                      key={l}
                      style={{
                        ...tw(`flex flex-col items-center ease-out enter-fade-in/${450 + i * 90}/350 enter-slide-up/${450 + i * 90}/450`),
                        flex: 1,
                        paddingTop: 26,
                        paddingBottom: 20,
                        borderRadius: 18,
                        backgroundColor: CARD,
                        border: `1px solid ${LINE}`,
                      }}
                    >
                      <span style={{ fontSize: 72, fontWeight: 700, color: i === 3 ? accent : INK, letterSpacing: -2, lineHeight: 1 }}>{v}</span>
                      <span style={{ fontSize: 18, color: FAINT, marginTop: 12, letterSpacing: 1.2 }}>{l.toUpperCase()}</span>
                    </div>
                  ))}
                </div>
                <div style={{ ...tw('flex items-center ease-out enter-fade-in/900/400'), gap: 12, marginTop: 30 }}>
                  <div style={{ ...tw('flex loop-opacity-40/1200'), width: 10, height: 10, borderRadius: 5, backgroundColor: accent }} />
                  <span style={{ fontSize: 22, color: DIM }}>{seatsLeft}</span>
                </div>
              </div>
            </div>
          );
        },
      },
      {
        // Poll sticker
        duration: 2800,
        transition: 'slide-left',
        render: ({ tw }) => (
          <div style={tw('flex w-full h-full')}>
            <Header tw={tw} event={event} when={when} k={k} />
            <div
              style={{
                ...tw('flex flex-col ease-spring enter-scale-in/150/600 enter-fade-in/150/250'),
                position: 'absolute',
                left: PAD_X,
                top: 360,
                width: W,
                padding: 32,
                borderRadius: 26,
                backgroundColor: INK,
                boxShadow: '0 4px 12px rgba(0,0,0,0.3)',
              }}
            >
              <span style={{ fontSize: 18, color: mix(INK, BG, 0.5), letterSpacing: 1.4 }}>POLL · 1,284 VOTES</span>
              <span style={{ fontSize: 40, fontWeight: 700, color: BG, letterSpacing: -1.4, lineHeight: 1.1, marginTop: 14 }}>{question}</span>
              <div style={{ display: 'flex', flexDirection: 'column', gap: 12, marginTop: 28 }}>
                {options.map((o, i) => {
                  const top = i === 0;
                  return (
                    <div
                      key={o.label}
                      style={{
                        display: 'flex',
                        position: 'relative',
                        height: 64,
                        borderRadius: 14,
                        border: `1px solid ${top ? accent : mix(INK, BG, 0.12)}`,
                        overflow: 'hidden',
                        backgroundColor: INK,
                      }}
                    >
                      <div
                        style={{
                          ...tw(`flex ease-out enter-scale-x-0/${700 + i * 120}/800`),
                          position: 'absolute',
                          left: 0,
                          top: 0,
                          height: 64,
                          width: `${o.votes}%`,
                          backgroundColor: top ? alpha(accent, 0.16) : mix(INK, BG, 0.06),
                          transformOrigin: 'left',
                        }}
                      />
                      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', width: '100%', padding: '0 20px', position: 'relative' }}>
                        <span style={{ fontSize: 21, fontWeight: top ? 700 : 400, color: BG, width: 430 }}>{o.label}</span>
                        <span style={{ ...tw(`ease-out enter-fade-in/${1100 + i * 120}/300`), fontSize: 21, fontWeight: 700, color: top ? accent : mix(BG, INK, 0.35) }}>{o.votes}%</span>
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          </div>
        ),
      },
      {
        // CTA
        duration: 2200,
        transition: 'slide-left',
        render: ({ tw }) => (
          <div style={tw('flex w-full h-full')}>
            <Header tw={tw} event={event} when={when} k={k} />
            <div style={{ display: 'flex', flexDirection: 'column', position: 'absolute', left: PAD_X, top: 420, width: W }}>
              <span style={{ ...tw('ease-out enter-fade-in/200/400 enter-slide-up/200/450'), fontSize: 76, fontWeight: 700, color: INK, letterSpacing: -3.2, lineHeight: 1.0 }}>
                Early bird ends Friday.
              </span>
              <span style={{ ...tw('ease-out enter-fade-in/400/400'), fontSize: 26, color: DIM, marginTop: 22 }}>€240 · includes lunch and the afterparty</span>
              <div
                style={{
                  ...tw('flex items-center justify-center ease-spring enter-scale-in/550/600 enter-fade-in/550/200'),
                  marginTop: 48,
                  height: 88,
                  borderRadius: 44,
                  backgroundColor: accent,
                  gap: 12,
                }}
              >
                <svg width="24" height="24" viewBox="0 0 24 24">
                  <path d="M9.5 14.5 L14.5 9.5 M10 6.5 L12.2 4.3 C14.2 2.3 17.6 2.3 19.6 4.3 C21.6 6.3 21.6 9.7 19.6 11.7 L17.5 13.8 M14 17.5 L11.8 19.7 C9.8 21.7 6.4 21.7 4.4 19.7 C2.4 17.7 2.4 14.3 4.4 12.3 L6.5 10.2" stroke={onAccent} strokeWidth="2.2" fill="none" strokeLinecap="round" />
                </svg>
                <span style={{ fontSize: 30, fontWeight: 700, color: onAccent }}>{cta}</span>
              </div>
              <span style={{ ...tw('self-center ease-out enter-fade-in/800/400'), fontSize: 22, color: FAINT, marginTop: 18 }}>{url}</span>
            </div>
          </div>
        ),
      },
    ],
    {
      background: () => <div style={{ display: 'flex', width: '100%', height: '100%', backgroundColor: BG }} />,
      loop: true,
      transitionDuration: 500,
    }
  );
}
