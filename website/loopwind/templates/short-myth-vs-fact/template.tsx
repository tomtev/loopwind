export const meta = {
  name: 'short-myth-vs-fact',
  description: 'A 9:16 myth vs fact short: a big card shows a common myth with a cross, the myth dims, then the card flips over to the fact on the brand colour with a tick, and slides away for the next pair, three times, with a numbered counter and a title at the top. Text stays clear of the bottom fifth and right edge where the app buttons sit',
  type: 'video',
  size: { width: 1080, height: 1920 },
  // 3 pairs x 3300ms + 400ms lead-out
  video: { fps: 30, duration: 10.3 },
  props: {
    title: 'string?',
    mythLabel: 'string?',
    factLabel: 'string?',
    pairs: { type: 'list', label: 'Pairs', optional: true, min: 3, max: 3, item: { myth: 'string', fact: 'string' } },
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
const in3 = (t) => Math.pow(clamp(t), 3);
const inOut = (t) => {
  t = clamp(t);
  return t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2;
};
const back = (t) => {
  t = clamp(t);
  return 1 + 2.4 * Math.pow(t - 1, 3) + 1.4 * Math.pow(t - 1, 2);
};

const PAIR = 3300;
const FLIP_AT = 1500;
const FLIP = 420;

export default function ShortMythVsFact({
  tw,
  fit,
  config,
  frame,
  title = 'SaaS myths, busted',
  mythLabel = 'Myth',
  factLabel = 'Fact',
  pairs = [
    { myth: 'You need a big launch to get users', fact: 'Most of our first 100 came from 12 one-to-one emails' },
    { myth: 'Lower prices mean more customers', fact: 'Raising our price 40% cut churn in half' },
    { myth: 'Build every feature people ask for', fact: 'We shipped 1 in 5 requests and growth went up' },
  ],
}) {
  const c = config.colors;
  const hl = Math.abs(lum(c.primary) - lum(c.background)) > 0.25 ? c.primary : c.foreground;
  const hlFg = hl === c.primary ? c['primary-foreground'] : c.background;
  const ms = (frame / 30) * 1000;
  const list = pairs.slice(0, 3);
  const k = Math.min(list.length - 1, Math.floor(ms / PAIR));
  const local = ms - k * PAIR;
  const last = k === list.length - 1;

  // Card motion: slides in from the right, flips, slides out to the left
  const enter = out3(local / 380);
  const leave = last ? 0 : in3((local - (PAIR - 300)) / 300);
  const endFade = last ? in3((local - (PAIR + 0)) / 400) : 0;
  const flip = clamp((local - FLIP_AT) / FLIP);
  const showFact = flip >= 0.5;
  const sx = Math.max(0.02, Math.abs(Math.cos(inOut(flip) * Math.PI)));
  const lift = Math.sin(inOut(flip) * Math.PI);
  const x = (1 - enter) * 900 - leave * 1000;
  const rot = (1 - enter) * 8 - leave * 8;

  const CW = SAFE_W;
  const CH = 960;
  const pair = list[k];
  const text = showFact ? pair.fact : pair.myth;
  const words = text.split(' ');
  const st = fit(text, { width: CW - 120, lines: 5, max: 104, min: 44, className: 'font-bold tracking-tight leading-[1.1]' });
  const sideStart = showFact ? FLIP_AT + FLIP / 2 : 200;

  const face = (
    <div
      style={{
        ...tw('flex flex-col absolute rounded-[48px] p-[60px] overflow-hidden'),
        left: X0,
        top: 470,
        width: CW,
        height: CH,
        backgroundColor: showFact ? hl : c.card,
        transform: `translateX(${x}px) rotate(${rot}deg) scale(${sx * (1 + 0.06 * lift)}, ${1 + 0.06 * lift})`,
        boxShadow: `0 ${30 + lift * 30}px ${60 + lift * 40}px rgba(0,0,0,${0.3 + 0.15 * lift})`,
        opacity: 1 - endFade,
      }}
    >
      <div style={tw('flex items-center justify-between')}>
        <span style={{ ...fit(showFact ? factLabel : mythLabel, { width: 400, lines: 1, max: 52, min: 28, className: 'font-bold' }), color: showFact ? hlFg : c['muted-foreground'] }}>{showFact ? factLabel : mythLabel}</span>
        <div style={{ ...tw('flex w-24 h-24 rounded-full items-center justify-center'), backgroundColor: showFact ? hlFg : c.muted, transform: `scale(${back((local - sideStart - 250) / 350)})` }}>
          <svg width="52" height="52" viewBox="0 0 24 24">
            {showFact ? (
              <path d="M5 12.5 L10 17.5 L19 7" stroke={hl} strokeWidth="3.2" fill="none" strokeLinecap="round" strokeLinejoin="round" />
            ) : (
              <path d="M6.5 6.5 L17.5 17.5 M17.5 6.5 L6.5 17.5" stroke={c['muted-foreground']} strokeWidth="3.2" fill="none" strokeLinecap="round" />
            )}
          </svg>
        </div>
      </div>
      <div style={tw('flex flex-1 items-center')}>
      <div style={{ ...tw('flex flex-wrap'), width: CW - 120, columnGap: st.fontSize * 0.26 }}>
        {words.map((w, i) => {
          const at = sideStart + 80 + i * 90;
          const t = (local - at) / 200;
          return (
            <span key={i} style={{ ...st, display: 'flex', color: showFact ? hlFg : c['card-foreground'], opacity: t < 0 ? 0 : showFact ? 1 : 1 - 0.55 * out3((local - (FLIP_AT - 280)) / 250), transform: `translateY(${t < 0 ? 24 : (1 - out3(t)) * 24}px)` }}>
              {w}
            </span>
          );
        })}
      </div>
      </div>
    </div>
  );

  const titleIn = out3(ms / 400) * (1 - (last ? in3((local - PAIR) / 400) : 0));
  return (
    <div style={tw('flex w-full h-full bg-background relative overflow-hidden')}>
      <div style={{ ...tw('flex items-end justify-between absolute'), left: X0, top: 250, width: SAFE_W, opacity: titleIn }}>
        <span style={{ ...fit(title, { width: SAFE_W - 200, lines: 2, max: 76, min: 40, className: 'font-bold tracking-tight leading-[1.05]' }), color: c.foreground }}>{title}</span>
        <div style={tw('flex items-baseline')}>
          <span style={{ ...tw('text-7xl font-bold tracking-tight'), color: hl }}>{`${k + 1}`}</span>
          <span style={tw('text-4xl font-bold text-muted-foreground')}>{`/${list.length}`}</span>
        </div>
      </div>
      {/* Progress dots, one per pair */}
      <div style={{ ...tw('flex gap-3 absolute'), left: X0, top: 410, opacity: titleIn }}>
        {list.map((_, i) => (
          <div key={i} style={{ ...tw('flex h-3 rounded-full'), width: i === k ? 80 : 24, backgroundColor: i <= k ? hl : c.muted }} />
        ))}
      </div>
      {face}
    </div>
  );
}
