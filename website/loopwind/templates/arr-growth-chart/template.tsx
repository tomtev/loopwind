export const meta = {
  name: 'arr-growth-chart',
  description: 'An ARR line chart draws itself month by month while the headline number counts along with the tip, and milestone flags pop up as each threshold is crossed',
  type: 'video',
  size: { width: 1920, height: 1080 },
  video: { fps: 30, duration: 9 },
  props: {
    product: 'string?',
    period: 'string?',
    metric: 'string?',
    prefix: 'string?',
    suffix: 'string?',
    growth: 'string?',
    points: 'number[]?',
    months: 'string[]?',
    milestones: { type: 'list', optional: true, item: { value: 'number', label: 'string' } },
    stats: { type: 'list', optional: true, max: 3, item: { value: 'string', label: 'string' } },
  },
};

const clamp = (v: number) => Math.max(0, Math.min(1, v));
const inOut = (t: number) => (t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2);
const outBack = (t: number) => 1 + 2.4 * Math.pow(t - 1, 3) + 1.4 * Math.pow(t - 1, 2);

const defaultPoints = [0.4, 0.48, 0.6, 0.71, 0.9, 1.08, 1.3, 1.52, 1.85, 2.2, 2.7, 3.1, 3.6, 4.3, 5.1, 5.6, 6.4, 7.3, 8.0, 8.9, 9.7, 10.6, 11.5, 12.4];
const defaultMonths = ['Jan 25', 'Apr 25', 'Jul 25', 'Oct 25', 'Jan 26', 'Apr 26', 'Jul 26', 'Dec 26'];
const defaultMilestones = [
  { value: 1, label: '$1M ARR' },
  { value: 5, label: '$5M ARR' },
  { value: 10, label: '$10M ARR' },
];
const defaultStats = [
  { value: '128%', label: 'Net revenue retention' },
  { value: '3,240', label: 'Paying teams' },
];

export default function ArrGrowthChart({
  tw,
  fit,
  counter,
  frame,
  config,
  product = 'Tallyfox',
  period = 'Growth update · 2026',
  metric = 'Annual recurring revenue',
  prefix = '$',
  suffix = 'M',
  growth = '+212% year over year',
  points = defaultPoints,
  months = defaultMonths,
  milestones = defaultMilestones,
  stats = defaultStats,
}) {
  const c = config?.colors || {};
  const ms = (frame / 30) * 1000;
  const DRAW0 = 900;
  const DRAW1 = 6000;
  const draw = (m: number) => inOut(clamp((m - DRAW0) / (DRAW1 - DRAW0)));
  const p = draw(ms);
  const pPrev = draw(ms - 33.3);

  // Chart geometry
  const W = 1000;
  const H = 640;
  const PADL = 100;
  const PADB = 50;
  const cw = W - PADL - 30;
  const ch = H - PADB - 40;
  const max = Math.max(...points) * 1.08;
  const n = points.length;
  const px = (i: number) => PADL + (i / (n - 1)) * cw;
  const py = (v: number) => 40 + ch - (v / max) * ch;

  const valueAt = (q: number) => {
    const f = q * (n - 1);
    const i = Math.min(n - 2, Math.floor(f));
    const r = f - i;
    return points[i] + (points[i + 1] - points[i]) * r;
  };
  const head = p * (n - 1);
  const pts: string[] = [];
  for (let i = 0; i <= Math.floor(head); i++) pts.push(`${px(i).toFixed(1)},${py(points[i]).toFixed(1)}`);
  const hv = valueAt(p);
  const hx = PADL + p * cw;
  const hy = py(hv);
  if (head % 1 > 0) pts.push(`${hx.toFixed(1)},${hy.toFixed(1)}`);
  const line = 'M' + pts.join(' L');
  const area = `${line} L${hx.toFixed(1)},${40 + ch} L${PADL},${40 + ch} Z`;

  // Grid steps
  const step = max > 20 ? 5 : max > 8 ? 2.5 : 1;
  const grid = [];
  for (let v = 0; v <= max; v += step) grid.push(v);

  const intro = (d: number) => clamp((ms - d) / 450);
  const out = clamp((ms - 8450) / 500);
  const fadeAll = 1 - inOut(out);

  // Milestone crossing times
  const flags = milestones.map((m) => {
    let idx = points.findIndex((v) => v >= m.value);
    if (idx < 0) return null;
    const prev = idx > 0 ? points[idx - 1] : 0;
    const frac = idx > 0 ? idx - 1 + (m.value - prev) / (points[idx] - prev) : 0;
    const q = frac / (n - 1);
    return { ...m, q, x: PADL + q * cw, y: py(m.value) };
  });

  const valueLabel = `${prefix}${points[n - 1].toFixed(1)}${suffix}`;

  return (
    <div style={{ ...tw('flex w-full h-full bg-background px-[110px] py-[80px] flex-col'), opacity: fadeAll }}>
      {/* Header */}
      <div style={{ ...tw('flex items-center justify-between'), opacity: intro(0) }}>
        <div style={tw('flex items-center gap-4')}>
          <div style={tw('flex w-11 h-11 rounded-xl bg-primary items-center justify-center')}>
            <svg width="24" height="24" viewBox="0 0 24 24">
              <path d="M3 18 L9 11 L13 14 L21 5" stroke={c['primary-foreground']} strokeWidth="3" fill="none" strokeLinecap="round" strokeLinejoin="round" />
            </svg>
          </div>
          <span style={fit(product, { width: 500, max: 36, min: 20, className: 'font-semibold text-foreground tracking-tight' })}>{product}</span>
        </div>
        <span style={fit(period, { width: 600, max: 28, min: 16, className: 'text-muted-foreground text-right' })}>{period}</span>
      </div>

      <div style={tw('flex flex-1 items-center gap-[80px] mt-10')}>
        {/* Left: the number */}
        <div style={tw('flex flex-col w-[540px]')}>
          <div style={{ ...tw('flex'), opacity: intro(200), transform: `translateY(${(1 - intro(200)) * 24}px)` }}>
            <span style={fit(metric, { width: 540, lines: 2, max: 38, min: 20, className: 'text-muted-foreground font-medium leading-snug' })}>{metric}</span>
          </div>
          <div style={{ ...tw('flex text-foreground mt-4'), ...fit(valueLabel + '0', { width: 540, max: 150, min: 70, className: 'font-bold tracking-tighter leading-none' }), opacity: intro(300) }}>
            {counter(hv, { previous: valueAt(pPrev), decimals: 1, prefix, suffix })}
          </div>
          <div style={{ ...tw('flex items-center gap-3 mt-7'), opacity: clamp((ms - 5600) / 500) }}>
            <svg width="30" height="30" viewBox="0 0 30 30">
              <path d="M15 5 L25 17 H19 V25 H11 V17 H5 Z" fill={c.primary} />
            </svg>
            <span style={fit(growth, { width: 490, max: 34, min: 18, className: 'font-semibold text-primary' })}>{growth}</span>
          </div>
          <div style={tw('flex flex-col mt-14 gap-6')}>
            {stats.slice(0, 3).map((s, i) => {
              const k = clamp((ms - 6200 - i * 180) / 600);
              return (
                <div key={i} style={{ ...tw('flex items-baseline gap-5 border-t border-border pt-5'), opacity: k, transform: `translateY(${(1 - inOut(k)) * 20}px)` }}>
                  <span style={fit(s.value, { width: 180, max: 44, min: 22, className: 'font-bold text-foreground tracking-tight' })}>{s.value}</span>
                  <span style={fit(s.label, { width: 320, max: 26, min: 14, className: 'text-muted-foreground' })}>{s.label}</span>
                </div>
              );
            })}
          </div>
        </div>

        {/* Right: the chart card */}
        <div style={{ ...tw('flex flex-1 bg-card border border-border rounded-[28px] p-8 relative'), height: H + 64, opacity: intro(350), transform: `translateY(${(1 - inOut(intro(350))) * 30}px)` }}>
          <svg width={W} height={H} viewBox={`0 0 ${W} ${H}`}>
            <defs>
              <linearGradient id="arrfill" x1="0" y1="0" x2="0" y2="1">
                <stop offset="0%" stopColor={c.primary} stopOpacity="0.35" />
                <stop offset="100%" stopColor={c.primary} stopOpacity="0" />
              </linearGradient>
            </defs>
            {grid.map((v, i) => (
              <g key={i}>
                <line x1={PADL} x2={W - 30} y1={py(v)} y2={py(v)} stroke={c.border} strokeWidth="1.5" strokeDasharray={v === 0 ? '' : '4 8'} />
                <text x={PADL - 16} y={py(v) + 7} fill={c['muted-foreground']} fontSize="20" textAnchor="end">{`${prefix}${v}${suffix}`}</text>
              </g>
            ))}
            {months.map((m, i) => (
              <text key={i} x={PADL + (i / (months.length - 1)) * cw} y={H - 12} fill={c['muted-foreground']} fontSize="20" textAnchor={i === 0 ? 'start' : i === months.length - 1 ? 'end' : 'middle'}>{m}</text>
            ))}
            {p > 0.001 && <path d={area} fill="url(#arrfill)" />}
            {p > 0.001 && <path d={line} stroke={c.primary} strokeWidth="5" fill="none" strokeLinecap="round" strokeLinejoin="round" />}
            {flags.map((f, i) => {
              if (!f || p < f.q) return null;
              const k = clamp((p - f.q) * (n - 1) / 1.2);
              return <circle key={i} cx={f.x} cy={f.y} r={9 * outBack(k)} fill={c.card} stroke={c.foreground} strokeWidth="4" />;
            })}
            {p > 0.001 && <circle cx={hx} cy={hy} r={20} fill={c.primary} opacity="0.2" />}
            {p > 0.001 && <circle cx={hx} cy={hy} r={9} fill={c.primary} />}
          </svg>
          {/* Milestone flags */}
          {flags.map((f, i) => {
            if (!f) return null;
            const k = clamp(((p - f.q) * (n - 1)) / 1.4);
            if (k <= 0) return null;
            const e = outBack(k);
            return (
              <div
                key={i}
                style={{
                  ...tw('flex absolute bg-foreground rounded-xl px-4 py-2'),
                  left: 32 + f.x - 70,
                  top: 32 + f.y - 74,
                  opacity: Math.min(1, k * 2),
                  transform: `translateY(${(1 - e) * 16}px) scale(${0.7 + 0.3 * e})`,
                }}
              >
                <span style={fit(f.label, { width: 160, max: 22, min: 14, className: 'font-semibold text-background' })}>{f.label}</span>
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
}
