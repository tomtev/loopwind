export const meta = {
  name: 'changelog-hotfix-notice',
  description: 'A hotfix notice: the incident line appears, the version number rolls from the broken release to the fixed one, and a status card ticks through detected, fix merged, deployed and resolved while a line fills between the steps. Everything fades out at the end, so it loops.',
  type: 'video',
  size: { width: 1200, height: 630 },
  video: { fps: 30, duration: 8 },
  props: {
    product: 'string?',
    title: 'string?',
    from: 'string?',
    to: 'string?',
    issue: 'string?',
    window: 'string?',
    cause: 'string?',
    steps: { type: 'list', label: 'Status steps', optional: true, min: 2, max: 5, item: { label: 'string', time: 'string?' } },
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

const defaultSteps = [
  { label: 'Issue detected', time: '14:02' },
  { label: 'Fix merged', time: '14:19' },
  { label: 'Deployed to all regions', time: '14:27' },
  { label: 'Resolved', time: '14:31' },
];

export default function ChangelogHotfixNotice({
  tw,
  fit,
  frame,
  config,
  product = 'Tallyhook',
  title = 'Hotfix shipped',
  from = 'v4.2.1',
  to = 'v4.2.2',
  issue = 'Checkout failed for some cards issued in the EU',
  window = 'Affected 14:02 – 14:31 UTC · No charges were lost',
  cause = 'Root cause: a currency rounding change in v4.2.1. Rolled forward with a fix and a new test.',
  steps = defaultSteps,
}) {
  const c = config.colors;
  const hl = Math.abs(brightness(c.primary) - brightness(c.card)) > 0.2 ? c.primary : c.foreground;
  const hlFg = hl === c.primary ? c['primary-foreground'] : c.card;
  const ms = (frame / 30) * 1000;
  const list = steps.slice(0, 5);
  const n = list.length;
  const rule = mix(c.card, c.foreground, 0.12);

  // Global fade in / out for the loop
  const outT = clamp((ms - 7350) / 550);
  const gOut = 1 - inOut(outT);

  const at = (s, d = 500) => easeOut((ms - s) / d);
  const STEP0 = 1500;
  const GAP = 900;
  const stepAt = (i) => STEP0 + i * GAP;
  const done = (i) => clamp((ms - stepAt(i)) / 350);
  // version roll happens when the deploy step lands (second to last)
  const rollAt = stepAt(Math.max(1, n - 2));
  const roll = inOut((ms - rollAt) / 600);
  const ROW = 72;
  const lineFill = clamp((ms - STEP0) / (GAP * (n - 1)));

  return (
    <div style={tw('flex w-full h-full bg-background px-16 py-14')}>
      <div style={{ ...tw('flex w-full h-full'), opacity: gOut, transform: `translateY(${outT * -12}px)` }}>
        {/* Left: notice */}
        <div style={tw('flex flex-col flex-1 pr-12')}>
          <div style={{ ...tw('flex items-center gap-3'), opacity: at(0), transform: `translateY(${(1 - at(0)) * 12}px)` }}>
            <div style={{ display: 'flex', width: 26, height: 26, borderRadius: 6, backgroundColor: c.foreground, alignItems: 'flex-end', padding: 5 }}>
              <div style={{ display: 'flex', width: 8, height: 8, backgroundColor: c.background }} />
            </div>
            <span style={fit(product, { width: 300, max: 22, min: 14, className: 'font-bold text-foreground' })}>{product}</span>
          </div>
          <div style={{ ...tw('flex mt-10'), width: 560, opacity: at(150, 700), transform: `translateY(${(1 - at(150, 700)) * 24}px)` }}>
            <span style={fit(title, { width: 560, lines: 2, max: 72, min: 36, className: 'font-bold tracking-tight text-foreground', lineHeight: 1.02 })}>{title}</span>
          </div>
          {/* Version roll */}
          <div style={{ ...tw('flex items-center mt-6 gap-4'), opacity: at(350, 600) }}>
            <div style={{ display: 'flex', position: 'relative', height: 60, width: 300, overflow: 'hidden' }}>
              <div style={{ display: 'flex', flexDirection: 'column', position: 'absolute', left: 0, top: -roll * 60 }}>
                <div style={{ display: 'flex', height: 60, alignItems: 'center' }}>
                  <span style={fit(from, { width: 300, max: 54, min: 24, className: 'font-bold tracking-tight text-muted-foreground' })}>{from}</span>
                </div>
                <div style={{ display: 'flex', height: 60, alignItems: 'center' }}>
                  <span style={{ ...fit(to, { width: 300, max: 54, min: 24, className: 'font-bold tracking-tight' }), color: hl }}>{to}</span>
                </div>
              </div>
            </div>
          </div>
          <div style={tw('flex flex-1')} />
          {/* Incident line */}
          <div style={{ ...tw('flex items-start gap-4'), opacity: at(700, 600), transform: `translateY(${(1 - at(700, 600)) * 16}px)` }}>
            <div style={{ display: 'flex', width: 4, height: 64, borderRadius: 2, backgroundColor: mix(c.destructive, hl, inOut((ms - stepAt(n - 1)) / 500)) }} />
            <div style={tw('flex flex-col')}>
              <span style={fit(issue, { width: 520, lines: 2, max: 24, min: 15, className: 'font-bold text-foreground', lineHeight: 1.25 })}>{issue}</span>
              <span style={{ ...fit(window, { width: 520, max: 17, min: 12, className: 'text-muted-foreground' }), marginTop: 6 }}>{window}</span>
            </div>
          </div>
        </div>

        {/* Right: status card */}
        <div style={{ ...tw('flex flex-col w-[440px] rounded-3xl bg-card border border-border p-9'), opacity: at(400, 700), transform: `translateY(${(1 - at(400, 700)) * 30}px)`, boxShadow: '0 30px 60px rgba(0,0,0,0.22)' }}>
          <div style={tw('flex items-center justify-between')}>
            <span style={{ fontSize: 18, fontWeight: 700, color: c['card-foreground'] }}>Status</span>
            <span style={{ fontSize: 15, color: c['muted-foreground'] }}>{to}</span>
          </div>
          <div style={{ ...tw('flex flex-col relative mt-8'), height: ROW * n }}>
            <div style={{ display: 'flex', position: 'absolute', left: 13, top: 14, width: 2, height: ROW * (n - 1), backgroundColor: rule }} />
            <div style={{ display: 'flex', position: 'absolute', left: 13, top: 14, width: 2, height: ROW * (n - 1) * lineFill, backgroundColor: hl }} />
            {list.map((s, i) => {
              const d = done(i);
              const incident = i === 0;
              const fill = incident ? mix(c.destructive, hl, inOut((ms - stepAt(n - 1)) / 500)) : hl;
              return (
                <div key={i} style={{ display: 'flex', alignItems: 'flex-start', height: ROW, gap: 18 }}>
                  <div style={{ display: 'flex', position: 'relative', width: 28, height: 28, alignItems: 'center', justifyContent: 'center', borderRadius: 14, backgroundColor: c.card }}>
                    <div style={{ display: 'flex', position: 'absolute', width: 28, height: 28, borderRadius: 14, backgroundColor: rule }} />
                    <div style={{ display: 'flex', position: 'absolute', width: 28, height: 28, borderRadius: 14, backgroundColor: fill, transform: `scale(${easeOut(d)})` }} />
                    {incident && ms < stepAt(n - 1) + 250 ? (
                      <span style={{ fontSize: 16, fontWeight: 700, color: c['destructive-foreground'], opacity: d }}>!</span>
                    ) : (
                      <svg width="16" height="16" viewBox="0 0 24 24" style={{ opacity: d }}>
                        <path d="M5 12.5 L10 17.5 L19 7" stroke={hlFg} strokeWidth="3.4" fill="none" strokeLinecap="round" strokeLinejoin="round" />
                      </svg>
                    )}
                  </div>
                  <div style={{ display: 'flex', flex: 1, justifyContent: 'space-between', alignItems: 'center', height: 28 }}>
                    <span style={{ ...fit(s.label, { width: 260, max: 20, min: 13, className: 'font-bold' }), color: mix(c['muted-foreground'], c['card-foreground'], d) }}>{s.label}</span>
                    <span style={{ fontSize: 15, color: c['muted-foreground'], opacity: d }}>{s.time || ''}</span>
                  </div>
                </div>
              );
            })}
          </div>
          <div style={tw('flex flex-1')} />
          <div style={{ display: 'flex', paddingTop: 20, borderTop: `1px solid ${rule}`, opacity: at(stepAt(n - 1) + 200, 600), transform: `translateY(${(1 - at(stepAt(n - 1) + 200, 600)) * 12}px)` }}>
            <span style={fit(cause, { width: 370, lines: 3, max: 17, min: 12, className: 'text-muted-foreground', lineHeight: 1.4 })}>{cause}</span>
          </div>
        </div>
      </div>
    </div>
  );
}
