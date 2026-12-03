export const meta = {
  name: 'changelog-year-in-review',
  description: 'A year of releases in review: a 52-week ship heatmap fills in column by column, the four quarters count up their release totals with growing bars, and the biggest releases of the year slide in as a short list. Everything fades out at the end, so it loops.',
  type: 'video',
  size: { width: 1080, height: 1350 },
  video: { fps: 30, duration: 10 },
  props: {
    product: 'string?',
    title: 'string?',
    months: 'number[]?',
    highlights: {
      type: 'list',
      label: 'Top releases',
      optional: true,
      max: 4,
      item: { when: 'string', title: 'string' },
    },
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
// deterministic 0..1 noise
const rnd = (i) => {
  const x = Math.sin(i * 127.1 + 311.7) * 43758.5453;
  return x - Math.floor(x);
};

const defaultMonths = [14, 18, 22, 19, 26, 31, 17, 24, 33, 29, 36, 21];
const defaultHighlights = [
  { when: 'Mar', title: 'Offline mode for every workspace' },
  { when: 'Jun', title: 'Public API v2 with webhooks' },
  { when: 'Sep', title: 'Realtime cursors in documents' },
  { when: 'Nov', title: 'AI summaries for long threads' },
];
const MONTH_LETTERS = ['J', 'F', 'M', 'A', 'M', 'J', 'J', 'A', 'S', 'O', 'N', 'D'];

export default function ChangelogYearInReview({
  tw,
  fit,
  frame,
  count,
  config,
  product = 'Notecraft',
  title = '2026 in releases',
  months = defaultMonths,
  highlights = defaultHighlights,
}) {
  const c = config.colors;
  const hl = Math.abs(brightness(c.primary) - brightness(c.card)) > 0.2 ? c.primary : c['card-foreground'];
  const hlBg = Math.abs(brightness(c.primary) - brightness(c.background)) > 0.2 ? c.primary : c.foreground;
  const ms = (frame / 30) * 1000;
  const m12 = Array.from({ length: 12 }, (_, i) => Math.max(0, Number(months[i]) || 0));
  const max = Math.max(1, ...m12);
  const total = m12.reduce((a, b) => a + b, 0);
  const quarters = [0, 1, 2, 3].map((q) => m12[q * 3] + m12[q * 3 + 1] + m12[q * 3 + 2]);
  const qMax = Math.max(1, ...quarters);

  const at = (s, d = 600) => easeOut((ms - s) / d);
  const OUT = 9350;
  const gOut = 1 - inOut((ms - OUT) / 550);

  // Heatmap: 52 weeks × 7 days
  const WEEKS = 52;
  const CELL = 13;
  const GAP = 3;
  const levels = [mix(c.card, c['card-foreground'], 0.07), mix(c.card, hl, 0.3), mix(c.card, hl, 0.55), mix(c.card, hl, 0.8), hl];
  const HEAT0 = 700;
  const COLMS = 30;
  const cellLevel = (w, d) => {
    const m = Math.min(11, Math.floor((w / WEEKS) * 12));
    const p = (m12[m] / max) * 0.75; // chance of a ship that day
    const r = rnd(w * 7 + d);
    if (d >= 5 && r > 0.15) return 0; // quiet weekends
    if (r > p) return 0;
    return 1 + Math.min(3, Math.floor((rnd(w * 13 + d * 5 + 1) * 4 * m12[m]) / max));
  };
  const scan = (ms - HEAT0) / COLMS; // column index of the sweep

  const QT = HEAT0 + WEEKS * COLMS + 200;
  const LT = QT + 1300;
  const rule = mix(c.background, c.foreground, 0.12);

  return (
    <div style={tw('flex w-full h-full bg-background')}>
      <div style={{ ...tw('flex flex-col w-full h-full px-[88px] pt-[84px] pb-[80px]'), opacity: gOut }}>
        {/* Header */}
        <div style={{ ...tw('flex items-center justify-between'), opacity: at(0) }}>
          <div style={tw('flex items-center gap-3')}>
            <div style={{ display: 'flex', width: 28, height: 28, borderRadius: 8, backgroundColor: c.foreground, alignItems: 'center', justifyContent: 'center' }}>
              <div style={{ display: 'flex', width: 12, height: 3, backgroundColor: c.background }} />
            </div>
            <span style={fit(product, { width: 400, max: 24, min: 14, className: 'font-bold text-foreground' })}>{product}</span>
          </div>
          <div style={{ display: 'flex', fontSize: 24, color: c['muted-foreground'] }}>
            {count(total, { start: HEAT0, duration: WEEKS * COLMS, ease: 'linear', suffix: ' releases' })}
          </div>
        </div>
        <div style={{ ...tw('flex mt-8'), width: 904, opacity: at(100, 700), transform: `translateY(${(1 - at(100, 700)) * 26}px)` }}>
          <span style={fit(title, { width: 904, lines: 2, max: 104, min: 48, className: 'font-bold tracking-tighter text-foreground', lineHeight: 1 })}>{title}</span>
        </div>

        {/* Heatmap */}
        <div style={{ ...tw('flex flex-col mt-10 rounded-3xl bg-card border border-border px-9 pt-8 pb-6'), opacity: at(300, 600), transform: `translateY(${(1 - at(300, 600)) * 24}px)` }}>
          <div style={{ display: 'flex', gap: GAP }}>
            {Array.from({ length: WEEKS }, (_, w) => {
              const k = clamp(scan - w);
              return (
                <div key={w} style={{ display: 'flex', flexDirection: 'column', gap: GAP }}>
                  {Array.from({ length: 7 }, (_, d) => {
                    const lv = cellLevel(w, d);
                    const pop = easeOut((scan - w - d * 0.12) / 3);
                    return (
                      <div key={d} style={{ display: 'flex', width: CELL, height: CELL, borderRadius: 3, backgroundColor: levels[0] }}>
                        {lv > 0 && <div style={{ display: 'flex', width: CELL, height: CELL, borderRadius: 3, backgroundColor: levels[lv], opacity: pop, transform: `scale(${0.4 + 0.6 * pop})` }} />}
                      </div>
                    );
                  })}
                </div>
              );
            })}
          </div>
          <div style={{ display: 'flex', marginTop: 12 }}>
            {MONTH_LETTERS.map((l, i) => (
              <span key={i} style={{ display: 'flex', width: (WEEKS * (CELL + GAP)) / 12, fontSize: 15, color: c['muted-foreground'] }}>{l}</span>
            ))}
          </div>
        </div>

        {/* Quarters */}
        <div style={{ ...tw('flex mt-10 gap-6'), height: 360 }}>
          {quarters.map((q, i) => {
            const s = QT + i * 140;
            const a = at(s, 500);
            const h = 220 * (q / qMax) * inOut((ms - s) / 900);
            return (
              <div key={i} style={{ ...tw('flex flex-col flex-1 justify-end'), opacity: a }}>
                <div style={{ display: 'flex', fontSize: 64, fontWeight: 700, letterSpacing: -2.5, color: c.foreground, lineHeight: 1 }}>
                  {count(q, { start: s, duration: 900 })}
                </div>
                <span style={{ fontSize: 22, color: c['muted-foreground'], marginTop: 6, marginBottom: 16 }}>{`Q${i + 1}`}</span>
                <div style={{ display: 'flex', height: 220, alignItems: 'flex-end', borderBottom: `2px solid ${rule}` }}>
                  <div style={{ display: 'flex', width: '100%', height: h, borderRadius: '10px 10px 0 0', backgroundColor: q === qMax ? hlBg : mix(c.background, c.foreground, 0.2) }} />
                </div>
              </div>
            );
          })}
        </div>

        {/* Highlights */}
        <div style={tw('flex flex-col mt-12')}>
          {highlights.slice(0, 4).map((h, i) => {
            const a = at(LT + i * 160, 600);
            return (
              <div key={i} style={{ display: 'flex', alignItems: 'center', gap: 24, height: 76, borderTop: `1px solid ${rule}`, opacity: a, transform: `translateX(${(1 - a) * 40}px)` }}>
                <span style={{ ...fit(h.when, { width: 80, max: 26, min: 13, className: 'font-bold' }), color: hlBg }}>{h.when}</span>
                <span style={fit(h.title, { width: 780, max: 32, min: 15, className: 'font-bold text-foreground' })}>{h.title}</span>
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
}
