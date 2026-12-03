export const meta = {
  name: 'launch-spotlight-dashboard',
  description: 'A spotlight sweeps across a dimmed analytics dashboard, passes the familiar cards, then settles on the new widget while its forecast line draws and a caption names the feature',
  type: 'video',
  size: { width: 1920, height: 1080 },
  video: { fps: 30, duration: 9 },
  props: {
    product: 'string?',
    feature: 'string?',
    description: 'string?',
    badge: 'string?',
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

// Layout (px)
const WIN = { x: 80, y: 70, w: 1760, h: 940 };
const KPI_Y = 200, KPI_H = 130;
const ROW_Y = 360, ROW_H = 340;
const CHART = { x: 380, w: 800 };
const NEW = { x: 1204, w: 596 };
const TABLE_Y = 724;

// Spotlight path: [ms, x, y, r]
const PATH = [
  [0, 520, 265, 0],
  [700, 520, 265, 230],
  [1600, 1060, 265, 230],
  [2600, 780, 540, 280],
  [3500, 1000, 850, 260],
  [4600, 1502, 530, 400],
  [8100, 1502, 530, 400],
  [8900, 1502, 530, 0],
];
function spot(ms) {
  for (let i = 0; i < PATH.length - 1; i++) {
    const [t0, x0, y0, r0] = PATH[i];
    const [t1, x1, y1, r1] = PATH[i + 1];
    if (ms <= t1) {
      const k = inOut((ms - t0) / (t1 - t0));
      return [x0 + (x1 - x0) * k, y0 + (y1 - y0) * k, r0 + (r1 - r0) * k];
    }
  }
  const l = PATH[PATH.length - 1];
  return [l[1], l[2], l[3]];
}

const KPIS = [
  ['Revenue', '$482,190', '+12.4%'],
  ['Active accounts', '3,218', '+4.1%'],
  ['Churn', '1.8%', '−0.3%'],
  ['Avg. deal size', '$14,920', '+6.7%'],
];
const ROWS = [
  ['Northwind Labs', 'Enterprise', '$48,000', 'Won'],
  ['Halden & Co.', 'Growth', '$12,400', 'Proposal'],
  ['Kestrel Health', 'Enterprise', '$96,500', 'Negotiation'],
];
const SERIES = [32, 38, 35, 44, 41, 52, 49, 58, 61, 57, 66, 72];

export default function LaunchSpotlightDashboard({
  tw, fit, frame, config,
  product = 'Ledgerly',
  feature = 'Revenue forecasts',
  description = 'See the next quarter before it happens, with a range you can trust.',
  badge = 'New',
}) {
  const c = config?.colors || {};
  const ms = (frame / 30) * 1000;
  const [sx, sy, sr] = spot(ms);
  const hl = Math.abs(brightness(c.primary) - brightness(c.card)) > 0.2 ? c.primary : c.foreground;
  const draw = ease((ms - 4400) / 1600);
  const capT = ease((ms - 5000) / 700) * (1 - inOut((ms - 8100) / 500));
  const inT = 1;

  // Chart geometry (inside chart card)
  const cw = CHART.w - 64, ch = 200;
  const max = 80;
  const pts = SERIES.map((v, i) => [(i / (SERIES.length - 1)) * cw, ch - (v / max) * ch]);
  const line = pts.map((p, i) => `${i ? 'L' : 'M'}${p[0].toFixed(1)} ${p[1].toFixed(1)}`).join(' ');
  const area = `${line} L${cw} ${ch} L0 ${ch} Z`;

  // Forecast geometry (inside the new card)
  const fw = NEW.w - 64, fh = 170;
  const hist = [40, 46, 44, 52, 55, 60];
  const fut = [60, 66, 70, 76, 82];
  const fx = (i) => (i / (hist.length + fut.length - 2)) * fw;
  const fy = (v) => fh - (v / 100) * fh;
  const histPath = hist.map((v, i) => `${i ? 'L' : 'M'}${fx(i).toFixed(1)} ${fy(v).toFixed(1)}`).join(' ');
  const futPts = fut.map((v, i) => [fx(hist.length - 1 + i), fy(v)]);
  const futPath = futPts.map((p, i) => `${i ? 'L' : 'M'}${p[0].toFixed(1)} ${p[1].toFixed(1)}`).join(' ');
  const band = [...fut.map((v, i) => [fx(hist.length - 1 + i), fy(v + i * 4)]), ...fut.map((v, i) => [fx(hist.length - 1 + i), fy(v - i * 4)]).reverse()]
    .map((p, i) => `${i ? 'L' : 'M'}${p[0].toFixed(1)} ${p[1].toFixed(1)}`).join(' ') + ' Z';
  const futLen = 360;

  const Card = ({ x, y, w, h, children, extra = {} }) => (
    <div style={{ ...tw('flex flex-col bg-card border border-border rounded-2xl p-8'), position: 'absolute', left: x, top: y, width: w, height: h, ...extra }}>{children}</div>
  );

  return (
    <div style={{ ...tw('flex w-full h-full bg-background'), position: 'relative' }}>
      <div style={{ display: 'flex', position: 'absolute', left: 0, top: 0, width: 1920, height: 1080, opacity: inT }}>
        {/* Window */}
        <div style={{ ...tw('flex bg-muted border border-border rounded-3xl'), position: 'absolute', left: WIN.x, top: WIN.y, width: WIN.w, height: WIN.h }} />
        {/* Sidebar */}
        <div style={{ ...tw('flex flex-col gap-2'), position: 'absolute', left: WIN.x + 28, top: WIN.y + 30, width: 220 }}>
          <div style={tw('flex items-center gap-3 mb-8')}>
            <div style={{ ...tw('flex w-9 h-9 rounded-lg'), backgroundColor: c.foreground }} />
            <span style={tw('text-2xl font-bold text-foreground tracking-tight')}>{product}</span>
          </div>
          {['Overview', 'Pipeline', 'Accounts', 'Reports', 'Settings'].map((n, i) => (
            <div key={n} style={{ ...tw('flex items-center gap-3 px-4 py-3 rounded-lg'), backgroundColor: i === 0 ? c.card : 'transparent' }}>
              <div style={{ ...tw('flex w-5 h-5 rounded-md'), backgroundColor: i === 0 ? c.foreground : c.border }} />
              <span style={{ ...tw('text-xl'), color: i === 0 ? c.foreground : c['muted-foreground'] }}>{n}</span>
            </div>
          ))}
        </div>
        {/* Header */}
        <div style={{ ...tw('flex items-center justify-between'), position: 'absolute', left: CHART.x, top: 108, width: 1420 }}>
          <span style={tw('text-4xl font-bold text-foreground tracking-tight')}>Overview</span>
          <div style={tw('flex items-center gap-3')}>
            <div style={tw('flex px-5 py-2 rounded-lg bg-card border border-border')}><span style={tw('text-lg text-muted-foreground')}>Last 12 months</span></div>
            <div style={{ ...tw('flex w-11 h-11 rounded-full'), backgroundColor: c.border }} />
          </div>
        </div>
        {/* KPIs */}
        {KPIS.map(([label, value, delta], i) => (
          <Card key={label} x={CHART.x + i * (337 + 24)} y={KPI_Y} w={337} h={KPI_H}>
            <span style={tw('text-lg text-muted-foreground')}>{label}</span>
            <div style={tw('flex items-baseline justify-between mt-3')}>
              <span style={tw('text-4xl font-bold text-foreground tracking-tight')}>{value}</span>
              <span style={tw('text-lg text-muted-foreground')}>{delta}</span>
            </div>
          </Card>
        ))}
        {/* Chart */}
        <Card x={CHART.x} y={ROW_Y} w={CHART.w} h={ROW_H}>
          <div style={tw('flex justify-between')}>
            <span style={tw('text-xl font-semibold text-foreground')}>Monthly recurring revenue</span>
            <span style={tw('text-lg text-muted-foreground')}>2025</span>
          </div>
          <svg width={cw} height={ch} style={{ marginTop: 34 }}>
            <path d={area} fill={alpha(c['muted-foreground'], 0.12)} />
            <path d={line} stroke={c['muted-foreground']} strokeWidth="3" fill="none" strokeLinejoin="round" />
          </svg>
        </Card>
        {/* The new widget */}
        <Card x={NEW.x} y={ROW_Y} w={NEW.w} h={ROW_H}>
          <div style={tw('flex justify-between items-center')}>
            <span style={fit(feature, { width: 400, max: 24, min: 14, className: 'font-semibold text-foreground' })}>{feature}</span>
            <div style={{ ...tw('flex px-3 py-1 rounded-md'), backgroundColor: hl }}>
              <span style={{ ...tw('text-base font-semibold'), color: c['primary-foreground'] }}>{badge}</span>
            </div>
          </div>
          <div style={tw('flex items-baseline gap-3 mt-3')}>
            <span style={tw('text-3xl font-bold text-foreground tracking-tight')}>$612k</span>
            <span style={tw('text-lg text-muted-foreground')}>projected Q1</span>
          </div>
          <svg width={fw} height={fh} style={{ marginTop: 22 }}>
            <path d={band} fill={alpha(hl, 0.16 * draw)} />
            <path d={histPath} stroke={c.foreground} strokeWidth="3" fill="none" strokeLinejoin="round" />
            <path d={futPath} stroke={hl} strokeWidth="3.5" fill="none" strokeLinejoin="round" strokeLinecap="round" strokeDasharray={`${futLen}`} strokeDashoffset={futLen * (1 - draw)} />
            <circle cx={futPts[futPts.length - 1][0] - 4} cy={futPts[futPts.length - 1][1] + 2} r={7 * draw} fill={hl} />
          </svg>
        </Card>
        {/* Table */}
        <Card x={CHART.x} y={TABLE_Y} w={1420} h={250} extra={{ paddingTop: 22, paddingBottom: 16 }}>
          {ROWS.map((r, i) => (
            <div key={i} style={tw(`flex items-center py-4 ${i < ROWS.length - 1 ? 'border-b border-border' : ''}`)}>
              <span style={tw('flex w-[460px] text-xl text-foreground')}>{r[0]}</span>
              <span style={tw('flex w-[300px] text-xl text-muted-foreground')}>{r[1]}</span>
              <span style={tw('flex w-[300px] text-xl text-foreground')}>{r[2]}</span>
              <span style={tw('flex text-xl text-muted-foreground')}>{r[3]}</span>
            </div>
          ))}
        </Card>
      </div>

      {/* Spotlight */}
      <div style={{ display: 'flex', position: 'absolute', left: 0, top: 0, width: 1920, height: 1080, backgroundImage: `radial-gradient(circle at ${sx}px ${sy}px, rgba(0,0,0,0) ${sr * 0.82}px, rgba(0,0,0,0.7) ${sr * 1.18 + 0.5}px)` }} />

      {/* Caption */}
      <div style={{ ...tw('flex flex-col bg-card rounded-3xl p-12'), position: 'absolute', left: 160, top: 610, width: 820, opacity: capT, transform: `translateY(${(1 - capT) * 30}px)`, boxShadow: '0 30px 80px rgba(0,0,0,0.5)' }}>
        <span style={{ ...tw('text-2xl font-semibold'), color: hl }}>{`${badge} in ${product}`}</span>
        <span style={{ ...fit(feature, { width: 724, max: 84, min: 40, className: 'font-bold text-foreground tracking-tighter leading-none' }), marginTop: 14 }}>{feature}</span>
        <span style={{ ...fit(description, { width: 724, lines: 2, max: 30, min: 18, className: 'text-muted-foreground leading-snug' }), marginTop: 20 }}>{description}</span>
      </div>
    </div>
  );
}
