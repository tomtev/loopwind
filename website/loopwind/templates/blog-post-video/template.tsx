export const meta = {
  name: 'blog-post-video',
  description: 'New blog post title card, the post with an animated cover, author and reading time, then where to read it',
  type: 'video',
  size: { width: 1200, height: 630 },
  // 2400 + (4400 − 700) + (3200 − 700) + (3000 − 700) = 10900ms
  video: { fps: 30, duration: 10.9 },
  props: {
    site: 'string?',
    domain: 'string?',
    link: 'string?',
    category: 'string?',
    date: 'string?',
    title: 'string?',
    excerpt: 'string?',
    author: 'string?',
    role: 'string?',
    readingTime: 'string?',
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

// Palette from loopwind.json. Designed light: the lighter of background/foreground is the paper, primary the accent.
let PAPER, INK, MUTED, RULE, PANEL, DASH, SURFACE, ACCENT;
function setBrand(c) {
  const [canvas, ink] = brightness(c.background) >= brightness(c.foreground) ? [c.background, c.foreground] : [c.foreground, c.background];
  // primary unless it is too close to the canvas, then the text color
  const hl = Math.abs(brightness(c.primary) - brightness(canvas)) > 0.25 ? c.primary : ink;
  PAPER = canvas;
  INK = ink;
  MUTED = mix(canvas, ink, 0.55);
  RULE = mix(canvas, ink, 0.12);
  PANEL = mix(canvas, ink, 0.05);
  DASH = mix(canvas, ink, 0.25);
  SURFACE = mix(canvas, '#ffffff', 0.6);
  ACCENT = hl;
}

const clamp = (v: number) => Math.max(0, Math.min(1, v));
const inOut = (t: number) => (t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2);
const lerp = (a: number, b: number, t: number) => a + (b - a) * t;

// Cover: a CI pipeline going from one long sequential run to short parallel jobs
const STEPS = [
  { name: 'install', before: [0, 2.2], after: [0, 0.4] },
  { name: 'typecheck', before: [2.2, 4.1], after: [0.4, 1.1] },
  { name: 'lint', before: [4.1, 5.2], after: [0.4, 0.8] },
  { name: 'unit tests', before: [5.2, 9.6], after: [0.4, 1.4], hot: true },
  { name: 'bundle', before: [9.6, 12.3], after: [0.4, 1.2] },
  { name: 'upload', before: [12.3, 14], after: [1.2, 1.5] },
];

function Cover({ tw, t, count, w, h, live = false }) {
  // Everything is laid out for a 460 × 400 card and scaled with plain numbers
  const k = w / 460;
  const trackW = 300 * k;
  const MAX = 14;
  return (
    <div style={{ display: 'flex', flexDirection: 'column', width: w, height: h, backgroundColor: PANEL, borderRadius: 16 * k, padding: `${26 * k}px ${28 * k}px` }}>
      <span style={{ fontSize: 13 * k, fontWeight: 700, color: MUTED, letterSpacing: 1.6 * k }}>MEDIAN CI RUN</span>
      <div style={{ display: 'flex', fontSize: 54 * k, fontWeight: 700, color: INK, letterSpacing: -2 * k, lineHeight: 1.1, marginTop: 4 * k }}>
        {live ? count(1.5, { from: 14, decimals: 1, suffix: ' min', start: 900, duration: 1800, ease: 'in-out-cubic' }) : '1.5 min'}
      </div>
      <div style={{ display: 'flex', flexDirection: 'column', marginTop: 22 * k, gap: 13 * k }}>
        {STEPS.map((s, i) => {
          const local = clamp(t * 1.25 - i * 0.05);
          const e = inOut(local);
          const a = lerp(s.before[0], s.after[0], e);
          const b = lerp(s.before[1], s.after[1], e);
          return (
            <div key={i} style={{ display: 'flex', alignItems: 'center' }}>
              <span style={{ fontSize: 13 * k, color: MUTED, width: 104 * k }}>{s.name}</span>
              <div style={{ display: 'flex', position: 'relative', width: trackW, height: 14 * k }}>
                <div style={{ display: 'flex', position: 'absolute', left: 0, right: 0, top: 7 * k, height: 1, backgroundColor: RULE }} />
                {/* Where the step used to sit */}
                <div
                  style={{
                    display: 'flex',
                    position: 'absolute',
                    left: (s.before[0] / MAX) * trackW,
                    width: ((s.before[1] - s.before[0]) / MAX) * trackW,
                    height: 14 * k,
                    borderRadius: 3 * k,
                    border: `1px dashed ${t > 0 ? DASH : 'transparent'}`,
                  }}
                />
                <div
                  style={{
                    display: 'flex',
                    position: 'absolute',
                    left: (a / MAX) * trackW,
                    width: Math.max(3, ((b - a) / MAX) * trackW),
                    height: 14 * k,
                    borderRadius: 3 * k,
                    backgroundColor: s.hot ? ACCENT : INK,
                  }}
                />
              </div>
            </div>
          );
        })}
      </div>
      <div style={{ display: 'flex', flex: 1 }} />
      <div style={{ display: 'flex', justifyContent: 'space-between', paddingLeft: 104 * k }}>
        {['0', '2', '4', '6', '8', '10', '12', '14 min'].map((l) => (
          <span key={l} style={{ fontSize: 11 * k, color: MUTED }}>{l}</span>
        ))}
      </div>
    </div>
  );
}

function SiteMark({ size = 22 }) {
  // Three stacked strokes, like a tide line
  return (
    <div style={{ display: 'flex', flexDirection: 'column', justifyContent: 'center', gap: size * 0.14, width: size, height: size, borderRadius: size * 0.22, backgroundColor: INK, padding: size * 0.2 }}>
      <div style={{ display: 'flex', height: size * 0.1, width: '100%', backgroundColor: PAPER }} />
      <div style={{ display: 'flex', height: size * 0.1, width: '70%', backgroundColor: PAPER }} />
      <div style={{ display: 'flex', height: size * 0.1, width: '45%', backgroundColor: ACCENT }} />
    </div>
  );
}

function Title({ tw, text, size, width }) {
  return (
    <div style={{ ...tw('flex self-start morph-[title]'), width }}>
      <span style={{ fontSize: size, fontWeight: 700, color: INK, letterSpacing: -size * 0.032, lineHeight: 1.1 }}>{text}</span>
    </div>
  );
}

export default function BlogPostVideo({
  scenes,
  site = 'Tidewater Engineering',
  domain = 'tidewater.dev',
  link = 'tidewater.dev/blog/ninety-second-builds',
  category = 'Infrastructure',
  date = '2 December 2026',
  title = 'How we cut CI from 14 minutes to 90 seconds',
  excerpt = 'Caching was the easy part. The real win came from splitting one long pipeline into jobs that don’t wait for each other.',
  author = 'Hanna Lindqvist',
  role = 'Staff engineer, Build infrastructure',
  readingTime = '11 min read',
  config,
}) {
  setBrand(config?.colors || {});
  const initials = author
    .split(' ')
    .map((p) => p[0])
    .slice(0, 2)
    .join('');

  return scenes(
    [
      {
        // 1. Title card
        duration: 2400,
        render: ({ tw, progress, durationMs }) => {
          const ms = progress * durationMs;
          const bar = inOut(clamp((ms - 500) / 900));
          return (
            <div style={tw('flex flex-col w-full h-full px-[90px] py-[60px]')}>
              <div style={tw('flex items-center gap-3 ease-out enter-fade-in/0/500')}>
                <SiteMark />
                <span style={{ fontSize: 19, fontWeight: 700, color: INK, letterSpacing: -0.3 }}>{site}</span>
              </div>
              <div style={tw('flex flex-col flex-1 justify-center')}>
                <span style={{ ...tw('ease-out-cubic enter-fade-in-up/150/700'), fontSize: 132, fontWeight: 700, color: INK, letterSpacing: -6, lineHeight: 1 }}>
                  New blog post
                </span>
                <div style={{ display: 'flex', width: 1020 * bar, height: 3, backgroundColor: ACCENT, marginTop: 34 }} />
                <div style={tw('flex gap-8 mt-5 ease-out enter-fade-in/800/600')}>
                  {[category, date, readingTime].map((m) => (
                    <span key={m} style={{ fontSize: 20, color: MUTED }}>{m}</span>
                  ))}
                </div>
              </div>
            </div>
          );
        },
      },
      {
        // 2. Title, excerpt and the cover, which animates the story of the post
        duration: 4400,
        transition: 'push-up',
        transitionDuration: 700,
        render: ({ tw, progress, durationMs, count }) => {
          const ms = progress * durationMs;
          const t = clamp((ms - 900) / 1800);
          return (
            <div style={tw('flex w-full h-full items-center px-[80px] gap-[56px]')}>
              <div style={tw('flex flex-col flex-1')}>
                <div style={tw('flex items-center gap-3 ease-out enter-fade-in/600/500')}>
                  <div style={{ display: 'flex', width: 8, height: 8, backgroundColor: ACCENT }} />
                  <span style={{ fontSize: 16, fontWeight: 700, color: ACCENT, letterSpacing: 2.4 }}>{category.toUpperCase()}</span>
                </div>
                <div style={tw('flex mt-5')}>
                  <Title tw={tw} text={title} size={50} width={580} />
                </div>
                <span style={{ ...tw('ease-out enter-fade-in/1000/700'), fontSize: 21, color: MUTED, lineHeight: 1.45, marginTop: 24, maxWidth: 540 }}>
                  {excerpt}
                </span>
              </div>
              <div style={tw('flex morph-[cover]')}>
                <Cover tw={tw} t={t} count={count} w={460} h={400} live />
              </div>
            </div>
          );
        },
      },
      {
        // 3. Author and reading time; cover and title shrink into place
        duration: 3200,
        transitionDuration: 700,
        morphDuration: 900,
        render: ({ tw }) => (
          <div style={tw('flex w-full h-full items-center px-[80px] gap-[56px]')}>
            <div style={tw('flex morph-[cover]')}>
              <Cover tw={tw} t={1} count={null} w={322} h={280} />
            </div>
            <div style={tw('flex flex-col flex-1')}>
              <Title tw={tw} text={title} size={36} width={418} />
              <div style={{ ...tw('flex mt-8 ease-out enter-fade-in/900/500'), height: 1, backgroundColor: RULE }} />
              <div style={tw('flex items-center gap-4 mt-7 ease-out-cubic enter-fade-in/1000/500 enter-fade-in-up/1000/600')}>
                <div style={{ display: 'flex', width: 58, height: 58, borderRadius: 29, backgroundColor: INK, alignItems: 'center', justifyContent: 'center' }}>
                  <span style={{ fontSize: 20, fontWeight: 700, color: PAPER }}>{initials}</span>
                </div>
                <div style={tw('flex flex-col')}>
                  <span style={{ fontSize: 24, fontWeight: 700, color: INK }}>{author}</span>
                  <span style={{ fontSize: 18, color: MUTED, marginTop: 2 }}>{role}</span>
                </div>
              </div>
              <div style={tw('flex items-center gap-6 mt-7 ease-out enter-fade-in/1250/500')}>
                <div style={{ ...tw('flex items-center gap-3 px-4 py-2 rounded-full'), border: `1px solid ${RULE}` }}>
                  <div style={{ display: 'flex', width: 14, height: 14, borderRadius: 7, border: `2px solid ${ACCENT}`, alignItems: 'flex-start', justifyContent: 'center' }}>
                    <div style={{ display: 'flex', width: 2, height: 5, backgroundColor: ACCENT, marginTop: 1 }} />
                  </div>
                  <span style={{ fontSize: 18, fontWeight: 700, color: INK }}>{readingTime}</span>
                </div>
                <span style={{ fontSize: 18, color: MUTED }}>{date}</span>
              </div>
            </div>
          </div>
        ),
      },
      {
        // 4. Where to read it: a link card
        duration: 3000,
        transitionDuration: 700,
        morphDuration: 900,
        render: ({ tw, progress, durationMs }) => {
          const ms = progress * durationMs;
          const line = inOut(clamp((ms - 1000) / 700));
          return (
            <div style={tw('flex flex-col w-full h-full items-center justify-center')}>
              <div style={tw('flex items-baseline gap-4 ease-out-cubic enter-fade-in-up/500/600')}>
                <span style={{ fontSize: 62, fontWeight: 700, color: INK, letterSpacing: -2.4 }}>Read on</span>
                <div style={tw('flex flex-col')}>
                  <span style={{ fontSize: 62, fontWeight: 700, color: ACCENT, letterSpacing: -2.4 }}>{domain}</span>
                  <div style={{ display: 'flex', width: `${line * 100}%`, height: 4, backgroundColor: ACCENT, marginTop: 2 }} />
                </div>
              </div>
              <div style={{ ...tw('flex items-center gap-6 mt-10 p-4 pr-8 ease-out enter-fade-in/0/400'), borderRadius: 20, border: `1px solid ${RULE}`, backgroundColor: SURFACE }}>
                <div style={tw('flex morph-[cover]')}>
                  <Cover tw={tw} t={1} count={null} w={161} h={140} />
                </div>
                <div style={tw('flex flex-col')}>
                  <Title tw={tw} text={title} size={26} width={302} />
                  <span style={{ ...tw('ease-out enter-fade-in/800/500'), fontSize: 16, color: MUTED, marginTop: 12 }}>{link}</span>
                </div>
              </div>
            </div>
          );
        },
      },
    ],
    { loop: true, transition: 'fade', transitionDuration: 600, background: () => <div style={{ display: "flex", width: "100%", height: "100%", backgroundColor: PAPER }} /> }
  );
}
