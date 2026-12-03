export const meta = {
  name: 'feed-poll-results',
  description: 'A square poll post: a finger taps an answer, then the results come in. Bars grow to each option\'s share, the percentages and the vote total count up, and the winning answer fills with the brand colour. The bars empty again at the end, so it loops.',
  type: 'video',
  size: { width: 1080, height: 1080 },
  video: { fps: 30, duration: 9 },
  props: {
    author: 'string?',
    handle: 'string?',
    question: 'string?',
    options: '{label: string, votes: number}[]?',
    pick: 'number?',
    footer: 'string?',
    hint: 'string?',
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

const defaultOptions = [
  { label: 'Fully remote', votes: 1043 },
  { label: 'Hybrid, 2–3 office days', votes: 812 },
  { label: 'Office first', votes: 297 },
  { label: 'Depends on the team', votes: 329 },
];

export default function FeedPollResults({
  tw,
  fit,
  frame,
  config,
  counter,
  pointer,
  author = 'Tomas Berg',
  handle = 'Engineering lead at Ostrand',
  question = 'Where does your team do its best work in 2027?',
  options = defaultOptions,
  pick = 0,
  footer = 'Final results',
  hint = 'Tap an answer to see the results',
}) {
  const c = config.colors;
  const hl = Math.abs(brightness(c.primary) - brightness(c.card)) > 0.25 ? c.primary : c.foreground;
  const hlFg = hl === c.primary ? c['primary-foreground'] : c.card;
  const ms = (frame / 30) * 1000;
  const list = options.slice(0, 5);
  const total = list.reduce((s, o) => s + (o.votes || 0), 0) || 1;
  const maxShare = Math.max(...list.map((o) => (o.votes || 0) / total)) || 1;
  const best = list.reduce((b, o, i) => ((o.votes || 0) > (list[b].votes || 0) ? i : b), 0);

  const TAP = 1300;
  const picked = out((ms - TAP - 80) / 300) * (1 - inOut((ms - 7700) / 500));
  const grow = inOut((ms - 2000) / 1300) * (1 - inOut((ms - 7500) / 900));
  const pctIn = out((ms - 1900) / 400) * (1 - inOut((ms - 7600) / 500));
  const radioIn = 1 - pctIn;
  const rowBg = c.muted;
  const rest = mix(c.muted, c['muted-foreground'], 0.28);

  const ROW = 92;
  const GAP = 16;
  const CARD_L = 80;
  const CARD_T = 90;
  const PAD = 56;
  const rowsTop = 440;

  return (
    <div style={tw('flex w-full h-full bg-background relative overflow-hidden')}>
      <div style={{ ...tw('flex flex-col absolute rounded-[40px] bg-card border border-border'), left: CARD_L, top: CARD_T, width: 920, height: 900, padding: PAD, boxShadow: '0 30px 80px rgba(0,0,0,0.25)' }}>
        <div style={tw('flex items-center gap-5')}>
          <div style={tw('flex w-20 h-20 rounded-full bg-muted items-center justify-center')}>
            <span style={tw('text-3xl font-bold text-foreground')}>{author.split(/\s+/).map((p) => p.charAt(0)).slice(0, 2).join('')}</span>
          </div>
          <div style={tw('flex flex-col')}>
            <span style={fit(author, { width: 600, max: 32, min: 20, className: 'font-bold text-card-foreground' })}>{author}</span>
            <span style={fit(handle, { width: 600, max: 24, min: 16, className: 'text-muted-foreground' })}>{handle}</span>
          </div>
        </div>
        <div style={{ ...tw('flex mt-8'), width: 808, height: 130 }}>
          <span style={fit(question, { width: 808, height: 130, lines: 2, max: 50, min: 28, className: 'font-bold tracking-tight text-card-foreground text-balance', lineHeight: 1.12 })}>{question}</span>
        </div>
      </div>

      {list.map((o, i) => {
        const share = (o.votes || 0) / total;
        const w = (share / maxShare) * 0.97 * grow;
        const win = i === best;
        const top = CARD_T + rowsTop - 110 + i * (ROW + GAP);
        const left = CARD_L + PAD;
        const width = 920 - PAD * 2;
        const isPick = i === pick;
        const label = fit(o.label, { width: width - 220, max: 30, min: 18, className: 'font-semibold' });
        const pct = Math.round(share * 100 * grow);
        return (
          <div key={i} style={{ ...tw('flex absolute rounded-2xl overflow-hidden'), left, top, width, height: ROW, backgroundColor: rowBg }}>
            <div style={{ ...tw('flex absolute rounded-2xl'), left: 0, top: 0, height: ROW, width: width * w, backgroundColor: win ? hl : rest }} />
            {/* Radio */}
            <div style={{ ...tw('flex absolute items-center justify-center rounded-full'), left: 28, top: ROW / 2 - 18, width: 36, height: 36, opacity: radioIn, border: `3px solid ${isPick && picked > 0.5 ? hl : c.border}`, backgroundColor: isPick ? mix(c.muted, hl, picked) : 'transparent' }}>
              <svg width="22" height="22" viewBox="0 0 24 24" style={{ opacity: isPick ? picked : 0 }}>
                <path d="M5 12.5 L10 17 L19 7" stroke={hlFg} strokeWidth="3.4" fill="none" strokeLinecap="round" strokeLinejoin="round" />
              </svg>
            </div>
            {/* Label: plain, then the part over a winning bar in the contrast colour */}
            {[0, 1].map((layer) => (
              <div
                key={layer}
                style={{
                  ...tw('flex absolute items-center justify-between'),
                  left: 0,
                  top: 0,
                  width,
                  height: ROW,
                  paddingLeft: 28 + 54 * radioIn,
                  paddingRight: 30,
                  color: layer && win ? hlFg : c['card-foreground'],
                  clipPath: layer ? `inset(0 ${(1 - w) * 100}% 0 0)` : 'none',
                  display: layer && !win ? 'none' : 'flex',
                }}
              >
                <span style={label}>{o.label}</span>
                <span style={{ fontSize: 34, fontWeight: 700, opacity: pctIn, letterSpacing: -1 }}>{`${pct}%`}</span>
              </div>
            ))}
          </div>
        );
      })}

      <div style={{ ...tw('flex absolute items-center justify-between'), left: CARD_L + PAD, top: CARD_T + 900 - PAD - 36, width: 920 - PAD * 2 }}>
        <span style={{ ...tw('absolute text-2xl text-muted-foreground'), left: 0, opacity: radioIn }}>{hint}</span>
        <div style={{ ...tw('flex items-center text-2xl text-muted-foreground'), opacity: pctIn }}>
          <div style={tw('flex font-semibold text-card-foreground')}>{counter(Math.round(total * grow), { previous: Math.round(total * inOut((ms - 33 - 2000) / 1300) * (1 - inOut((ms - 33 - 7500) / 900))) })}</div>
          <span style={{ marginLeft: 10 }}>votes</span>
        </div>
        <span style={{ ...fit(footer, { width: 400, max: 24, min: 16, className: 'text-muted-foreground text-right' }), opacity: pctIn }}>{footer}</span>
      </div>

      {pointer(
        [
          { x: 1180, y: 1180 },
          { x: 1180, y: 1180, at: 300 },
          { x: CARD_L + PAD + 46, y: CARD_T + rowsTop - 110 + pick * (ROW + GAP) + ROW / 2, at: TAP, click: true },
          { x: 1200, y: 1200, at: 2300 },
        ],
        { type: 'touch', size: 60, color: c.foreground, outline: c.background, rippleColor: hl }
      )}
    </div>
  );
}
