export const meta = {
  name: 'year-in-review-wrap',
  description: 'A story-style year in review: the year rolls in, a full-year activity grid fills behind the headline number, the busiest month rises out of a bar chart, top features race to rank, and a thank-you closes the loop',
  type: 'video',
  size: { width: 1080, height: 1350 },
  // 2200 + 2700 + 2700 + 2700 + 2300 − 4 × 500 = 10600ms
  video: { fps: 30, duration: 10.6 },
  props: {
    product: 'string?',
    year: 'number?',
    intro: 'string?',
    total: 'number?',
    totalDecimals: 'number?',
    totalSuffix: 'string?',
    totalLabel: 'string?',
    monthsLabel: 'string?',
    months: 'number[]?',
    monthNames: 'string[]?',
    busiestLabel: 'string?',
    featuresLabel: 'string?',
    features: { type: 'list', optional: true, max: 4, item: { name: 'string', share: 'number' } },
    thanks: 'string?',
    next: 'string?',
  },
};

const clamp = (v: number) => Math.max(0, Math.min(1, v));
const outCubic = (t: number) => 1 - Math.pow(1 - t, 3);
const inOut = (t: number) => (t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2);
const rand = (i: number) => {
  const x = Math.sin(i * 91.7 + 7.3) * 43758.5453;
  return x - Math.floor(x);
};

const defaultFeatures = [
  { name: 'Workflows', share: 41 },
  { name: 'Shared inboxes', share: 27 },
  { name: 'AI summaries', share: 19 },
  { name: 'Mobile app', share: 13 },
];

export default function YearInReviewWrap({
  scenes,
  fit,
  config,
  product = 'Hearth',
  year = 2026,
  intro = 'Your year with Hearth, in four numbers',
  total = 4.2,
  totalDecimals = 1,
  totalSuffix = 'B',
  totalLabel = 'messages handled by teams like yours',
  monthsLabel = 'Busiest month',
  months = [42, 48, 61, 55, 58, 66, 52, 49, 71, 88, 79, 64],
  monthNames = ['J', 'F', 'M', 'A', 'M', 'J', 'J', 'A', 'S', 'O', 'N', 'D'],
  busiestLabel = 'October, when 900 new teams joined',
  featuresLabel = 'Most-used features',
  features = defaultFeatures,
  thanks = 'Thank you for a great year',
  next = 'See you in 2027',
}) {
  const c = config?.colors || {};
  const durs = [2200, 2700, 2700, 2700, 2300];
  const T = 500;
  const starts = durs.map((_, i) => durs.slice(0, i).reduce((a, b) => a + b, 0) - i * T);
  const total_ms = 10600;
  const peak = months.indexOf(Math.max(...months));

  const Top = ({ tw }) => (
    <div style={tw('flex items-center justify-between w-full')}>
      <span style={fit(product, { width: 400, max: 30, min: 16, className: 'font-semibold text-foreground tracking-tight' })}>{product}</span>
      <span style={{ fontSize: 26, color: c['muted-foreground'], fontWeight: 500 }}>{String(year)}</span>
    </div>
  );

  return scenes(
    [
      {
        duration: durs[0],
        render: ({ tw, count }) => (
          <div style={tw('flex flex-col w-full h-full px-[80px] pt-[110px] pb-[90px]')}>
            <Top tw={tw} />
            <div style={tw('flex flex-col flex-1 justify-center')}>
              <div style={tw('flex text-[300px] font-bold text-foreground tracking-tighter leading-none ease-out enter-fade-in/0/400')}>
                {count(year, { from: year - 1, start: 200, duration: 1100, separator: '', ease: 'out-cubic' })}
              </div>
              <div style={tw('flex mt-8 ease-out enter-fade-in-up/600/700')}>
                <span style={fit(intro, { width: 900, lines: 2, max: 64, min: 32, className: 'font-semibold text-primary tracking-tight leading-tight text-balance' })}>{intro}</span>
              </div>
            </div>
          </div>
        ),
      },
      {
        duration: durs[1],
        render: ({ tw, count, progress, durationMs }) => {
          const ms = progress * durationMs;
          const COLS = 26;
          const ROWS = 17;
          const cell = 30;
          const gap = 4;
          return (
            <div style={tw('flex flex-col w-full h-full px-[80px] pt-[110px] pb-[90px]')}>
              <Top tw={tw} />
              <div style={tw('flex flex-col mt-14')}>
                {Array.from({ length: ROWS }, (_, r) => (
                  <div key={r} style={{ display: 'flex', marginBottom: gap }}>
                    {Array.from({ length: COLS }, (_, col) => {
                      const i = r * COLS + col;
                      const k = clamp((ms - 200 - col * 40 - r * 12) / 300);
                      const level = rand(i);
                      return (
                        <div
                          key={col}
                          style={{
                            display: 'flex',
                            width: cell,
                            height: cell,
                            marginRight: gap,
                            borderRadius: 7,
                            backgroundColor: level > 0.25 ? c.primary : c.muted,
                            opacity: level > 0.25 ? (0.18 + level * 0.82) * k + 0.0 : 1,
                          }}
                        />
                      );
                    })}
                  </div>
                ))}
              </div>
              <div style={tw('flex flex-col flex-1 justify-end')}>
                <div style={tw('flex text-[190px] font-bold text-foreground tracking-tighter leading-none ease-out enter-fade-in-up/300/600')}>
                  {count(total, { start: 400, duration: 1600, decimals: totalDecimals, suffix: totalSuffix })}
                </div>
                <div style={tw('flex mt-5 ease-out enter-fade-in/900/600')}>
                  <span style={fit(totalLabel, { width: 900, lines: 2, max: 46, min: 24, className: 'text-muted-foreground font-medium leading-tight' })}>{totalLabel}</span>
                </div>
              </div>
            </div>
          );
        },
      },
      {
        duration: durs[2],
        render: ({ tw, progress, durationMs }) => {
          const ms = progress * durationMs;
          const max = Math.max(...months);
          return (
            <div style={tw('flex flex-col w-full h-full px-[80px] pt-[110px] pb-[90px]')}>
              <Top tw={tw} />
              <div style={tw('flex mt-14 ease-out enter-fade-in-up/0/600')}>
                <span style={fit(monthsLabel, { width: 900, max: 44, min: 24, className: 'text-muted-foreground font-medium' })}>{monthsLabel}</span>
              </div>
              <div style={tw('flex mt-4 ease-out enter-fade-in-up/1100/700')}>
                <span style={fit(busiestLabel, { width: 920, lines: 2, max: 76, min: 36, className: 'font-bold text-foreground tracking-tight leading-tight text-balance' })}>{busiestLabel}</span>
              </div>
              <div style={tw('flex flex-1 items-end gap-[14px] mt-12')}>
                {months.slice(0, 12).map((v, i) => {
                  const k = outCubic(clamp((ms - 200 - i * 60) / 700));
                  const hl = i === peak;
                                    return (
                    <div key={i} style={tw('flex flex-col flex-1 items-center justify-end h-full')}>
                      <div
                        style={{
                          display: 'flex',
                          width: '100%',
                          height: `${(v / max) * 82 * k}%`,
                          borderRadius: 12,
                          backgroundColor: hl ? c.primary : c['muted-foreground'],
                          opacity: hl ? 1 : 0.28,
                        }}
                      />
                      <span style={{ fontSize: 24, marginTop: 14, color: hl ? c.primary : c['muted-foreground'], fontWeight: hl ? 700 : 500 }}>{monthNames[i] || ''}</span>
                    </div>
                  );
                })}
              </div>
            </div>
          );
        },
      },
      {
        duration: durs[3],
        render: ({ tw, progress, durationMs }) => {
          const ms = progress * durationMs;
          const list = features.slice(0, 4);
          const max = Math.max(...list.map((f) => f.share));
          return (
            <div style={tw('flex flex-col w-full h-full px-[80px] pt-[110px] pb-[90px]')}>
              <Top tw={tw} />
              <div style={tw('flex mt-14 ease-out enter-fade-in-up/0/600')}>
                <span style={fit(featuresLabel, { width: 920, lines: 2, max: 84, min: 40, className: 'font-bold text-foreground tracking-tight leading-none' })}>{featuresLabel}</span>
              </div>
              <div style={tw('flex flex-col flex-1 justify-center gap-10')}>
                {list.map((f, i) => {
                  const k = inOut(clamp((ms - 350 - i * 150) / 1200));
                  return (
                    <div key={i} style={tw(`flex flex-col ease-out enter-fade-in/${250 + i * 150}/500`)}>
                      <div style={tw('flex items-baseline justify-between')}>
                        <div style={tw('flex items-baseline gap-5')}>
                          <span style={{ fontSize: 34, fontWeight: 700, color: i === 0 ? c.primary : c['muted-foreground'] }}>{String(i + 1)}</span>
                          <span style={fit(f.name, { width: 640, max: 48, min: 24, className: 'font-semibold text-foreground tracking-tight' })}>{f.name}</span>
                        </div>
                        <span style={{ fontSize: 34, fontWeight: 600, color: c.foreground }}>{`${Math.round(f.share * k)}%`}</span>
                      </div>
                      <div style={{ display: 'flex', height: 18, borderRadius: 9, backgroundColor: `${c['muted-foreground']}33`, marginTop: 16 }}>
                        <div style={{ display: 'flex', height: 18, borderRadius: 9, width: `${(f.share / max) * 100 * k}%`, backgroundColor: i === 0 ? c.primary : c['muted-foreground'] }} />
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          );
        },
      },
      {
        duration: durs[4],
        render: ({ tw }) => (
          <div style={tw('flex flex-col w-full h-full px-[80px] pt-[110px] pb-[90px]')}>
            <Top tw={tw} />
            <div style={tw('flex flex-col flex-1 justify-center')}>
              <div style={tw('flex ease-out enter-fade-in-up/0/800')}>
                <span style={fit(thanks, { width: 920, lines: 3, max: 130, min: 56, className: 'font-bold text-foreground tracking-tighter leading-none text-balance' })}>{thanks}</span>
              </div>
              <div style={tw('flex mt-10 ease-out enter-fade-in-up/400/700')}>
                <span style={fit(next, { width: 920, max: 52, min: 26, className: 'font-semibold text-primary' })}>{next}</span>
              </div>
            </div>
          </div>
        ),
      },
    ],
    {
      transition: 'slide-left',
      transitionDuration: T,
      loop: true,
      background: ({ tw, progress }) => {
        const ms = progress * total_ms;
        return (
          <div style={tw('flex w-full h-full bg-background relative')}>
            {/* Story progress segments */}
            <div style={tw('flex absolute left-[80px] right-[80px] top-[56px] gap-3')}>
              {durs.map((d, i) => {
                const len = d - (i < durs.length - 1 ? T : 0);
                const f = clamp((ms - starts[i]) / len);
                return (
                  <div key={i} style={{ display: 'flex', flex: 1, height: 6, borderRadius: 3, backgroundColor: `${c['muted-foreground']}55` }}>
                    <div style={{ display: 'flex', width: `${f * 100}%`, height: 6, borderRadius: 3, backgroundColor: c.foreground }} />
                  </div>
                );
              })}
            </div>
          </div>
        );
      },
    }
  );
}
