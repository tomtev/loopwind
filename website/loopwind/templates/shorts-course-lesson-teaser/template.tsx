export const meta = {
  name: 'shorts-course-lesson-teaser',
  description: 'A 9:16 course teaser for Shorts and Reels in three beats: a huge lesson number over the course progress bar, a lesson player where the slide builds a chart while the playhead walks through the chapters, then what you will learn checks off above a start button. The lesson number flies from the title card into the player header.',
  type: 'video',
  size: { width: 1080, height: 1920 },
  // 3300 + 4400 + 3300 - 2 x 500 = 10000ms
  video: { fps: 30, duration: 10 },
  props: {
    course: 'string?',
    instructor: 'string?',
    lesson: 'number?',
    lessons: 'number?',
    title: 'string?',
    slideTitle: 'string?',
    chapters: { type: 'list', label: 'Chapters', optional: true, min: 2, max: 4, item: { time: 'string', title: 'string' } },
    outcomes: 'string[]?',
    cta: 'string?',
    length: 'string?',
  },
};

const X = 72;
const W = 936;

function rgb(c) {
  const h = String(c || '').replace('#', '');
  const f = h.length === 3 ? h.split('').map((x) => x + x).join('') : h.slice(0, 6);
  return [0, 2, 4].map((i) => parseInt(f.slice(i, i + 2), 16) || 0);
}
const brightness = (c) => {
  const [r, g, b] = rgb(c);
  return (0.299 * r + 0.587 * g + 0.114 * b) / 255;
};
const clamp = (x) => Math.max(0, Math.min(1, x));
const easeOut = (t) => 1 - Math.pow(1 - clamp(t), 3);
const inOut = (t) => {
  t = clamp(t);
  return t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2;
};
const back = (t) => {
  t = clamp(t);
  return 1 + 2.2 * Math.pow(t - 1, 3) + 1.2 * Math.pow(t - 1, 2);
};

export default function ShortsCourseLessonTeaser({
  tw,
  fit,
  config,
  scenes,
  course = 'Product Analytics, Properly',
  instructor = 'with Lena Hart',
  lesson = 4,
  lessons = 12,
  title = 'Funnels that tell you why people leave',
  slideTitle = 'Where trials drop off',
  chapters = [
    { time: '0:00', title: 'Pick one starting event' },
    { time: '3:40', title: 'Steps, not pages' },
    { time: '8:15', title: 'Reading the drop-off' },
    { time: '13:30', title: 'Fixing the worst step' },
  ],
  outcomes = ['Build a funnel in five minutes', 'Spot the step that loses most people', 'Test one fix and measure it'],
  cta = 'Start lesson',
  length = '18 min',
}) {
  const c = config.colors;
  const hl = Math.abs(brightness(c.primary) - brightness(c.card)) > 0.22 ? 'primary' : 'foreground';
  const hlFg = hl === 'primary' ? 'primary-foreground' : 'background';
  const hlBg = Math.abs(brightness(c.primary) - brightness(c.background)) > 0.22 ? 'primary' : 'foreground';
  const hlBgFg = hlBg === 'primary' ? 'primary-foreground' : 'background';
  const num = String(lesson).padStart(2, '0');
  const ch = chapters.slice(0, 4);
  const outs = outcomes.slice(0, 3);
  const bars = [100, 72, 58, 31, 24];

  const Course = ({ tw }) => (
    <div style={tw('flex items-center gap-4')}>
      <div style={tw(`flex items-center justify-center w-[60px] h-[60px] rounded-[16px] bg-${hlBg}`)}>
        <svg width="32" height="32" viewBox="0 0 24 24">
          <path d="M3 8l9-4 9 4-9 4-9-4zM7 10v5c3 2 7 2 10 0v-5" stroke={c[hlBgFg]} strokeWidth="2" fill="none" strokeLinejoin="round" />
        </svg>
      </div>
      <div style={tw('flex flex-col')}>
        <span style={fit(course, { width: 780, max: 34, min: 20, className: 'font-bold text-foreground' })}>{course}</span>
        <span style={fit(instructor, { width: 780, max: 26, min: 18, className: 'text-muted-foreground' })}>{instructor}</span>
      </div>
    </div>
  );

  return scenes(
    [
      {
        duration: 3300,
        render: ({ tw, frame }) => (
          <div style={{ ...tw('flex flex-col w-full h-full'), padding: `210px ${X}px 0` }}>
            <div style={tw('flex flex-col enter-fade-in/0/400')}>
              <Course tw={tw} />
            </div>
            <div style={tw('flex flex-col flex-1 justify-center pb-[300px]')}>
              <span style={tw('text-[40px] text-muted-foreground enter-fade-in-up/100/600')}>{`Lesson ${lesson} of ${lessons}`}</span>
              <div style={tw('flex self-start')}>
                <span style={tw(`text-[420px] font-bold tracking-tighter leading-none text-${hlBg} morph-[num]`)}>{num}</span>
              </div>
              <div style={{ ...tw('flex mt-6 enter-fade-in-up/350/700'), width: W, height: 280 }}>
                <span style={fit(title, { width: W, height: 280, lines: 3, max: 92, min: 44, className: 'font-bold tracking-tight leading-tight text-foreground' })}>{title}</span>
              </div>
            <div style={tw('flex gap-3 mt-16')}>
              {Array.from({ length: lessons }, (_, k) => {
                const fill = k < lesson - 1 ? 1 : k === lesson - 1 ? inOut((frame - 30) / 40) : 0;
                return (
                  <div key={k} style={{ ...tw('flex flex-1 h-[14px] rounded-full bg-muted overflow-hidden'), opacity: easeOut((frame - k * 1.5) / 10) }}>
                    <div style={{ ...tw(`flex h-full bg-${k === lesson - 1 ? hlBg : 'muted-foreground'}`), width: `${fill * 100}%` }} />
                  </div>
                );
              })}
            </div>
            </div>
          </div>
        ),
      },
      {
        duration: 4400,
        render: ({ tw, frame }) => {
          // The playhead walks through the chapters
          const p = inOut((frame - 15) / 105);
          const active = Math.min(ch.length - 1, Math.floor(p * ch.length * 0.999));
          return (
            <div style={{ ...tw('flex flex-col w-full h-full'), padding: `210px ${X}px 0` }}>
              <div style={tw('flex items-center gap-6')}>
                <div style={tw('flex')}>
                  <span style={tw(`text-[96px] font-bold tracking-tighter leading-none text-${hlBg} morph-[num]`)}>{num}</span>
                </div>
                <div style={{ ...tw('flex flex-1 enter-fade-in/400/500'), height: 110 }}>
                  <span style={fit(title, { width: 760, height: 110, lines: 2, max: 44, min: 24, className: 'font-bold leading-tight text-foreground' })}>{title}</span>
                </div>
              </div>
              {/* Player */}
              <div style={tw('flex flex-col mt-10 rounded-[36px] bg-card overflow-hidden enter-fade-in-up/250/700')}>
                <div style={tw('flex flex-col p-10 h-[700px]')}>
                  <span style={fit(slideTitle, { width: W - 80, max: 48, min: 26, className: 'font-bold text-card-foreground' })}>{slideTitle}</span>
                  <div style={tw('flex items-end gap-5 flex-1 mt-8')}>
                    {bars.map((v, k) => {
                      const g = back((frame - 30 - k * 6) / 16);
                      return (
                        <div key={k} style={tw('flex flex-col flex-1 items-center gap-3')}>
                          <span style={{ ...tw('text-[26px] font-bold text-card-foreground'), opacity: clamp((frame - 40 - k * 6) / 8) }}>{`${v}%`}</span>
                          <div style={{ ...tw(`flex w-full rounded-[14px] ${k === 3 ? `bg-${hl}` : 'bg-secondary'}`), height: Math.max(0, 4 * v * g) }} />
                        </div>
                      );
                    })}
                  </div>
                </div>
                <div style={tw('flex items-center gap-6 px-10 pb-8')}>
                  <svg width="36" height="36" viewBox="0 0 24 24">
                    <path d="M7 5l12 7-12 7z" fill={c['card-foreground']} />
                  </svg>
                  <div style={tw('flex flex-1 h-[10px] rounded-full bg-secondary relative')}>
                    <div style={{ ...tw(`flex h-full rounded-full bg-${hl}`), width: `${p * 100}%` }} />
                    {ch.map((_, k) => (k ? <div key={k} style={{ ...tw('flex absolute w-[4px] h-[10px] bg-card'), left: `${(k / ch.length) * 100}%` }} /> : null))}
                  </div>
                  <span style={tw('text-[26px] text-muted-foreground')}>{length}</span>
                </div>
              </div>
              {/* Chapters */}
              <div style={tw('flex flex-col mt-8 gap-2')}>
                {ch.map((x, k) => (
                  <div key={k} style={{ ...tw(`flex items-center gap-6 px-8 h-[104px] rounded-[24px] ${k === active ? 'bg-card' : ''}`), opacity: easeOut((frame - 20 - k * 5) / 12) * (k === active ? 1 : 0.55) }}>
                    <div style={tw(`flex w-[8px] h-[44px] rounded-full ${k === active ? `bg-${hl}` : 'bg-muted'}`)} />
                    <span style={tw('text-[28px] text-muted-foreground w-[100px]')}>{x.time}</span>
                    <span style={fit(x.title, { width: 640, max: 36, min: 20, className: 'font-bold text-foreground' })}>{x.title}</span>
                  </div>
                ))}
              </div>
            </div>
          );
        },
      },
      {
        duration: 3300,
        transition: 'push-up',
        render: ({ tw, frame }) => (
          <div style={{ ...tw('flex flex-col w-full h-full'), padding: `210px ${X}px 0` }}>
            <Course tw={tw} />
            <div style={tw('flex flex-col flex-1 justify-center pb-[300px]')}>
            <span style={tw('text-[64px] font-bold tracking-tight text-foreground enter-fade-in-up/100/600')}>You'll learn to</span>
            <div style={tw('flex flex-col gap-6 mt-10')}>
              {outs.map((o, k) => {
                const t0 = 12 + k * 9;
                const tick = back((frame - t0 - 6) / 10);
                return (
                  <div key={k} style={{ ...tw('flex items-center gap-8 px-10 h-[170px] rounded-[32px] bg-card'), opacity: easeOut((frame - t0) / 12), transform: `translateX(${(1 - easeOut((frame - t0) / 14)) * 60}px)` }}>
                    <div style={{ ...tw(`flex items-center justify-center w-[64px] h-[64px] rounded-[18px] bg-${hl}`), transform: `scale(${tick})` }}>
                      <svg width="36" height="36" viewBox="0 0 24 24">
                        <path d="M5 12.5l4.5 4.5L19 7.5" stroke={c[hlFg]} strokeWidth="3" fill="none" strokeLinecap="round" strokeLinejoin="round" />
                      </svg>
                    </div>
                    <span style={fit(o, { width: 700, height: 110, lines: 2, max: 42, min: 22, className: 'font-bold leading-tight text-card-foreground' })}>{o}</span>
                  </div>
                );
              })}
            </div>
            <div style={tw(`flex items-center justify-between mt-16 h-[130px] px-12 rounded-[32px] bg-${hlBg} enter-fade-in-up/700/600`)}>
              <span style={fit(`${cta} ${lesson}`, { width: 560, max: 46, min: 24, className: `font-bold text-${hlBgFg}` })}>{`${cta} ${lesson}`}</span>
              <div style={tw('flex items-center gap-4')}>
                <span style={tw(`text-[32px] text-${hlBgFg}`)}>{length}</span>
                <svg width="40" height="40" viewBox="0 0 24 24">
                  <path d="M5 12 H18 M13 6 L19 12 L13 18" stroke={c[hlBgFg]} strokeWidth="2.6" fill="none" strokeLinecap="round" strokeLinejoin="round" />
                </svg>
              </div>
            </div>
            </div>
          </div>
        ),
      },
    ],
    { transition: 'fade', transitionDuration: 500, background: 'bg-background', loop: true }
  );
}
