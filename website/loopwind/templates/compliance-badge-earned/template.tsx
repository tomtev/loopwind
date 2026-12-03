export const meta = {
  name: 'compliance-badge-earned',
  description: 'A shield draws itself, fills and gets its check mark, then the audit areas tick off one by one while a progress bar fills to 100%',
  type: 'video',
  size: { width: 1080, height: 1350 },
  video: { fps: 30, duration: 9 },
  props: {
    product: 'string?',
    badge: 'string?',
    headline: 'string?',
    sub: { type: 'text', optional: true },
    areas: 'string[]?',
    progressLabel: 'string?',
    footer: 'string?',
  },
};

const clamp = (v: number) => Math.max(0, Math.min(1, v));
const inOut = (t: number) => (t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2);
const outCubic = (t: number) => 1 - Math.pow(1 - t, 3);
const outBack = (t: number) => 1 + 2.4 * Math.pow(t - 1, 3) + 1.4 * Math.pow(t - 1, 2);

export default function ComplianceBadgeEarned({
  tw,
  fit,
  frame,
  config,
  product = 'Keystone HR',
  badge = 'SOC 2 Type II',
  headline = 'We are now SOC 2 Type II compliant',
  sub = 'An independent auditor tested our controls over six months. Here is what they covered.',
  areas = ['Security', 'Availability', 'Confidentiality', 'Processing integrity', 'Privacy'],
  progressLabel = 'Controls tested',
  footer = 'Ask your account manager for the full report.',
}) {
  const c = config?.colors || {};
  const ms = (frame / 30) * 1000;
  const k = (d: number, dur = 600) => outCubic(clamp((ms - d) / dur));
  const out = 1 - inOut(clamp((ms - 8450) / 500));

  const draw = inOut(clamp((ms - 200) / 1200));
  const fill = clamp((ms - 1250) / 450);
  const check = inOut(clamp((ms - 1650) / 550));
  const pop = ms < 1250 ? 0.92 + 0.08 * draw : 0.92 + 0.08 * outBack(clamp((ms - 1250) / 600));
  const list = areas.slice(0, 6);
  const T0 = 3200;
  const STEP = 430;
  const done = list.filter((_, i) => ms >= T0 + i * STEP + 250).length;
  const bar = inOut(clamp((ms - T0) / (list.length * STEP + 250)));

  return (
    <div style={tw('flex w-full h-full bg-background')}>
      <div style={{ ...tw('flex flex-col w-full h-full items-center px-[80px] pt-[64px]'), opacity: out }}>
        <div style={{ ...tw('flex w-full items-center justify-between'), opacity: k(0, 400) }}>
          <span style={fit(product, { width: 500, max: 28, min: 16, className: 'font-semibold text-foreground tracking-tight' })}>{product}</span>
          <span style={fit(badge, { width: 360, max: 24, min: 14, className: 'text-muted-foreground text-right' })}>{badge}</span>
        </div>

        {/* Shield */}
        <div style={{ ...tw('flex relative mt-8 items-center justify-center'), width: 260, height: 295, transform: `scale(${pop})` }}>
          <svg width="260" height="295" viewBox="0 0 300 340">
            <path
              d="M150 14 L276 62 V168 C276 248 222 302 150 326 C78 302 24 248 24 168 V62 Z"
              fill={c.primary}
              fillOpacity={fill}
              stroke={c.primary}
              strokeWidth="10"
              strokeLinejoin="round"
              strokeDasharray="900"
              strokeDashoffset={900 * (1 - draw)}
            />
            <path
              d="M96 172 L134 210 L208 128"
              stroke={c['primary-foreground']}
              strokeWidth="20"
              fill="none"
              strokeLinecap="round"
              strokeLinejoin="round"
              strokeDasharray="170"
              strokeDashoffset={170 * (1 - check)}
            />
          </svg>
        </div>

        <div style={{ ...tw('flex w-full justify-center mt-10'), opacity: k(1900, 700), transform: `translateY(${(1 - k(1900, 700)) * 24}px)` }}>
          <span style={fit(headline, { width: 900, lines: 2, max: 72, min: 36, className: 'font-bold text-foreground tracking-tighter leading-tight text-center text-balance' })}>{headline}</span>
        </div>
        <div style={{ ...tw('flex w-full justify-center mt-5'), opacity: k(2250, 700) }}>
          <span style={fit(sub, { width: 820, lines: 2, max: 28, min: 16, className: 'text-muted-foreground leading-snug text-center text-balance' })}>{sub}</span>
        </div>

        {/* Audit areas */}
        <div style={{ ...tw('flex flex-col w-full mt-10 bg-card border border-border rounded-3xl px-9 py-7'), opacity: k(2700, 600), transform: `translateY(${(1 - k(2700, 600)) * 30}px)` }}>
          <div style={tw('flex items-center justify-between')}>
            <span style={fit(progressLabel, { width: 600, max: 24, min: 14, className: 'font-medium text-muted-foreground' })}>{progressLabel}</span>
            <span style={{ fontSize: 24, fontWeight: 600, color: c['card-foreground'] }}>{`${Math.round(bar * 100)}%`}</span>
          </div>
          <div style={{ ...tw('flex w-full h-[10px] rounded-full mt-4 mb-3'), backgroundColor: c.muted }}>
            <div style={{ display: 'flex', width: `${bar * 100}%`, height: 10, borderRadius: 5, backgroundColor: c.primary }} />
          </div>
          {list.map((a, i) => {
            const t = T0 + i * STEP;
            const tick = clamp((ms - t - 250) / 300);
            const on = ms >= t;
            return (
              <div key={i} style={{ ...tw('flex items-center gap-5 h-[60px]'), borderTop: i ? `1px solid ${c.border}` : 'none', opacity: on ? 1 : 0.4 }}>
                <div
                  style={{
                    display: 'flex',
                    width: 34,
                    height: 34,
                    borderRadius: 10,
                    alignItems: 'center',
                    justifyContent: 'center',
                    backgroundColor: tick > 0 ? c.primary : c.muted,
                    transform: `scale(${tick > 0 ? 0.8 + 0.2 * outBack(tick) : 1})`,
                  }}
                >
                  <svg width="20" height="20" viewBox="0 0 20 20">
                    <path d="M4.5 10.5 L8.5 14.5 L15.5 6" stroke={c['primary-foreground']} strokeWidth="3" fill="none" strokeLinecap="round" strokeLinejoin="round" strokeDasharray="20" strokeDashoffset={20 * (1 - tick)} />
                  </svg>
                </div>
                <span style={fit(a, { width: 760, max: 30, min: 16, className: 'font-medium text-card-foreground' })}>{a}</span>
              </div>
            );
          })}
        </div>

        <div style={{ ...tw('flex w-full justify-center mt-8'), opacity: k(T0 + list.length * STEP + 500, 600) }}>
          <span style={fit(footer, { width: 900, max: 26, min: 15, className: 'text-muted-foreground text-center' })}>{footer}</span>
        </div>
      </div>
    </div>
  );
}
