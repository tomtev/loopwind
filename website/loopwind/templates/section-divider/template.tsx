export const meta = {
  name: 'section-divider',
  description: 'Numbered chapter cards that push in one after another, with a pinned series label and a progress bar that fills as each section arrives',
  type: 'video',
  size: { width: 1200, height: 630 },
  // 3 x 2400 - 2 x 600 (push transitions overlap) = 6000ms
  video: { fps: 30, duration: 6 },
  props: {
    series: 'string?',
    sections: { type: 'list', label: 'Sections', optional: true, min: 1, max: 6, item: { title: 'string', description: 'string', color: { type: 'color', optional: true } } },
  },
};

// Sections without a color take one from loopwind.json (primary, accent, a primary/foreground mix)
const defaultSections = [
  { title: 'Introduction', description: 'Why we built it and who it is for' },
  { title: 'Features', description: 'A tour of the five things you will use daily' },
  { title: 'Pricing', description: 'Plans, limits and how billing works' },
];

function Section({ tw, index, total, section, series }) {
  const number = String(index + 1).padStart(2, '0');
  return (
    <div style={tw('flex flex-col w-full h-full px-20 py-16')}>
      {/* The series label morphs onto itself, so it stays put while the scenes push past */}
      <div style={tw('flex items-center justify-between')}>
        <span style={tw('text-2xl font-medium text-muted-foreground morph-[series]')}>{series}</span>
        <span style={tw('text-2xl font-medium text-muted-foreground font-mono')}>
          {number} / {String(total).padStart(2, '0')}
        </span>
      </div>

      <div style={tw('flex flex-1 items-center gap-14')}>
        <span
          style={{
            ...tw('text-[220px] font-bold tracking-tighter leading-none'),
            color: section.color,
          }}
        >
          {number}
        </span>
        <div style={tw('flex flex-col')}>
          <div style={{ ...tw('flex ease-out enter-fade-in/300/400 enter-slide-left/300/500'), width: 64, height: 4, backgroundColor: section.color }} />
          <span style={tw('text-7xl font-bold text-foreground tracking-tight mt-6 ease-out enter-fade-in/380/500 enter-slide-left/380/500')}>
            {section.title}
          </span>
          <span style={tw('text-3xl text-muted-foreground mt-4 ease-out enter-fade-in/520/500 enter-slide-left/520/500')}>
            {section.description}
          </span>
        </div>
      </div>

    </div>
  );
}

const SCENE_MS = 2400;
const TRANSITION_MS = 600;
const FILL_MS = 700;

const ease = (t) => (t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2);
const hex = (c) => [1, 3, 5].map((i) => parseInt(c.slice(i, i + 2), 16));
function mix(a, b, t) {
  const [x, y] = [hex(a), hex(b)];
  return '#' + x.map((v, i) => Math.round(v + (y[i] - v) * t).toString(16).padStart(2, '0')).join('');
}

/** Progress fill for the whole video: grows to the next section as each scene pushes in */
function progressAt(ms, sections) {
  const n = sections.length;
  const step = SCENE_MS - TRANSITION_MS;
  const loopStart = n * step; // the last scene pushes back into the first here
  let from = 0;
  let to = 0;
  let t = 1;
  for (let i = 1; i < n; i++) {
    if (ms >= i * step) {
      from = i - 1;
      to = i;
      t = Math.min(1, (ms - i * step) / FILL_MS);
    }
  }
  if (ms >= loopStart) {
    from = n - 1;
    to = 0;
    t = Math.min(1, (ms - loopStart) / TRANSITION_MS);
  }
  const e = ease(t);
  return {
    width: ((from + 1 + (to - from) * e) / n) * 100,
    color: mix(sections[from].color, sections[to].color, e),
  };
}

const brightness = (c) => {
  const [r, g, b] = hex(c);
  return (0.299 * r + 0.587 * g + 0.114 * b) / 255;
};

function brandPalette(c) {
  const accentOk = c.accent && Math.abs(brightness(c.accent) - brightness(c.background)) > 0.25;
  return [c.primary, accentOk ? c.accent : mix(c.primary, c.foreground, 0.6), mix(c.primary, c.foreground, 0.4)];
}

export default function SectionDivider({ scenes, frame = 0, series = 'Product Tour', sections: sectionsProp = defaultSections, config }) {
  const palette = brandPalette(config?.colors || {});
  const sections = sectionsProp.map((s, i) => ({ ...s, color: s.color || palette[i % palette.length] }));
  const progress = progressAt((frame / 30) * 1000, sections);
  return scenes(
    sections.map((section, index) => ({
      duration: SCENE_MS,
      render: ({ tw }) => (
        <Section tw={tw} index={index} total={sections.length} section={section} series={series} />
      ),
    })),
    {
      // The progress bar lives in the shared background, so it stays still while the
      // scenes push past, and fills up as each new section comes in
      background: ({ tw }) => (
        <div style={tw('flex w-full h-full bg-background')}>
          <div style={tw('flex absolute left-20 right-20 bottom-16 h-2 rounded-full bg-card')}>
            <div style={{ ...tw('flex h-2 rounded-full'), width: `${progress.width}%`, backgroundColor: progress.color }} />
          </div>
        </div>
      ),
      loop: true,
      transition: 'push-left',
      transitionDuration: TRANSITION_MS,
    }
  );
}
