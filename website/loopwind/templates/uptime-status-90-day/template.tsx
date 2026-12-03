export const meta = {
  name: 'uptime-status-90-day',
  description: 'A status page fills in: an all-systems-operational banner, then a 90-day bar strip per service grows in like a wave while each uptime counts up, and a pointer hovers a day to show its tooltip',
  type: 'video',
  size: { width: 1200, height: 630 },
  video: { fps: 30, duration: 8 },
  props: {
    product: 'string?',
    status: 'string?',
    updated: 'string?',
    services: { type: 'list', optional: true, min: 1, max: 4, item: { name: 'string', uptime: 'number' } },
    days: 'number?',
    tooltips: { type: 'list', optional: true, min: 2, max: 2, item: { date: 'string', text: 'string' } },
    rangeStart: 'string?',
    rangeEnd: 'string?',
  },
};

const clamp = (v: number) => Math.max(0, Math.min(1, v));
const inOut = (t: number) => (t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2);
const outCubic = (t: number) => 1 - Math.pow(1 - t, 3);

const defaultServices = [
  { name: 'API', uptime: 99.99 },
  { name: 'Dashboard', uptime: 100 },
  { name: 'Webhooks', uptime: 99.98 },
  { name: 'Background jobs', uptime: 99.99 },
];

export default function UptimeStatus90Day({
  tw,
  fit,
  count,
  pointer,
  frame,
  config,
  product = 'Northwind Cloud',
  status = 'All systems operational',
  updated = 'Updated 2 minutes ago',
  services = defaultServices,
  days = 90,
  tooltips = [
    { date: 'Oct 14, 2026', text: 'No incidents reported' },
    { date: 'Nov 21, 2026', text: 'No downtime recorded' },
  ],
  rangeStart = '90 days ago',
  rangeEnd = 'Today',
}) {
  const c = config?.colors || {};
  const ms = (frame / 30) * 1000;
  const list = services.slice(0, 4);

  const STRIP_W = 1104;
  const GAP = 3;
  const BAR_W = (STRIP_W - GAP * (days - 1)) / days;
  const BAR_H = 34;
  const ROW_H = 82;
  const ROWS_TOP = 214; // y of first row's top, in frame pixels

  const fade = (d: number, dur = 500) => outCubic(clamp((ms - d) / dur));
  const out = 1 - inOut(clamp((ms - 7480) / 480));

  // Hover targets (row, day)
  const hovers = [
    { row: Math.min(1, list.length - 1), day: Math.round(days * 0.62), at: 4300, until: 5500 },
    { row: Math.min(3, list.length - 1), day: Math.round(days * 0.9), at: 6000, until: 7200 },
  ];
  const barX = (d: number) => 48 + d * (BAR_W + GAP) + BAR_W / 2;
  const barY = (r: number) => ROWS_TOP + r * ROW_H + 34 + BAR_H / 2;

  return (
    <div style={tw('flex w-full h-full bg-background relative')}>
      <div style={{ ...tw('flex flex-col w-full h-full px-12 pt-10'), opacity: out }}>
        {/* Header */}
        <div style={{ ...tw('flex items-center justify-between h-[40px]'), opacity: fade(0, 400) }}>
          <div style={tw('flex items-center gap-3')}>
            <div style={tw('flex w-8 h-8 rounded-lg bg-foreground items-center justify-center')}>
              <div style={tw('flex w-3 h-3 rounded-sm bg-background')} />
            </div>
            <span style={fit(product, { width: 520, max: 24, min: 15, className: 'font-semibold text-foreground tracking-tight' })}>{product}</span>
          </div>
          <div style={tw('flex items-center gap-2')}>
            <div style={{ ...tw('flex w-2 h-2 rounded-full bg-primary'), opacity: 0.5 + 0.5 * Math.cos((ms / 1000) * Math.PI * 2) }} />
            <span style={fit(updated, { width: 360, max: 17, min: 12, className: 'text-muted-foreground' })}>{updated}</span>
          </div>
        </div>

        {/* Banner */}
        <div
          style={{
            ...tw('flex items-center gap-5 mt-6 bg-card border border-border rounded-2xl px-6 h-[88px]'),
            opacity: fade(200),
            transform: `translateY(${(1 - fade(200)) * 14}px)`,
          }}
        >
          <svg width="42" height="42" viewBox="0 0 42 42">
            <circle cx="21" cy="21" r="21" fill={c.primary} />
            <path
              d="M12 21.5 L18.5 28 L30.5 15"
              stroke={c['primary-foreground']}
              strokeWidth="4"
              fill="none"
              strokeLinecap="round"
              strokeLinejoin="round"
              strokeDasharray="30"
              strokeDashoffset={30 * (1 - outCubic(clamp((ms - 500) / 500)))}
            />
          </svg>
          <div style={tw('flex flex-1')}>
            <span style={fit(status, { width: 960, max: 34, min: 18, className: 'font-semibold text-card-foreground tracking-tight' })}>{status}</span>
          </div>
        </div>

        {/* Services */}
        <div style={tw('flex flex-col mt-[26px]')}>
          {list.map((s, r) => {
            const rowIn = fade(700 + r * 140);
            return (
              <div key={r} style={{ ...tw('flex flex-col'), height: ROW_H, opacity: rowIn }}>
                <div style={tw('flex items-center justify-between h-[26px]')}>
                  <span style={fit(s.name, { width: 600, max: 20, min: 13, className: 'font-medium text-foreground' })}>{s.name}</span>
                  <div style={tw('flex text-[18px] text-muted-foreground')}>
                    {count(s.uptime, { from: 98, start: 1000 + r * 140, duration: 1800, decimals: 2, suffix: '% uptime', separator: '' })}
                  </div>
                </div>
                <div style={tw('flex mt-2 items-end')}>
                  {Array.from({ length: days }, (_, d) => {
                    const k = outCubic(clamp((ms - 900 - r * 140 - d * 14) / 420));
                    const hovered = hovers.some((h) => h.row === r && h.day === d && ms > h.at - 150 && ms < h.until);
                    return (
                      <div
                        key={d}
                        style={{
                          display: 'flex',
                          width: BAR_W,
                          height: BAR_H * Math.max(0.08, k),
                          marginLeft: d === 0 ? 0 : GAP,
                          borderRadius: 2,
                          backgroundColor: hovered ? c.foreground : c.primary,
                          opacity: 0.25 + 0.75 * k,
                        }}
                      />
                    );
                  })}
                </div>
              </div>
            );
          })}
        </div>
        <div style={{ ...tw('flex justify-between -mt-2'), opacity: fade(1600) }}>
          <span style={tw('text-[14px] text-muted-foreground')}>{rangeStart}</span>
          <span style={tw('text-[14px] text-muted-foreground')}>{rangeEnd}</span>
        </div>
      </div>

      {/* Tooltips */}
      {hovers.map((h, i) => {
        const k = outCubic(clamp((ms - h.at) / 260)) * (1 - clamp((ms - h.until + 200) / 200));
        if (k <= 0 || h.row >= list.length) return null;
        const x = Math.min(1200 - 48 - 280, Math.max(48, barX(h.day) - 140));
        return (
          <div
            key={i}
            style={{
              ...tw('flex flex-col absolute bg-foreground rounded-xl px-4 py-3 w-[280px]'),
              left: x,
              top: barY(h.row) - 112,
              opacity: k * out,
              transform: `translateY(${(1 - k) * 8}px)`,
              boxShadow: '0 12px 30px rgba(0,0,0,0.35)',
            }}
          >
            <span style={fit(tooltips[i]?.date || '', { width: 248, max: 17, min: 12, className: 'font-semibold text-background' })}>{tooltips[i]?.date}</span>
            <span style={fit(tooltips[i]?.text || '', { width: 248, max: 16, min: 11, className: 'text-background/70 mt-1' })}>{tooltips[i]?.text}</span>
          </div>
        );
      })}

      {pointer(
        [
          { x: 1240, y: 660 },
          { x: 1240, y: 660, at: 3400 },
          { x: barX(hovers[0].day) + 2, y: barY(hovers[0].row) + 4, at: 4300 },
          { x: barX(hovers[1].day) + 2, y: barY(hovers[1].row) + 4, at: 6000 },
          { x: 1240, y: 660, at: 7500 },
        ],
        { size: 28, color: c.foreground, outline: c.background, ripple: false, bounce: false }
      )}
    </div>
  );
}
