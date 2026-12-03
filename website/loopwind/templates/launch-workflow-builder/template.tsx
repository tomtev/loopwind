export const meta = {
  name: 'launch-workflow-builder',
  description: 'Automation launch on a node canvas: a trigger, a condition, two branches and a final step pop in and get wired together, then Run is pressed and a pulse travels the graph, ticking each step as it passes, while the run counter climbs',
  type: 'video',
  size: { width: 1920, height: 1080 },
  video: { fps: 30, duration: 10 },
  props: {
    kicker: 'string?',
    headline: 'string?',
    steps: '{kind: string, title: string}[]?',
    runs: 'number?',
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
const back = (t) => { t = clamp(t); const c1 = 1.5, c3 = c1 + 1; return 1 + c3 * Math.pow(t - 1, 3) + c1 * Math.pow(t - 1, 2); };

const DEFAULT_STEPS = [
  { kind: 'Trigger', title: 'Payment received' },
  { kind: 'Condition', title: 'Amount over $500' },
  { kind: 'Action', title: 'Notify the sales channel' },
  { kind: 'Action', title: 'Add deal to the CRM' },
  { kind: 'Action', title: 'Send a thank-you email' },
];

const NW = 330, NH = 118;
const NODES = [
  { x: 110, y: 590 },
  { x: 555, y: 590 },
  { x: 1000, y: 430 },
  { x: 1000, y: 750 },
  { x: 1450, y: 590 },
];
const EDGES = [[0, 1], [1, 2], [1, 3], [2, 4], [3, 4]];

function bez(a, b) {
  const x0 = a.x + NW, y0 = a.y, x3 = b.x, y3 = b.y;
  const mx = (x0 + x3) / 2;
  return { d: `M${x0} ${y0} C${mx} ${y0} ${mx} ${y3} ${x3} ${y3}`, p: [[x0, y0], [mx, y0], [mx, y3], [x3, y3]] };
}
function at(p, t) {
  const u = 1 - t;
  return [0, 1].map((k) => u * u * u * p[0][k] + 3 * u * u * t * p[1][k] + 3 * u * t * t * p[2][k] + t * t * t * p[3][k]);
}
function len(p) {
  let L = 0, prev = at(p, 0);
  for (let i = 1; i <= 24; i++) { const q = at(p, i / 24); L += Math.hypot(q[0] - prev[0], q[1] - prev[1]); prev = q; }
  return L;
}

export default function LaunchWorkflowBuilder({
  tw, fit, frame, config, counter,
  kicker = 'New in Relay',
  headline = 'Automations, drawn not coded',
  steps = DEFAULT_STEPS,
  runs = 1204,
}) {
  const c = config?.colors || {};
  const ms = (frame / 30) * 1000;
  const hl = Math.abs(brightness(c.primary) - brightness(c.card)) > 0.2 ? c.primary : c.foreground;
  const hlBg = Math.abs(brightness(c.primary) - brightness(c.background)) > 0.2 ? c.primary : c.foreground;
  const out = inOut((ms - 8800) / 600);

  const nodeIn = [500, 1100, 1700, 1850, 2500];
  const edgeT = [[800, 300], [1400, 300], [1500, 350], [2150, 350], [2250, 300]];
  const RUN = 3300;
  // pulse arrival time at each node
  const arrive = [RUN + 200, RUN + 800, RUN + 1400, RUN + 1400, RUN + 2000];
  const edgeRun = [[arrive[0], arrive[1]], [arrive[1], arrive[2]], [arrive[1], arrive[3]], [arrive[2], arrive[4]], [arrive[3], arrive[4]]];
  const toastT = ease((ms - arrive[4] - 300) / 500) * (1 - out);
  const runsShown = Math.round(runs * inOut((ms - arrive[4] - 300) / 1800));
  const runsPrev = Math.round(runs * inOut((ms - 33 - arrive[4] - 300) / 1800));
  const pressed = ms >= RUN && ms < RUN + 160;
  const running = ms >= RUN && ms < arrive[4] + 300;
  const isOn = ms > arrive[4] + 300 && ms < 9300;

  const icon = (k, col) => {
    if (k === 0) return <svg width="26" height="26" viewBox="0 0 26 26"><path d="M14 3 L6 15 H12 L11 23 L20 10 H14 Z" fill={col} /></svg>;
    if (k === 1) return <svg width="26" height="26" viewBox="0 0 26 26"><path d="M13 3 L23 13 L13 23 L3 13 Z" fill={col} /></svg>;
    return <svg width="26" height="26" viewBox="0 0 26 26"><rect x="4" y="4" width="18" height="18" rx="5" fill={col} /></svg>;
  };

  return (
    <div style={{ ...tw('flex w-full h-full bg-background'), position: 'relative' }}>
      {/* Grid */}
      <svg width="1920" height="1080" style={{ position: 'absolute', left: 0, top: 0 }}>
        {Array.from({ length: 48 * 27 }).map((_, i) => (
          <circle key={i} cx={20 + (i % 48) * 40} cy={20 + Math.floor(i / 48) * 40} r="1.5" fill={c.border} />
        ))}
      </svg>

      {/* Header */}
      <div style={{ display: 'flex', flexDirection: 'column', position: 'absolute', left: 110, top: 90, width: 1100 }}>
        <span style={{ ...tw('text-3xl font-medium'), color: hlBg }}>{kicker}</span>
        <span style={{ ...fit(headline, { width: 1100, max: 88, min: 40, className: 'font-bold text-foreground tracking-tighter leading-none' }), marginTop: 12 }}>{headline}</span>
      </div>
      {/* Toolbar */}
      <div style={{ display: 'flex', alignItems: 'center', gap: 14, position: 'absolute', right: 110, top: 110 }}>
        <div style={tw('flex items-center gap-3 px-5 py-3 rounded-xl bg-card border border-border')}>
          <div style={{ display: 'flex', width: 12, height: 12, borderRadius: 6, backgroundColor: running || isOn ? hlBg : c['muted-foreground'] }} />
          <span style={tw('text-xl text-foreground')}>{isOn ? 'On' : running ? 'Running' : 'Draft'}</span>
        </div>
        <div style={{ ...tw('flex items-center gap-3 px-6 py-3 rounded-xl'), backgroundColor: hlBg, transform: `scale(${pressed ? 0.94 : 1})` }}>
          <svg width="16" height="18" viewBox="0 0 16 18"><path d="M2 2 L14 9 L2 16 Z" fill={hlBg === c.primary ? c['primary-foreground'] : c.background} /></svg>
          <span style={{ ...tw('text-xl font-semibold'), color: hlBg === c.primary ? c['primary-foreground'] : c.background }}>Run</span>
        </div>
      </div>

      {/* Edges */}
      <svg width="1920" height="1080" style={{ position: 'absolute', left: 0, top: 0, opacity: 1 - out }}>
        {EDGES.map(([a, b], i) => {
          const e = bez(NODES[a], NODES[b]);
          const L = len(e.p);
          const t = inOut((ms - edgeT[i][0]) / edgeT[i][1]);
          const lit = clamp((ms - edgeRun[i][0]) / (edgeRun[i][1] - edgeRun[i][0]));
          return (
            <g key={i}>
              <path d={e.d} stroke={c['muted-foreground']} strokeWidth="3" fill="none" strokeDasharray={`${L}`} strokeDashoffset={L * (1 - t)} opacity="0.6" />
              <path d={e.d} stroke={hl} strokeWidth="4" fill="none" strokeDasharray={`${L}`} strokeDashoffset={L * (1 - lit)} opacity={ms >= edgeRun[i][0] ? 1 : 0} />
            </g>
          );
        })}
        {EDGES.map(([a, b], i) => {
          const e = bez(NODES[a], NODES[b]);
          const k = (ms - edgeRun[i][0]) / (edgeRun[i][1] - edgeRun[i][0]);
          if (k <= 0 || k >= 1) return null;
          const [x, y] = at(e.p, inOut(k));
          return <circle key={`p${i}`} cx={x} cy={y} r="11" fill={hl} />;
        })}
      </svg>

      {/* Nodes */}
      {steps.slice(0, 5).map((s, i) => {
        const n = NODES[i];
        const t = back((ms - nodeIn[i]) / 500);
        const o = ease((ms - nodeIn[i]) / 250) * (1 - out);
        const done = ms >= arrive[i];
        const doneT = ease((ms - arrive[i]) / 250);
        const kind = i === 0 ? 0 : i === 1 ? 1 : 2;
        return (
          <div key={i} style={{ display: 'flex', alignItems: 'center', gap: 18, position: 'absolute', left: n.x, top: n.y - NH / 2, width: NW, height: NH, padding: '0 24px', borderRadius: 22, backgroundColor: c.card, border: `2px solid ${done ? hl : c.border}`, opacity: o, transform: `scale(${(0.6 + 0.4 * t) * (1 - 0.1 * out)})`, boxShadow: '0 16px 40px rgba(0,0,0,0.3)' }}>
            <div style={{ display: 'flex', width: 56, height: 56, borderRadius: 14, alignItems: 'center', justifyContent: 'center', backgroundColor: i === 0 ? hl : c.muted }}>
              {icon(kind, i === 0 ? c['primary-foreground'] : c.foreground)}
            </div>
            <div style={{ display: 'flex', flexDirection: 'column', flex: 1 }}>
              <span style={tw('text-lg text-muted-foreground')}>{s.kind}</span>
              <span style={fit(s.title, { width: NW - 140, lines: 2, max: 24, min: 15, className: 'font-semibold text-foreground leading-tight' })}>{s.title}</span>
            </div>
            <div style={{ display: 'flex', position: 'absolute', right: -14, top: -14, width: 34, height: 34, borderRadius: 17, alignItems: 'center', justifyContent: 'center', backgroundColor: hl, opacity: done ? doneT : 0, transform: `scale(${0.5 + 0.5 * doneT})` }}>
              <svg width="18" height="18" viewBox="0 0 20 20"><path d="M4 10.5 L8.5 15 L16 6" stroke={c['primary-foreground']} strokeWidth="3" fill="none" strokeLinecap="round" strokeLinejoin="round" /></svg>
            </div>
          </div>
        );
      })}

      {/* Run counter */}
      <div style={{ ...tw('flex items-center gap-5 px-8 py-5 rounded-2xl bg-card border border-border'), position: 'absolute', left: 110, bottom: 90, opacity: toastT, transform: `translateY(${(1 - toastT) * 20}px)` }}>
        <div style={{ display: 'flex', fontSize: 40, fontWeight: 700, color: c.foreground, letterSpacing: -1 }}>{counter(runsShown, { previous: runsPrev })}</div>
        <span style={tw('text-2xl text-muted-foreground')}>runs today, zero code</span>
      </div>
    </div>
  );
}
