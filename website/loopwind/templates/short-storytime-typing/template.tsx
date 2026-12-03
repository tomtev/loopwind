export const meta = {
  name: 'short-storytime-typing',
  description: 'A 9:16 storytime short told as a chat: the story title pops in word by word, then each message is preceded by a bouncing three-dot typing indicator before its bubble pops in, the thread growing upwards as the story unfolds, with the punchline landing in the brand colour. Text stays clear of the bottom fifth and right edge where the app buttons sit',
  type: 'video',
  size: { width: 1080, height: 1920 },
  video: { fps: 30, duration: 11 },
  props: {
    title: 'string?',
    them: 'string?',
    messages: { type: 'list', label: 'Messages', optional: true, min: 3, max: 7, item: { me: 'boolean', text: 'string' } },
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

const INTRO = 1300;
const TYPE = 650;
const MSG = 1300;

export default function ShortStorytimeTyping({
  tw,
  fit,
  config,
  frame,
  title = 'storytime: the customer email that saved my startup',
  them = 'Priya, our biggest customer',
  messages = [
    { me: false, text: 'hey. we are cancelling at the end of the month' },
    { me: true, text: 'oh no. can I ask what went wrong?' },
    { me: false, text: 'honestly? your export takes 40 minutes' },
    { me: true, text: 'give me 48 hours' },
    { me: false, text: '…ok. 48 hours' },
    { me: true, text: 'shipped it. now it takes 9 seconds' },
    { me: false, text: 'ok we are staying. and upgrading' },
  ],
}) {
  const c = config.colors;
  const hl = Math.abs(lum(c.primary) - lum(c.background)) > 0.25 ? c.primary : c.foreground;
  const hlFg = hl === c.primary ? c['primary-foreground'] : c.background;
  const capShadow = lum(c.foreground) > 0.5 ? '0 5px 0 rgba(0,0,0,0.55), 0 0 22px rgba(0,0,0,0.45)' : 'none';
  const ms = (frame / 30) * 1000;
  const list = messages.slice(0, 7);
  const n = list.length;
  const endAt = INTRO + n * MSG;
  const endFade = in2((ms - (endAt + 200)) / 400);

  // Title: big at first, then it settles to the top as the chat starts
  const words = title.split(' ');
  const st = fit(title, { width: SAFE_W - 60, lines: 3, max: 96, min: 44, className: 'font-bold tracking-tight leading-[1.08]' });
  const settle = out3((ms - (INTRO - 300)) / 500);
  const titleScale = 1 - 0.42 * settle;
  const titleY = 620 + (210 - 620) * settle;

  // Bubble size: one size for every message, so the thread reads evenly
  const BW = 640;
  const fs = Math.min(...list.map((m) => fit(m.text, { width: BW - 72, lines: 3, max: 46, min: 30, className: 'font-bold leading-[1.25]' }).fontSize));

  const Dots = ({ me, t }) => (
    <div style={{ ...tw('flex items-center gap-3 px-8 rounded-[36px]'), height: 84, backgroundColor: me ? hl : c.card, transform: `scale(${0.6 + 0.4 * back(t / 200)})`, transformOrigin: me ? '100% 100%' : '0% 100%' }}>
      {[0, 1, 2].map((i) => (
        <div key={i} style={{ ...tw('flex w-4 h-4 rounded-full'), backgroundColor: me ? hlFg : c['muted-foreground'], opacity: 0.5 + 0.5 * Math.max(0, Math.sin((ms / 140 - i * 0.9))), transform: `translateY(${-Math.max(0, Math.sin(ms / 140 - i * 0.9)) * 8}px)` }} />
      ))}
    </div>
  );

  // Exact bubble heights (lines found with fit at the shared size), so the thread can scroll smoothly
  const PAD_Y = 24;
  const GAP = 24;
  // Lines each message wraps to at the shared size: from the size at which it would fill one line
  // (an independent fit, so it resolves in the same measuring pass)
  const lineCount = (text) => {
    const one = fit(text, { width: BW - 72, lines: 1, max: 400, min: 4, className: 'font-bold' }).fontSize;
    const ratio = fs / one;
    return ratio <= 1 ? 1 : ratio <= 1.85 ? 2 : 3;
  };
  const DOTS_H = 84;
  const heights = list.map((m) => lineCount(m.text) * fs * 1.25 + PAD_Y * 2);

  // Current height of each slot (typing dots grow, then become the bubble)
  const slots = [];
  list.forEach((m, i) => {
    const local = ms - (INTRO + i * MSG);
    if (local < 0) return;
    const typing = local < TYPE;
    const t = local - TYPE;
    const h = typing ? DOTS_H * out3(local / 220) : DOTS_H + (heights[i] - DOTS_H) * out3(t / 260);
    slots.push({ i, m, typing, local, t, h });
  });
  const BOTTOM = 1500 - 470;
  let y = BOTTOM;
  const placed = slots
    .slice()
    .reverse()
    .map((s) => {
      y -= s.h;
      const top = y;
      y -= GAP;
      return { ...s, top };
    });

  const items = placed.map(({ i, m, typing, local, t, top }) => {
    const me = !!m.me;
    const last = i === n - 1;
    const pos = me ? { right: 0 } : { left: 0 };
    if (typing)
      return (
        <div key={`t${i}`} style={{ ...tw('flex absolute'), top, ...pos }}>
          <Dots me={me} t={local} />
        </div>
      );
    return (
      <div key={`m${i}`} style={{ ...tw('flex absolute px-9 rounded-[36px]'), top, ...pos, maxWidth: BW, paddingTop: PAD_Y, paddingBottom: PAD_Y, backgroundColor: me ? hl : last ? c.foreground : c.card, transform: `scale(${0.7 + 0.3 * back(t / 260)})`, transformOrigin: me ? '100% 100%' : '0% 100%', boxShadow: '0 12px 24px rgba(0,0,0,0.2)' }}>
        <span style={{ ...tw('font-bold'), fontSize: fs, lineHeight: 1.25, color: me ? hlFg : last ? c.background : c['card-foreground'] }}>{m.text}</span>
      </div>
    );
  });

  return (
    <div style={tw('flex w-full h-full bg-background relative overflow-hidden')}>
      <div style={{ ...tw('flex absolute inset-0'), opacity: 1 - endFade }}>
        {/* Thread: grows up from the bottom of the safe area */}
        <div style={{ ...tw('flex absolute overflow-hidden'), left: X0, top: 470, width: SAFE_W, height: 1600 - 470 }}>
          {items}
        </div>
        {/* Fade the oldest messages out under the title */}
        <div style={{ ...tw('flex absolute'), left: 0, top: 460, width: 1080, height: 140, backgroundImage: `linear-gradient(to bottom, ${c.background}, ${c.background}00)` }} />
        <div style={{ ...tw('flex absolute bg-background'), left: 0, top: 0, width: 1080, height: 460 }} />

        {/* Title */}
        <div style={{ ...tw('flex flex-col absolute'), left: X0, top: titleY, width: SAFE_W, transform: `scale(${titleScale})`, transformOrigin: '0% 0%' }}>
          <div style={{ ...tw('flex flex-wrap'), width: SAFE_W, columnGap: st.fontSize * 0.26 }}>
            {words.map((w, i) => {
              const at = 60 + i * 90;
              const t = (ms - at) / 180;
              return (
                <span key={i} style={{ ...st, display: 'flex', color: i === 0 ? hl : c.foreground, opacity: t < 0 ? 0 : 1, transform: `scale(${t < 0 ? 0.4 : 0.55 + 0.45 * back(t)})`, textShadow: capShadow }}>
                  {w}
                </span>
              );
            })}
          </div>
        </div>
        {/* Who we are talking to */}
        <div style={{ ...tw('flex items-center gap-4 absolute'), left: X0, top: 400, opacity: out3((ms - INTRO + 100) / 300) }}>
          <div style={tw('flex w-12 h-12 rounded-full bg-muted items-center justify-center')}>
            <span style={tw('text-2xl font-bold text-muted-foreground')}>{them.slice(0, 1)}</span>
          </div>
          <span style={{ ...fit(them, { width: 700, lines: 1, max: 30, min: 20, className: 'font-bold' }), color: c['muted-foreground'] }}>{them}</span>
        </div>
      </div>
    </div>
  );
}
