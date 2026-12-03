export const meta = {
  name: 'changelog-deprecation-timeline',
  description: 'A deprecation notice as a timeline: a today marker travels stop by stop from the announcement through warnings and read-only to removal, each stage lighting up with its date and what changes, above a migration hint. The marker fades back to the start, so it loops.',
  type: 'video',
  size: { width: 1200, height: 630 },
  video: { fps: 30, duration: 10 },
  props: {
    product: 'string?',
    title: 'string?',
    subtitle: 'string?',
    stages: {
      type: 'list',
      label: 'Stages',
      optional: true,
      min: 2,
      max: 5,
      item: { date: 'string', label: 'string', text: { type: 'text', optional: true } },
    },
    hint: 'string?',
    link: 'string?',
  },
};

const clamp = (v) => Math.max(0, Math.min(1, v));
const easeOut = (t) => 1 - Math.pow(1 - clamp(t), 3);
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

const defaultStages = [
  { date: 'Jan 12', label: 'Announced', text: 'Webhooks v1 is deprecated. Everything keeps working, and v2 is ready today.' },
  { date: 'Mar 1', label: 'Warnings', text: 'Every v1 delivery carries a Deprecation header and shows a notice in the dashboard.' },
  { date: 'May 15', label: 'Read-only', text: 'You can no longer create v1 endpoints. Existing ones still receive events.' },
  { date: 'Jul 1', label: 'Removed', text: 'v1 deliveries stop. Endpoints that have not moved to v2 receive nothing.' },
];

export default function ChangelogDeprecationTimeline({
  tw,
  fit,
  frame,
  config,
  product = 'Parcelpost API',
  title = 'Webhooks v1 is being retired',
  subtitle = 'Here is what happens, and when.',
  stages = defaultStages,
  hint = 'Switch your endpoints to Webhooks v2 in about ten minutes.',
  link = 'docs.parcelpost.dev/migrate',
}) {
  const c = config.colors;
  const hl = Math.abs(brightness(c.primary) - brightness(c.background)) > 0.2 ? c.primary : c.foreground;
  const hlFg = hl === c.primary ? c['primary-foreground'] : c.background;
  const list = stages.slice(0, 5);
  const n = list.length;
  const ms = (frame / 30) * 1000;
  const TOTAL = 10000;
  const START = 900;
  const END = TOTAL - 900;
  const seg = (END - START) / n; // each stop: travel + hold
  const MOVE = 650;

  // Marker position in stage units (0..n-1)
  let pos = 0;
  if (ms > START) {
    const k = Math.min(n - 1, Math.floor((ms - START) / seg));
    const into = ms - START - k * seg;
    pos = k === 0 ? 0 : k - 1 + inOut(into / MOVE);
  }
  // first stage lights at START, others when marker arrives
  const lit = (i) => (i === 0 ? easeOut((ms - START) / 400) : clamp((pos - i + 0.12) / 0.12));
  const reset = 1 - inOut((ms - (TOTAL - 600)) / 500);
  const markIn = easeOut((ms - 300) / 500);
  const active = Math.round(pos);
  const intro = (d, len = 600) => 1; // static frame: header and hint stay so the loop is seamless

  const X0 = 40;
  const W = 1040;
  const step = n > 1 ? W / (n - 1) : 0;
  const rule = mix(c.background, c.foreground, 0.14);
  const TRACK_Y = 70;
  const DATE_Y = TRACK_Y + 30;

  return (
    <div style={tw('flex flex-col w-full h-full bg-background px-14 pt-12 pb-10')}>
      {/* Header */}
      <div style={{ ...tw('flex items-end justify-between'), opacity: intro(0), transform: `translateY(${(1 - intro(0)) * 14}px)` }}>
        <div style={tw('flex flex-col')}>
          <span style={fit(product, { width: 500, max: 18, min: 12, className: 'text-muted-foreground' })}>{product}</span>
          <div style={{ display: 'flex', width: 760, marginTop: 6 }}>
            <span style={fit(title, { width: 760, max: 48, min: 26, className: 'font-bold tracking-tight text-foreground' })}>{title}</span>
          </div>
        </div>
        <span style={{ ...fit(subtitle, { width: 320, lines: 2, max: 18, min: 12, className: 'text-muted-foreground text-right' }), marginBottom: 8 }}>{subtitle}</span>
      </div>

      {/* Timeline */}
      <div style={{ ...tw('flex relative mt-6'), height: 330, opacity: intro(200) }}>
        {/* track */}
        <div style={{ display: 'flex', position: 'absolute', left: X0, top: TRACK_Y, width: W, height: 4, borderRadius: 2, backgroundColor: rule }} />
        <div style={{ display: 'flex', position: 'absolute', left: X0, top: TRACK_Y, width: Math.max(0, step * pos * reset), height: 4, borderRadius: 2, backgroundColor: hl, opacity: reset }} />
        {list.map((s, i) => {
          const x = X0 + i * step;
          const on = lit(i) * reset;
          const cur = i === active ? on : 0;
          const alignLeft = i === 0;
          const alignRight = i === n - 1 && n > 1;
          const boxW = 240;
          const left = alignLeft ? x - 10 : alignRight ? x - boxW + 10 : x - boxW / 2;
          const ta = alignLeft ? 'flex-start' : alignRight ? 'flex-end' : 'center';
          return (
            <div key={i} style={{ display: 'flex' }}>
              {/* date above */}
              <div style={{ display: 'flex', position: 'absolute', left, top: DATE_Y, width: boxW, justifyContent: ta }}>
                <span style={{ ...fit(s.date, { width: boxW, max: 17, min: 12, className: '' }), color: mix(c['muted-foreground'], c.foreground, on) }}>{s.date}</span>
              </div>
              {/* dot */}
              <div style={{ display: 'flex', position: 'absolute', left: x - 11, top: TRACK_Y - 9, width: 22, height: 22, borderRadius: 11, backgroundColor: c.background, alignItems: 'center', justifyContent: 'center' }}>
                <div style={{ display: 'flex', position: 'absolute', width: 22, height: 22, borderRadius: 11, backgroundColor: rule }} />
                <div style={{ display: 'flex', position: 'absolute', width: 22, height: 22, borderRadius: 11, backgroundColor: hl, transform: `scale(${easeOut(on)})` }} />
                <div style={{ display: 'flex', width: 8, height: 8, borderRadius: 4, backgroundColor: c.background }} />
              </div>
              {/* label + text below */}
              <div style={{ display: 'flex', flexDirection: 'column', position: 'absolute', left, top: DATE_Y + 28, width: boxW, alignItems: ta }}>
                <span style={{ ...fit(s.label, { width: boxW, max: 28, min: 14, className: 'font-bold tracking-tight' }), color: mix(c['muted-foreground'], c.foreground, on) }}>{s.label}</span>
                <div style={{ display: 'flex', width: boxW - 20, marginTop: 8, opacity: 0.35 + 0.65 * cur, justifyContent: ta }}>
                  <span style={{ ...fit(s.text || '', { width: boxW - 20, lines: 4, max: 17, min: 11, className: 'text-muted-foreground', lineHeight: 1.4 }), textAlign: alignLeft ? 'left' : alignRight ? 'right' : 'center' }}>{s.text || ''}</span>
                </div>
              </div>
            </div>
          );
        })}
        {/* today marker */}
        <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', position: 'absolute', left: X0 + step * pos - 40, top: 8, width: 80, opacity: markIn * reset }}>
          <div style={{ display: 'flex', padding: '3px 10px', borderRadius: 6, backgroundColor: hl }}>
            <span style={{ fontSize: 13, fontWeight: 700, color: hlFg }}>Today</span>
          </div>
          <div style={{ display: 'flex', width: 2, height: 38, backgroundColor: hl }} />
        </div>
      </div>

      <div style={tw('flex flex-1')} />
      {/* Migration hint */}
      <div style={{ ...tw('flex items-center justify-between rounded-2xl bg-card border border-border px-7 py-5'), opacity: intro(500), transform: `translateY(${(1 - intro(500)) * 18}px)` }}>
        <span style={fit(hint, { width: 640, max: 20, min: 13, className: 'font-bold text-card-foreground' })}>{hint}</span>
        <div style={tw('flex items-center gap-3')}>
          <span style={{ ...fit(link, { width: 300, max: 18, min: 12, className: 'font-bold' }), color: hl === c.primary && Math.abs(brightness(c.primary) - brightness(c.card)) > 0.2 ? c.primary : c['card-foreground'] }}>{link}</span>
          <svg width="20" height="20" viewBox="0 0 24 24">
            <path d="M5 12 H18 M13 6 L19 12 L13 18" stroke={Math.abs(brightness(c.primary) - brightness(c.card)) > 0.2 ? c.primary : c['card-foreground']} strokeWidth="2.6" fill="none" strokeLinecap="round" strokeLinejoin="round" />
          </svg>
        </div>
      </div>
    </div>
  );
}
