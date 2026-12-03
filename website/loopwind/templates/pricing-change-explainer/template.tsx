export const meta = {
  name: 'pricing-change-explainer',
  description: 'Three scenes explain a pricing change: the headline and date, a before-and-now table where old prices get struck through and new ones slide in, then what it means for existing customers',
  type: 'video',
  size: { width: 1920, height: 1080 },
  // 2400 + 5200 + 3600 − 2 × 600 = 10000ms
  video: { fps: 30, duration: 10 },
  props: {
    product: 'string?',
    headline: 'string?',
    effective: 'string?',
    plans: {
      type: 'list',
      optional: true,
      min: 2,
      max: 4,
      item: { name: 'string', before: 'string', now: 'string', note: 'string?' },
    },
    tableTitle: 'string?',
    columns: 'string[]?',
    pointsTitle: 'string?',
    points: 'string[]?',
    footnote: 'string?',
  },
};

const clamp = (v: number) => Math.max(0, Math.min(1, v));
const outCubic = (t: number) => 1 - Math.pow(1 - t, 3);
const inOut = (t: number) => (t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2);

const defaultPlans = [
  { name: 'Starter', before: '$12', now: '$9', note: 'Same features, lower price' },
  { name: 'Team', before: '$29', now: '$24', note: 'Now with unlimited projects' },
  { name: 'Business', before: '$79', now: '$79', note: 'SSO and audit log included' },
];
const defaultPoints = [
  'Your plan switches over on its own. Nothing to do.',
  'Cheaper plans apply from your next invoice.',
  'Annual plans keep their price until renewal.',
];

function Logo({ tw, fit, product }) {
  return (
    <div style={tw('flex items-center gap-4')}>
      <div style={tw('flex w-12 h-12 rounded-2xl bg-foreground items-center justify-center')}>
        <div style={tw('flex w-5 h-5 rounded-full border-[5px] border-background')} />
      </div>
      <span style={fit(product, { width: 520, max: 34, min: 20, className: 'font-semibold text-foreground tracking-tight' })}>{product}</span>
    </div>
  );
}

export default function PricingChangeExplainer({
  scenes,
  fit,
  config,
  product = 'Orbitform',
  headline = 'Simpler pricing, and lower for most teams',
  effective = 'Starting January 1, 2027',
  plans = defaultPlans,
  tableTitle = 'Plan prices, per seat per month',
  columns = ['Plan', 'Before', 'Now', "What's different"],
  pointsTitle = 'What this means for you',
  points = defaultPoints,
  footnote = 'Questions? Reply to any billing email and a person will answer.',
}) {
  const c = config?.colors || {};
  const list = plans.slice(0, 4);

  return scenes(
    [
      {
        duration: 2400,
        render: ({ tw }) => (
          <div style={tw('flex flex-col w-full h-full px-[140px] py-[110px]')}>
            <div style={tw('flex ease-out enter-fade-in/0/500')}>
              <Logo tw={tw} fit={fit} product={product} />
            </div>
            <div style={tw('flex flex-col flex-1 justify-center')}>
              <div style={tw('flex w-[1400px] ease-out enter-fade-in-up/150/800')}>
                <span style={fit(headline, { width: 1400, lines: 2, max: 128, min: 56, className: 'font-bold text-foreground tracking-tighter leading-none text-balance' })}>{headline}</span>
              </div>
              <div style={tw('flex items-center gap-5 mt-12 ease-out enter-fade-in-up/450/700')}>
                <svg width="40" height="40" viewBox="0 0 40 40">
                  <rect x="3" y="7" width="34" height="30" rx="7" fill="none" stroke={c.primary} strokeWidth="3.5" />
                  <line x1="3" y1="16" x2="37" y2="16" stroke={c.primary} strokeWidth="3.5" />
                  <line x1="12" y1="3" x2="12" y2="10" stroke={c.primary} strokeWidth="3.5" strokeLinecap="round" />
                  <line x1="28" y1="3" x2="28" y2="10" stroke={c.primary} strokeWidth="3.5" strokeLinecap="round" />
                </svg>
                <span style={fit(effective, { width: 1100, max: 44, min: 24, className: 'font-medium text-primary' })}>{effective}</span>
              </div>
            </div>
          </div>
        ),
      },
      {
        duration: 5200,
        render: ({ tw, progress, durationMs }) => {
          const ms = progress * durationMs;
          const cols = 'flex items-center';
          return (
            <div style={tw('flex flex-col w-full h-full px-[140px] py-[100px] justify-center')}>
              <div style={tw('flex items-end justify-between ease-out enter-fade-in/0/500')}>
                <span style={fit(tableTitle, { width: 1300, max: 72, min: 30, className: 'font-bold text-foreground tracking-tight' })}>{tableTitle}</span>
              </div>
              <div style={tw('flex flex-col mt-12 bg-card border border-border rounded-[32px] px-12 py-4 ease-out enter-fade-in-up/150/700')}>
                <div style={tw(`${cols} h-[100px] border-b border-border`)}>
                  <span style={tw('flex w-[380px] text-[30px] text-muted-foreground')}>{columns[0]}</span>
                  <span style={tw('flex w-[220px] text-[30px] text-muted-foreground')}>{columns[1]}</span>
                  <span style={tw('flex w-[110px]')} />
                  <span style={tw('flex w-[240px] text-[30px] text-muted-foreground')}>{columns[2]}</span>
                  <span style={tw('flex flex-1 text-[30px] text-muted-foreground')}>{columns[3]}</span>
                </div>
                {list.map((p, i) => {
                  const t0 = 700 + i * 700;
                  const row = outCubic(clamp((ms - t0) / 500));
                  const strike = inOut(clamp((ms - t0 - 450) / 450));
                  const changed = p.before !== p.now;
                  const nowK = outCubic(clamp((ms - t0 - (changed ? 800 : 450)) / 550));
                  const noteK = outCubic(clamp((ms - t0 - 1050) / 500));
                  return (
                    <div key={i} style={{ ...tw(`${cols} h-[170px]`), borderBottom: i < list.length - 1 ? `1px solid ${c.border}` : 'none', opacity: row }}>
                      <div style={tw('flex w-[380px]')}>
                        <span style={fit(p.name, { width: 350, max: 58, min: 24, className: 'font-semibold text-card-foreground tracking-tight' })}>{p.name}</span>
                      </div>
                      <div style={tw('flex w-[220px]')}>
                        <div style={tw('flex relative')}>
                          <span style={{ ...fit(p.before, { width: 190, max: 64, min: 24, className: 'font-medium tracking-tight' }), color: changed ? c['muted-foreground'] : c['card-foreground'] }}>{p.before}</span>
                          {changed && <div style={{ display: 'flex', position: 'absolute', left: -6, top: '52%', height: 4, borderRadius: 2, width: `${strike * 112}%`, backgroundColor: c.foreground }} />}
                        </div>
                      </div>
                      <div style={{ ...tw('flex w-[110px]'), opacity: nowK }}>
                        <svg width="48" height="24" viewBox="0 0 48 24">
                          <path d="M2 12 H42 M32 3 L43 12 L32 21" stroke={c['muted-foreground']} strokeWidth="3.5" fill="none" strokeLinecap="round" strokeLinejoin="round" />
                        </svg>
                      </div>
                      <div style={{ ...tw('flex w-[240px]'), opacity: nowK, transform: `translateX(${(1 - nowK) * 40}px)` }}>
                        <span style={{ ...fit(p.now, { width: 210, max: 80, min: 26, className: 'font-bold tracking-tight' }), color: changed ? c.primary : c['card-foreground'] }}>{p.now}</span>
                      </div>
                      <div style={{ ...tw('flex flex-1'), opacity: noteK }}>
                        <span style={fit(p.note || '', { width: 520, lines: 2, max: 34, min: 16, className: 'text-muted-foreground leading-snug' })}>{p.note}</span>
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
        duration: 3600,
        render: ({ tw }) => (
          <div style={tw('flex w-full h-full px-[140px] py-[110px] gap-[120px]')}>
            <div style={tw('flex flex-col w-[620px] justify-center')}>
              <div style={tw('flex ease-out enter-fade-in-up/0/700')}>
                <span style={fit(pointsTitle, { width: 620, lines: 3, max: 96, min: 44, className: 'font-bold text-foreground tracking-tighter leading-none' })}>{pointsTitle}</span>
              </div>
              <div style={tw('flex mt-10 ease-out enter-fade-in/1400/700')}>
                <span style={fit(footnote, { width: 600, lines: 3, max: 30, min: 18, className: 'text-muted-foreground leading-snug' })}>{footnote}</span>
              </div>
            </div>
            <div style={tw('flex flex-col flex-1 justify-center gap-6')}>
              {points.slice(0, 4).map((pt, i) => (
                <div key={i} style={tw(`flex items-center gap-7 bg-card border border-border rounded-3xl px-9 h-[180px] ease-out enter-fade-in-left/${250 + i * 220}/700`)}>
                  <div style={tw('flex w-14 h-14 rounded-full bg-primary items-center justify-center')}>
                    <svg width="28" height="28" viewBox="0 0 28 28">
                      <path d="M6 14.5 L11.5 20 L22 8.5" stroke={c['primary-foreground']} strokeWidth="3.6" fill="none" strokeLinecap="round" strokeLinejoin="round" />
                    </svg>
                  </div>
                  <div style={tw('flex flex-1')}>
                    <span style={fit(pt, { width: 700, lines: 2, max: 42, min: 20, className: 'font-medium text-card-foreground leading-snug' })}>{pt}</span>
                  </div>
                </div>
              ))}
            </div>
          </div>
        ),
      },
    ],
    { transition: 'push-left', transitionDuration: 600, loop: true, background: 'bg-background' }
  );
}
