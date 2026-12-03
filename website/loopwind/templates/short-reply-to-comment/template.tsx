export const meta = {
  name: 'short-reply-to-comment',
  description: 'A 9:16 reply-to-comment short: a viewer comment card pops up big in the middle, then shrinks into the top corner like a pinned reply, and the answer builds underneath: three pricing tiers rise with counting prices while captions pop word by word, the top tier lights up as the anchor and a tap marks the middle one as the pick. Text stays clear of the bottom fifth and right edge where the app buttons sit',
  type: 'video',
  size: { width: 1080, height: 1920 },
  video: { fps: 30, duration: 10.5 },
  props: {
    commenter: 'string?',
    comment: 'text?',
    replyLabel: 'string?',
    tiers: { type: 'list', label: 'Tiers', optional: true, min: 3, max: 3, item: { name: 'string', price: 'number', note: 'string' } },
    pickLabel: 'string?',
    captions: 'string[]?',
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
const inOut = (t) => {
  t = clamp(t);
  return t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2;
};
const back = (t) => {
  t = clamp(t);
  return 1 + 2.4 * Math.pow(t - 1, 3) + 1.4 * Math.pow(t - 1, 2);
};

// Caption windows (ms)
const CAP = [
  [2500, 4700],
  [4800, 7000],
  [7100, 9900],
];

export default function ShortReplyToComment({
  tw,
  fit,
  config,
  frame,
  count,
  pointer,
  commenter = 'devon.builds',
  comment = 'how do you even price a SaaS when you have zero users yet??',
  replyLabel = 'Reply to devon.builds',
  tiers = [
    { name: 'Starter', price: 12, note: '1 seat' },
    { name: 'Team', price: 39, note: '5 seats' },
    { name: 'Scale', price: 129, note: 'Unlimited' },
  ],
  pickLabel = 'Most pick this',
  captions = ['start with three tiers. always three.', 'the top one is there to make the middle look cheap', 'and the middle is the one people actually buy'],
}) {
  const c = config.colors;
  const hl = Math.abs(lum(c.primary) - lum(c.background)) > 0.25 ? c.primary : c.foreground;
  const hlFg = hl === c.primary ? c['primary-foreground'] : c.background;
  const capShadow = lum(c.foreground) > 0.5 ? '0 5px 0 rgba(0,0,0,0.55), 0 0 22px rgba(0,0,0,0.45)' : 'none';
  const ms = (frame / 30) * 1000;
  const fadeAll = in2((ms - 10100) / 400);

  // ---- Comment card: big in the middle, then pinned small at the top ----
  const cardIn = back(ms / 420);
  const dock = inOut((ms - 1800) / 600);
  const CW = SAFE_W;
  const cardScale = (0.6 + 0.4 * cardIn) * (1 - 0.3 * dock);
  const cardTop = 640 + (230 - 640) * dock;
  const likes = Math.round(out3((ms - 500) / 1000) * 248);

  const card = (
    <div style={{ ...tw('flex flex-col absolute'), left: X0, top: cardTop, width: CW, transform: `scale(${cardScale})`, transformOrigin: '0% 0%', opacity: cardIn > 0 ? 1 : 0 }}>
      <span style={{ ...fit(replyLabel, { width: CW, lines: 1, max: 34, min: 22, className: 'font-bold' }), color: c['muted-foreground'], marginBottom: 14, marginLeft: 8 }}>{replyLabel}</span>
      <div style={{ ...tw('flex gap-6 p-9 rounded-[36px] bg-card'), boxShadow: '0 30px 60px rgba(0,0,0,0.3)' }}>
        <div style={{ ...tw('flex w-24 h-24 rounded-full items-center justify-center bg-muted') }}>
          <span style={tw('text-4xl font-bold text-muted-foreground')}>{commenter.slice(0, 1).toUpperCase()}</span>
        </div>
        <div style={tw('flex flex-col flex-1')}>
          <span style={tw('text-3xl font-bold text-muted-foreground')}>{commenter}</span>
          <span style={{ ...fit(comment, { width: CW - 72 - 96 - 24 - 90, lines: 3, max: 52, min: 30, className: 'font-bold tracking-tight leading-[1.2]' }), color: c['card-foreground'], marginTop: 8 }}>{comment}</span>
        </div>
        <div style={tw('flex flex-col items-center gap-2 pt-2')}>
          <svg width="44" height="44" viewBox="0 0 24 24">
            <path d="M12 20.5 C7 16.8 3.5 13.6 3.5 9.6 A4.3 4.3 0 0 1 12 7.4 A4.3 4.3 0 0 1 20.5 9.6 C20.5 13.6 17 16.8 12 20.5 Z" fill={c['muted-foreground']} />
          </svg>
          <span style={tw('text-2xl text-muted-foreground')}>{`${likes}`}</span>
        </div>
      </div>
    </div>
  );

  // ---- The answer: three tiers rising ----
  const TW = 262;
  const gap = (SAFE_W - 3 * TW) / 2;
  const baseY = 1190;
  const heights = [380, 500, 640];
  const anchor = out3((ms - (CAP[1][0] + 900)) / 300);
  const pickAt = CAP[2][0] + 1100;
  const pick = back((ms - pickAt) / 380);
  const tiersEl = tiers.slice(0, 3).map((t, i) => {
    const rise = back((ms - 2550 - i * 150) / 520);
    const h = heights[i];
    const isTop = i === 2;
    const isPick = i === 1;
    const lit = (isTop && anchor > 0.5 && pick <= 0) || (isPick && pick > 0);
    return (
      <div key={i} style={{ ...tw('flex flex-col absolute rounded-[32px] p-7 overflow-hidden'), left: X0 + i * (TW + gap), top: baseY - h, width: TW, height: h, backgroundColor: lit ? hl : c.card, opacity: rise > 0 ? 1 : 0, transform: `translateY(${(1 - rise) * 260}px) scale(${isPick ? 1 + 0.06 * pick : 1})`, transformOrigin: '50% 100%', boxShadow: '0 24px 48px rgba(0,0,0,0.28)' }}>
        <span style={{ ...fit(t.name, { width: TW - 56, lines: 1, max: 36, min: 20, className: 'font-bold' }), color: lit ? hlFg : c['muted-foreground'] }}>{t.name}</span>
        <div style={{ ...tw('flex items-baseline mt-2 font-bold tracking-tight'), fontSize: 64, color: lit ? hlFg : c['card-foreground'] }}>
          {count(Number(t.price), { start: 2700 + i * 150, duration: 900, prefix: '$' })}
        </div>
        <span style={{ ...tw('text-2xl'), color: lit ? hlFg : c['muted-foreground'], opacity: 0.85 }}>{`${t.note} · /mo`}</span>
      </div>
    );
  });

  // Solid label over the picked tier
  const pickEl = (
    <div style={{ ...tw('flex absolute px-6 py-3 rounded-2xl bg-foreground'), left: X0 + TW + gap + 6, top: baseY - heights[1] - 82, opacity: pick > 0 ? 1 : 0, transform: `translateY(${(1 - pick) * 30}px)` }}>
      <span style={{ ...fit(pickLabel, { width: TW - 60, lines: 1, max: 30, min: 18, className: 'font-bold' }), color: c.background }}>{pickLabel}</span>
    </div>
  );

  // ---- Captions: word by word under the tiers ----
  const ci = CAP.findIndex(([a, b]) => ms >= a && ms < b);
  let caption = null;
  if (ci >= 0) {
    const [a, b] = CAP[ci];
    const text = captions[ci] || '';
    const words = text.split(' ');
    const st = fit(text, { width: SAFE_W, lines: 2, max: 74, min: 40, className: 'font-bold tracking-tight leading-[1.12]' });
    const leave = in2((ms - (b - 160)) / 160);
    caption = (
      <div style={{ ...tw('flex flex-wrap justify-center absolute'), left: X0, top: 1260, width: SAFE_W, columnGap: st.fontSize * 0.26, opacity: 1 - leave }}>
        {words.map((w, i) => {
          const at = a + i * 130;
          const t = (ms - at) / 180;
          const on = ms >= at && ms < at + 130 + (i === words.length - 1 ? 300 : 0);
          return (
            <span key={i} style={{ ...st, display: 'flex', color: on ? hl : c.foreground, opacity: t < 0 ? 0 : 1, transform: `scale(${t < 0 ? 0.4 : 0.55 + 0.45 * back(t)})`, textShadow: capShadow }}>
              {w}
            </span>
          );
        })}
      </div>
    );
  }

  return (
    <div style={tw('flex w-full h-full bg-background relative overflow-hidden')}>
      <div style={{ ...tw('flex absolute inset-0'), opacity: 1 - fadeAll }}>
        {tiersEl}
        {pickEl}
        {card}
        {caption}
        <div style={{ ...tw('flex absolute inset-0'), opacity: clamp((ms - (pickAt - 900)) / 200) * (1 - clamp((ms - (pickAt + 700)) / 250)) }}>
        {pointer(
          [
            { x: 820, y: 1500 },
            { x: 820, y: 1500, at: pickAt - 700 },
            { x: X0 + TW + gap + TW / 2, y: baseY - 140, at: pickAt, click: true },
            { x: 840, y: 1720, at: pickAt + 900 },
          ],
          { type: 'touch', size: 46 }
        )}
        </div>
      </div>
    </div>
  );
}
