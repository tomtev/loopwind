export const meta = {
  name: 'short-quiz-countdown',
  description: 'A 9:16 quiz short: a question pops in with four lettered answers, a pie timer drains through 3, 2, 1, then the right answer fills with the brand colour and a tick while the others dim and show how many viewers picked them. Two questions back to back. Text stays clear of the bottom fifth and right edge where the app buttons sit',
  type: 'video',
  size: { width: 1080, height: 1920 },
  video: { fps: 30, duration: 11 },
  props: {
    title: 'string?',
    prompt: 'string?',
    questions: {
      type: 'list',
      label: 'Questions',
      optional: true,
      min: 1,
      max: 2,
      item: { question: 'string', answers: 'string[]', correct: 'number', picks: 'number[]' },
    },
  },
};

const X0 = 64;
const SAFE_W = 930 - X0;

function rgb(c) {
  const h = String(c || '').replace('#', '');
  const f = h.length === 3 ? h.split('').map((x) => x + x).join('') : h.slice(0, 6);
  return [0, 2, 4].map((i) => parseInt(f.slice(i, i + 2), 16) || 0);
}
const lum = (c) => {
  const [r, g, b] = rgb(c);
  return (0.299 * r + 0.587 * g + 0.114 * b) / 255;
};
const clamp = (v) => Math.max(0, Math.min(1, v));
const out3 = (t) => 1 - Math.pow(1 - clamp(t), 3);
const in2 = (t) => Math.pow(clamp(t), 2.2);
const back = (t) => {
  t = clamp(t);
  return 1 + 2.4 * Math.pow(t - 1, 3) + 1.4 * Math.pow(t - 1, 2);
};

const Q = 5500;
const TIMER_AT = 1000;
const TIMER = 3000;
const REVEAL = TIMER_AT + TIMER;

export default function ShortQuizCountdown({
  tw,
  fit,
  config,
  frame,
  title = 'SaaS quiz',
  prompt = 'Lock in your answer',
  questions = [
    { question: 'What is a healthy monthly churn rate for B2B SaaS?', answers: ['Under 2%', 'About 5%', 'Around 10%', '15% or more'], correct: 0, picks: [41, 33, 18, 8] },
    { question: 'Which pricing toggle should be selected by default?', answers: ['Monthly', 'Annual', 'Lifetime', 'No toggle at all'], correct: 1, picks: [36, 52, 5, 7] },
  ],
}) {
  const c = config.colors;
  const hl = Math.abs(lum(c.primary) - lum(c.background)) > 0.25 ? c.primary : c.foreground;
  const hlFg = hl === c.primary ? c['primary-foreground'] : c.background;
  const capShadow = lum(c.foreground) > 0.5 ? '0 5px 0 rgba(0,0,0,0.55), 0 0 22px rgba(0,0,0,0.45)' : 'none';
  const ms = (frame / 30) * 1000;
  const list = questions.slice(0, 2);
  const k = Math.min(list.length - 1, Math.floor(ms / Q));
  const local = ms - k * Q;
  const q = list[k];
  const last = k === list.length - 1;
  const leave = in2((local - (Q - 250)) / 250);
  const fade = leave;

  // Question words pop in
  const words = q.question.split(' ');
  const st = fit(q.question, { width: SAFE_W, lines: 3, max: 84, min: 44, className: 'font-bold tracking-tight leading-[1.1]' });

  // Pie timer: drains over three seconds
  const tt = clamp((local - TIMER_AT) / TIMER);
  const secs = Math.max(1, 3 - Math.floor((local - TIMER_AT) / 1000));
  const timing = local >= TIMER_AT && local < REVEAL;
  const revealed = local >= REVEAL;
  const R = 70;
  const ang = (1 - tt) * Math.PI * 2;
  const pie = ang >= Math.PI * 2 - 0.001
    ? `M${R},0 A${R},${R} 0 1 1 ${R - 0.01},0 Z`
    : `M${R},${R} L${R},0 A${R},${R} 0 ${ang > Math.PI ? 1 : 0} 1 ${R + Math.sin(ang) * R},${R - Math.cos(ang) * R} Z`;
  const tick = (local - TIMER_AT) % 1000;
  const secPop = 1 + 0.25 * (1 - out3(tick / 250));

  const letters = ['A', 'B', 'C', 'D'];
  const total = (q.picks || []).reduce((s, x) => s + Number(x || 0), 0) || 1;
  const rowH = 132;

  return (
    <div style={tw('flex w-full h-full bg-background relative overflow-hidden')}>
      <div style={{ ...tw('flex absolute inset-0'), opacity: 1 - fade }}>
        {/* Header */}
        <div style={{ ...tw('flex items-center justify-between absolute'), left: X0, top: 230, width: SAFE_W, opacity: out3(local / 300) }}>
          <span style={{ ...fit(title, { width: 500, lines: 1, max: 44, min: 26, className: 'font-bold' }), color: c['muted-foreground'] }}>{title}</span>
          <span style={tw('text-4xl font-bold text-muted-foreground')}>{`${k + 1} / ${list.length}`}</span>
        </div>

        {/* Question */}
        <div style={{ ...tw('flex flex-wrap absolute'), left: X0, top: 320, width: SAFE_W, columnGap: st.fontSize * 0.26 }}>
          {words.map((w, i) => {
            const at = 80 + i * 70;
            const t = (local - at) / 180;
            return (
              <span key={i} style={{ ...st, display: 'flex', color: c.foreground, opacity: t < 0 ? 0 : 1, transform: `scale(${t < 0 ? 0.4 : 0.55 + 0.45 * back(t)})`, textShadow: capShadow }}>
                {w}
              </span>
            );
          })}
        </div>

        {/* Answers */}
        <div style={{ ...tw('flex flex-col gap-5 absolute'), left: X0, top: 720, width: SAFE_W }}>
          {q.answers.slice(0, 4).map((a, i) => {
            const t = back((local - 500 - i * 90) / 380);
            const right = i === Number(q.correct);
            const rev = out3((local - REVEAL - (right ? 0 : 200)) / 350);
            const share = Number((q.picks || [])[i] || 0) / total;
            const pop = right && revealed ? 1 + 0.05 * Math.sin(clamp((local - REVEAL) / 300) * Math.PI) : 1;
            return (
              <div key={i} style={{ ...tw('flex items-center relative rounded-[32px] overflow-hidden'), height: rowH, backgroundColor: right && revealed ? hl : c.card, opacity: (t > 0 ? 1 : 0) * (revealed && !right ? 1 - 0.35 * rev : 1), transform: `translateX(${(1 - t) * 120}px) scale(${pop})` }}>
                {/* Share of viewers who picked it */}
                {revealed && !right && <div style={{ ...tw('flex absolute bg-muted'), left: 0, top: 0, height: rowH, width: `${share * 100 * rev}%` }} />}
                <div style={{ ...tw('flex items-center justify-center ml-6 rounded-2xl'), width: 84, height: 84, backgroundColor: right && revealed ? hlFg : c.muted }}>
                  {right && revealed ? (
                    <svg width="48" height="48" viewBox="0 0 24 24"><path d="M5 12.5 L10 17.5 L19 7" stroke={hl} strokeWidth="3.2" fill="none" strokeLinecap="round" strokeLinejoin="round" /></svg>
                  ) : (
                    <span style={tw('text-4xl font-bold text-muted-foreground')}>{letters[i]}</span>
                  )}
                </div>
                <span style={{ ...fit(a, { width: SAFE_W - 84 - 48 - 180, lines: 1, max: 48, min: 26, className: 'font-bold' }), color: right && revealed ? hlFg : c['card-foreground'], marginLeft: 28 }}>{a}</span>
                <span style={{ ...tw('absolute text-4xl font-bold'), right: 32, color: right && revealed ? hlFg : c['muted-foreground'], opacity: rev }}>{`${Math.round(share * 100 * rev)}%`}</span>
              </div>
            );
          })}
        </div>

        {/* Pie timer with the prompt beside it */}
        <div style={{ ...tw('flex items-center gap-8 absolute'), left: X0, top: 1320, width: SAFE_W, opacity: out3((local - 700) / 300) * (revealed ? 1 - out3((local - REVEAL) / 250) : 1) }}>
          <div style={{ ...tw('flex items-center justify-center relative'), width: R * 2, height: R * 2, transform: `scale(${timing ? secPop : 1})` }}>
            <svg width={R * 2} height={R * 2} viewBox={`0 0 ${R * 2} ${R * 2}`} style={{ position: 'absolute', left: 0, top: 0 }}>
              <circle cx={R} cy={R} r={R} fill={c.muted} />
              <path d={pie} fill={hl} />
              <circle cx={R} cy={R} r={R - 24} fill={c.background} />
            </svg>
            <span style={{ ...tw('text-5xl font-bold'), color: c.foreground }}>{`${timing ? secs : 3}`}</span>
          </div>
          <span style={{ ...fit(prompt, { width: SAFE_W - R * 2 - 32, lines: 1, max: 48, min: 26, className: 'font-bold' }), color: c['muted-foreground'] }}>{prompt}</span>
        </div>
      </div>
    </div>
  );
}
