export const meta = {
  name: 'new-plan-tier-added',
  description: 'Three plan cards make room as a new tier drops into the line-up, then the new card grows to fill the frame and lists what it includes',
  type: 'video',
  size: { width: 1080, height: 1080 },
  video: { fps: 30, duration: 8.5 },
  props: {
    headline: 'string?',
    sub: 'string?',
    plans: { type: 'list', optional: true, min: 2, max: 3, item: { name: 'string', price: 'string', blurb: 'string' } },
    newPlan: 'string?',
    newPrice: 'string?',
    newBlurb: 'string?',
    newLabel: 'string?',
    period: 'string?',
    insertAt: 'number?',
    features: 'string[]?',
    cta: 'string?',
  },
};

const clamp = (v: number) => Math.max(0, Math.min(1, v));
const inOut = (t: number) => (t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2);
const outCubic = (t: number) => 1 - Math.pow(1 - t, 3);
const outBack = (t: number) => 1 + 2.2 * Math.pow(t - 1, 3) + 1.2 * Math.pow(t - 1, 2);
const lerp = (a: number, b: number, t: number) => a + (b - a) * t;

const defaultPlans = [
  { name: 'Free', price: '$0', blurb: 'For trying it out on your own' },
  { name: 'Team', price: '$18', blurb: 'For small teams shipping weekly' },
  { name: 'Enterprise', price: 'Custom', blurb: 'For security reviews and SLAs' },
];
const defaultFeatures = ['Up to 250 seats', 'SAML single sign-on', 'Usage-based API limits', 'Priority support, 4h response'];

export default function NewPlanTierAdded({
  tw,
  fit,
  frame,
  config,
  headline = 'Meet Scale, our new plan',
  sub = 'Between Team and Enterprise, for companies that outgrew one and are not ready for the other.',
  plans = defaultPlans,
  newPlan = 'Scale',
  newPrice = '$42',
  newBlurb = 'For growing companies with many teams',
  newLabel = 'New',
  period = 'per seat / month',
  insertAt = 2,
  features = defaultFeatures,
  cta = 'Upgrade any time from your billing settings',
}) {
  const c = config?.colors || {};
  const ms = (frame / 30) * 1000;
  const old = plans.slice(0, 3);
  const at = Math.max(0, Math.min(old.length, insertAt));
  const PAD = 60;
  const W = 1080 - PAD * 2;
  const Y = 330;
  const H = 580;

  const slots = (count: number, gap: number) => {
    const w = (W - gap * (count - 1)) / count;
    return Array.from({ length: count }, (_, i) => ({ x: PAD + i * (w + gap), w }));
  };
  const before = slots(old.length, 24);
  const after = slots(old.length + 1, 16);
  const reflow = inOut(clamp((ms - 1300) / 800));
  const drop = clamp((ms - 1750) / 700);
  const grow = inOut(clamp((ms - 3700) / 900));
  const out = 1 - inOut(clamp((ms - 8000) / 480));

  const Card = ({ name, price, blurb, w, isNew = false }) => (
    <div style={tw('flex flex-col w-full h-full p-6')}>
      <span style={fit(name, { width: w - 48, max: 30, min: 16, className: 'font-semibold text-card-foreground tracking-tight' })}>{name}</span>
      <span style={{ ...fit(price, { width: w - 48, max: 56, min: 24, className: 'font-bold tracking-tighter' }), color: isNew ? c.primary : c['card-foreground'], marginTop: 18 }}>{price}</span>
      <span style={fit(period, { width: w - 48, max: 16, min: 11, className: 'text-muted-foreground' })}>{period}</span>
      <div style={tw('flex mt-5 h-[84px]')}>
        <span style={fit(blurb, { width: w - 48, lines: 3, max: 20, min: 13, className: 'text-muted-foreground leading-snug' })}>{blurb}</span>
      </div>
      <div style={tw('flex flex-col flex-1 gap-4 mt-3')}>
        {[0.8, 0.62, 0.7, 0.5].map((f, i) => (
          <div key={i} style={tw('flex items-center gap-3')}>
            <div style={{ display: 'flex', width: 12, height: 12, borderRadius: 6, backgroundColor: isNew ? c.primary : c['muted-foreground'], opacity: isNew ? 1 : 0.5 }} />
            <div style={{ display: 'flex', width: (w - 72) * f, height: 8, borderRadius: 4, backgroundColor: c['muted-foreground'], opacity: 0.35 }} />
          </div>
        ))}
      </div>
      <div style={{ ...tw('flex h-[44px] rounded-xl items-center justify-center'), backgroundColor: isNew ? c.primary : c.secondary }}>
        <div style={{ display: 'flex', width: Math.min(90, w * 0.4), height: 8, borderRadius: 4, backgroundColor: isNew ? c['primary-foreground'] : c['muted-foreground'], opacity: 0.6 }} />
      </div>
    </div>
  );

  // New card rect: from above, into its slot, then grows to the detail panel
  const slot = after[at];
  const big = { x: PAD, y: 300, w: W, h: 1080 - 300 - PAD };
  const dropY = lerp(-H - 40, Y, outBack(drop));
  const nx = lerp(slot.x, big.x, grow);
  const ny = lerp(drop < 1 ? dropY : Y, big.y, grow);
  const nw = lerp(slot.w, big.w, grow);
  const nh = lerp(H, big.h, grow);
  const small = 1 - clamp(grow * 2.2);
  const detail = clamp((grow - 0.55) / 0.45);

  const headK = (d: number) => outCubic(clamp((ms - d) / 600));

  return (
    <div style={tw('flex w-full h-full bg-background relative')}>
      <div style={{ display: 'flex', position: 'absolute', inset: 0, opacity: out }}>
        {/* Header */}
        <div style={{ ...tw('flex flex-col absolute left-[60px] top-[70px] w-[960px]'), opacity: headK(0), transform: `translateY(${(1 - headK(0)) * 20}px)` }}>
          <span style={fit(headline, { width: 960, lines: 2, max: 76, min: 40, className: 'font-bold text-foreground tracking-tighter leading-none text-balance' })}>{headline}</span>
          <div style={{ ...tw('flex mt-5'), opacity: headK(250) * (1 - grow) }}>
            <span style={fit(sub, { width: 900, lines: 2, max: 28, min: 16, className: 'text-muted-foreground leading-snug' })}>{sub}</span>
          </div>
        </div>

        {/* Existing plans */}
        {old.map((p, i) => {
          const j = i < at ? i : i + 1;
          const x = lerp(before[i].x, after[j].x, reflow);
          const w = lerp(before[i].w, after[j].w, reflow);
          const k = headK(300 + i * 120);
          return (
            <div
              key={i}
              style={{
                ...tw('flex absolute bg-card border border-border rounded-3xl'),
                left: x,
                top: Y + (1 - k) * 30 + grow * 40,
                width: w,
                height: H,
                opacity: k * (1 - grow),
              }}
            >
              <Card name={p.name} price={p.price} blurb={p.blurb} w={w} />
            </div>
          );
        })}

        {/* The new plan */}
        {drop > 0 && (
          <div
            style={{
              ...tw('flex flex-col absolute bg-card rounded-3xl'),
              left: nx,
              top: ny,
              width: nw,
              height: nh,
              border: `3px solid ${c.primary}`,
              boxShadow: '0 30px 60px rgba(0,0,0,0.28)',
            }}
          >
            {/* Small card content */}
            <div style={{ display: 'flex', position: 'absolute', left: 0, top: 0, width: slot.w, height: H, opacity: small }}>
              <Card name={newPlan} price={newPrice} blurb={newBlurb} w={slot.w} isNew />
            </div>
            {/* Detail content */}
            <div style={{ ...tw('flex flex-col absolute inset-0 p-12'), opacity: detail }}>
              <div style={tw('flex items-start justify-between')}>
                <div style={tw('flex flex-col')}>
                  <span style={fit(newPlan, { width: 520, max: 72, min: 36, className: 'font-bold text-card-foreground tracking-tighter leading-none' })}>{newPlan}</span>
                  <div style={tw('flex mt-3')}>
                    <span style={fit(newBlurb, { width: 520, lines: 2, max: 26, min: 15, className: 'text-muted-foreground leading-snug' })}>{newBlurb}</span>
                  </div>
                </div>
                <div style={tw('flex flex-col items-end')}>
                  <span style={fit(newPrice, { width: 300, max: 88, min: 40, className: 'font-bold text-primary tracking-tighter leading-none text-right' })}>{newPrice}</span>
                  <span style={fit(period, { width: 300, max: 20, min: 12, className: 'text-muted-foreground mt-2 text-right' })}>{period}</span>
                </div>
              </div>
              <div style={{ display: 'flex', height: 1, backgroundColor: c.border, marginTop: 34, marginBottom: 14 }} />
              <div style={tw('flex flex-col flex-1')}>
                {features.slice(0, 5).map((f, i) => {
                  const k = outCubic(clamp((ms - 4700 - i * 260) / 500));
                  return (
                    <div key={i} style={{ ...tw('flex items-center gap-5 h-[86px]'), opacity: k, transform: `translateX(${(1 - k) * 24}px)` }}>
                      <svg width="36" height="36" viewBox="0 0 30 30">
                        <circle cx="15" cy="15" r="15" fill={c.primary} />
                        <path d="M8.5 15.5 L13 20 L21.5 10.5" stroke={c['primary-foreground']} strokeWidth="3" fill="none" strokeLinecap="round" strokeLinejoin="round" />
                      </svg>
                      <span style={fit(f, { width: 780, max: 36, min: 16, className: 'text-card-foreground' })}>{f}</span>
                    </div>
                  );
                })}
              </div>
              <div style={{ ...tw('flex items-center'), opacity: outCubic(clamp((ms - 6100) / 500)) }}>
                <span style={fit(cta, { width: 860, max: 26, min: 15, className: 'font-medium text-muted-foreground' })}>{cta}</span>
              </div>
            </div>
          </div>
        )}

        {/* New label */}
        {drop > 0 && (
          <div
            style={{
              ...tw('flex absolute bg-primary rounded-lg px-3 h-[34px] items-center'),
              left: nx + nw - 18 - 80,
              top: ny - 17,
              opacity: clamp((ms - 2350) / 250) * (1 - grow),
              transform: `scale(${0.6 + 0.4 * outBack(clamp((ms - 2350) / 400))})`,
            }}
          >
            <span style={fit(newLabel, { width: 56, max: 17, min: 11, className: 'font-semibold text-primary-foreground' })}>{newLabel}</span>
          </div>
        )}
      </div>
    </div>
  );
}
