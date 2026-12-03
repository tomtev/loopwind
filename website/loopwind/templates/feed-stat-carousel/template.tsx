export const meta = {
  name: 'feed-stat-carousel',
  description: 'A square "year in numbers" post that steps through four stats in place: each big number rolls up from zero while its own chart builds below it (bars, a line, a dot grid, a split bar), with a numbered index and progress bar tracking where you are. The last stat hands back to the first, so it loops.',
  type: 'video',
  size: { width: 1080, height: 1080 },
  video: { fps: 30, duration: 10 },
  props: {
    brand: 'string?',
    title: 'string?',
    stats: '{value: number, prefix?: string, suffix?: string, decimals?: number, label: string, chart: string, data?: number[], labels?: string[]}[]?',
  },
};

const clamp = (v) => Math.max(0, Math.min(1, v));
const out = (t) => 1 - Math.pow(1 - clamp(t), 3);
const easeIn = (t) => Math.pow(clamp(t), 2.4);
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

const defaultStats = [
  { value: 48200, label: 'invoices sent through Tally this year', chart: 'bars', data: [22, 26, 31, 30, 38, 44, 47, 52, 61, 66, 74, 86] },
  { value: 3.4, decimals: 1, suffix: ' days', label: 'faster payouts than in 2025', chart: 'line', data: [9, 8.6, 8.1, 7.4, 7.2, 6.4, 5.9, 5.1, 4.6, 4.2, 3.9, 3.4] },
  { value: 72, suffix: '%', label: 'of invoices now get paid on time', chart: 'dots' },
  { value: 1.9, decimals: 1, prefix: '€', suffix: 'M', label: 'in late fees our customers avoided', chart: 'split', data: [58, 27, 15], labels: ['Paid early', 'On the due date', 'After a reminder'] },
];

export default function FeedStatCarousel({ tw, fit, frame, config, counter, brand = 'Tally', title = '2026 in numbers', stats = defaultStats }) {
  const c = config.colors;
  const hl = Math.abs(brightness(c.primary) - brightness(c.background)) > 0.25 ? c.primary : c.foreground;
  const soft = mix(c.background, c.foreground, 0.16);
  const list = stats.slice(0, 5);
  const n = list.length;
  const total = 10000;
  const STEP = total / n;
  const ms = ((frame / 30) * 1000) % total;
  const idx = Math.floor(ms / STEP);
  const t = ms - idx * STEP;
  const s = list[idx];
  const EXIT = STEP - 380;
  const enter = out(t / 520);
  const leave = easeIn((t - EXIT) / 380);
  const numIn = out((t - 60) / 1300);
  const prevIn = out((t - 60 - 33) / 1300);

  const CW = 900;
  const CH = 300;

  const Chart = () => {
    const g = (d) => out((t - 250 - d) / 700) * (1 - leave);
    if (s.chart === 'line') {
      const data = s.data && s.data.length > 1 ? s.data : [5, 4, 3];
      const max = Math.max(...data);
      const min = Math.min(...data);
      const pts = data.map((v, i) => [(i / (data.length - 1)) * (CW - 20) + 10, 20 + (1 - (v - min) / (max - min || 1)) * (CH - 40)]);
      const p = inOut((t - 250) / 1400) * (data.length - 1);
      const k = Math.floor(p);
      const shown = pts.slice(0, k + 1);
      if (k < data.length - 1) {
        const f = p - k;
        const [a, b] = [pts[k], pts[k + 1]];
        shown.push([a[0] + (b[0] - a[0]) * f, a[1] + (b[1] - a[1]) * f]);
      }
      const last = shown[shown.length - 1];
      return (
        <svg width={CW} height={CH} viewBox={`0 0 ${CW} ${CH}`} style={{ opacity: 1 - leave }}>
          {[0, 1, 2, 3].map((i) => (
            <line key={i} x1="0" x2={CW} y1={10 + (i * (CH - 20)) / 3} y2={10 + (i * (CH - 20)) / 3} stroke={c.border} strokeWidth="2" />
          ))}
          <polyline points={shown.map((q) => q.join(',')).join(' ')} fill="none" stroke={hl} strokeWidth="8" strokeLinejoin="round" strokeLinecap="round" />
          <circle cx={last[0]} cy={last[1]} r="14" fill={hl} />
          <circle cx={last[0]} cy={last[1]} r="6" fill={c.background} />
        </svg>
      );
    }
    if (s.chart === 'dots') {
      const pct = clamp((s.value || 0) / 100);
      const COLS = 20;
      const ROWS = 5;
      const on = Math.round(pct * COLS * ROWS * inOut((t - 250) / 1300));
      return (
        <div style={{ ...tw('flex flex-col'), gap: 16, opacity: 1 - leave }}>
          {Array.from({ length: ROWS }).map((_, r) => (
            <div key={r} style={{ ...tw('flex'), gap: 16 }}>
              {Array.from({ length: COLS }).map((_, k) => {
                const i = k * ROWS + r;
                return <div key={k} style={{ ...tw('flex rounded-full'), width: 29, height: 29, backgroundColor: i < on ? hl : soft }} />;
              })}
            </div>
          ))}
        </div>
      );
    }
    if (s.chart === 'split') {
      const data = s.data && s.data.length ? s.data : [60, 25, 15];
      const sum = data.reduce((a, b) => a + b, 0) || 1;
      const names = ['Paid early', 'On the due date', 'Reminder sent'];
      const colors = [hl, mix(c.background, c.foreground, 0.55), soft];
      return (
        <div style={{ ...tw('flex flex-col'), width: CW, opacity: 1 - leave }}>
          <div style={{ ...tw('flex rounded-2xl overflow-hidden'), width: CW, height: 96, gap: 8 }}>
            {data.map((v, i) => (
              <div key={i} style={{ ...tw('flex rounded-2xl'), height: 96, width: ((CW - 8 * (data.length - 1)) * v) / sum * out((t - 250 - i * 180) / 700), backgroundColor: colors[i % 3] }} />
            ))}
          </div>
          <div style={{ ...tw('flex mt-10'), gap: 44 }}>
            {data.map((v, i) => (
              <div key={i} style={{ ...tw('flex items-center gap-3'), opacity: out((t - 600 - i * 150) / 400) }}>
                <div style={{ ...tw('flex w-5 h-5 rounded-full'), backgroundColor: colors[i % 3] }} />
                <span style={tw('text-2xl text-muted-foreground')}>{`${(s.labels || names)[i] || ''} ${Math.round((v / sum) * 100)}%`}</span>
              </div>
            ))}
          </div>
        </div>
      );
    }
    // bars
    const data = s.data && s.data.length ? s.data : [3, 5, 4, 7, 9];
    const max = Math.max(...data) || 1;
    const bw = (CW - 18 * (data.length - 1)) / data.length;
    return (
      <div style={{ ...tw('flex items-end'), width: CW, height: CH, gap: 18 }}>
        {data.map((v, i) => (
          <div key={i} style={{ ...tw('flex rounded-xl'), width: bw, height: Math.max(4, (CH * v) / max) * g(i * 55), backgroundColor: i === data.length - 1 ? hl : soft }} />
        ))}
      </div>
    );
  };

  const value = (s.value || 0) * numIn;
  const prev = (s.value || 0) * prevIn;

  return (
    <div style={tw('flex flex-col w-full h-full bg-background px-[90px] pt-[80px] pb-[76px]')}>
      <div style={tw('flex items-center justify-between')}>
        <span style={fit(brand, { width: 420, max: 32, min: 20, className: 'font-bold text-foreground tracking-tight' })}>{brand}</span>
        <span style={fit(title, { width: 460, max: 30, min: 18, className: 'text-muted-foreground text-right' })}>{title}</span>
      </div>

      <div style={{ ...tw('flex flex-col mt-14'), opacity: enter * (1 - leave), transform: `translateY(${(1 - enter) * 50 - leave * 50}px)` }}>
        <div style={{ ...tw('flex font-bold tracking-tighter text-foreground leading-none'), fontSize: 170, letterSpacing: -7 }}>
          {counter(value, { previous: prev, decimals: s.decimals || 0, prefix: s.prefix || '', suffix: s.suffix || '' })}
        </div>
        <div style={{ ...tw('flex mt-5'), width: CW }}>
          <span style={fit(s.label, { width: CW, lines: 2, max: 44, min: 26, className: 'font-semibold text-muted-foreground', lineHeight: 1.2 })}>{s.label}</span>
        </div>
      </div>

      <div style={{ ...tw('flex flex-1 items-end'), width: CW }}>
        <Chart />
      </div>

      {/* Index */}
      <div style={{ ...tw('flex mt-12'), gap: 14 }}>
        {list.map((_, i) => {
          const f = i < idx ? 1 : i === idx ? clamp(t / STEP) : 0;
          return (
            <div key={i} style={{ ...tw('flex flex-col flex-1') }}>
              <div style={{ ...tw('flex rounded-full overflow-hidden'), height: 6, backgroundColor: soft }}>
                <div style={{ ...tw('flex rounded-full'), height: 6, width: `${f * 100}%`, backgroundColor: i === idx ? hl : mix(c.background, c.foreground, 0.4) }} />
              </div>
              <span style={{ ...tw('text-xl mt-3'), color: i === idx ? c.foreground : c['muted-foreground'], fontWeight: i === idx ? 700 : 400 }}>{String(i + 1).padStart(2, '0')}</span>
            </div>
          );
        })}
      </div>
    </div>
  );
}
