export const meta = {
  name: 'launch-countdown-live',
  description: 'Launch day console: a release clock counts down while the checklist ticks off, then the status flips from Scheduled to Live and the headline lands',
  type: 'video',
  size: { width: 1920, height: 1080 },
  video: { fps: 30, duration: 9 },
  props: {
    product: 'string?',
    date: 'string?',
    feature: 'string?',
    liveHeadline: 'string?',
    url: 'string?',
    checks: 'string[]?',
  },
};

// Colour helpers for loopwind.json tokens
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

const DEFAULT_CHECKS = ['Build passed on main', 'Database migrations applied', 'Edge cache warmed in 32 regions', 'Docs and changelog published'];

export default function LaunchCountdownLive({
  tw, fit, frame, config, counter,
  product = 'Relay',
  date = 'Launch day · Tuesday 14 October',
  feature = 'Relay Inbox 2.0',
  liveHeadline = 'Relay Inbox 2.0 is live',
  url = 'relay.app/inbox',
  checks = DEFAULT_CHECKS,
}) {
  const c = config?.colors || {};
  const ms = (frame / 30) * 1000;
  const T0 = 500; // countdown starts
  const SECS = 5;
  const LIVE = T0 + SECS * 1000; // 5500
  const remaining = Math.max(0, SECS - Math.floor((ms - T0) / 1000));
  const prev = Math.max(0, SECS - Math.floor((ms - 33 - T0) / 1000));
  const live = ms >= LIVE;
  const liveT = ease((ms - LIVE - 250) / 700);
  const goneT = ease((ms - LIVE) / 260);
  const outT = inOut((ms - 8300) / 600); // fade to empty canvas at the end
  const hl = Math.abs(brightness(c.primary) - brightness(c.card)) > 0.2 ? c.primary : c.foreground;

  // Seconds ring progress inside the current second
  const secT = ms < T0 ? 0 : live ? 1 : ((ms - T0) % 1000) / 1000;
  const total = clamp((ms - T0) / (SECS * 1000));

  const checkAt = (i) => T0 + 700 + i * ((SECS * 1000 - 1200) / Math.max(1, checks.length - 1 || 1));

  return (
    <div style={tw('flex w-full h-full bg-background')}>
    <div style={{ ...tw('flex flex-col w-full h-full px-[120px] py-[90px]'), opacity: Math.min(ease(ms / 450), 1 - outT) }}>
      {/* Top bar */}
      <div style={tw('flex items-center justify-between ease-out enter-fade-in/0/600')}>
        <div style={tw('flex items-center gap-4')}>
          <div style={tw('flex w-11 h-11 rounded-xl bg-primary items-center justify-center')}>
            <div style={tw('flex w-4 h-4 rounded-full bg-primary-foreground')} />
          </div>
          <span style={tw('text-3xl font-bold text-foreground tracking-tight')}>{product}</span>
        </div>
        <span style={fit(date, { width: 900, max: 26, min: 16, className: 'text-muted-foreground text-right' })}>{date}</span>
      </div>

      <div style={tw('flex flex-1 items-center gap-[96px]')}>
        {/* Clock */}
        <div style={tw('flex flex-col flex-1')}>
          <div style={{ ...tw('flex flex-col'), height: 120, position: 'relative' }}>
            <span style={{ ...fit(feature, { width: 860, max: 44, min: 22, className: 'font-semibold text-muted-foreground tracking-tight' }), opacity: 1 - goneT }}>
              {`${feature} ships in`}
            </span>
            <span style={{ ...fit(liveHeadline, { width: 860, lines: 2, max: 64, min: 30, className: 'font-bold text-foreground tracking-tight leading-tight' }), position: 'absolute', top: 0, left: 0, width: 860, opacity: liveT, transform: `translateY(${(1 - liveT) * 24}px)` }}>
              {liveHeadline}
            </span>
          </div>
          <div style={{ ...tw('flex items-center mt-6'), height: 300, position: 'relative' }}>
            <div style={{ ...tw('flex font-bold text-foreground tracking-tighter'), fontSize: 280, lineHeight: 1, opacity: 1 - goneT, transform: `scale(${1 - goneT * 0.08})` }}>
              {counter(remaining, { previous: prev, prefix: '00:0' })}
            </div>
            <div style={{ ...tw('flex items-center gap-8'), position: 'absolute', left: 0, top: 0, height: 300, opacity: liveT, transform: `scale(${0.85 + 0.15 * liveT})` }}>
              <div style={{ ...tw('flex rounded-full'), width: 56, height: 56, backgroundColor: hl, boxShadow: `0 0 ${60 * liveT}px ${alpha(hl, 0.55)}` }} />
              <span style={{ ...tw('font-bold text-foreground tracking-tighter'), fontSize: 260, lineHeight: 1 }}>Live</span>
            </div>
          </div>
          {/* Second ticks */}
          <div style={tw('flex gap-3 mt-10 ease-out enter-fade-in/300/600')}>
            {Array.from({ length: SECS }).map((_, i) => {
              const f = clamp((ms - T0 - i * 1000) / 1000);
              return (
                <div key={i} style={tw('flex flex-1 h-2 rounded-full bg-muted')}>
                  <div style={{ display: 'flex', height: 8, borderRadius: 4, width: `${inOut(f) * 100}%`, backgroundColor: hl }} />
                </div>
              );
            })}
          </div>
        </div>

        {/* Checklist */}
        <div style={tw('flex flex-col w-[640px] bg-card border border-border rounded-3xl p-10 ease-out enter-fade-in-up/200/800')}>
          <div style={tw('flex items-center justify-between')}>
            <span style={tw('text-2xl font-semibold text-foreground')}>Release checklist</span>
            <span style={tw('text-xl text-muted-foreground')}>{`${checks.filter((_, i) => ms >= checkAt(i)).length}/${checks.length}`}</span>
          </div>
          <div style={tw('flex flex-col mt-6')}>
            {checks.map((label, i) => {
              const t = ease((ms - checkAt(i)) / 350);
              return (
                <div key={i} style={tw(`flex items-center gap-5 py-5 ${i < checks.length - 1 ? 'border-b border-border' : ''}`)}>
                  <div style={{ ...tw('flex w-9 h-9 rounded-full items-center justify-center'), backgroundColor: c.border, position: 'relative' }}>
                    <div style={{ ...tw('flex w-9 h-9 rounded-full items-center justify-center'), position: 'absolute', left: 0, top: 0, backgroundColor: hl, opacity: t, transform: `scale(${0.6 + 0.4 * t})` }}>
                      <svg width="20" height="20" viewBox="0 0 20 20">
                        <path d="M4 10.5 L8.5 15 L16 6" stroke={c['primary-foreground']} strokeWidth="2.6" fill="none" strokeLinecap="round" strokeLinejoin="round" />
                      </svg>
                    </div>
                  </div>
                  <span style={{ ...fit(label, { width: 460, max: 24, min: 15, className: 'text-foreground' }), opacity: 0.55 + 0.45 * t }}>{label}</span>
                </div>
              );
            })}
          </div>
          {/* Status */}
          <div style={tw('flex items-center justify-between mt-6 pt-6 border-t border-border')}>
            <span style={tw('text-xl text-muted-foreground')}>Status</span>
            <div style={{ ...tw('flex items-center gap-3 px-5 py-2 rounded-lg'), backgroundColor: live ? hl : c.muted }}>
              <div style={{ ...tw('flex w-3 h-3 rounded-full'), backgroundColor: live ? c['primary-foreground'] : c['muted-foreground'] }} />
              <span style={{ ...tw('text-xl font-semibold'), color: live ? c['primary-foreground'] : c['muted-foreground'] }}>{live ? 'Live' : 'Scheduled'}</span>
            </div>
          </div>
        </div>
      </div>

      {/* Footer */}
      <div style={{ ...tw('flex items-center justify-between'), opacity: liveT }}>
        <span style={tw('text-2xl text-muted-foreground')}>Available to every workspace today</span>
        <span style={tw('text-2xl font-semibold text-foreground')}>{url}</span>
      </div>
    </div>
    </div>
  );
}
