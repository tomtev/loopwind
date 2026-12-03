export const meta = {
  name: 'story-progress-three-frames',
  description: 'A 9:16 three-frame story: progress segments fill across the top while the story moves from an announcement headline, to a product board where a card slides into Done, to a result number with a call to action. Each frame comes in with a quick tap-forward move. Generic story chrome with account row and reply bar keeps clear of the top and bottom safe zones. The three frames are props.',
  type: 'video',
  size: { width: 1080, height: 1920 },
  video: { fps: 30, duration: 10.5 },
  props: {
    account: 'string?',
    time: 'string?',
    headline: 'string?',
    subline: 'string?',
    boardTitle: 'string?',
    columns: 'string[]?',
    cards: 'string[]?',
    boardNote: 'string?',
    stat: 'string?',
    statLabel: 'string?',
    cta: 'string?',
    replyPlaceholder: 'string?',
  },
};

const FRAMES = 315;
const PER = 105;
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
  return 1 + 2.4 * Math.pow(t - 1, 3) + 1.4 * Math.pow(t - 1, 2);
};

export default function StoryProgressThreeFrames({
  tw,
  fit,
  config,
  frame,
  account = 'fernway',
  time = '2h',
  headline = 'Boards just got a lot faster',
  subline = 'Here is what changed this week',
  boardTitle = 'Launch plan',
  columns = ['To do', 'Doing', 'Done'],
  cards = ['Write release notes', 'Record the demo', 'Pick the launch date', 'Fix the export bug'],
  boardNote = 'Drag a card, and everyone sees it instantly.',
  stat = '3×',
  statLabel = 'faster boards on big projects',
  cta = 'Try the new boards',
  replyPlaceholder = 'Send message',
}) {
  const c = config.colors;
  const f = frame % FRAMES;
  const hl = Math.abs(brightness(c.primary) - brightness(c.background)) > 0.22 ? 'primary' : 'foreground';
  const hlFg = hl === 'primary' ? 'primary-foreground' : 'background';
  const hlC = Math.abs(brightness(c.primary) - brightness(c.card)) > 0.22 ? 'primary' : 'card-foreground';
  const hlCFg = hlC === 'primary' ? 'primary-foreground' : 'card';

  const idx = Math.min(2, Math.floor(f / PER));
  const lf = f - idx * PER;
  // Tap-forward: the new frame nudges in from the right
  const enter = easeOut(lf / 10);

  const Frame0 = () => (
    <div style={{ ...tw('flex flex-col absolute justify-center'), left: X, top: 280, width: W, height: 1360 }}>
      <div style={{ ...tw(`flex w-[120px] h-[14px] rounded-full bg-${hl}`), transform: `scaleX(${easeOut((lf - 4) / 14)})`, transformOrigin: '0 50%' }} />
      <div style={{ ...tw('flex mt-10'), width: W, height: 560 }}>
        <span style={{ ...fit(headline, { width: W, height: 560, lines: 4, max: 150, min: 60, className: 'font-bold tracking-tighter leading-none text-foreground' }), opacity: easeOut((lf - 6) / 12), transform: `translateY(${(1 - easeOut((lf - 6) / 14)) * 40}px)` }}>{headline}</span>
      </div>
      <span style={{ ...fit(subline, { width: W, lines: 2, max: 44, min: 24, className: 'text-muted-foreground' }), marginTop: 30, opacity: easeOut((lf - 16) / 12) }}>{subline}</span>
    </div>
  );

  const Frame1 = () => {
    const move = inOut((lf - 30) / 22);
    const colW = (W - 48 - 32) / 3;
    return (
      <div style={{ ...tw('flex flex-col absolute justify-center'), left: X, top: 280, width: W, height: 1360 }}>
        <div style={{ ...tw('flex flex-col rounded-[40px] bg-card p-6'), width: W, boxShadow: '0 30px 60px rgba(0,0,0,0.25)' }}>
          <div style={tw('flex items-center justify-between px-4 pt-2 pb-6')}>
            <span style={fit(boardTitle, { width: 600, max: 44, min: 24, className: 'font-bold text-card-foreground' })}>{boardTitle}</span>
            <div style={tw('flex gap-2')}>
              {[0, 1, 2].map((k) => (
                <div key={k} style={tw(`flex items-center justify-center w-[48px] h-[48px] rounded-[14px] ${k === 0 ? `bg-${hlC}` : 'bg-secondary'}`)}>
                  <span style={tw(`text-[20px] font-bold ${k === 0 ? `text-${hlCFg}` : 'text-secondary-foreground'}`)}>{['MO', 'DP', 'LH'][k]}</span>
                </div>
              ))}
            </div>
          </div>
          <div style={tw('flex gap-4 relative')}>
            {columns.slice(0, 3).map((col, k) => (
              <div key={k} style={{ ...tw('flex flex-col gap-3 rounded-[28px] bg-muted p-4'), width: colW, height: 760 }}>
                <span style={fit(col, { width: colW - 32, max: 28, min: 18, className: 'font-bold text-muted-foreground' })}>{col}</span>
                {k === 0 && <Card text={cards[0]} w={colW - 32} />}
                {k === 1 && <Card text={cards[1]} w={colW - 32} />}
                {k === 2 && <div style={{ ...tw('flex'), height: 202 * move }} />}
                {k === 2 && <Card text={cards[2] || ''} w={colW - 32} done />}
              </div>
            ))}
            {/* The card that moves from Doing to Done */}
            <div style={{ ...tw('flex absolute'), left: 16 + (colW + 16) * (1 + move), top: 70 + 202 - 202 * move, transform: `rotate(${Math.sin(move * Math.PI) * 4}deg) scale(${1 + 0.06 * Math.sin(move * Math.PI)})` }}>
              <Card text={cards[3] || 'Fix the export bug'} w={colW - 32} lifted />
            </div>
          </div>
        </div>
        <div style={{ ...tw('flex mt-12'), width: W, height: 130 }}>
          <span style={{ ...fit(boardNote, { width: W, height: 130, lines: 2, max: 52, min: 26, className: 'font-bold leading-tight text-foreground' }), opacity: easeOut((lf - 56) / 12) }}>{boardNote}</span>
        </div>
      </div>
    );
  };

  const Card = ({ text, w, done = false, lifted = false }) => (
    <div style={{ ...tw('flex flex-col gap-3 rounded-[20px] bg-card p-5'), width: w, height: 190, boxShadow: lifted ? '0 20px 40px rgba(0,0,0,0.35)' : '0 4px 10px rgba(0,0,0,0.08)' }}>
      <span style={fit(text, { width: w - 40, height: 100, lines: 3, max: 32, min: 16, className: 'font-bold leading-tight text-card-foreground' })}>{text}</span>
      <div style={tw('flex items-center gap-2 mt-auto')}>
        <div style={tw(`flex w-[40px] h-[8px] rounded-full ${done || lifted ? `bg-${hlC}` : 'bg-border'}`)} />
        <div style={tw('flex w-[24px] h-[8px] rounded-full bg-border')} />
      </div>
    </div>
  );

  const Frame2 = () => {
    const pop = back((lf - 4) / 14);
    return (
      <div style={{ ...tw('flex flex-col absolute justify-center items-start'), left: X, top: 280, width: W, height: 1360 }}>
        <span style={{ ...fit(stat, { width: W, lines: 1, max: 420, min: 120, className: 'font-bold tracking-tighter leading-none' }), color: c[hl], transform: `scale(${pop})`, transformOrigin: '0 80%' }}>{stat}</span>
        <div style={{ ...tw('flex mt-4'), width: W, height: 200 }}>
          <span style={{ ...fit(statLabel, { width: W, height: 200, lines: 2, max: 80, min: 36, className: 'font-bold tracking-tight leading-tight text-foreground' }), opacity: easeOut((lf - 12) / 12) }}>{statLabel}</span>
        </div>
        {/* Link card: rectangular, solid */}
        <div style={{ ...tw('flex items-center gap-6 mt-16 px-10 rounded-[32px] bg-card'), height: 150, opacity: easeOut((lf - 26) / 12), transform: `translateY(${(1 - easeOut((lf - 26) / 14)) * 40}px) rotate(-2deg)`, boxShadow: '0 20px 40px rgba(0,0,0,0.3)' }}>
          <div style={tw(`flex items-center justify-center w-[84px] h-[84px] rounded-[22px] bg-${hlC}`)}>
            <svg width="44" height="34" viewBox="0 0 24 24">
              <path d="M10 14a4 4 0 0 0 5.7 0l3-3a4 4 0 0 0-5.7-5.7l-1 1M14 10a4 4 0 0 0-5.7 0l-3 3a4 4 0 0 0 5.7 5.7l1-1" stroke={c[hlCFg]} strokeWidth="2.2" fill="none" strokeLinecap="round" />
            </svg>
          </div>
          <span style={fit(cta, { width: 640, max: 48, min: 24, className: 'font-bold text-card-foreground' })}>{cta}</span>
        </div>
      </div>
    );
  };

  const frames = [Frame0, Frame1, Frame2];
  const Cur = frames[idx];

  return (
    <div style={tw('flex w-full h-full bg-background relative overflow-hidden')}>
      <div style={{ ...tw('flex absolute w-full h-full'), opacity: enter, transform: `translateX(${(1 - enter) * 60}px)` }}>
        <Cur />
      </div>

      {/* Story chrome: progress segments, account row */}
      <div style={{ ...tw('flex gap-3 absolute'), left: 32, top: 40, width: 1016 }}>
        {[0, 1, 2].map((k) => {
          const fill = k < idx ? 1 : k === idx ? clamp(lf / PER) : 0;
          return (
            <div key={k} style={tw('flex flex-1 h-[8px] rounded-full relative overflow-hidden')}>
              <div style={{ ...tw('flex absolute w-full h-full bg-foreground'), left: 0, top: 0, opacity: 0.25 }} />
              <div style={{ ...tw('flex h-full bg-foreground'), width: `${fill * 100}%` }} />
            </div>
          );
        })}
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

      {/* Reply bar */}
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
