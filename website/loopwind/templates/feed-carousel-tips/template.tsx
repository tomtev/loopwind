export const meta = {
  name: 'feed-carousel-tips',
  description: 'A 4:5 carousel post that swipes itself: a cover slide with the headline, one slide per numbered tip with an example card, and a closing slide asking people to save and follow. Page dots track the current slide, and the last slide rewinds to the cover so it loops.',
  type: 'video',
  size: { width: 1080, height: 1350 },
  video: { fps: 30, duration: 9.6 },
  props: {
    handle: 'string?',
    author: 'string?',
    title: 'string?',
    subtitle: 'string?',
    tips: '{title: string, body: string, example: string}[]?',
    closing: 'string?',
    cta: 'string?',
  },
};

const W = 1080;
const H = 1350;
const SLIDE = 1600;
const MOVE = 520;
const REWIND = 760;

const clamp = (v) => Math.max(0, Math.min(1, v));
const out = (t) => 1 - Math.pow(1 - clamp(t), 3);
const inOut = (t) => {
  t = clamp(t);
  return t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2;
};
function brightness(c) {
  const h = String(c || '').replace('#', '');
  if (!/^[0-9a-f]{6}/i.test(h)) return 1;
  const [r, g, b] = [0, 2, 4].map((i) => parseInt(h.slice(i, i + 2), 16) / 255);
  return 0.299 * r + 0.587 * g + 0.114 * b;
}

const defaultTips = [
  { title: 'Lead with what changed for them', body: 'Start every note with the outcome, not the ticket number.', example: 'Exports now finish in seconds, even for 50k rows.' },
  { title: 'One idea per line', body: 'If a line needs a comma and an “and”, split it in two.', example: 'Search remembers your last filter.' },
  { title: 'Show it, then say it', body: 'A 4-second clip beats a paragraph. Put it above the text.', example: 'Drag cards between boards (see clip).' },
  { title: 'Close with what is next', body: 'One line on what ships next keeps people coming back.', example: 'Next week: shared views for teams.' },
];

export default function FeedCarouselTips({
  tw,
  fit,
  frame,
  config,
  handle = '@mara.builds',
  author = 'Mara Lindqvist',
  title = '4 rules for release notes people actually read',
  subtitle = 'From 40 changelogs we rewrote this year',
  tips = defaultTips,
  closing = 'Save this for your next release',
  cta = 'Follow for one writing tip a week',
}) {
  const c = config.colors;
  const hl = Math.abs(brightness(c.primary) - brightness(c.background)) > 0.25 ? 'primary' : 'foreground';
  const hlFg = hl === 'primary' ? 'primary-foreground' : 'background';
  const list = tips.slice(0, 6);
  const n = list.length + 2;
  const total = n * SLIDE;
  const ms = ((frame / 30) * 1000) % total;
  const idx = Math.min(n - 1, Math.floor(ms / SLIDE));
  const local = ms - idx * SLIDE;

  // Strip position in slides: swipe one at a time, rewind from the last to the first
  let pos = idx;
  if (idx < n - 1) pos = idx + inOut((local - (SLIDE - MOVE)) / MOVE);
  else pos = (n - 1) * (1 - inOut((local - (SLIDE - REWIND)) / REWIND));

  // Local time of slide i since it became the visible one (for its entrance)
  const since = (i) => {
    if (i === 0) return 99999;
    const arrive = i * SLIDE;
    return ms - arrive + MOVE;
  };
  const rise = (i, d, dist = 36) => {
    const t = out((since(i) - d) / 560);
    return { opacity: t, transform: `translateY(${(1 - t) * dist}px)` };
  };

  const Header = ({ i }) => (
    <div style={tw('flex items-center justify-between w-full')}>
      <div style={tw('flex items-center gap-4')}>
        <div style={tw(`flex w-14 h-14 rounded-full bg-${hl} items-center justify-center`)}>
          <span style={tw(`text-2xl font-bold text-${hlFg}`)}>{author.trim().charAt(0)}</span>
        </div>
        <div style={tw('flex flex-col')}>
          <span style={fit(author, { width: 420, max: 26, min: 18, className: 'font-semibold text-foreground' })}>{author}</span>
          <span style={tw('text-xl text-muted-foreground')}>{handle}</span>
        </div>
      </div>
      <span style={tw('text-2xl text-muted-foreground')}>{`${i + 1}/${n}`}</span>
    </div>
  );

  const Cover = () => (
    <div style={tw('flex flex-col w-full h-full px-20 pt-20 pb-36')}>
      <Header i={0} />
      <div style={tw('flex flex-col flex-1 justify-center')}>
        <div style={{ ...tw(`flex w-24 h-3 rounded-full bg-${hl}`), ...rise(0, 0, 0), width: 96 * out((since(0) - 0) / 700) + 1 }} />
        <div style={{ ...tw('flex mt-10'), width: 900, height: 520, ...rise(0, 120) }}>
          <span style={fit(title, { lines: 4, max: 112, min: 56, className: 'font-bold tracking-tight leading-none text-foreground text-balance', lineHeight: 1.04 })}>{title}</span>
        </div>
        <div style={{ ...tw('flex mt-8'), width: 860, ...rise(0, 260) }}>
          <span style={fit(subtitle, { lines: 2, max: 38, min: 24, className: 'text-muted-foreground' })}>{subtitle}</span>
        </div>
      </div>
      <div style={{ ...tw('flex items-center gap-4'), ...rise(0, 420, 0) }}>
        <span style={tw('text-3xl font-semibold text-foreground')}>Swipe</span>
        <svg width="64" height="28" viewBox="0 0 64 28" style={{ transform: `translateX(${Math.sin((ms / 1000) * Math.PI * 2) * 8}px)` }}>
          <path d="M2 14 H58 M46 3 L59 14 L46 25" stroke={c[hl]} strokeWidth="4" fill="none" strokeLinecap="round" strokeLinejoin="round" />
        </svg>
      </div>
    </div>
  );

  const Tip = ({ tip, i }) => {
    const s = i + 1;
    return (
      <div style={tw('flex flex-col w-full h-full px-20 pt-20 pb-36')}>
        <Header i={s} />
        <div style={tw('flex flex-col flex-1 justify-center')}>
          <span style={{ ...tw(`text-[200px] font-bold tracking-tighter leading-none text-${hl}`), ...rise(s, 0) }}>{String(i + 1).padStart(2, '0')}</span>
          <div style={{ ...tw('flex mt-8'), width: 920, ...rise(s, 90) }}>
            <span style={fit(tip.title, { width: 920, height: 250, lines: 3, max: 84, min: 44, className: 'font-bold tracking-tight text-foreground text-balance', lineHeight: 1.05 })}>{tip.title}</span>
          </div>
          <div style={{ ...tw('flex mt-6'), width: 900, ...rise(s, 180) }}>
            <span style={fit(tip.body, { lines: 3, max: 36, min: 24, className: 'text-muted-foreground', lineHeight: 1.35 })}>{tip.body}</span>
          </div>
          <div style={{ ...tw('flex items-center gap-6 mt-14 px-9 py-8 rounded-3xl bg-card border border-border'), width: 920, boxShadow: '0 18px 40px rgba(0,0,0,0.18)', ...rise(s, 300, 50) }}>
            <div style={tw(`flex w-14 h-14 rounded-full bg-${hl} items-center justify-center`)}>
              <svg width="30" height="30" viewBox="0 0 24 24">
                <path d="M5 12.5 L10 17 L19 7" stroke={c[hlFg]} strokeWidth="3" fill="none" strokeLinecap="round" strokeLinejoin="round" />
              </svg>
            </div>
            <div style={{ ...tw('flex flex-col'), width: 760 }}>
              <span style={tw('text-xl text-muted-foreground')}>For example</span>
              <span style={fit(tip.example, { width: 760, lines: 2, max: 34, min: 20, className: 'font-semibold text-card-foreground' })}>{tip.example}</span>
            </div>
          </div>
        </div>
      </div>
    );
  };

  const End = () => {
    const s = n - 1;
    const book = out((since(s) - 200) / 500);
    return (
      <div style={tw('flex flex-col w-full h-full px-20 pt-20 pb-36')}>
        <Header i={s} />
        <div style={tw('flex flex-col flex-1 justify-center items-center')}>
          <div style={{ ...tw(`flex w-44 h-44 rounded-[48px] bg-${hl} items-center justify-center`), opacity: book, transform: `scale(${0.6 + 0.4 * book})` }}>
            <svg width="84" height="84" viewBox="0 0 24 24">
              <path d="M6 3.5 H18 V21 L12 16.5 L6 21 Z" fill={c[hlFg]} />
            </svg>
          </div>
          <div style={{ ...tw('flex justify-center mt-14'), width: 900, height: 260, ...rise(s, 300) }}>
            <span style={fit(closing, { lines: 3, max: 92, min: 48, className: 'font-bold tracking-tight text-foreground text-center text-balance', lineHeight: 1.05 })}>{closing}</span>
          </div>
          <div style={{ ...tw('flex justify-center mt-6'), width: 860, ...rise(s, 420) }}>
            <span style={fit(cta, { lines: 2, max: 38, min: 24, className: 'text-muted-foreground text-center' })}>{cta}</span>
          </div>
        </div>
      </div>
    );
  };

  const slides = [<Cover key="c" />, ...list.map((t, i) => <Tip key={i} tip={t} i={i} />), <End key="e" />];

  return (
    <div style={tw('flex w-full h-full bg-background relative overflow-hidden')}>
      <div style={{ ...tw('flex absolute top-0'), left: -pos * W, width: W * n, height: H }}>
        {slides.map((s, i) => (
          <div key={i} style={{ ...tw('flex'), width: W, height: H }}>
            {s}
          </div>
        ))}
      </div>
      {/* Page dots */}
      <div style={{ ...tw('flex absolute items-center justify-center gap-3'), left: 0, right: 0, bottom: 64 }}>
        {slides.map((_, i) => {
          const a = clamp(1 - Math.abs(pos - i));
          return <div key={i} style={{ ...tw('flex h-3 rounded-full'), width: 12 + 28 * a, backgroundColor: a > 0.5 ? c[hl] : c.border }} />;
        })}
      </div>
    </div>
  );
}
