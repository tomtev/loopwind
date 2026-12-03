export const meta = {
  name: 'incident-resolved-timeline',
  description: 'An incident report builds up update by update: the error-rate chart spikes and recovers, a vertical timeline grows a new entry at each stage and the status badge moves from Investigating to Resolved',
  type: 'video',
  size: { width: 1080, height: 1350 },
  video: { fps: 30, duration: 10 },
  props: {
    product: 'string?',
    kicker: 'string?',
    title: 'string?',
    started: 'string?',
    durationMin: 'number?',
    chartLabel: 'string?',
    updates: {
      type: 'list',
      optional: true,
      min: 2,
      max: 4,
      item: { time: 'string', status: 'string', text: { type: 'text' } },
    },
  },
};

const clamp = (v: number) => Math.max(0, Math.min(1, v));
const inOut = (t: number) => (t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2);
const outCubic = (t: number) => 1 - Math.pow(1 - t, 3);

const defaultUpdates = [
  { time: '14:02 UTC', status: 'Investigating', text: 'Some API requests are failing with 502 errors. We are looking into it.' },
  { time: '14:11 UTC', status: 'Identified', text: 'A bad config push to one load balancer pool. Rolling it back now.' },
  { time: '14:26 UTC', status: 'Monitoring', text: 'Error rates are back to normal. We are watching the fix in all regions.' },
  { time: '14:44 UTC', status: 'Resolved', text: 'Fully resolved. A full write-up with next steps follows within 48 hours.' },
];

// Error rate over the incident: flat, a spike, recovery
const rate = (x: number) => {
  const spike = Math.exp(-Math.pow((x - 0.32) / 0.09, 2)) * 0.85 + Math.exp(-Math.pow((x - 0.45) / 0.07, 2)) * 0.45;
  return 0.06 + spike + 0.025 * Math.sin(x * 47);
};

export default function IncidentResolvedTimeline({
  tw,
  fit,
  count,
  frame,
  config,
  product = 'Parcelhub',
  kicker = 'Incident report',
  title = 'Elevated error rates on the public API',
  started = 'Started Nov 18, 14:02 UTC',
  durationMin = 42,
  chartLabel = '5xx error rate',
  updates = defaultUpdates,
}) {
  const c = config?.colors || {};
  const ms = (frame / 30) * 1000;
  const list = updates.slice(0, 4);
  const n = list.length;
  const FIRST = 1500;
  const STEP = 1650;
  const at = (i: number) => FIRST + i * STEP;
  const shown = list.filter((_, i) => ms >= at(i)).length; // entries on screen
  const cur = Math.max(0, shown - 1);
  const resolved = shown === n;
  const end = at(n - 1);

  const fade = (d: number, dur = 500) => outCubic(clamp((ms - d) / dur));
  const out = 1 - inOut(clamp((ms - 9450) / 500));

  // Chart: the cursor travels with the updates
  const CW = 936 - 56;
  const CH = 210;
  const cursor = inOut(clamp((ms - FIRST) / (end - FIRST + 400)));
  const N = 80;
  const ptsAll = Array.from({ length: N + 1 }, (_, i) => {
    const x = i / N;
    return [x * CW, CH - rate(x) * CH * 0.95];
  });
  const upto = ptsAll.filter(([x]) => x <= cursor * CW + 0.01);
  const linePath = upto.length > 1 ? 'M' + upto.map(([x, y]) => `${x.toFixed(1)},${y.toFixed(1)}`).join(' L') : '';
  const areaPath = upto.length > 1 ? `${linePath} L${upto[upto.length - 1][0].toFixed(1)},${CH} L0,${CH} Z` : '';
  const curY = upto.length ? upto[upto.length - 1][1] : CH;

  const badgeBg = (i: number) => (i === n - 1 ? c.primary : i === n - 2 ? c.foreground : c.destructive);
  const badgeFg = (i: number) => (i === n - 1 ? c['primary-foreground'] : i === n - 2 ? c.background : c['destructive-foreground']);

  return (
    <div style={tw('flex w-full h-full bg-background')}>
      <div style={{ ...tw('flex flex-col w-full h-full px-[72px] pt-[64px]'), opacity: out }}>
        {/* Header */}
        <div style={{ ...tw('flex items-center justify-between'), opacity: fade(0, 400) }}>
          <div style={tw('flex items-center gap-3')}>
            <div style={tw('flex w-10 h-10 rounded-xl bg-foreground items-center justify-center')}>
              <div style={tw('flex w-4 h-4 rounded bg-background')} />
            </div>
            <span style={fit(product, { width: 460, max: 30, min: 18, className: 'font-semibold text-foreground tracking-tight' })}>{product}</span>
          </div>
          <span style={fit(kicker, { width: 400, max: 24, min: 15, className: 'text-muted-foreground text-right' })}>{kicker}</span>
        </div>

        {/* Title */}
        <div style={{ ...tw('flex mt-12 h-[180px] items-end'), opacity: fade(150, 600), transform: `translateY(${(1 - fade(150, 600)) * 24}px)` }}>
          <span style={fit(title, { width: 936, height: 180, lines: 2, max: 84, min: 40, className: 'font-bold text-foreground tracking-tight leading-tight text-balance' })}>{title}</span>
        </div>

        {/* Status row */}
        <div style={{ ...tw('flex items-center justify-between mt-8'), opacity: fade(350) }}>
          <div style={tw('flex flex-col')}>
            <span style={fit(started, { width: 620, max: 24, min: 14, className: 'text-muted-foreground' })}>{started}</span>
            <div style={tw('flex text-[26px] text-foreground font-semibold mt-1')}>
              {count(durationMin, { start: FIRST, duration: end - FIRST + 300, ease: 'linear', prefix: 'Duration ', suffix: ' min' })}
            </div>
          </div>
          <div style={tw('flex relative h-[56px] w-[300px]')}>
            {(() => {
              const i = cur;
              const u = list[i];
              const k = i === 0 ? 1 : outCubic(clamp((ms - at(i)) / 300));
              return (
                <div style={{ ...tw('flex absolute right-0 top-0 h-[56px] px-6 rounded-xl items-center'), backgroundColor: badgeBg(i), opacity: i === 0 ? 1 : 0.4 + 0.6 * k, transform: `scale(${0.85 + 0.15 * k})` }}>
                  <span style={{ ...fit(u.status, { width: 250, max: 26, min: 13, className: 'font-semibold' }), color: badgeFg(i) }}>{u.status}</span>
                </div>
              );
            })()}
          </div>
        </div>

        {/* Error rate chart */}
        <div style={{ ...tw('flex flex-col mt-10 bg-card border border-border rounded-3xl px-7 pt-6 pb-5'), opacity: fade(600), transform: `translateY(${(1 - fade(600)) * 20}px)` }}>
          <div style={tw('flex justify-between mb-4')}>
            <span style={fit(chartLabel, { width: 500, max: 20, min: 13, className: 'text-muted-foreground font-medium' })}>{chartLabel}</span>
            <span style={{ fontSize: 20, fontWeight: 600, color: resolved ? c.primary : c.destructive }}>{`${(rate(cursor) * 6).toFixed(1)}%`}</span>
          </div>
          <svg width={CW} height={CH + 4} viewBox={`0 -2 ${CW} ${CH + 4}`}>
            <line x1="0" x2={CW} y1={CH - 0.06 * CH * 0.95} y2={CH - 0.06 * CH * 0.95} stroke={c.border} strokeWidth="2" strokeDasharray="6 8" />
            {areaPath && <path d={areaPath} fill={c.destructive} opacity="0.14" />}
            {linePath && <path d={linePath} stroke={c.destructive} strokeWidth="3.5" fill="none" strokeLinejoin="round" />}
            {linePath && <circle cx={cursor * CW} cy={curY} r="7" fill={resolved ? c.primary : c.destructive} />}
          </svg>
        </div>

        {/* Timeline */}
        <div style={tw('flex flex-col mt-10 relative')}>
          {list.map((u, i) => {
            const k = fade(at(i), 650);
            if (k <= 0) return null;
            const isCur = i === cur;
            const last = i === n - 1;
            const lineK = i < n - 1 ? outCubic(clamp((ms - at(i + 1) + 300) / 300)) : 0;
            return (
              <div key={i} style={{ ...tw('flex'), opacity: k, transform: `translateY(${(1 - k) * 30}px)` }}>
                {/* Node + line */}
                <div style={tw('flex flex-col items-center w-[36px] mr-6')}>
                  <div
                    style={{
                      display: 'flex',
                      width: 28,
                      height: 28,
                      marginTop: 4,
                      borderRadius: 14,
                      alignItems: 'center',
                      justifyContent: 'center',
                      backgroundColor: last ? c.primary : isCur ? c.foreground : c.muted,
                      border: `3px solid ${last ? c.primary : isCur ? c.foreground : c.border}`,
                    }}
                  >
                    {last && (
                      <svg width="16" height="16" viewBox="0 0 16 16">
                        <path d="M3 8.5 L6.5 12 L13 4.5" stroke={c['primary-foreground']} strokeWidth="2.6" fill="none" strokeLinecap="round" strokeLinejoin="round" />
                      </svg>
                    )}
                  </div>
                  {i < n - 1 && (
                    <div style={{ display: 'flex', flex: 1, width: 3, backgroundColor: c.border, marginTop: 6, marginBottom: -2 }}>
                      <div style={{ display: 'flex', width: 3, height: `${lineK * 100}%`, backgroundColor: c['muted-foreground'] }} />
                    </div>
                  )}
                </div>
                <div style={tw('flex flex-col flex-1 pb-7')}>
                  <div style={tw('flex items-baseline gap-4')}>
                    <span style={{ ...fit(u.status, { width: 330, max: 34, min: 18, className: 'font-semibold' }), color: last ? c.primary : c.foreground }}>{u.status}</span>
                    <span style={fit(u.time, { width: 240, max: 24, min: 13, className: 'text-muted-foreground' })}>{u.time}</span>
                  </div>
                  <span style={fit(u.text, { width: 860, lines: 2, max: 25, min: 15, className: 'text-muted-foreground leading-snug mt-2' })}>{u.text}</span>
                </div>
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
}
