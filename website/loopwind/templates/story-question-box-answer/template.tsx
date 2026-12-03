export const meta = {
  name: 'story-question-box-answer',
  description: 'A 9:16 story answering a follower question: a solid question-box card drops in and the question types itself out, then the card lifts and shrinks to the top while the answer builds below it line by line, ending with a small solid link card. Generic story chrome stays in the top and bottom safe zones. The prompt, question, answer lines and link are props.',
  type: 'video',
  size: { width: 1080, height: 1920 },
  video: { fps: 30, duration: 9 },
  props: {
    account: 'string?',
    time: 'string?',
    prompt: 'string?',
    question: 'string?',
    asker: 'string?',
    answer: 'string[]?',
    link: 'string?',
    replyPlaceholder: 'string?',
  },
};

const FRAMES = 270;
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
const lerp = (a, b, t) => a + (b - a) * t;

export default function StoryQuestionBoxAnswer({
  tw,
  fit,
  config,
  frame,
  account = 'ledgerline',
  time = '3h',
  prompt = 'Ask us anything about pricing',
  question = 'Do you have a discount for nonprofits?',
  asker = 'Sent anonymously',
  answer = ['Yes. Half off', 'every plan, forever.', 'Sign up with your', 'org email and we', 'apply it for you.'],
  link = 'ledgerline.app/nonprofit',
  replyPlaceholder = 'Send message',
}) {
  const c = config.colors;
  const f = frame % FRAMES;
  const hl = Math.abs(brightness(c.primary) - brightness(c.background)) > 0.22 ? 'primary' : 'foreground';
  const hlFg = hl === 'primary' ? 'primary-foreground' : 'background';

  const drop = back((f - 6) / 16);
  const typed = Math.round(String(question).length * clamp((f - 26) / 44));
  const LIFT = 96;
  const lift = inOut((f - LIFT) / 22);
  const intro = easeOut(f / 8);
  const outro = easeIn((f - (FRAMES - 12)) / 12);
  const lines = answer.slice(0, 6);

  // The question card: big in the middle, then small at the top
  const big = { x: X + 30, y: 640, w: W - 60, s: 1 };
  const small = { x: X, y: 270, w: W, s: 0.72 };
  const cx = lerp(big.x, small.x, lift);
  const cy = lerp(big.y, small.y, lift);
  const sc = lerp(big.s, small.s, lift);
  const cardW = big.w;

  const ansSize = Math.min(...lines.map((l) => fit(l, { width: W, lines: 1, max: 104, min: 48, className: 'font-bold tracking-tighter' }).fontSize));

  return (
    <div style={tw('flex w-full h-full bg-background relative overflow-hidden')}>
      <div style={{ ...tw('flex absolute w-full h-full'), opacity: intro * (1 - outro) }}>
        {/* Question box: solid header band, solid body */}
        <div
          style={{
            ...tw('flex flex-col absolute rounded-[40px] bg-card overflow-hidden'),
            left: cx,
            top: cy,
            width: cardW,
            transform: `translateY(${(1 - drop) * -200}px) scale(${sc}) rotate(${(1 - lift) * -1.5}deg)`,
            transformOrigin: '0 0',
            opacity: clamp(drop * 2),
            boxShadow: '0 30px 70px rgba(0,0,0,0.35)',
          }}
        >
          <div style={tw(`flex items-center justify-center px-10 h-[130px] bg-${hl}`)}>
            <span style={{ ...fit(prompt, { width: cardW - 80, max: 42, min: 22, className: `font-bold text-${hlFg}` }), textAlign: 'center' }}>{prompt}</span>
          </div>
          <div style={tw('flex flex-col items-center px-12 py-12')}>
            <div style={{ ...tw('flex flex-wrap justify-center'), width: cardW - 96, height: 220, alignContent: 'center' }}>
              <span style={{ ...fit(question, { width: cardW - 96, height: 220, lines: 3, max: 64, min: 30, className: 'font-bold tracking-tight leading-tight text-card-foreground' }), textAlign: 'center' }}>
                {String(question).slice(0, typed)}
                <span style={{ color: c[hl === 'primary' ? 'primary' : 'card-foreground'], opacity: f < 74 ? (Math.floor(f / 8) % 2 ? 1 : 0.2) : 0 }}>|</span>
              </span>
            </div>
            <span style={{ ...fit(asker, { width: cardW - 96, max: 28, min: 18, className: 'text-muted-foreground' }), marginTop: 18 }}>{asker}</span>
          </div>
        </div>

        {/* Answer */}
        <div style={{ ...tw('flex flex-col absolute'), left: X, top: 790, width: W }}>
          {lines.map((l, k) => {
            const t = easeOut((f - LIFT - 18 - k * 7) / 14);
            return (
              <span key={k} style={{ fontSize: ansSize, fontWeight: 700, letterSpacing: -ansSize * 0.04, lineHeight: 1.04, color: c.foreground, opacity: t, transform: `translateY(${(1 - t) * 40}px)` }}>
                {l}
              </span>
            );
          })}
          <div style={{ ...tw('flex items-center gap-5 self-start mt-14 px-8 h-[120px] rounded-[28px] bg-card'), opacity: easeOut((f - LIFT - 26 - lines.length * 7) / 12), transform: `translateY(${(1 - easeOut((f - LIFT - 26 - lines.length * 7) / 14)) * 30}px) rotate(-1.5deg)`, boxShadow: '0 20px 40px rgba(0,0,0,0.3)' }}>
            <div style={tw(`flex items-center justify-center w-[72px] h-[72px] rounded-[20px] bg-${hl}`)}>
              <svg width="38" height="38" viewBox="0 0 24 24">
                <path d="M10 14a4 4 0 0 0 5.7 0l3-3a4 4 0 0 0-5.7-5.7l-1 1M14 10a4 4 0 0 0-5.7 0l-3 3a4 4 0 0 0 5.7 5.7l1-1" stroke={c[hlFg]} strokeWidth="2.2" fill="none" strokeLinecap="round" />
              </svg>
            </div>
            <span style={fit(link, { width: 620, max: 38, min: 20, className: 'font-bold text-card-foreground' })}>{link}</span>
          </div>
        </div>
      </div>

      {/* Story chrome */}
      <div style={{ ...tw('flex absolute h-[8px] rounded-full overflow-hidden'), left: 32, top: 40, width: 1016 }}>
        <div style={{ ...tw('flex absolute w-full h-full bg-foreground'), left: 0, top: 0, opacity: 0.25 }} />
        <div style={{ ...tw('flex h-full bg-foreground'), width: `${(f / FRAMES) * 100}%` }} />
      </div>
      <div style={{ ...tw('flex items-center gap-5 absolute'), left: 32, top: 82, width: 1016 }}>
        <div style={tw(`flex items-center justify-center w-[76px] h-[76px] rounded-[22px] bg-${hl}`)}>
          <span style={tw(`text-[38px] font-bold text-${hlFg}`)}>{String(account)[0].toUpperCase()}</span>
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
