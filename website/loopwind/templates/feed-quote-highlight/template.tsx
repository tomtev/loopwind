export const meta = {
  name: 'feed-quote-highlight',
  description: 'A square quote post that reads itself: the words of the quote light up one by one as if spoken, then a marker sweeps behind the key phrase. The author, role and company sit below. The words dim again at the end, so it loops.',
  type: 'video',
  size: { width: 1080, height: 1080 },
  video: { fps: 30, duration: 8 },
  props: {
    quote: 'string?',
    highlight: 'string?',
    author: 'string?',
    role: 'string?',
    company: 'string?',
  },
};

const clamp = (v) => Math.max(0, Math.min(1, v));
const out = (t) => 1 - Math.pow(1 - clamp(t), 3);
const inOut = (t) => {
  t = clamp(t);
  return t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2;
};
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

export default function FeedQuoteHighlight({
  tw,
  fit,
  frame,
  config,
  quote = 'We stopped writing status updates. The dashboard says it better, and nobody has missed a Monday meeting since.',
  highlight = 'nobody has missed a Monday meeting',
  author = 'Priya Natarajan',
  role = 'Head of Operations',
  company = 'Halden & Rowe',
}) {
  const c = config.colors;
  const hl = Math.abs(brightness(c.primary) - brightness(c.background)) > 0.25 ? c.primary : c.foreground;
  const hlFg = hl === c.primary ? c['primary-foreground'] : c.background;
  const ms = (frame / 30) * 1000;
  const dimColor = mix(c.background, c.foreground, 0.28);

  const words = quote.split(/\s+/).filter(Boolean);
  const hw = highlight.split(/\s+/).filter(Boolean);
  // Find the highlighted phrase as a run of words
  let hStart = -1;
  const norm = (w) => w.toLowerCase().replace(/[^\p{L}\p{N}]/gu, '');
  for (let i = 0; hw.length && i + hw.length <= words.length; i++) {
    if (hw.every((w, k) => norm(words[i + k]) === norm(w))) {
      hStart = i;
      break;
    }
  }
  const hEnd = hStart < 0 ? -1 : hStart + hw.length - 1;

  const READ0 = 500;
  const READ = 3300;
  const per = READ / Math.max(1, words.length);
  const SWEEP0 = READ0 + READ + 250;
  const SWEEP = 900;
  const DIM0 = 6900;
  const dimOut = inOut((ms - DIM0) / 800);

  const style = fit(quote, { width: 900, height: 560, lines: 7, max: 76, min: 34, className: 'font-semibold tracking-tight', lineHeight: 1.18 });
  const fs = style.fontSize || 60;
  const gap = fs * 0.27;

  return (
    <div style={tw('flex flex-col w-full h-full bg-background px-[90px] pt-[90px] pb-[80px]')}>
      <svg width="96" height="76" viewBox="0 0 96 76">
        <path d="M0 76 V44 C0 18 12 4 38 0 L40 12 C26 16 20 24 20 36 H38 V76 Z M56 76 V44 C56 18 68 4 94 0 L96 12 C82 16 76 24 76 36 H94 V76 Z" fill={hl} />
      </svg>
      <div style={{ ...tw('flex flex-1 items-center'), width: 900 }}>
        <div style={{ ...tw('flex flex-wrap'), width: 900, columnGap: gap, rowGap: 0 }}>
          {words.map((w, i) => {
            const lit = out((ms - READ0 - i * per) / 380) * (1 - dimOut);
            const inH = i >= hStart && i <= hEnd && hStart >= 0;
            let bar = 0;
            if (inH) {
              const span = hEnd - hStart + 1;
              const k = i - hStart;
              const sweep = clamp((ms - SWEEP0) / SWEEP) * span;
              bar = clamp(sweep - k);
              bar = bar * (1 - inOut((ms - DIM0 + 300) / 600));
            }
            const color = mix(dimColor, c.foreground, inH ? Math.max(lit, bar) : lit);
            return (
              <div key={i} style={{ ...tw('flex relative'), fontSize: fs, fontWeight: style.fontWeight || 600, letterSpacing: style.letterSpacing, lineHeight: 1.18 }}>
                {inH && (
                  <div
                    style={{
                      position: 'absolute',
                      display: 'flex',
                      left: i === hStart ? -fs * 0.12 : 0,
                      right: i < hEnd ? -gap - 1 : -fs * 0.12,
                      top: fs * 0.1,
                      height: fs * 1.0,
                      transform: `scaleX(${bar})`,
                      transformOrigin: '0% 50%',
                      backgroundColor: hl,
                      borderRadius: i === hStart ? `${fs * 0.1}px 0 0 ${fs * 0.1}px` : i === hEnd ? `0 ${fs * 0.1}px ${fs * 0.1}px 0` : 0,
                    }}
                  />
                )}
                <span style={{ color, position: 'relative' }}>{w}</span>
                {inH && bar > 0 && <span style={{ position: 'absolute', left: 0, top: 0, color: hlFg, clipPath: `inset(0 ${(1 - bar) * 100}% 0 0)` }}>{w}</span>}
              </div>
            );
          })}
        </div>
      </div>
      <div style={{ ...tw('flex w-full'), height: 2, backgroundColor: c.border }} />
      <div style={tw('flex items-center justify-between mt-10')}>
        <div style={tw('flex items-center gap-6')}>
          <div style={{ ...tw('flex w-24 h-24 rounded-full items-center justify-center bg-card border border-border') }}>
            <span style={tw('text-4xl font-bold text-foreground')}>{author.split(/\s+/).map((p) => p.charAt(0)).slice(0, 2).join('')}</span>
          </div>
          <div style={tw('flex flex-col')}>
            <span style={fit(author, { width: 520, max: 40, min: 24, className: 'font-bold text-foreground tracking-tight' })}>{author}</span>
            <span style={fit(role, { width: 520, max: 28, min: 18, className: 'text-muted-foreground' })}>{role}</span>
          </div>
        </div>
        <span style={fit(company, { width: 280, max: 30, min: 18, className: 'font-semibold text-foreground text-right' })}>{company}</span>
      </div>
    </div>
  );
}
