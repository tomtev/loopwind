export const meta = {
  name: 'launch-flag-rollout',
  description: 'Dark launch to full launch: a feature flag toggle flips on, the rollout steps from 1% to 10%, 50% and 100% while the user counter climbs and the error-rate line stays flat, then the flag reads fully rolled out',
  type: 'video',
  size: { width: 1200, height: 630 },
  video: { fps: 30, duration: 9 },
  props: {
    kicker: 'string?',
    headline: 'string?',
    sub: 'string?',
    flag: 'string?',
    flagDescription: 'string?',
    users: 'number?',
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

const STEPS = [[1600, 1], [2800, 10], [4000, 50], [5200, 100]];

export default function LaunchFlagRollout({
  tw, fit, frame, config, counter,
  kicker = 'Launched today',
  headline = 'Shipped dark. Turned on when ready.',
  sub = 'The new checkout rolled out to every customer with zero downtime.',
  flag = 'new-checkout',
  flagDescription = 'One-page checkout with saved cards',
  users = 182400,
}) {
  const c = config?.colors || {};
  const ms = (frame / 30) * 1000;
  const hl = Math.abs(brightness(c.primary) - brightness(c.card)) > 0.2 ? c.primary : c.foreground;
  const hlBg = Math.abs(brightness(c.primary) - brightness(c.background)) > 0.2 ? c.primary : c.foreground;
  const reset = inOut((ms - 8200) / 600);

  const onT = inOut((ms - 800) / 300) * (1 - reset);
  const pctAt = (t) => {
    let p = 0;
    for (const [s, v] of STEPS) {
      const prevV = p;
      p = prevV + (v - prevV) * inOut((t - s) / 600);
    }
    return p * (1 - inOut((t - 8200) / 600));
  };
  const pct = pctAt(ms);
  const pctPrev = pctAt(ms - 33);
  const full = ms >= 5900 && ms < 8200;
  const fullT = ease((ms - 5900) / 400) * (1 - reset);

  // error-rate sparkline: flat with tiny noise
  const spark = Array.from({ length: 40 }).map((_, i) => 0.5 + 0.08 * Math.sin(i * 1.7) + 0.05 * Math.sin(i * 0.6 + (2 * Math.PI * ms) / 4500));
  const SW = 250, SH = 56;
  const sparkPath = spark.map((v, i) => `${i ? 'L' : 'M'}${((i / 39) * SW).toFixed(1)} ${(SH - v * SH).toFixed(1)}`).join(' ');

  return (
    <div style={{ ...tw('flex w-full h-full bg-background'), position: 'relative' }}>
      {/* Left copy */}
      <div style={{ display: 'flex', flexDirection: 'column', justifyContent: 'center', position: 'absolute', left: 60, top: 50, width: 380, height: 530 }}>
        <span style={{ ...tw('text-xl font-medium'), color: hlBg }}>{kicker}</span>
        <span style={{ ...fit(headline, { width: 380, lines: 4, max: 60, min: 30, className: 'font-bold text-foreground tracking-tighter leading-none' }), marginTop: 14 }}>{headline}</span>
        <span style={{ ...fit(sub, { width: 360, lines: 3, max: 21, min: 14, className: 'text-muted-foreground leading-snug' }), marginTop: 20 }}>{sub}</span>
      </div>

      {/* Console */}
      <div style={{ ...tw('flex flex-col bg-card border border-border rounded-3xl'), position: 'absolute', left: 480, top: 44, width: 664, height: 542 }}>
        <div style={tw('flex items-center justify-between px-8 pt-6 pb-4 border-b border-border')}>
          <span style={tw('text-xl font-semibold text-foreground')}>Feature flags</span>
          <div style={tw('flex gap-5')}>
            {['Development', 'Staging', 'Production'].map((e, i) => (
              <div key={e} style={{ display: 'flex', flexDirection: 'column', gap: 6 }}>
                <span style={{ fontSize: 16, color: i === 2 ? c.foreground : c['muted-foreground'], fontWeight: i === 2 ? 600 : 400 }}>{e}</span>
                <div style={{ display: 'flex', height: 2, backgroundColor: i === 2 ? c.foreground : 'transparent' }} />
              </div>
            ))}
          </div>
        </div>
        {/* Flag row */}
        <div style={tw('flex items-center justify-between px-8 py-6')}>
          <div style={tw('flex flex-col')}>
            <span style={fit(flag, { width: 420, max: 28, min: 16, className: 'font-semibold text-foreground font-mono' })}>{flag}</span>
            <span style={fit(flagDescription, { width: 420, max: 17, min: 12, className: 'text-muted-foreground mt-1' })}>{flagDescription}</span>
          </div>
          <div style={tw('flex items-center gap-4')}>
            <span style={{ fontSize: 17, fontWeight: 600, color: onT > 0.5 ? c.foreground : c['muted-foreground'], width: 30 }}>{onT > 0.5 ? 'On' : 'Off'}</span>
            <div style={{ display: 'flex', position: 'relative', width: 76, height: 42, borderRadius: 21, backgroundColor: onT > 0.5 ? hl : c.border }}>
              <div style={{ display: 'flex', position: 'absolute', top: 4, left: 4 + 34 * onT, width: 34, height: 34, borderRadius: 17, backgroundColor: onT > 0.5 ? c['primary-foreground'] : c.foreground, boxShadow: '0 2px 6px rgba(0,0,0,0.3)' }} />
            </div>
          </div>
        </div>
        {/* Rollout */}
        <div style={tw('flex flex-col px-8')}>
          <div style={tw('flex items-baseline justify-between')}>
            <span style={tw('text-lg text-muted-foreground')}>Rollout</span>
            <div style={{ display: 'flex', alignItems: 'baseline', gap: 12 }}>
              <span style={{ fontSize: 16, color: hl, fontWeight: 600, opacity: fullT }}>Fully rolled out</span>
              <div style={{ display: 'flex', fontSize: 44, fontWeight: 700, letterSpacing: -1.5, color: c.foreground }}>{counter(Math.round(pct), { previous: Math.round(pctPrev), suffix: '%' })}</div>
            </div>
          </div>
          <div style={{ display: 'flex', position: 'relative', height: 16, borderRadius: 8, backgroundColor: c.border, marginTop: 14 }}>
            <div style={{ display: 'flex', height: 16, borderRadius: 8, width: `${Math.max(pct > 0.2 ? 3 : 0, pct)}%`, backgroundColor: hl }} />
          </div>
          <div style={{ display: 'flex', position: 'relative', height: 24, marginTop: 8 }}>
            {STEPS.map(([, v]) => (
              <span key={v} style={{ position: 'absolute', left: `${v === 100 ? 94 : v === 1 ? 0 : v}%`, fontSize: 14, color: pct >= v - 0.5 ? c.foreground : c['muted-foreground'] }}>{`${v}%`}</span>
            ))}
          </div>
        </div>
        {/* Metrics */}
        <div style={tw('flex gap-4 px-8 mt-5')}>
          <div style={tw('flex flex-col flex-1 bg-muted rounded-2xl p-5')}>
            <span style={tw('text-base text-muted-foreground')}>Customers on new checkout</span>
            <div style={{ display: 'flex', fontSize: 34, fontWeight: 700, color: c.foreground, marginTop: 8, letterSpacing: -1 }}>{counter(Math.round((users * pct) / 100), { previous: Math.round((users * pctPrev) / 100) })}</div>
          </div>
          <div style={tw('flex flex-col flex-1 bg-muted rounded-2xl p-5')}>
            <div style={tw('flex justify-between')}>
              <span style={tw('text-base text-muted-foreground')}>Error rate</span>
              <span style={tw('text-base font-semibold text-foreground')}>0.02%</span>
            </div>
            <svg width={SW} height={SH} style={{ marginTop: 8 }}>
              <path d={sparkPath} stroke={c['muted-foreground']} strokeWidth="2.5" fill="none" strokeLinejoin="round" />
            </svg>
          </div>
        </div>
        {/* Latest change */}
        <div style={tw('flex items-center gap-3 px-8 mt-auto pb-6')}>
          <div style={{ display: 'flex', width: 26, height: 26, borderRadius: 13, alignItems: 'center', justifyContent: 'center', backgroundColor: c.border }}>
            <span style={{ fontSize: 13, fontWeight: 700, color: c.foreground }}>M</span>
          </div>
          <span style={tw('text-base text-muted-foreground')}>{ms < 800 || ms >= 8200 ? 'Flag created by Maya, 3 weeks ago' : ms < 1600 ? 'Turned on by Maya, just now' : `Rollout set to ${[...STEPS].reverse().find(([s]) => ms >= s)[1]}% by Maya, just now`}</span>
        </div>
      </div>
    </div>
  );
}
