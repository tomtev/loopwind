export const meta = {
  name: 'changelog-perf-bars',
  description: 'A performance release as a race: for each metric the old and new version start timing at the same moment, the new bar stops early while the old one keeps going, the timers count up beside them and the saving lands at the end of the row. A headline speed-up counts up on the left. The bars draw back at the end, so it loops.',
  type: 'video',
  size: { width: 1920, height: 1080 },
  video: { fps: 30, duration: 9 },
  props: {
    product: 'string?',
    title: 'string?',
    speedup: 'number?',
    speedupLabel: 'string?',
    beforeLabel: 'string?',
    afterLabel: 'string?',
    metrics: {
      type: 'list',
      label: 'Metrics',
      optional: true,
      min: 1,
      max: 5,
      item: { label: 'string', before: 'number', after: 'number', unit: { type: 'string', optional: true }, decimals: { type: 'number', optional: true } },
    },
  },
};

const clamp = (v) => Math.max(0, Math.min(1, v));
const easeOut = (t) => 1 - Math.pow(1 - clamp(t), 3);
const inOut = (t) => {
  t = clamp(t);
  return t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2;
};
const easeIn = (t) => Math.pow(clamp(t), 2.2);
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

const defaultMetrics = [
  { label: 'Cold start', before: 1840, after: 610, unit: 'ms' },
  { label: 'Search across 100k notes', before: 420, after: 95, unit: 'ms' },
  { label: 'Open a large board', before: 2600, after: 1050, unit: 'ms' },
  { label: 'Full sync', before: 9.4, after: 2.9, unit: 's', decimals: 1 },
];

export default function ChangelogPerfBars({
  tw,
  fit,
  count,
  frame,
  config,
  product = 'Notewell',
  title = 'Notewell 5 is built for speed',
  speedup = 2.8,
  speedupLabel = 'faster on average',
  beforeLabel = '4.9',
  afterLabel = '5.0',
  metrics = defaultMetrics,
}) {
  const c = config.colors;
  const hl = Math.abs(brightness(c.primary) - brightness(c.background)) > 0.2 ? c.primary : c.foreground;
  const track = mix(c.background, c.foreground, 0.07);
  const old = mix(c.background, c.foreground, 0.28);
  const list = metrics.slice(0, 5);
  const ms = ((frame % 270) / 30) * 1000;
  const OUT = 8000; // everything draws back from here
  const outT = inOut((ms - OUT) / 700);
  const fadeOut = 1 - clamp((ms - OUT) / 400);

  const D = 2400; // how long the old version takes
  const rowStart = (i) => 700 + i * 450;
  const BAR = 740;
  const rowH = Math.min(210, 840 / list.length);

  const leftIn = easeOut((ms - 100) / 700) * fadeOut;

  return (
    <div style={tw('flex w-full h-full bg-background relative overflow-hidden')}>
      {/* Left column */}
      <div style={{ ...tw('flex flex-col absolute'), left: 120, top: 140, width: 560, height: 800 }}>
        <span style={fit(product, { width: 400, max: 34, min: 20, className: 'font-bold text-muted-foreground' })}>{product}</span>
        <div style={{ display: 'flex', width: 560, height: 280, marginTop: 24, alignItems: 'flex-start', opacity: leftIn, transform: `translateY(${(1 - leftIn) * 30}px)` }}>
          <span style={fit(title, { width: 560, height: 280, lines: 3, max: 92, min: 44, className: 'font-bold tracking-tight text-foreground', lineHeight: 1.02 })}>{title}</span>
        </div>
        <div style={tw('flex flex-1')} />
        <div style={{ display: 'flex', flexDirection: 'column', opacity: clamp((ms - 600) / 400) * fadeOut }}>
          <div style={{ display: 'flex', fontSize: 168, fontWeight: 700, color: hl, letterSpacing: -6, lineHeight: 1 }}>
            {count(speedup, { from: 1, start: 700, duration: 2600 + list.length * 500, decimals: 1, suffix: '×', ease: 'out-cubic' })}
          </div>
          <span style={fit(speedupLabel, { width: 560, max: 34, min: 18, className: 'text-muted-foreground' })}>{speedupLabel}</span>
        </div>
      </div>

      {/* Right column: the races */}
      <div style={{ ...tw('flex flex-col absolute justify-center'), left: 760, top: 100, width: 1040, height: 880 }}>
        {list.map((m, i) => {
          const s = rowStart(i);
          const ratio = Math.max(0.02, Math.min(1, m.after / m.before));
          const dA = D * ratio;
          const pB = clamp((ms - s) / D);
          const pA = clamp((ms - s) / dA);
          const wB = (pB < 1 ? pB : 1) * (1 - outT);
          const wA = pA * ratio * (1 - outT);
          const rowIn = easeOut((ms - s + 400) / 500) * fadeOut;
          const done = easeOut((ms - s - D) / 500) * fadeOut;
          const unit = m.unit || '';
          const dec = m.decimals || 0;
          const pct = Math.round((1 - ratio) * 100);
          return (
            <div key={i} style={{ display: 'flex', flexDirection: 'column', height: rowH, justifyContent: 'center' }}>
              <div style={{ display: 'flex', alignItems: 'baseline', justifyContent: 'space-between', width: 1040, opacity: rowIn, transform: `translateY(${(1 - rowIn) * 16}px)` }}>
                <span style={fit(m.label, { width: 760, max: 40, min: 22, className: 'font-bold text-foreground' })}>{m.label}</span>
                <span style={{ fontSize: 36, fontWeight: 700, color: hl, opacity: done, transform: `translateX(${(1 - done) * 20}px)` }}>{`−${pct}%`}</span>
              </div>
              {[0, 1].map((k) => {
                const isNew = k === 1;
                const w = isNew ? wA : wB;
                const p = isNew ? pA : pB;
                const value = isNew ? m.after : m.before;
                return (
                  <div key={k} style={{ display: 'flex', alignItems: 'center', marginTop: k === 0 ? 16 : 10, opacity: rowIn }}>
                    <span style={{ fontSize: 24, width: 70, color: isNew ? c.foreground : c['muted-foreground'], fontWeight: isNew ? 700 : 400 }}>{isNew ? afterLabel : beforeLabel}</span>
                    <div style={{ display: 'flex', width: BAR, height: 30, borderRadius: 15, backgroundColor: track }}>
                      <div style={{ display: 'flex', width: Math.max(0, w * BAR), height: 30, borderRadius: 15, backgroundColor: isNew ? hl : old }} />
                    </div>
                    <div style={{ display: 'flex', fontSize: 30, fontWeight: isNew ? 700 : 400, color: isNew ? c.foreground : c['muted-foreground'], marginLeft: 20, opacity: clamp((ms - s) / 200) * fadeOut }}>
                      {count(value, { start: s, duration: isNew ? dA : D, ease: 'linear', decimals: dec, suffix: unit ? ` ${unit}` : '', blur: 0 })}
                    </div>
                  </div>
                );
              })}
            </div>
          );
        })}
      </div>
    </div>
  );
}
