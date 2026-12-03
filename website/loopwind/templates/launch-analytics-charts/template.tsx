export const meta = {
  name: 'launch-analytics-charts',
  description: 'Analytics launch: four dashboard cards draw themselves one after another (a two-line trend, channel bars, a plan-mix donut and an activation funnel) with their numbers counting up, beside the headline and three feature lines',
  type: 'video',
  size: { width: 1920, height: 1080 },
  video: { fps: 30, duration: 10 },
  props: {
    kicker: 'string?',
    headline: 'string?',
    points: 'string[]?',
    activeUsers: 'number?',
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

const CARD_W = 530, CARD_H = 404, GX = 700, GY = 130, GAP = 32;
const IW = CARD_W - 64, IH = 230;

const pathLen = (pts) => pts.reduce((a, p, i) => (i ? a + Math.hypot(p[0] - pts[i - 1][0], p[1] - pts[i - 1][1]) : 0), 0);
const toPath = (pts) => pts.map((p, i) => `${i ? 'L' : 'M'}${p[0].toFixed(1)} ${p[1].toFixed(1)}`).join(' ');

export default function LaunchAnalyticsCharts({
  tw, fit, frame, config, counter,
  kicker = 'Introducing Pulse Analytics',
  headline = 'See what your users actually do',
  points = ['Live dashboards, no SQL', 'Funnels from any event', 'Shareable in one link'],
  activeUsers = 48210,
}) {
  const c = config?.colors || {};
  const ms = (frame / 30) * 1000;
  const hl = Math.abs(brightness(c.primary) - brightness(c.card)) > 0.2 ? c.primary : c.foreground;
  const hlBg = Math.abs(brightness(c.primary) - brightness(c.background)) > 0.2 ? c.primary : c.foreground;
  const undo = inOut((ms - 8700) / 700);
  const d = (start, dur) => inOut((ms - start) / dur) * (1 - undo);
  const prev = (start, dur) => inOut((ms - 33 - start) / dur) * (1 - inOut((ms - 33 - 8700) / 700));

  const card = (i) => ({ x: GX + (i % 2) * (CARD_W + GAP), y: GY + Math.floor(i / 2) * (CARD_H + GAP) });

  // 1. Line chart
  const cur = [22, 28, 26, 34, 38, 36, 45, 52, 50, 61, 66, 74];
  const old = [18, 20, 23, 22, 26, 27, 29, 31, 30, 34, 36, 38];
  const pts = (arr) => arr.map((v, i) => [(i / (arr.length - 1)) * IW, IH - (v / 80) * IH]);
  const curPts = pts(cur), oldPts = pts(old);
  const curLen = pathLen(curPts), oldLen = pathLen(oldPts);
  const lineT = d(500, 1600);
  // 2. Bars
  const bars = [62, 88, 45, 70, 34, 52, 28];
  const barLabels = ['Search', 'Direct', 'Social', 'Referral', 'Email', 'Ads', 'Other'];
  // 3. Donut
  const mix = [0.46, 0.34, 0.2];
  const R = 86, CIRC = 2 * Math.PI * R;
  // 4. Funnel
  const funnel = [['Visited', 100], ['Signed up', 62], ['Created project', 41], ['Invited a teammate', 23]];

  const Card = ({ i, title, value, children }) => {
    const p = card(i);
    return (
      <div style={{ ...tw('flex flex-col bg-card border border-border rounded-3xl p-8'), position: 'absolute', left: p.x, top: p.y, width: CARD_W, height: CARD_H }}>
        <div style={tw('flex items-baseline justify-between')}>
          <span style={tw('text-xl text-muted-foreground')}>{title}</span>
          {value}
        </div>
        {children}
      </div>
    );
  };

  return (
    <div style={{ ...tw('flex w-full h-full bg-background'), position: 'relative' }}>
      {/* Left column */}
      <div style={{ display: 'flex', flexDirection: 'column', justifyContent: 'center', position: 'absolute', left: 120, top: GY, width: 500, height: CARD_H * 2 + GAP }}>
        <span style={{ ...tw('text-3xl font-medium'), color: hlBg }}>{kicker}</span>
        <span style={{ ...fit(headline, { width: 500, lines: 3, max: 92, min: 44, className: 'font-bold text-foreground tracking-tighter leading-none' }), marginTop: 18 }}>{headline}</span>
        <div style={tw('flex flex-col gap-5 mt-12')}>
          {points.slice(0, 4).map((p, i) => {
            const t = ease((ms - 900 - i * 700) / 500) * (1 - undo);
            return (
              <div key={i} style={{ display: 'flex', alignItems: 'center', gap: 16, opacity: 0.25 + 0.75 * t }}>
                <div style={{ display: 'flex', width: 30, height: 30, borderRadius: 15, alignItems: 'center', justifyContent: 'center', backgroundColor: t > 0.5 ? hlBg : c.border }}>
                  <svg width="16" height="16" viewBox="0 0 20 20"><path d="M4 10.5 L8.5 15 L16 6" stroke={t > 0.5 ? (hlBg === c.primary ? c['primary-foreground'] : c.background) : c['muted-foreground']} strokeWidth="3" fill="none" strokeLinecap="round" strokeLinejoin="round" /></svg>
                </div>
                <span style={fit(p, { width: 440, max: 30, min: 17, className: 'text-foreground' })}>{p}</span>
              </div>
            );
          })}
        </div>
      </div>

      {/* 1. Trend */}
      <Card i={0} title="Weekly active users" value={
        <div style={{ display: 'flex', fontSize: 34, fontWeight: 700, color: c.foreground, letterSpacing: -1 }}>{counter(Math.round(activeUsers * lineT), { previous: Math.round(activeUsers * prev(500, 1600)) })}</div>
      }>
        <svg width={IW} height={IH} style={{ marginTop: 40 }}>
          {[0.25, 0.5, 0.75, 1].map((g) => <line key={g} x1="0" x2={IW} y1={IH * g} y2={IH * g} stroke={c.border} strokeWidth="1" />)}
          <path d={toPath(oldPts)} stroke={c['muted-foreground']} strokeWidth="3" fill="none" strokeDasharray={`${oldLen}`} strokeDashoffset={oldLen * (1 - d(700, 1600))} strokeLinejoin="round" opacity="0.6" />
          <path d={`${toPath(curPts)} L${IW} ${IH} L0 ${IH} Z`} fill={alpha(hl, 0.14 * lineT)} />
          <path d={toPath(curPts)} stroke={hl} strokeWidth="4" fill="none" strokeDasharray={`${curLen}`} strokeDashoffset={curLen * (1 - lineT)} strokeLinejoin="round" strokeLinecap="round" opacity={lineT > 0.01 ? 1 : 0} />
        </svg>
      </Card>

      {/* 2. Bars */}
      <Card i={1} title="Signups by channel" value={
        <div style={{ display: 'flex', fontSize: 34, fontWeight: 700, color: c.foreground, letterSpacing: -1 }}>{counter(Math.round(3920 * d(1300, 1400)), { previous: Math.round(3920 * prev(1300, 1400)) })}</div>
      }>
        <div style={{ display: 'flex', alignItems: 'flex-end', justifyContent: 'space-between', height: IH, marginTop: 40 }}>
          {bars.map((b, i) => {
            const t = d(1300 + i * 110, 700);
            return (
              <div key={i} style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 8 }}>
                <div style={{ display: 'flex', width: 46, height: Math.max(0, (IH - 30) * (b / 100) * t), borderRadius: 8, backgroundColor: i === 1 ? hl : c['muted-foreground'], opacity: i === 1 ? 1 : 0.45 }} />
                <span style={{ fontSize: 13, color: c['muted-foreground'] }}>{barLabels[i]}</span>
              </div>
            );
          })}
        </div>
      </Card>

      {/* 3. Donut */}
      <Card i={2} title="Plan mix" value={<span style={tw('text-xl text-muted-foreground')}>This month</span>}>
        <div style={tw('flex items-center gap-10 mt-6')}>
          <div style={{ display: 'flex', position: 'relative', width: 220, height: 220, alignItems: 'center', justifyContent: 'center' }}>
            <svg width="220" height="220" style={{ position: 'absolute', left: 0, top: 0 }}>
              <circle cx="110" cy="110" r={R} stroke={c.border} strokeWidth="26" fill="none" />
              {mix.map((m, i) => {
                const startFrac = mix.slice(0, i).reduce((a, b) => a + b, 0);
                const t = d(2100 + i * 350, 600);
                const len = CIRC * m * t;
                return (
                  <circle key={i} cx="110" cy="110" r={R} fill="none" strokeWidth="26"
                    stroke={[hl, c.foreground, c['muted-foreground']][i]}
                    strokeDasharray={`${Math.max(0.01, len - 4)} ${CIRC}`}
                    strokeDashoffset={-CIRC * startFrac}
                    transform="rotate(-90 110 110)" />
                );
              })}
            </svg>
            <div style={{ display: 'flex', fontSize: 40, fontWeight: 700, color: c.foreground }}>{counter(Math.round(46 * d(2100, 600)), { previous: Math.round(46 * prev(2100, 600)), suffix: '%' })}</div>
          </div>
          <div style={tw('flex flex-col gap-4')}>
            {['Pro', 'Team', 'Free'].map((l, i) => (
              <div key={l} style={{ display: 'flex', alignItems: 'center', gap: 12, opacity: 0.3 + 0.7 * d(2100 + i * 350, 400) }}>
                <div style={{ display: 'flex', width: 16, height: 16, borderRadius: 4, backgroundColor: [hl, c.foreground, c['muted-foreground']][i] }} />
                <span style={tw('text-xl text-foreground')}>{l}</span>
                <span style={tw('text-xl text-muted-foreground')}>{`${Math.round(mix[i] * 100)}%`}</span>
              </div>
            ))}
          </div>
        </div>
      </Card>

      {/* 4. Funnel */}
      <Card i={3} title="Activation funnel" value={<span style={tw('text-xl text-muted-foreground')}>Last 30 days</span>}>
        <div style={tw('flex flex-col gap-4 mt-8')}>
          {funnel.map(([label, pct], i) => {
            const t = d(2900 + i * 220, 700);
            return (
              <div key={i} style={tw('flex flex-col gap-2')}>
                <div style={tw('flex justify-between')}>
                  <span style={tw('text-lg text-foreground')}>{label}</span>
                  <span style={tw('text-lg font-semibold text-foreground')}>{`${Math.round(Number(pct) * t)}%`}</span>
                </div>
                <div style={{ display: 'flex', height: 12, borderRadius: 6, backgroundColor: c.muted }}>
                  <div style={{ display: 'flex', height: 12, borderRadius: 6, width: `${Number(pct) * t}%`, backgroundColor: i === funnel.length - 1 ? hl : c['muted-foreground'] }} />
                </div>
              </div>
            );
          })}
        </div>
      </Card>
    </div>
  );
}
