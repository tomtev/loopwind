export const meta = {
  name: 'dashboard-zoom-tour',
  description: 'A cursor walks through an analytics dashboard while the camera zooms into the KPI cards, the revenue chart and the customer table, with a short caption at each stop',
  type: 'video',
  size: { width: 1920, height: 1080 },
  video: { fps: 30, duration: 10 },
  props: {
    product: 'string?',
    intro: 'string?',
    stops: { type: 'list', label: 'Tour stops', min: 3, max: 3, optional: true, item: { title: 'string', text: 'string' } },
  },
};

// ── Colour helpers for the loopwind.json tokens ────────────────────────────
function rgb(c: string) {
  const h = String(c || '').replace('#', '');
  const f = h.length === 3 ? h.split('').map((x) => x + x).join('') : h.slice(0, 6);
  return [0, 2, 4].map((i) => parseInt(f.slice(i, i + 2), 16) || 0);
}
function mix(a: string, b: string, t: number) {
  const [x, y] = [rgb(a), rgb(b)];
  return '#' + x.map((v, i) => Math.round(v + (y[i] - v) * t).toString(16).padStart(2, '0')).join('');
}
function brightness(c: string) {
  const [r, g, b] = rgb(c);
  return (0.299 * r + 0.587 * g + 0.114 * b) / 255;
}
const hl = (c: Record<string, string>, surface: string) => (Math.abs(brightness(c.primary) - brightness(surface)) > 0.2 ? c.primary : c.foreground);

// ── Motion helpers ──────────────────────────────────────────────────────────
const clamp = (v: number) => Math.max(0, Math.min(1, v));
const inOut = (t: number) => (t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2);
const outCubic = (t: number) => 1 - Math.pow(1 - t, 3);

const W = 1920, H = 1080;
// Regions the camera frames: [x, y, w, h] in dashboard pixels
const FULL = { fx: W / 2, fy: H / 2, s: 1 };
function frameRect(x: number, y: number, w: number, h: number, max: number) {
  const s = Math.min(max, W / w, H / h);
  const fx = Math.max(W / 2 / s, Math.min(W - W / 2 / s, x + w / 2));
  const fy = Math.max(H / 2 / s, Math.min(H - H / 2 / s, y + h / 2));
  return { fx, fy, s };
}
const R_KPI = frameRect(250, 84, 900, 300, 2.0);
const R_CHART = frameRect(260, 300, 1120, 470, 1.65);
const R_TABLE = frameRect(260, 720, 1120, 360, 1.6);
const KEYS: [number, { fx: number; fy: number; s: number }][] = [
  [0, FULL], [1000, FULL], [1900, R_KPI], [3300, R_KPI], [4200, R_CHART], [5800, R_CHART],
  [6700, R_TABLE], [8300, R_TABLE], [9200, FULL], [10000, FULL],
];
function camera(t: number) {
  for (let i = 0; i < KEYS.length - 1; i++) {
    const [t0, a] = KEYS[i], [t1, b] = KEYS[i + 1];
    if (t >= t0 && t <= t1) {
      const k = inOut((t - t0) / (t1 - t0));
      // interpolate the zoom in log space so it feels even
      const s = Math.exp(Math.log(a.s) + (Math.log(b.s) - Math.log(a.s)) * k);
      return { fx: a.fx + (b.fx - a.fx) * k, fy: a.fy + (b.fy - a.fy) * k, s };
    }
  }
  return FULL;
}

const defaultStops = [
  { title: 'Your numbers at a glance', text: 'Revenue, signups and churn update every five minutes.' },
  { title: 'Spot the trend', text: 'Hover any week to see what moved and why.' },
  { title: 'Drill into accounts', text: 'Click a customer to open their full history.' },
];

const SERIES = [38, 44, 41, 52, 49, 58, 66, 61, 72, 70, 81, 88];

export default function DashboardZoomTour({ tw, fit, pointer, frame, config, product = 'Northwind', intro = 'A one-minute tour of your new dashboard', stops = defaultStops }) {
  const c = config.colors;
  const t = (frame / meta.video.fps) * 1000;
  const A = hl(c, c.card);
  const raised = mix(c.card, c.foreground, 0.05);
  const line = mix(c.card, c.foreground, 0.1);
  const cam = camera(t);
  const tx = -(cam.fx - W / 2) * cam.s;
  const ty = -(cam.fy - H / 2) * cam.s;

  const kpiClick = clamp((t - 2000) / 250) * (1 - clamp((t - 3600) / 400));
  const hover = clamp((t - 4400) / 300) * (1 - clamp((t - 5900) / 300));
  const rowClick = clamp((t - 7000) / 250) * (1 - clamp((t - 8500) / 400));

  // Chart geometry inside its card
  const CW = 1000, CH = 290, CX = 20, CY = 80;
  const pts = SERIES.map((v, i) => [CX + (i / (SERIES.length - 1)) * CW, CY + CH - (v / 100) * CH]);
  const path = pts.map((p, i) => `${i ? 'L' : 'M'}${p[0].toFixed(1)} ${p[1].toFixed(1)}`).join(' ');
  const area = `${path} L${CX + CW} ${CY + CH} L${CX} ${CY + CH} Z`;
  const HP = 8; // hovered point
  const months = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];

  const kpis = [
    ['Revenue', '$184,250', '+12.4%'],
    ['New signups', '2,931', '+8.1%'],
    ['Active teams', '1,204', '+3.6%'],
    ['Churn', '1.8%', '−0.4%'],
  ];
  const rows = [
    ['Acme Logistics', 'Scale', '$4,800', 'Active'],
    ['Brightline Health', 'Growth', '$2,150', 'Active'],
    ['Kestrel Foods', 'Growth', '$1,920', 'Trial'],
    ['Oakfield Studio', 'Starter', '$390', 'Active'],
  ];

  // Captions: the intro shows at the start and end (continuous across the loop), one caption per stop
  const win = (a: number, b: number) => clamp((t - a) / 350) * (1 - clamp((t - b) / 350));
  const introK = 1 - clamp((t - 900) / 350) + clamp((t - 9100) / 350);
  const caps = [win(1900, 3400), win(4250, 5900), win(6750, 8400)];
  const capPos = [
    { right: 72, bottom: 72 },
    { right: 72, top: 56 },
    { right: 72, top: 72 },
  ];

  return (
    <div style={tw('flex w-full h-full relative overflow-hidden bg-background')}>
      {/* Camera */}
      <div style={{ display: 'flex', position: 'absolute', left: 0, top: 0, width: W, height: H, transform: `translate(${tx}px, ${ty}px) scale(${cam.s})` }}>
        <div style={tw('flex w-full h-full relative bg-background')}>
          {/* Sidebar */}
          <div style={{ ...tw('flex flex-col absolute left-0 top-0 bottom-0 bg-card border-r border-border'), width: 240, padding: '28px 20px', gap: 6 }}>
            <div style={tw('flex items-center gap-3 mb-8 px-2')}>
              <div style={{ display: 'flex', width: 30, height: 30, borderRadius: 9, backgroundColor: A }} />
              <span style={tw('text-[22px] font-bold text-foreground tracking-tight')}>{product}</span>
            </div>
            {['Overview', 'Reports', 'Customers', 'Billing', 'Settings'].map((n, i) => (
              <div key={n} style={{ display: 'flex', alignItems: 'center', gap: 12, padding: '11px 12px', borderRadius: 10, backgroundColor: i === 0 ? raised : 'transparent' }}>
                <div style={{ display: 'flex', width: 16, height: 16, borderRadius: 5, backgroundColor: i === 0 ? A : line }} />
                <span style={{ fontSize: 18, fontWeight: i === 0 ? 600 : 400, color: i === 0 ? c.foreground : c['muted-foreground'] }}>{n}</span>
              </div>
            ))}
          </div>
          {/* Top bar */}
          <div style={{ ...tw('flex items-center justify-between absolute top-0 right-0 border-b border-border'), left: 240, height: 84, padding: '0 40px 0 60px' }}>
            <span style={tw('text-[28px] font-bold text-foreground tracking-tight')}>Overview</span>
            <div style={tw('flex items-center gap-4')}>
              <div style={{ display: 'flex', alignItems: 'center', height: 44, padding: '0 18px', borderRadius: 10, backgroundColor: c.card, border: `1px solid ${c.border}` }}>
                <span style={tw('text-[17px] text-muted-foreground')}>Last 12 months</span>
              </div>
              <div style={{ display: 'flex', width: 44, height: 44, borderRadius: 22, backgroundColor: line }} />
            </div>
          </div>
          {/* KPI cards */}
          {kpis.map(([label, value, delta], i) => {
            const on = i === 0 ? kpiClick : 0;
            return (
              <div key={label} style={{ ...tw('flex flex-col absolute rounded-2xl border border-border'), left: 300 + i * 401, top: 124, width: 377, height: 170, padding: 26, gap: 10, backgroundColor: mix(c.card, mix(c.card, c.foreground, 0.07), on), boxShadow: on ? `0 18px 40px rgba(0,0,0,${0.18 * on})` : 'none' }}>
                <span style={tw('text-[18px] text-muted-foreground')}>{label}</span>
                <span style={{ fontSize: 44, fontWeight: 700, letterSpacing: -1.5, color: c.foreground }}>{value}</span>
                <span style={{ fontSize: 17, fontWeight: 600, color: i === 3 ? c['muted-foreground'] : A }}>{`${delta} vs last year`}</span>
              </div>
            );
          })}
          {/* Chart */}
          <div style={{ ...tw('flex flex-col absolute bg-card rounded-2xl border border-border'), left: 300, top: 324, width: 1040, height: 400 }}>
            <div style={tw('flex items-center justify-between px-7 pt-6')}>
              <span style={tw('text-[21px] font-semibold text-foreground')}>Monthly revenue</span>
              <span style={tw('text-[17px] text-muted-foreground')}>USD, thousands</span>
            </div>
            <svg width="1040" height="400" viewBox="0 0 1040 400" style={{ position: 'absolute', left: 0, top: 0 }}>
              {[0, 1, 2, 3].map((g) => (
                <line key={g} x1={CX} x2={CX + CW} y1={CY + (g * CH) / 3} y2={CY + (g * CH) / 3} stroke={line} strokeWidth="1" />
              ))}
              <path d={area} fill={A} fillOpacity="0.12" />
              <path d={path} stroke={A} strokeWidth="4" fill="none" strokeLinejoin="round" strokeLinecap="round" />
              <line x1={pts[HP][0]} x2={pts[HP][0]} y1={CY} y2={CY + CH} stroke={c['muted-foreground']} strokeWidth="1.5" strokeDasharray="5 5" opacity={hover} />
              <circle cx={pts[HP][0]} cy={pts[HP][1]} r={9 * hover} fill={A} stroke={c.card} strokeWidth="3" />
            </svg>
            <div style={{ display: 'flex', position: 'absolute', left: CX, bottom: 16, width: CW, justifyContent: 'space-between' }}>
              {months.map((m) => <span key={m} style={tw('text-[14px] text-muted-foreground')}>{m}</span>)}
            </div>
            {/* Tooltip */}
            <div style={{ display: 'flex', flexDirection: 'column', position: 'absolute', left: pts[HP][0] + 22, top: pts[HP][1] - 20, padding: '12px 16px', gap: 4, borderRadius: 12, backgroundColor: raised, border: `1px solid ${c.border}`, opacity: hover, transform: `translateY(${(1 - outCubic(hover)) * 8}px)`, boxShadow: '0 12px 28px rgba(0,0,0,0.25)' }}>
              <span style={tw('text-[15px] text-muted-foreground')}>September</span>
              <span style={tw('text-[22px] font-bold text-foreground')}>$72,400</span>
              <span style={{ fontSize: 14, fontWeight: 600, color: A }}>+18% month over month</span>
            </div>
          </div>
          {/* Channels */}
          <div style={{ ...tw('flex flex-col absolute bg-card rounded-2xl border border-border'), left: 1364, top: 324, width: 516, height: 400, padding: 28, gap: 22 }}>
            <span style={tw('text-[21px] font-semibold text-foreground')}>Top channels</span>
            {[['Organic search', 42], ['Referrals', 27], ['Paid social', 18], ['Email', 13]].map(([n, v], i) => (
              <div key={n as string} style={tw('flex flex-col gap-2')}>
                <div style={tw('flex justify-between')}>
                  <span style={tw('text-[17px] text-foreground')}>{n}</span>
                  <span style={tw('text-[17px] text-muted-foreground')}>{`${v}%`}</span>
                </div>
                <div style={{ display: 'flex', height: 8, borderRadius: 4, backgroundColor: line }}>
                  <div style={{ display: 'flex', width: `${(v as number) * 2}%`, height: 8, borderRadius: 4, backgroundColor: i === 0 ? A : mix(c.card, c.foreground, 0.35) }} />
                </div>
              </div>
            ))}
          </div>
          {/* Table */}
          <div style={{ ...tw('flex flex-col absolute bg-card rounded-2xl border border-border'), left: 300, top: 754, width: 1580, height: 296 }}>
            <div style={{ display: 'flex', padding: '20px 28px 12px', borderBottom: `1px solid ${c.border}` }}>
              {['Customer', 'Plan', 'MRR', 'Status'].map((h, i) => (
                <span key={h} style={{ ...tw('text-[16px] text-muted-foreground'), width: [420, 220, 220, 200][i] }}>{h}</span>
              ))}
            </div>
            {rows.map((r, ri) => {
              const on = ri === 1 ? rowClick : 0;
              return (
                <div key={ri} style={{ display: 'flex', alignItems: 'center', height: 60, padding: '0 28px', margin: '0 8px', borderRadius: 10, backgroundColor: on ? mix(c.card, raised, on) : 'transparent' }}>
                  <div style={{ display: 'flex', alignItems: 'center', gap: 14, width: 412 }}>
                    <div style={{ display: 'flex', width: 30, height: 30, borderRadius: 8, backgroundColor: line }} />
                    <span style={tw('text-[18px] font-medium text-foreground')}>{r[0]}</span>
                  </div>
                  <span style={{ ...tw('text-[18px] text-muted-foreground'), width: 220 }}>{r[1]}</span>
                  <span style={{ ...tw('text-[18px] text-foreground'), width: 220 }}>{r[2]}</span>
                  <div style={{ display: 'flex', alignItems: 'center', gap: 10, width: 200 }}>
                    <div style={{ display: 'flex', width: 9, height: 9, borderRadius: 5, backgroundColor: r[3] === 'Active' ? A : c['muted-foreground'] }} />
                    <span style={tw('text-[17px] text-foreground')}>{r[3]}</span>
                  </div>
                </div>
              );
            })}
          </div>
          {pointer(
            [
              { x: 1500, y: 640 },
              { x: 560, y: 205, at: 2000, click: true },
              { x: 1040, y: 494, at: 4400 },
              { x: 540, y: 910, at: 7000, click: true },
              { x: 1500, y: 640, at: 9500 },
            ],
            { size: 30 }
          )}
        </div>
      </div>

      {/* Dim the dashboard behind the intro caption */}
      <div style={{ display: 'flex', position: 'absolute', left: 0, top: 0, width: W, height: H, backgroundColor: c.background, opacity: 0.55 * introK }} />
      {/* Intro caption (start and end of the loop) */}
      <div style={{ display: 'flex', flexDirection: 'column', position: 'absolute', left: 560, top: 400, width: 800, padding: '36px 44px', gap: 10, borderRadius: 24, backgroundColor: c.card, border: `1px solid ${c.border}`, boxShadow: '0 40px 80px rgba(0,0,0,0.35)', opacity: introK, transform: `scale(${0.96 + 0.04 * outCubic(introK)})`, alignItems: 'center' }}>
        <span style={{ fontSize: 22, fontWeight: 600, color: A }}>{`${product} tour`}</span>
        <div style={tw('flex w-full justify-center')}>
          <span style={fit(intro, { lines: 2, max: 52, min: 28, className: 'font-bold tracking-tight text-foreground text-center leading-tight text-balance' })}>{intro}</span>
        </div>
      </div>

      {/* Stop captions */}
      {stops.slice(0, 3).map((s, i) => {
        const k = caps[i];
        return (
          <div key={i} style={{ display: 'flex', position: 'absolute', ...capPos[i], width: 600, padding: '28px 32px', gap: 22, borderRadius: 22, backgroundColor: c.card, border: `1px solid ${c.border}`, boxShadow: '0 30px 70px rgba(0,0,0,0.35)', opacity: k, transform: `translateY(${(1 - outCubic(k)) * 16}px)` }}>
            <div style={{ display: 'flex', width: 52, height: 52, borderRadius: 14, backgroundColor: A, alignItems: 'center', justifyContent: 'center', flexShrink: 0 }}>
              <span style={{ fontSize: 24, fontWeight: 700, color: A === c.primary ? c['primary-foreground'] : c.background }}>{i + 1}</span>
            </div>
            <div style={tw('flex flex-col flex-1 gap-2')}>
              <span style={fit(s.title, { width: 480, max: 30, min: 18, className: 'font-bold tracking-tight text-foreground' })}>{s.title}</span>
              <span style={fit(s.text, { width: 480, lines: 2, max: 20, min: 14, className: 'text-muted-foreground leading-snug' })}>{s.text}</span>
            </div>
          </div>
        );
      })}
    </div>
  );
}
