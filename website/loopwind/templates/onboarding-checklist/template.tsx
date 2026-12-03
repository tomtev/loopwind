export const meta = {
  name: 'onboarding-checklist',
  description: 'A getting-started checklist: a cursor ticks off three setup steps, the progress bar and percentage fill, then the dashboard button lights up',
  type: 'video',
  size: { width: 1200, height: 630 },
  video: { fps: 30, duration: 8 },
  props: {
    product: 'string?',
    headline: 'string?',
    subline: 'string?',
    steps: { type: 'list', label: 'Steps', min: 3, max: 3, optional: true, item: { title: 'string', detail: 'string' } },
    doneLabel: 'string?',
    cta: 'string?',
  },
};

// ── Colour helpers for the loopwind.json tokens ────────────────────────────
function rgb(c: string) {
  const h = String(c || '').replace('#', '');
  const f = h.length === 3 ? h.split('').map((x) => x + x).join('') : h.slice(0, 6);
  return [0, 2, 4].map((i) => parseInt(f.slice(i, i + 2), 16) || 0);
}
function mix(a: string, b: string, t: number) {
  const [x, y] = [rgb(a), rgb(b)];
  return '#' + x.map((v, i) => Math.round(v + (y[i] - v) * t).toString(16).padStart(2, '0')).join('');
}
function brightness(c: string) {
  const [r, g, b] = rgb(c);
  return (0.299 * r + 0.587 * g + 0.114 * b) / 255;
}
// primary, unless it is too close to the surface it sits on: then the foreground
const hl = (c: Record<string, string>, surface: string) => (Math.abs(brightness(c.primary) - brightness(surface)) > 0.2 ? c.primary : c.foreground);
const onHl = (c: Record<string, string>, surface: string) => (hl(c, surface) === c.primary ? c['primary-foreground'] : c.background);

// ── Motion helpers ──────────────────────────────────────────────────────────
const clamp = (v: number) => Math.max(0, Math.min(1, v));
const outCubic = (t: number) => 1 - Math.pow(1 - t, 3);
const inOut = (t: number) => (t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2);
const outBack = (t: number) => { const c1 = 1.6, c3 = c1 + 1; return 1 + c3 * Math.pow(t - 1, 3) + c1 * Math.pow(t - 1, 2); };

const defaultSteps = [
  { title: 'Connect your calendar', detail: 'Pull in meetings so Tally can plan around them' },
  { title: 'Invite two teammates', detail: 'Share projects and hand off tasks' },
  { title: 'Create your first project', detail: 'Start from a template or a blank board' },
];

export default function OnboardingChecklist({
  tw, fit, pointer, counter, frame, config,
  product = 'Tally',
  headline = 'Three steps and you’re set up',
  subline = 'Most teams finish in under five minutes.',
  steps = defaultSteps,
  doneLabel = 'All set. Welcome aboard.',
  cta = 'Go to dashboard',
}) {
  const c = config.colors;
  const t = (frame / meta.video.fps) * 1000;
  const A = hl(c, c.card);
  const onA = onHl(c, c.card);

  // Card geometry (inside the right column, which is a relative box)
  const CARD_X = 600, CARD_Y = 64, CARD_W = 536;
  const ROW_Y0 = 150, ROW_H = 96;
  const clickAt = [1300, 2350, 3400];
  const CTA_AT = 4900;
  const RESET = 7100; // everything fades back to unchecked for the loop

  const reset = inOut(clamp((t - RESET) / 600));
  const checked = clickAt.map((at) => clamp((t - at) / 280) * (1 - reset));
  const done = checked.reduce((s, v) => s + v, 0);
  const pct = Math.round(
    clickAt.reduce((s, at, i) => s + inOut(clamp((t - at) / 600)), 0) / 3 * 100 * (1 - reset)
  );
  const prevPct = Math.round(
    clickAt.reduce((s, at) => s + inOut(clamp((t - 33 - at) / 600)), 0) / 3 * 100 * (1 - inOut(clamp((t - 33 - RESET) / 600)))
  );
  const allDone = clamp((t - (clickAt[2] + 350)) / 400) * (1 - reset);
  const ctaPress = t >= CTA_AT && t < CTA_AT + 150;

  const pointerStops = [
    { x: 1110, y: 590 },
    ...clickAt.map((at, i) => ({ x: CARD_X + 50, y: CARD_Y + ROW_Y0 + i * ROW_H + 30, at, click: true })),
    { x: CARD_X + CARD_W - 150, y: CARD_Y + 470, at: CTA_AT, click: true },
    { x: 1110, y: 590, at: 6800 },
  ];

  return (
    <div style={tw('flex w-full h-full relative bg-background')}>
      {/* Left: the pitch */}
      <div style={tw('flex flex-col absolute left-[64px] top-[64px] w-[470px] h-[502px]')}>
        <div style={tw('flex items-center gap-3')}>
          <div style={{ display: 'flex', width: 28, height: 28, borderRadius: 8, backgroundColor: A }}>
            <div style={{ display: 'flex', width: 12, height: 12, margin: 8, borderRadius: 3, backgroundColor: onA }} />
          </div>
          <span style={tw('text-[22px] font-bold text-foreground tracking-tight')}>{product}</span>
        </div>
        <div style={tw('flex flex-col mt-12 h-[200px] justify-end')}>
          <span style={fit(headline, { lines: 3, max: 58, min: 30, className: 'font-bold tracking-tight text-foreground leading-tight text-balance' })}>{headline}</span>
        </div>
        <div style={tw('flex mt-5 w-[440px]')}>
          <span style={fit(subline, { lines: 2, max: 22, min: 15, className: 'text-muted-foreground leading-snug' })}>{subline}</span>
        </div>
        <div style={tw('flex flex-1')} />
        <div style={tw('flex items-end gap-4')}>
          <div style={{ display: 'flex', fontSize: 88, fontWeight: 700, letterSpacing: -4, lineHeight: 1, color: pct > 0 ? A : c.foreground }}>
            {counter(pct, { previous: prevPct, suffix: '%' })}
          </div>
          <span style={tw('text-[20px] text-muted-foreground mb-3')}>complete</span>
        </div>
      </div>

      {/* Right: the checklist card */}
      <div
        style={{
          ...tw('flex flex-col absolute bg-card border border-border rounded-3xl'),
          left: CARD_X, top: CARD_Y, width: CARD_W, height: 502,
          boxShadow: '0 30px 60px rgba(0,0,0,0.25)',
        }}
      >
        <div style={tw('flex flex-col px-8 pt-7')}>
          <div style={tw('flex items-center justify-between')}>
            <span style={tw('text-[22px] font-bold text-foreground')}>Get started</span>
            <span style={tw('text-[17px] text-muted-foreground')}>{`${Math.round(done)} of ${steps.length}`}</span>
          </div>
          {/* Segmented progress */}
          <div style={tw('flex gap-2 mt-4')}>
            {clickAt.map((at, i) => {
              const f = inOut(clamp((t - at) / 600)) * (1 - reset);
              return (
                <div key={i} style={{ display: 'flex', flex: 1, height: 6, borderRadius: 3, backgroundColor: c.muted, overflow: 'hidden' }}>
                  <div style={{ display: 'flex', width: `${f * 100}%`, height: 6, borderRadius: 3, backgroundColor: A }} />
                </div>
              );
            })}
          </div>
        </div>

        {/* Steps */}
        <div style={{ display: 'flex', flexDirection: 'column', position: 'absolute', left: 0, top: ROW_Y0 - 30, width: CARD_W }}>
          {steps.slice(0, 3).map((s, i) => {
            const k = checked[i];
            const pop = k > 0 ? outBack(k) : 0;
            const strike = outCubic(clamp((t - clickAt[i] - 120) / 380)) * (1 - reset);
            const hover = clamp(1 - Math.abs(t - clickAt[i] + 150) / 450) * (1 - reset);
            return (
              <div key={i} style={{ display: 'flex', alignItems: 'center', height: ROW_H, padding: '0 32px', gap: 20, position: 'relative' }}>
                <div style={{ display: 'flex', position: 'absolute', left: 16, right: 16, top: 8, bottom: 8, borderRadius: 16, backgroundColor: mix(c.card, c.foreground, 0.05), opacity: hover }} />
                {/* Checkbox */}
                <div style={{ display: 'flex', position: 'relative', width: 36, height: 36, flexShrink: 0 }}>
                  <div style={{ display: 'flex', position: 'absolute', inset: 0, borderRadius: 18, border: `2px solid ${c.border}`, backgroundColor: c.card }} />
                  <div style={{ display: 'flex', position: 'absolute', inset: 0, borderRadius: 18, backgroundColor: A, transform: `scale(${pop})`, alignItems: 'center', justifyContent: 'center' }}>
                    <svg width="20" height="20" viewBox="0 0 20 20">
                      <path d="M4.5 10.5 L8.5 14.5 L15.5 6" stroke={onA} strokeWidth="2.6" fill="none" strokeLinecap="round" strokeLinejoin="round"
                        strokeDasharray="18" strokeDashoffset={18 * (1 - outCubic(clamp((t - clickAt[i] - 80) / 320)))} />
                    </svg>
                  </div>
                </div>
                <div style={{ display: 'flex', flexDirection: 'column', flex: 1, gap: 4 }}>
                  <div style={{ display: 'flex', position: 'relative', alignSelf: 'flex-start' }}>
                    <span style={{ ...fit(s.title, { width: 400, max: 21, min: 14, className: 'font-semibold' }), color: mix(c.foreground, c['muted-foreground'], k) }}>{s.title}</span>
                    <div style={{ display: 'flex', position: 'absolute', left: 0, top: '54%', height: 2, width: `${strike * 100}%`, backgroundColor: c['muted-foreground'] }} />
                  </div>
                  <span style={{ ...fit(s.detail, { width: 400, max: 16, min: 12 }), color: c['muted-foreground'] }}>{s.detail}</span>
                </div>
              </div>
            );
          })}
        </div>

        {/* Footer: done message + CTA */}
        <div style={tw('flex items-center justify-between absolute left-8 right-8 bottom-7 h-[56px]')}>
          <div style={{ display: 'flex', flex: 1, opacity: allDone, transform: `translateY(${(1 - outCubic(allDone)) * 10}px)` }}>
            <span style={fit(doneLabel, { width: 230, lines: 2, max: 17, min: 12, className: 'font-medium text-foreground leading-snug' })}>{doneLabel}</span>
          </div>
          <div
            style={{
              display: 'flex', alignItems: 'center', justifyContent: 'center', height: 52, width: 210, borderRadius: 14,
              backgroundColor: mix(mix(c.card, c.foreground, 0.07), A, allDone), transform: `scale(${ctaPress ? 0.95 : 1})`,
            }}
          >
            <span style={{ ...fit(cta, { width: 180, max: 18, min: 12, className: 'font-semibold' }), color: mix(c['muted-foreground'], onA, allDone) }}>{cta}</span>
          </div>
        </div>
      </div>

      {pointer(pointerStops, { size: 30 })}
    </div>
  );
}
