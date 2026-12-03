export const meta = {
  name: 'shorts-interview-qa-cards',
  description: 'A 9:16 interview cut for Shorts and Reels built from hard cuts: each question slams in on an inverted full-screen card, then cuts to the guest\'s answer, which appears word by word under their name with the key phrase highlighted and a small live audio meter. Three questions, a question counter and a punch-in on every cut. Questions and answers are a list prop; wrap words in asterisks to highlight them.',
  type: 'video',
  size: { width: 1080, height: 1920 },
  // 3 x (1200 + 2133) ≈ 10000ms, hard cuts
  video: { fps: 30, duration: 10 },
  props: {
    show: 'string?',
    guest: 'string?',
    role: 'string?',
    qa: { type: 'list', label: 'Questions', optional: true, min: 1, max: 3, item: { q: 'text', a: 'text' } },
    questionLabel: 'string?',
  },
};

const X = 80;
const W = 920;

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

export default function ShortsInterviewQaCards({
  tw,
  fit,
  config,
  scenes,
  show = 'Off the Roadmap',
  guest = 'Amara Osei',
  role = 'Founder, Tallyhouse',
  qa = [
    { q: 'What almost killed the company?', a: 'We built for *everyone*. Nobody felt it was for them.' },
    { q: 'Best hire you ever made?', a: 'Our first support lead. She *rewrote the roadmap* in a month.' },
    { q: 'Advice for year one?', a: 'Charge from *day one*. Free users tell you nothing.' },
  ],
  questionLabel = 'Question',
}) {
  const c = config.colors;
  // Question cards are inverted: the text colour becomes the background
  const qBg = c.foreground;
  const qFg = c.background;
  const hl = Math.abs(brightness(c.primary) - brightness(c.background)) > 0.22 ? c.primary : c.foreground;
  const list = qa.slice(0, 3);
  const n = list.length;
  const initials = String(guest).split(' ').map((p) => p[0]).slice(0, 2).join('').toUpperCase();
  const Q_MS = 1200;
  const A_MS = Math.round(10000 / n - Q_MS);

  const punch = (frame) => 1 + 0.05 * (1 - easeOut(frame / 8));

  const Counter = ({ tw, k, color }) => (
    <div style={{ ...tw('flex items-center justify-between absolute'), left: X, top: 200, width: W }}>
      <span style={{ ...fit(show, { width: 600, max: 34, min: 20, className: 'font-bold' }), color }}>{show}</span>
      <span style={{ fontSize: 34, fontWeight: 700, color }}>{`${k + 1}/${n}`}</span>
    </div>
  );

  const list2 = [];
  list.forEach((item, k) => {
    list2.push({
      duration: Q_MS,
      transition: 'none',
      transitionDuration: 0,
      render: ({ tw, frame }) => (
        <div style={{ ...tw('flex w-full h-full relative'), backgroundColor: qBg }}>
          <div style={{ ...tw('flex w-full h-full relative'), transform: `scale(${punch(frame)})` }}>
            <Counter tw={tw} k={k} color={qFg} />
            <div style={{ ...tw('flex flex-col absolute justify-center'), left: X, top: 360, width: W, height: 1100 }}>
              <span style={{ fontSize: 40, color: qFg, opacity: 0.6 }}>{`${questionLabel} ${k + 1}`}</span>
              <div style={{ ...tw('flex mt-6'), width: W }}>
                <span style={{ ...fit(item.q, { width: W, height: 700, lines: 4, max: 150, min: 60, className: 'font-bold tracking-tighter leading-none text-balance' }), color: qFg }}>{item.q}</span>
              </div>
            </div>
          </div>
        </div>
      ),
    });
    list2.push({
      duration: A_MS,
      transition: 'none',
      transitionDuration: 0,
      render: ({ tw, frame }) => {
        const words = String(item.a).split(/\s+/).filter(Boolean);
        const shown = clamp((frame - 4) / (words.length * 3.4)) * words.length;
        const clean = item.a.replace(/\*/g, '');
        const st = fit(clean, { width: W, height: 760, lines: 5, max: 110, min: 48, className: 'font-bold tracking-tight leading-tight' });
        let hot = false;
        return (
          <div style={tw('flex w-full h-full relative bg-background')}>
            <div style={{ ...tw('flex w-full h-full relative'), transform: `scale(${punch(frame)})` }}>
              <Counter tw={tw} k={k} color={c['muted-foreground']} />
              {/* Guest */}
              <div style={{ ...tw('flex items-center gap-6 absolute'), left: X, top: 330, width: W }}>
                <div style={tw('flex items-center justify-center w-[120px] h-[120px] rounded-[32px] bg-card')}>
                  <span style={tw('text-[48px] font-bold text-card-foreground')}>{initials}</span>
                </div>
                <div style={tw('flex flex-col flex-1')}>
                  <span style={fit(guest, { width: 640, max: 48, min: 26, className: 'font-bold text-foreground' })}>{guest}</span>
                  <span style={fit(role, { width: 640, max: 32, min: 20, className: 'text-muted-foreground' })}>{role}</span>
                </div>
                <div style={tw('flex items-center gap-[6px] h-[60px]')}>
                  {[0, 1, 2, 3, 4].map((b) => (
                    <div key={b} style={{ ...tw('flex w-[8px] rounded-full'), backgroundColor: hl, height: 14 + 40 * (0.5 + 0.5 * Math.sin(frame * 0.8 + b * 1.4)) * (shown < words.length ? 1 : 0.25) }} />
                  ))}
                </div>
              </div>
              {/* Answer */}
              <div style={{ ...tw('flex flex-wrap content-center absolute'), left: X, top: 540, width: W, height: 960, columnGap: st.fontSize * 0.26 }}>
                {words.map((w, j) => {
                  const startsHot = w.startsWith('*');
                  if (startsHot) hot = true;
                  const isHot = hot;
                  if (w.endsWith('*') || /\*[.,!?]$/.test(w)) hot = false;
                  const t = clamp(shown - j);
                  return (
                    <span key={j} style={{ ...st, color: isHot ? hl : c.foreground, opacity: easeOut(t), transform: `translateY(${(1 - easeOut(t)) * 24}px)` }}>
                      {w.replace(/\*/g, '')}
                    </span>
                  );
                })}
              </div>
            </div>
          </div>
        );
      },
    });
  });

  return scenes(list2, { transition: 'none', transitionDuration: 0, background: 'bg-background' });
}
