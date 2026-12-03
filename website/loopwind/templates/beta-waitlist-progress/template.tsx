export const meta = {
  name: 'beta-waitlist-progress',
  description: 'A public beta waitlist: a line of people moves through the gate as invites go out, your place in line counts down and the invited bar fills, until your dot reaches the front and the invite card pops up',
  type: 'video',
  size: { width: 1200, height: 630 },
  video: { fps: 30, duration: 8 },
  props: {
    product: 'string?',
    stage: 'string?',
    headline: 'string?',
    placeLabel: 'string?',
    place: 'number?',
    youLabel: 'string?',
    progressLabel: 'string?',
    invitedFrom: 'number?',
    invitedTo: 'number?',
    inviteTitle: 'string?',
    inviteText: 'string?',
    cta: 'string?',
  },
};

const clamp = (v: number) => Math.max(0, Math.min(1, v));
const inOut = (t: number) => (t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2);
const outCubic = (t: number) => 1 - Math.pow(1 - t, 3);
const outBack = (t: number) => 1 + 2.4 * Math.pow(t - 1, 3) + 1.4 * Math.pow(t - 1, 2);

export default function BetaWaitlistProgress({
  tw,
  fit,
  counter,
  frame,
  config,
  product = 'Sundial',
  stage = 'Public beta',
  headline = 'The beta is opening up, one batch a day',
  placeLabel = 'Your place in line',
  place = 1284,
  youLabel = 'You',
  progressLabel = 'Waitlist invited',
  invitedFrom = 62,
  invitedTo = 74,
  inviteTitle = 'Your invite is ready',
  inviteText = 'Set up your workspace in about two minutes.',
  cta = 'Accept invite',
}) {
  const c = config?.colors || {};
  const ms = (frame / 30) * 1000;
  const k = (d: number, dur = 550) => outCubic(clamp((ms - d) / dur));
  const out = 1 - inOut(clamp((ms - 7520) / 450));

  const F0 = 800;
  const F1 = 5000;
  const U = 12; // dots ahead of you
  const flowT = clamp((ms - F0) / (F1 - F0));
  const ease = (t: number) => 1 - Math.pow(1 - t, 2.2);
  const flow = ease(flowT) * U;
  const flowPrev = ease(clamp((ms - 33.3 - F0) / (F1 - F0))) * U;
  const posAt = (f: number) => Math.max(1, Math.round(1 + (place - 1) * Math.pow(1 - f / U, 1.2)));
  const pct = invitedFrom + (invitedTo - invitedFrom) * ease(flowT);

  // Lane geometry
  const LX = 560;
  const LW = 580;
  const GATE = LX + 70;
  const SP = 40;
  const LY = 300;
  const N = 26;

  const dots = Array.from({ length: N }, (_, i) => {
    const x = GATE + (i - flow) * SP + 20;
    const you = i === U;
    const passed = x < GATE;
    const fadeOut = passed ? clamp(1 - (GATE - x) / 70) : 1;
    if (x > LX + LW + 10 || fadeOut <= 0) return null;
    const edge = clamp((LX + LW - x) / 60);
    const size = you ? 30 : 20;
    const bob = Math.sin(ms / 260 + i * 1.7) * (passed ? 0 : 1.5);
    return (
      <div
        key={i}
        style={{
          display: 'flex',
          position: 'absolute',
          left: x - size / 2,
          top: LY - size / 2 + bob,
          width: size,
          height: size,
          borderRadius: size,
          backgroundColor: passed || (you && ms >= F1) ? c.primary : you ? c.foreground : c['muted-foreground'],
          opacity: (passed ? 1 : you ? 1 : 0.45) * fadeOut * edge * k(300 + i * 30, 400),
        }}
      />
    );
  });
  const youX = GATE + (U - flow) * SP + 20;
  const cardK = clamp((ms - F1 - 150) / 500);

  return (
    <div style={tw('flex w-full h-full bg-background relative')}>
      <div style={{ display: 'flex', position: 'absolute', inset: 0, opacity: out }}>
        {/* Copy */}
        <div style={tw('flex flex-col absolute left-[56px] top-[52px] bottom-[52px] w-[460px]')}>
          <div style={{ ...tw('flex items-center gap-3'), opacity: k(0, 400) }}>
            <div style={tw('flex w-8 h-8 rounded-lg bg-primary items-center justify-center')}>
              <div style={tw('flex w-3 h-3 rounded-full bg-primary-foreground')} />
            </div>
            <span style={fit(product, { width: 220, height: 34, max: 24, min: 14, className: 'font-semibold text-foreground' })}>{product}</span>
            <span style={fit(stage, { width: 180, height: 34, max: 20, min: 12, className: 'text-muted-foreground' })}>{stage}</span>
          </div>
          <div style={{ ...tw('flex mt-8'), opacity: k(100, 650), transform: `translateY(${(1 - k(100, 650)) * 18}px)` }}>
            <span style={fit(headline, { width: 460, lines: 3, max: 44, min: 24, className: 'font-bold text-foreground tracking-tight leading-tight text-balance' })}>{headline}</span>
          </div>
          <div style={tw('flex flex-1')} />
          <div style={{ ...tw('flex flex-col'), opacity: k(400) }}>
            <span style={fit(placeLabel, { width: 400, height: 30, max: 20, min: 12, className: 'text-muted-foreground' })}>{placeLabel}</span>
            <div style={tw('flex items-center mt-1')}>
              <span style={{ fontSize: 64, fontWeight: 700, color: ms >= F1 ? c.primary : c.foreground, letterSpacing: -2 }}>#</span>
              <div style={{ ...tw('flex text-[84px] font-bold tracking-tighter leading-none'), color: ms >= F1 ? c.primary : c.foreground }}>
                {counter(posAt(flow), { previous: posAt(flowPrev) })}
              </div>
            </div>
          </div>
        </div>

        {/* Lane */}
        <div style={{ display: 'flex', position: 'absolute', left: LX, top: LY - 60, width: LW, height: 120, borderRadius: 24, backgroundColor: c.card, opacity: 0.6 * k(200) }} />
        <div style={{ display: 'flex', position: 'absolute', left: GATE - 2, top: LY - 44, width: 4, height: 88, borderRadius: 2, backgroundColor: c.primary, opacity: k(300) }} />
        {dots}
        {youX <= LX + LW && (
          <div style={{ ...tw('flex absolute justify-center w-[120px]'), left: youX - 60, top: LY - 62, opacity: k(500) * (1 - cardK) }}>
            <span style={fit(youLabel, { width: 110, height: 26, max: 18, min: 11, className: 'font-semibold text-foreground text-center' })}>{youLabel}</span>
          </div>
        )}

        {/* Invited progress */}
        <div style={{ ...tw('flex flex-col absolute'), left: LX, top: LY + 96, width: LW, opacity: k(500) }}>
          <div style={tw('flex justify-between')}>
            <span style={fit(progressLabel, { width: 400, height: 30, max: 20, min: 12, className: 'text-muted-foreground' })}>{progressLabel}</span>
            <span style={{ fontSize: 20, fontWeight: 600, color: c.foreground }}>{`${Math.round(pct)}%`}</span>
          </div>
          <div style={{ display: 'flex', height: 10, borderRadius: 5, backgroundColor: `${c['muted-foreground']}33`, marginTop: 10 }}>
            <div style={{ display: 'flex', width: `${pct}%`, height: 10, borderRadius: 5, backgroundColor: c.primary }} />
          </div>
        </div>

        {/* Invite card */}
        {cardK > 0 && (
          <div
            style={{
              ...tw('flex flex-col absolute bg-card border border-border rounded-3xl p-7'),
              left: LX + 40,
              top: 64,
              width: LW - 80,
              opacity: Math.min(1, cardK * 2),
              transform: `translateY(${(1 - outBack(cardK)) * 30}px) scale(${0.94 + 0.06 * outBack(cardK)})`,
              boxShadow: '0 24px 50px rgba(0,0,0,0.3)',
            }}
          >
            <span style={fit(inviteTitle, { width: LW - 136, height: 40, max: 30, min: 16, className: 'font-bold text-card-foreground tracking-tight' })}>{inviteTitle}</span>
            <span style={fit(inviteText, { width: LW - 136, lines: 2, max: 20, min: 12, className: 'text-muted-foreground mt-2 leading-snug' })}>{inviteText}</span>
            <div style={tw('flex mt-5 h-[52px] rounded-xl bg-primary items-center justify-center')}>
              <span style={fit(cta, { width: LW - 180, height: 30, max: 22, min: 13, className: 'font-semibold text-primary-foreground' })}>{cta}</span>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
