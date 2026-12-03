export const meta = {
  name: 'story-poll-results',
  description: 'A 9:16 story with a poll sticker: a solid rectangular poll card tilts in under the headline, a finger taps one option, and the results fill in as solid bars with percentages counting up, the chosen option checked and the vote total underneath. Generic story chrome (progress bar, account row, reply bar) stays in the safe zones. The question and options are props.',
  type: 'video',
  size: { width: 1080, height: 1920 },
  video: { fps: 30, duration: 8 },
  props: {
    account: 'string?',
    time: 'string?',
    headline: 'string?',
    question: 'string?',
    options: { type: 'list', label: 'Options', optional: true, min: 2, max: 4, item: { label: 'string', votes: { type: 'number' } } },
    pick: 'number?',
    votesLabel: 'string?',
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

export default function StoryPollResults({
  tw,
  fit,
  config,
  frame,
  pointer,
  account = 'quietpixel',
  time = '1h',
  headline = 'We build one of these next. You pick.',
  question = 'What should we ship in June?',
  options = [
    { label: 'Dark mode', votes: 812 },
    { label: 'Offline sync', votes: 1347 },
    { label: 'Shared folders', votes: 455 },
  ],
  pick = 1,
  votesLabel = 'votes',
  replyPlaceholder = 'Send message',
}) {
  const c = config.colors;
  const f = frame % FRAMES;
  const hl = Math.abs(brightness(c.primary) - brightness(c.card)) > 0.22 ? 'primary' : 'card-foreground';
  const hlFg = hl === 'primary' ? 'primary-foreground' : 'card';
  const hlBg = Math.abs(brightness(c.primary) - brightness(c.background)) > 0.22 ? 'primary' : 'foreground';
  const hlBgFg = hlBg === 'primary' ? 'primary-foreground' : 'background';
  const list = options.slice(0, 4);
  const total = list.reduce((s, o) => s + Number(o.votes || 0), 0) || 1;
  const pi = Math.max(0, Math.min(list.length - 1, Number(pick) || 0));

  const TAP = 74;
  const voted = f >= TAP;
  const R = inOut((f - TAP - 4) / 30);
  const intro = easeOut(f / 8);
  const outro = easeIn((f - (FRAMES - 12)) / 12);
  const sticker = back((f - 8) / 16);

  const OPT_H = 128;
  const CARD = { x: 112, y: 860, w: 856 };
  const optY = (k) => CARD.y + 40 + 150 + k * (OPT_H + 18);

  return (
    <div style={tw('flex w-full h-full bg-background relative overflow-hidden')}>
      <div style={{ ...tw('flex absolute w-full h-full'), opacity: intro * (1 - outro) }}>
        {/* Story content: headline */}
        <div style={{ ...tw('flex absolute items-end'), left: X, top: 300, width: W, height: 460 }}>
          <span style={{ ...fit(headline, { width: W, height: 460, lines: 4, max: 124, min: 48, className: 'font-bold tracking-tighter leading-none text-foreground' }), opacity: easeOut((f - 2) / 12), transform: `translateY(${(1 - easeOut((f - 2) / 14)) * 40}px)` }}>{headline}</span>
        </div>

        {/* Poll sticker: a solid rectangular card */}
        <div
          style={{
            ...tw('flex flex-col absolute rounded-[36px] bg-card p-10'),
            left: CARD.x,
            top: CARD.y,
            width: CARD.w,
            transform: `rotate(${-2.5 * sticker}deg) scale(${0.7 + 0.3 * sticker})`,
            opacity: clamp(sticker * 1.5),
            boxShadow: '0 30px 70px rgba(0,0,0,0.35)',
          }}
        >
          <div style={{ ...tw('flex justify-center'), height: 130 }}>
            <span style={{ ...fit(question, { width: CARD.w - 80, height: 130, lines: 2, max: 52, min: 26, className: 'font-bold tracking-tight leading-tight text-card-foreground' }), textAlign: 'center' }}>{question}</span>
          </div>
          <div style={tw('flex flex-col gap-[18px] mt-5')}>
            {list.map((o, k) => {
              const pct = Number(o.votes || 0) / total;
              const mine = k === pi;
              const shown = Math.round(pct * 100 * R);
              const press = mine && f >= TAP - 2 && f < TAP + 6 ? 0.97 : 1;
              return (
                <div key={k} style={{ ...tw('flex items-center relative rounded-[24px] bg-secondary overflow-hidden px-8'), height: OPT_H, transform: `scale(${press})` }}>
                  <div style={{ ...tw(`flex absolute ${mine ? `bg-${hl}` : 'bg-border'}`), left: 0, top: 0, height: OPT_H, width: `${pct * 100 * R}%` }} />
                  <div style={tw('flex items-center gap-4 flex-1 relative')}>
                    {mine && voted ? (
                      <svg width="38" height="38" viewBox="0 0 24 24" style={{ transform: `scale(${back((f - TAP) / 10)})` }}>
                        <path d="M5 12.5l4.5 4.5L19 7.5" stroke={c[hlFg]} strokeWidth="3" fill="none" strokeLinecap="round" strokeLinejoin="round" />
                      </svg>
                    ) : null}
                    <span style={fit(o.label, { width: 480, max: 40, min: 22, className: `font-bold ${mine && R > 0.2 ? `text-${hlFg}` : 'text-secondary-foreground'}` })}>{o.label}</span>
                  </div>
                  <span style={{ ...tw(`relative text-[40px] font-bold ${mine && pct * R > 0.85 ? `text-${hlFg}` : 'text-secondary-foreground'}`), opacity: clamp(R * 3) }}>{`${shown}%`}</span>
                </div>
              );
            })}
          </div>
          <span style={{ ...tw('text-[30px] text-muted-foreground mt-6 self-center'), opacity: clamp(R * 2) }}>{`${(Math.round(total * R) + Math.max(0, Math.floor((f - TAP - 40) / 9))).toLocaleString('en-US')} ${votesLabel}`}</span>
        </div>

        <div style={{ ...tw('flex absolute w-full h-full'), left: 0, top: 0, opacity: easeOut((f - TAP + 26) / 8) * (1 - easeOut((f - TAP - 18) / 10)) }}>
          {pointer([
            { x: 860, y: 1700 },
            { x: 860, y: 1700, at: ((TAP - 26) / 30) * 1000 },
            { x: CARD.x + 320, y: optY(pi) + OPT_H / 2, at: (TAP / 30) * 1000, click: true },
            { x: 820, y: 1720, at: ((TAP + 28) / 30) * 1000 },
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
