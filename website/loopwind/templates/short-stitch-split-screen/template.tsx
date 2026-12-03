export const meta = {
  name: 'short-stitch-split-screen',
  description: 'A 9:16 stitch-style response short: the original clip plays full screen with its hot take popping in as captions, then it pauses and shrinks into the top half while the response takes the bottom half: a signups-by-channel chart whose bars grow and one channel lights up with a counting share, with the reply captions popping word by word on the seam between the two. Text stays clear of the bottom fifth and right edge where the app buttons sit',
  type: 'video',
  size: { width: 1080, height: 1920 },
  video: { fps: 30, duration: 10 },
  props: {
    original: 'string?',
    take: 'string?',
    replies: 'string[]?',
    chartTitle: 'string?',
    channels: { type: 'list', label: 'Channels', optional: true, min: 3, max: 5, item: { name: 'string', share: 'number' } },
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

const SPLIT_AT = 2700;
const SEAM = 880;
const REPLY = [
  [3300, 5300],
  [5400, 7400],
  [7500, 9500],
];

export default function ShortStitchSplitScreen({
  tw,
  fit,
  config,
  frame,
  count,
  original = '@growthwithgreg',
  take = 'you do NOT need analytics before your first 1,000 users',
  replies = ['respectfully… we checked at user 40', 'one channel brought most of our signups', 'we would have missed it without the numbers'],
  chartTitle = 'Signups by channel · first 40 users',
  channels = [
    { name: 'Newsletter swaps', share: 62 },
    { name: 'Cold DMs', share: 18 },
    { name: 'Launch directories', share: 12 },
    { name: 'Blog posts', share: 8 },
  ],
}) {
  const c = config.colors;
  const hl = Math.abs(lum(c.primary) - lum(c.background)) > 0.25 ? c.primary : c.foreground;
  const hlFg = hl === c.primary ? c['primary-foreground'] : c.background;
  const capShadow = lum(c.foreground) > 0.5 ? '0 5px 0 rgba(0,0,0,0.55), 0 0 22px rgba(0,0,0,0.45)' : 'none';
  const ms = (frame / 30) * 1000;
  const split = inOut((ms - SPLIT_AT) / 600);
  const endFade = in2((ms - 9600) / 400);

  // ---- Original clip: full screen, then the top half ----
  const clipH = 1920 + (SEAM - 1920) * split;
  const words = take.split(' ');
  const st = fit(take, { width: SAFE_W, lines: 4, max: 104, min: 48, className: 'font-bold tracking-tight leading-[1.1]' });
  const scale = 1 - 0.42 * split;
  const playhead = ms < SPLIT_AT ? ms / SPLIT_AT : 1;
  const paused = split > 0.5;

  const clip = (
    <div style={{ ...tw('flex absolute overflow-hidden bg-card'), left: 0, top: 0, width: 1080, height: clipH, opacity: out3(ms / 250) }}>
      {/* The clip's own content, scaled to fit as it shrinks */}
      <div style={{ ...tw('flex flex-col absolute'), left: 0, top: 0, width: 1080, height: 1920, transform: `scale(${scale})`, transformOrigin: '50% 0%', opacity: 1 - 0.35 * split }}>
        <div style={{ ...tw('flex items-center gap-5 absolute'), left: X0, top: 240 }}>
          <div style={tw('flex w-20 h-20 rounded-full bg-muted items-center justify-center')}>
            <span style={tw('text-4xl font-bold text-muted-foreground')}>{original.replace('@', '').slice(0, 1).toUpperCase()}</span>
          </div>
          <span style={tw('text-4xl font-bold text-card-foreground')}>{original}</span>
        </div>
        <div style={{ ...tw('flex flex-wrap absolute'), left: X0, top: 640, width: SAFE_W, columnGap: st.fontSize * 0.26 }}>
          {words.map((w, i) => {
            const at = 250 + i * 150;
            const t = (ms - at) / 180;
            const loud = w === w.toUpperCase() && /[A-Z]/.test(w);
            return (
              <span key={i} style={{ ...st, display: 'flex', color: loud ? hl : c['card-foreground'], opacity: t < 0 ? 0 : 1, transform: `scale(${t < 0 ? 0.4 : 0.55 + 0.45 * back(t)})` }}>
                {w}
              </span>
            );
          })}
        </div>
      </div>
      {/* Clip scrubber and pause badge */}
      <div style={{ ...tw('flex absolute h-2 bg-border'), left: 0, bottom: 0, width: 1080 }}>
        <div style={{ ...tw('flex h-2'), width: `${playhead * 100}%`, backgroundColor: c['card-foreground'] }} />
      </div>
      <div style={{ ...tw('flex items-center justify-center absolute rounded-full bg-foreground'), left: 540 - 60, top: SEAM - 200, width: 120, height: 120, opacity: paused ? out3((ms - SPLIT_AT - 400) / 300) * 0.9 : 0 }}>
        <div style={tw('flex gap-4')}>
          <div style={tw('flex w-4 h-12 rounded-sm bg-background')} />
          <div style={tw('flex w-4 h-12 rounded-sm bg-background')} />
        </div>
      </div>
    </div>
  );

  // ---- Response: the chart in the bottom half ----
  const resp = out3((ms - SPLIT_AT - 300) / 500);
  const list = channels.slice(0, 5);
  const maxShare = Math.max(...list.map((x) => Number(x.share)));
  const barW = SAFE_W - 140;
  const lightAt = REPLY[1][0] + 300;
  const response = (
    <div style={{ ...tw('flex flex-col absolute'), left: X0, top: SEAM + 150, width: SAFE_W, opacity: resp, transform: `translateY(${(1 - resp) * 80}px)` }}>
      <span style={fit(chartTitle, { width: SAFE_W, lines: 1, max: 34, min: 20, className: 'font-bold text-muted-foreground' })}>{chartTitle}</span>
      <div style={tw('flex flex-col gap-8 mt-10')}>
        {list.map((ch, i) => {
          const g = out3((ms - SPLIT_AT - 600 - i * 120) / 700);
          const lit = i === 0 && ms > lightAt;
          return (
            <div key={i} style={tw('flex flex-col gap-2')}>
              <div style={tw('flex justify-between items-baseline')}>
                <span style={{ ...fit(ch.name, { width: barW, lines: 1, max: 38, min: 22, className: 'font-bold' }), color: lit ? hl : c.foreground }}>{ch.name}</span>
                <div style={{ ...tw('flex text-4xl font-bold'), color: lit ? hl : c['muted-foreground'] }}>
                  {i === 0 ? count(Number(ch.share), { start: SPLIT_AT + 600, duration: 900, suffix: '%' }) : `${ch.share}%`}
                </div>
              </div>
              <div style={tw('flex h-9 rounded-full bg-muted')}>
                <div style={{ ...tw('flex h-9 rounded-full'), width: `${(Number(ch.share) / maxShare) * 100 * g}%`, backgroundColor: lit ? hl : c['muted-foreground'], opacity: lit ? 1 : 0.5 }} />
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );

  // ---- Reply captions on the seam ----
  const ri = REPLY.findIndex(([a, b]) => ms >= a && ms < b);
  let cap = null;
  if (ri >= 0) {
    const [a, b] = REPLY[ri];
    const text = replies[ri] || '';
    const ws = text.split(' ');
    const cs = fit(text, { width: SAFE_W - 64, lines: 2, max: 62, min: 34, className: 'font-bold tracking-tight leading-[1.12]' });
    const leave = in2((ms - (b - 150)) / 150);
    cap = (
      <div style={{ ...tw('flex flex-wrap justify-center absolute px-8 py-5 rounded-3xl bg-foreground'), left: X0, top: SEAM - 70, width: SAFE_W, columnGap: cs.fontSize * 0.26, opacity: 1 - leave, transform: `scale(${0.8 + 0.2 * back((ms - a) / 260)})`, boxShadow: '0 20px 40px rgba(0,0,0,0.35)' }}>
        {ws.map((w, i) => {
          const at = a + 60 + i * 120;
          const t = (ms - at) / 160;
          return (
            <span key={i} style={{ ...cs, display: 'flex', color: c.background, opacity: t < 0 ? 0 : 1, transform: `translateY(${t < 0 ? 10 : (1 - out3(t)) * 10}px)` }}>
              {w}
            </span>
          );
        })}
      </div>
    );
  }

  // Stitch label before the split
  const label = 1 - out3((ms - SPLIT_AT) / 300);

  return (
    <div style={tw('flex w-full h-full bg-background relative overflow-hidden')}>
      <div style={{ ...tw('flex absolute inset-0'), opacity: 1 - endFade }}>
        {response}
        {clip}
        <div style={{ ...tw('flex absolute px-6 py-3 rounded-2xl bg-foreground'), left: X0, top: 140, opacity: label * out3(ms / 250) }}>
          <span style={{ ...fit(`Stitch with ${original}`, { width: SAFE_W - 48, lines: 1, max: 30, min: 20, className: 'font-bold' }), color: c.background }}>{`Stitch with ${original}`}</span>
        </div>
        {cap}
      </div>
    </div>
  );
}
