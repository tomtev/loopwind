export const meta = {
  name: 'og-blog-title-typed',
  description: 'An animated link preview for a blog post: the title types itself out letter by letter behind a blinking caret, holds, then backspaces away, so the preview loops. The blog name, category, author, date and reading time stay put around it, and a thin bar along the bottom fills with the typing.',
  type: 'video',
  size: { width: 1200, height: 630 },
  video: { fps: 30, duration: 8 },
  props: {
    blog: 'string?',
    category: 'string?',
    title: 'string?',
    author: 'string?',
    date: 'string?',
    readTime: 'string?',
  },
};

const clamp = (v) => Math.max(0, Math.min(1, v));
function brightness(c) {
  const h = String(c || '').replace('#', '');
  if (!/^[0-9a-f]{6}/i.test(h)) return 1;
  const [r, g, b] = [0, 2, 4].map((i) => parseInt(h.slice(i, i + 2), 16) / 255);
  return 0.299 * r + 0.587 * g + 0.114 * b;
}

export default function OgBlogTitleTyped({
  tw,
  fit,
  frame,
  config,
  blog = 'The Fieldwork Blog',
  category = 'Engineering',
  title = 'How we cut our build times from 14 minutes to 90 seconds',
  author = 'Elin Strand',
  date = 'Dec 3, 2026',
  readTime = '8 min read',
}) {
  const c = config.colors;
  const hl = Math.abs(brightness(c.primary) - brightness(c.background)) > 0.25 ? c.primary : c.foreground;
  const ms = (frame / 30) * 1000;
  const chars = Array.from(title);
  const N = chars.length;

  const T0 = 250;
  const TYPE = Math.min(3200, N * 62);
  const HOLD_END = 6650;
  const ERASE = 1000;
  let shown;
  if (ms < T0) shown = 0;
  else if (ms < T0 + TYPE) shown = Math.floor(((ms - T0) / TYPE) * N) + 1;
  else if (ms < HOLD_END) shown = N;
  else shown = Math.max(0, N - Math.floor(((ms - HOLD_END) / ERASE) * N));
  shown = Math.min(N, shown);
  const typing = (ms >= T0 && ms < T0 + TYPE) || (ms >= HOLD_END && ms < HOLD_END + ERASE);
  const blink = typing || Math.floor(ms / 480) % 2 === 0;

  const style = fit(title, { width: 1040, height: 300, lines: 3, max: 82, min: 40, className: 'font-bold tracking-tight', lineHeight: 1.08 });
  const fs = style.fontSize || 64;

  // Words of character spans, so the layout never shifts while typing
  const words = [];
  let k = 0;
  title.split(' ').forEach((w, wi) => {
    const arr = Array.from(w).map((ch) => ({ ch, i: k++ }));
    words.push({ arr, space: k++ });
  });
  const caretAfter = shown - 1; // index of the last visible char (-1: none)

  const Caret = () => <div style={{ display: 'flex', position: 'absolute', right: -fs * 0.07, top: fs * 0.12, width: Math.max(4, fs * 0.07), height: fs * 0.92, backgroundColor: hl, opacity: blink ? 1 : 0 }} />;

  return (
    <div style={tw('flex flex-col w-full h-full bg-background px-20 pt-16 pb-14 relative')}>
      <div style={tw('flex items-center justify-between')}>
        <div style={tw('flex items-center gap-4')}>
          <div style={{ ...tw('flex w-10 h-10 rounded-xl items-center justify-center'), backgroundColor: c.foreground }}>
            <div style={{ display: 'flex', width: 14, height: 14, borderRadius: 7, backgroundColor: c.background }} />
          </div>
          <span style={fit(blog, { width: 560, max: 28, min: 18, className: 'font-bold text-foreground tracking-tight' })}>{blog}</span>
        </div>
        <span style={fit(category, { width: 300, max: 24, min: 16, className: 'text-muted-foreground text-right' })}>{category}</span>
      </div>

      <div style={{ ...tw('flex flex-1 items-center'), width: 1040 }}>
        <div style={{ ...tw('flex flex-wrap relative'), width: 1040, fontSize: fs, fontWeight: 700, letterSpacing: style.letterSpacing, lineHeight: 1.08, color: c.foreground }}>
          {shown === 0 && <div style={{ display: 'flex', position: 'absolute', left: 0, top: fs * 0.12, width: Math.max(4, fs * 0.07), height: fs * 0.92, backgroundColor: hl, opacity: blink ? 1 : 0 }} />}
          {words.map((w, wi) => (
            <div key={wi} style={tw('flex')}>
              {w.arr.map(({ ch, i }) => (
                <div key={i} style={{ display: 'flex', position: 'relative' }}>
                  <span style={{ opacity: i < shown ? 1 : 0 }}>{ch}</span>
                  {i === caretAfter && <Caret />}
                </div>
              ))}
              <div style={{ display: 'flex', position: 'relative', width: fs * 0.26 }}>{w.space === caretAfter && <Caret />}</div>
            </div>
          ))}
        </div>
      </div>

      <div style={tw('flex items-center justify-between')}>
        <div style={tw('flex items-center gap-4')}>
          <div style={tw('flex w-12 h-12 rounded-full bg-muted items-center justify-center')}>
            <span style={tw('text-xl font-bold text-foreground')}>{author.split(/\s+/).map((p) => p.charAt(0)).slice(0, 2).join('')}</span>
          </div>
          <span style={fit(author, { width: 360, max: 26, min: 16, className: 'font-semibold text-foreground' })}>{author}</span>
        </div>
        <span style={fit(`${date} · ${readTime}`, { width: 460, max: 24, min: 16, className: 'text-muted-foreground text-right' })}>{`${date} · ${readTime}`}</span>
      </div>

      <div style={{ ...tw('flex absolute left-0 bottom-0'), width: 1200 * clamp(shown / N), height: 6, backgroundColor: hl }} />
    </div>
  );
}
