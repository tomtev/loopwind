export const meta = {
  name: 'launch-upvote-climb',
  description: 'Launch-day leaderboard: your product starts sixth, its upvote count races up and the row climbs past the others one by one until it sits at number one, then a solid banner names it product of the day',
  type: 'video',
  size: { width: 1080, height: 1350 },
  video: { fps: 30, duration: 10 },
  props: {
    kicker: 'string?',
    headline: 'string?',
    product: 'string?',
    tagline: 'string?',
    startVotes: 'number?',
    endVotes: 'number?',
    others: '{name: string, tagline: string, votes: number}[]?',
    banner: 'string?',
  },
};

function rgb(c) {
  const h = String(c || '').replace('#', '');
  if (!/^[0-9a-f]{3}([0-9a-f]{3})?$/i.test(h)) return [128, 128, 128];
  const f = h.length === 3 ? h.split('').map((x) => x + x).join('') : h;
  return [0, 2, 4].map((i) => parseInt(f.slice(i, i + 2), 16));
}
const brightness = (c) => { const [r, g, b] = rgb(c); return (0.299 * r + 0.587 * g + 0.114 * b) / 255; };
const alpha = (c, a) => { const [r, g, b] = rgb(c); return `rgba(${r},${g},${b},${a})`; };
const clamp = (v) => Math.max(0, Math.min(1, v));
const ease = (t) => 1 - Math.pow(1 - clamp(t), 3);
const inOut = (t) => { t = clamp(t); return t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2; };
const smooth = (x) => { const t = clamp(x); return t * t * (3 - 2 * t); };

const DEFAULT_OTHERS = [
  { name: 'Patchwork', tagline: 'Design reviews without the meeting', votes: 1012 },
  { name: 'Ledgerly', tagline: 'Bookkeeping that closes itself', votes: 846 },
  { name: 'Orbit Mail', tagline: 'Shared inboxes for small teams', votes: 638 },
  { name: 'Quillbase', tagline: 'Docs your API can read', votes: 402 },
  { name: 'Tidepool', tagline: 'Scheduling across time zones', votes: 287 },
];

const PAD = 64, ROW_H = 128, LIST_Y = 400;

export default function LaunchUpvoteClimb({
  tw, fit, frame, config,
  kicker = 'Launching today',
  headline = 'Thank you for every vote',
  product = 'Fieldnote',
  tagline = 'Research notes that tag themselves',
  startVotes = 164,
  endVotes = 1236,
  others = DEFAULT_OTHERS,
  banner = 'Number one product of the day',
}) {
  const c = config?.colors || {};
  const ms = (frame / 30) * 1000;
  const hl = Math.abs(brightness(c.primary) - brightness(c.card)) > 0.2 ? c.primary : c.foreground;
  const hlBg = Math.abs(brightness(c.primary) - brightness(c.background)) > 0.2 ? c.primary : c.foreground;
  const fade = Math.min(ease(ms / 400), 1 - inOut((ms - 9400) / 550));

  const climb = inOut((ms - 1100) / 5400);
  const votes = Math.round(startVotes + (endVotes - startVotes) * climb);
  const K = 70; // votes over which a swap animates
  const sorted = [...others].sort((a, b) => b.votes - a.votes).slice(0, 5);
  const ourPos = sorted.reduce((a, o) => a + smooth((o.votes - votes) / K + 0.5), 0);
  const rank = sorted.filter((o) => o.votes > votes).length + 1;
  const bannerT = ease((ms - 6900) / 600);
  const upvoted = ms > 900;

  const Row = ({ y, name, line, count, ours, r, icon }) => (
    <div style={{ display: 'flex', alignItems: 'center', position: 'absolute', left: PAD, top: LIST_Y + y, width: 1080 - PAD * 2, height: ROW_H - 12, padding: '0 28px', borderRadius: 22, backgroundColor: ours ? c.card : 'transparent', border: `1px solid ${ours ? c.border : 'transparent'}`, boxShadow: ours ? '0 18px 40px rgba(0,0,0,0.35)' : 'none' }}>
      <span style={{ fontSize: 26, width: 56, color: c['muted-foreground'], fontWeight: 600 }}>{r}</span>
      <div style={{ display: 'flex', width: 72, height: 72, borderRadius: 18, alignItems: 'center', justifyContent: 'center', backgroundColor: ours ? hl : c.muted, marginRight: 24 }}>
        {icon}
      </div>
      <div style={{ display: 'flex', flexDirection: 'column', flex: 1 }}>
        <span style={fit(name, { width: 520, max: 30, min: 18, className: 'font-semibold text-foreground tracking-tight' })}>{name}</span>
        <span style={fit(line, { width: 520, max: 21, min: 13, className: 'text-muted-foreground mt-1' })}>{line}</span>
      </div>
      <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', width: 96, height: 88, borderRadius: 16, backgroundColor: ours && upvoted ? hl : c.muted }}>
        <svg width="22" height="16" viewBox="0 0 22 16"><path d="M11 2 L20 14 H2 Z" fill={ours && upvoted ? c['primary-foreground'] : c.foreground} /></svg>
        <span style={{ fontSize: 22, fontWeight: 700, marginTop: 6, color: ours && upvoted ? c['primary-foreground'] : c.foreground }}>{count.toLocaleString('en-US')}</span>
      </div>
    </div>
  );

  const shapes = [
    <svg width="34" height="34" viewBox="0 0 34 34"><circle cx="17" cy="17" r="12" fill={c['muted-foreground']} /></svg>,
    <svg width="34" height="34" viewBox="0 0 34 34"><rect x="6" y="6" width="22" height="22" rx="4" fill={c['muted-foreground']} /></svg>,
    <svg width="34" height="34" viewBox="0 0 34 34"><path d="M17 4 L30 28 H4 Z" fill={c['muted-foreground']} /></svg>,
    <svg width="34" height="34" viewBox="0 0 34 34"><path d="M6 6 H28 V16 H16 V28 H6 Z" fill={c['muted-foreground']} /></svg>,
    <svg width="34" height="34" viewBox="0 0 34 34"><path d="M4 17 Q10 6 17 17 T30 17" stroke={c['muted-foreground']} strokeWidth="5" fill="none" strokeLinecap="round" /></svg>,
  ];

  return (
    <div style={tw('flex w-full h-full bg-background')}>
      <div style={{ display: 'flex', position: 'relative', width: 1080, height: 1350, opacity: fade }}>
        <div style={{ display: 'flex', flexDirection: 'column', position: 'absolute', left: PAD, top: 72, width: 1080 - PAD * 2 }}>
          <span style={{ ...tw('text-3xl font-medium'), color: hlBg }}>{kicker}</span>
          <span style={{ ...fit(headline, { width: 1080 - PAD * 2, lines: 2, max: 96, min: 44, className: 'font-bold text-foreground tracking-tighter leading-none text-balance' }), marginTop: 12 }}>{headline}</span>
        </div>
        <div style={{ display: 'flex', justifyContent: 'space-between', position: 'absolute', left: PAD + 28, top: LIST_Y - 52, width: 1080 - PAD * 2 - 56 }}>
          <span style={tw('text-2xl font-semibold text-foreground')}>Top products today</span>
          <span style={tw('text-2xl text-muted-foreground')}>Votes</span>
        </div>

        {sorted.map((o, i) => {
          const pos = i + smooth((votes - o.votes) / K + 0.5);
          return <Row key={o.name} y={pos * ROW_H} name={o.name} line={o.tagline} count={o.votes} ours={false} r={i + 1 + (votes > o.votes ? 1 : 0)} icon={shapes[i % shapes.length]} />;
        })}
        <Row y={ourPos * ROW_H} name={product} line={tagline} count={votes} ours r={rank}
          icon={<svg width="36" height="36" viewBox="0 0 36 36"><path d="M8 28 V8 H26 M8 18 H22" stroke={c['primary-foreground']} strokeWidth="5" fill="none" strokeLinecap="round" strokeLinejoin="round" /></svg>} />

        {/* Banner */}
        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 16, position: 'absolute', left: PAD, top: LIST_Y + 6 * ROW_H + 40, width: 1080 - PAD * 2, height: 96, borderRadius: 22, backgroundColor: hlBg, opacity: bannerT, transform: `translateY(${(1 - bannerT) * 24}px)` }}>
          <svg width="30" height="30" viewBox="0 0 30 30"><path d="M15 3 L18.5 11 L27 11.5 L20.5 17 L22.5 25.5 L15 21 L7.5 25.5 L9.5 17 L3 11.5 L11.5 11 Z" fill={hlBg === c.primary ? c['primary-foreground'] : c.background} /></svg>
          <span style={{ ...fit(banner, { width: 800, max: 36, min: 18, className: 'font-bold tracking-tight' }), color: hlBg === c.primary ? c['primary-foreground'] : c.background }}>{banner}</span>
        </div>
      </div>
    </div>
  );
}
