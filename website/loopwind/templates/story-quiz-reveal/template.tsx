export const meta = {
  name: 'story-quiz-reveal',
  description: 'A 9:16 quiz story: a solid rectangular quiz card asks a question with lettered answers, a finger taps a wrong one, which shakes and greys out, then the right answer fills in with a check and a burst of confetti. Each answer shows how many people picked it, and a one-line explanation lands under the card. Generic story chrome stays in the safe zones. Question, answers and explanation are props.',
  type: 'video',
  size: { width: 1080, height: 1920 },
  video: { fps: 30, duration: 8 },
  props: {
    account: 'string?',
    time: 'string?',
    headline: 'string?',
    question: 'string?',
    answers: { type: 'list', label: 'Answers', optional: true, min: 2, max: 4, item: { label: 'string', share: { type: 'number' } } },
    correct: 'number?',
    pick: 'number?',
    explain: 'string?',
    replyPlaceholder: 'string?',
  },
};

const FRAMES = 240;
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
const easeIn = (t) => Math.pow(clamp(t), 2.4);
const inOut = (t) => {
  t = clamp(t);
  return t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2;
};
const back = (t) => {
  t = clamp(t);
  return 1 + 2.4 * Math.pow(t - 1, 3) + 1.4 * Math.pow(t - 1, 2);
};

export default function StoryQuizReveal({
  tw,
  fit,
  config,
  frame,
  pointer,
  account = 'keyline',
  time = '5h',
  headline = 'Quick quiz for power users',
  question = 'Which shortcut opens the command bar from anywhere?',
  answers = [
    { label: 'Cmd + P', share: 41 },
    { label: 'Cmd + K', share: 46 },
    { label: 'Cmd + /', share: 13 },
  ],
  correct = 1,
  pick = 0,
  explain = 'Cmd + K works on every screen, even inside the editor.',
  replyPlaceholder = 'Send message',
}) {
  const c = config.colors;
  const f = frame % FRAMES;
  const hl = Math.abs(brightness(c.primary) - brightness(c.card)) > 0.22 ? 'primary' : 'card-foreground';
  const hlFg = hl === 'primary' ? 'primary-foreground' : 'card';
  const hlBg = Math.abs(brightness(c.primary) - brightness(c.background)) > 0.22 ? 'primary' : 'foreground';
  const hlBgFg = hlBg === 'primary' ? 'primary-foreground' : 'background';
  const list = answers.slice(0, 4);
  const ci = Math.max(0, Math.min(list.length - 1, Number(correct) || 0));
  const pi = Math.max(0, Math.min(list.length - 1, Number(pick) || 0));
  const wrong = pi !== ci;

  const TAP = 66;
  const REVEAL = wrong ? TAP + 24 : TAP + 4;
  const intro = easeOut(f / 8);
  const outro = easeIn((f - (FRAMES - 12)) / 12);
  const card = back((f - 6) / 16);
  const shake = wrong && f >= TAP && f < TAP + 16 ? Math.sin((f - TAP) * 1.9) * 14 * (1 - (f - TAP) / 16) : 0;
  const fill = inOut((f - REVEAL) / 16);
  const stats = easeOut((f - REVEAL - 16) / 16);

  const CARD = { x: 112, y: 760, w: 856 };
  const ROW_H = 128;
  const GAP = 18;
  const QH = 200;
  const rowY = (k) => CARD.y + 44 + QH + 28 + k * (ROW_H + GAP);

  // Confetti: small rectangles bursting from the right answer
  const burst = f >= REVEAL + 4 ? (f - REVEAL - 4) / 30 : -1;
  const pieces = Array.from({ length: 22 }, (_, k) => {
    const a = (k / 22) * Math.PI * 2 + (k % 3) * 0.3;
    const sp = 260 + ((k * 53) % 180);
    return { a, sp, rot: (k * 47) % 180, col: k % 3 === 0 ? c.foreground : k % 3 === 1 ? c[hlBg] : c['muted-foreground'], w: 14 + (k % 3) * 6, h: 26 - (k % 3) * 6 };
  });
  const bx = CARD.x + CARD.w / 2;
  const by = rowY(ci) + ROW_H / 2;

  return (
    <div style={tw('flex w-full h-full bg-background relative overflow-hidden')}>
      <div style={{ ...tw('flex absolute w-full h-full'), opacity: intro * (1 - outro) }}>
        <div style={{ ...tw('flex absolute items-end'), left: X, top: 290, width: W, height: 400 }}>
          <span style={{ ...fit(headline, { width: W, height: 400, lines: 3, max: 132, min: 52, className: 'font-bold tracking-tighter leading-none text-foreground' }), opacity: easeOut((f - 2) / 12), transform: `translateY(${(1 - easeOut((f - 2) / 14)) * 40}px)` }}>{headline}</span>
        </div>

        {/* Quiz card */}
        <div
          style={{
            ...tw('flex flex-col absolute rounded-[40px] bg-card p-11'),
            left: CARD.x,
            top: CARD.y,
            width: CARD.w,
            opacity: clamp(card * 2),
            transform: `scale(${0.8 + 0.2 * card}) rotate(${1.5 * card}deg)`,
            boxShadow: '0 30px 70px rgba(0,0,0,0.4)',
          }}
        >
          <div style={{ ...tw('flex items-center'), height: QH }}>
            <span style={fit(question, { width: CARD.w - 88, height: QH, lines: 3, max: 56, min: 28, className: 'font-bold tracking-tight leading-tight text-card-foreground' })}>{question}</span>
          </div>
          <div style={tw('flex flex-col gap-[18px] mt-7')}>
            {list.map((a, k) => {
              const isC = k === ci;
              const isP = k === pi;
              const lost = wrong && isP && f >= TAP + 6;
              const fillW = isC ? fill : 0;
              const press = isP && f >= TAP - 2 && f < TAP + 5 ? 0.96 : 1;
              const tickPop = isC ? back((f - REVEAL - 6) / 10) : 0;
              return (
                <div
                  key={k}
                  style={{
                    ...tw('flex items-center gap-6 relative rounded-[26px] bg-secondary overflow-hidden px-7'),
                    height: ROW_H,
                    opacity: lost ? 0.55 : 1,
                    transform: `translateX(${isP ? shake : 0}px) scale(${press * (isC ? 1 + 0.03 * Math.sin(clamp((f - REVEAL) / 14) * Math.PI) : 1)})`,
                  }}
                >
                  <div style={{ ...tw(`flex absolute bg-${hl}`), left: 0, top: 0, height: ROW_H, width: `${fillW * 100}%` }} />
                  <div style={tw(`flex items-center justify-center relative w-[72px] h-[72px] rounded-[20px] ${isC && fill > 0.3 ? `bg-${hlFg}` : 'bg-card'}`)}>
                    {isC && fill > 0.3 ? (
                      <svg width="40" height="40" viewBox="0 0 24 24" style={{ transform: `scale(${tickPop})` }}>
                        <path d="M5 12.5l4.5 4.5L19 7.5" stroke={c[hl]} strokeWidth="3" fill="none" strokeLinecap="round" strokeLinejoin="round" />
                      </svg>
                    ) : lost ? (
                      <svg width="34" height="34" viewBox="0 0 24 24">
                        <path d="M6 6l12 12M18 6L6 18" stroke={c['muted-foreground']} strokeWidth="2.8" strokeLinecap="round" />
                      </svg>
                    ) : (
                      <span style={tw('text-[32px] font-bold text-card-foreground')}>{'ABCD'[k]}</span>
                    )}
                  </div>
                  <span style={{ ...fit(a.label, { width: 480, max: 48, min: 22, className: 'font-bold' }), color: isC && fill > 0.5 ? c[hlFg] : c['secondary-foreground'], position: 'relative' }}>{a.label}</span>
                  <span style={{ ...tw('relative text-[36px] font-bold ml-auto'), color: isC && fill > 0.9 ? c[hlFg] : c['muted-foreground'], opacity: stats }}>{`${Math.round(Number(a.share || 0) * stats)}%`}</span>
                </div>
              );
            })}
          </div>
        </div>

        {/* Confetti */}
        {burst >= 0 && burst < 1.4 &&
          pieces.map((p, k) => {
            const t = burst;
            const x = bx + Math.cos(p.a) * p.sp * easeOut(t) * 1.6;
            const y = by + Math.sin(p.a) * p.sp * easeOut(t) * 0.9 + 420 * t * t;
            return <div key={k} style={{ ...tw('flex absolute rounded-[3px]'), left: x, top: y, width: p.w, height: p.h, backgroundColor: p.col, opacity: 1 - clamp((t - 0.8) / 0.6), transform: `rotate(${p.rot + t * 540}deg)` }} />;
          })}

        {/* Explanation */}
        <div style={{ ...tw('flex absolute'), left: X, top: rowY(list.length) + 60, width: W, height: 150, opacity: easeOut((f - REVEAL - 26) / 14), transform: `translateY(${(1 - easeOut((f - REVEAL - 26) / 14)) * 30}px)` }}>
          <span style={fit(explain, { width: W, height: 150, lines: 2, max: 52, min: 26, className: 'font-bold leading-tight text-foreground' })}>{explain}</span>
        </div>

        <div style={{ ...tw('flex absolute w-full h-full'), left: 0, top: 0, opacity: easeOut((f - TAP + 26) / 8) * (1 - easeOut((f - TAP - 14) / 10)) }}>
          {pointer([
            { x: 880, y: 1720 },
            { x: 880, y: 1720, at: ((TAP - 26) / 30) * 1000 },
            { x: CARD.x + 380, y: rowY(pi) + ROW_H / 2, at: (TAP / 30) * 1000, click: true },
            { x: 860, y: 1740, at: ((TAP + 26) / 30) * 1000 },
          ], { type: 'touch', size: 64, color: c.foreground, outline: c.background })}
        </div>
      </div>

      {/* Story chrome */}
      <div style={{ ...tw('flex absolute h-[8px] rounded-full overflow-hidden'), left: 32, top: 40, width: 1016 }}>
        <div style={{ ...tw('flex absolute w-full h-full bg-foreground'), left: 0, top: 0, opacity: 0.25 }} />
        <div style={{ ...tw('flex h-full bg-foreground'), width: `${(f / FRAMES) * 100}%` }} />
      </div>
      <div style={{ ...tw('flex items-center gap-5 absolute'), left: 32, top: 82, width: 1016 }}>
        <div style={tw(`flex items-center justify-center w-[76px] h-[76px] rounded-[22px] bg-${hlBg}`)}>
          <span style={tw(`text-[38px] font-bold text-${hlBgFg}`)}>{String(account)[0].toUpperCase()}</span>
        </div>
        <span style={fit(account, { width: 500, max: 36, min: 22, className: 'font-bold text-foreground' })}>{account}</span>
        <span style={tw('text-[32px] text-muted-foreground')}>{time}</span>
        <svg width="44" height="44" viewBox="0 0 24 24" style={{ marginLeft: 'auto' }}>
          <path d="M6 6l12 12M18 6L6 18" stroke={c.foreground} strokeWidth="2.2" strokeLinecap="round" />
        </svg>
      </div>
      <div style={{ ...tw('flex items-center gap-6 absolute'), left: 32, top: 1770, width: 1016 }}>
        <div style={tw('flex items-center flex-1 h-[100px] px-10 rounded-[32px] bg-card')}>
          <span style={fit(replyPlaceholder, { width: 600, max: 32, min: 20, className: 'text-muted-foreground' })}>{replyPlaceholder}</span>
        </div>
        <svg width="56" height="56" viewBox="0 0 24 24">
          <path d="M12 20s-7-4.4-7-10a4 4 0 0 1 7-2.6A4 4 0 0 1 19 10c0 5.6-7 10-7 10z" stroke={c.foreground} strokeWidth="1.8" fill="none" strokeLinejoin="round" />
        </svg>
        <svg width="56" height="56" viewBox="0 0 24 24">
          <path d="M21 3L10 14M21 3l-7 18-4-7-7-4z" stroke={c.foreground} strokeWidth="1.8" fill="none" strokeLinejoin="round" />
        </svg>
      </div>
    </div>
  );
}
