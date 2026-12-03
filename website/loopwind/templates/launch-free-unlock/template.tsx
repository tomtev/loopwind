export const meta = {
  name: 'launch-free-unlock',
  description: 'A paid feature becomes free: on a plan comparison table the feature row lights up, a check flies from the Pro column to the Free column, the lock there springs open and the headline changes to announce it',
  type: 'video',
  size: { width: 1080, height: 1080 },
  video: { fps: 30, duration: 8 },
  props: {
    before: 'string?',
    after: 'string?',
    plans: '{name: string, price: string}[]?',
    features: 'string[]?',
    feature: 'number?',
    note: 'string?',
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
const back = (t) => { t = clamp(t); const c1 = 1.7, c3 = c1 + 1; return 1 + c3 * Math.pow(t - 1, 3) + c1 * Math.pow(t - 1, 2); };

const DEFAULT_PLANS = [
  { name: 'Free', price: '$0' },
  { name: 'Pro', price: '$12' },
  { name: 'Business', price: '$24' },
];
const DEFAULT_FEATURES = ['Unlimited pages', 'Shared workspaces', 'Custom domains', 'Version history', 'Advanced permissions', 'SAML single sign-on'];
// Which plans include each feature by default
const INCLUDED = [[1, 1, 1], [1, 1, 1], [0, 1, 1], [0, 1, 1], [0, 1, 1], [0, 0, 1]];

const PAD = 70;
const TABLE = { x: PAD, y: 320, w: 1080 - PAD * 2 };
const LABEL_W = 360;
const COL_W = (TABLE.w - LABEL_W) / 3;
const HEAD_H = 130, ROW_H = 84;

function Check({ color, ink, size = 34 }) {
  return (
    <div style={{ display: 'flex', width: size, height: size, borderRadius: size / 2, alignItems: 'center', justifyContent: 'center', backgroundColor: color }}>
      <svg width={size * 0.55} height={size * 0.55} viewBox="0 0 20 20"><path d="M4 10.5 L8.5 15 L16 6" stroke={ink} strokeWidth="3" fill="none" strokeLinecap="round" strokeLinejoin="round" /></svg>
    </div>
  );
}

export default function LaunchFreeUnlock({
  tw, fit, frame, config,
  before = 'Compare plans',
  after = 'Version history is now free',
  plans = DEFAULT_PLANS,
  features = DEFAULT_FEATURES,
  feature = 3,
  note = 'On every plan, starting today. No upgrade needed.',
}) {
  const c = config?.colors || {};
  const ms = (frame / 30) * 1000;
  const hl = Math.abs(brightness(c.primary) - brightness(c.card)) > 0.2 ? c.primary : c.foreground;
  const hlBg = Math.abs(brightness(c.primary) - brightness(c.background)) > 0.2 ? c.primary : c.foreground;
  const reset = inOut((ms - 7200) / 500);

  const rowT = ease((ms - 900) / 400) * (1 - reset);
  const FLY0 = 1500, FLY1 = 2400;
  const fly = inOut((ms - FLY0) / (FLY1 - FLY0));
  const lockOpen = ease((ms - 2050) / 300);
  const lockGone = ease((ms - 2250) / 250);
  const landed = ms >= FLY1;
  const pop = back((ms - FLY1) / 400);
  const headT = ease((ms - 2700) / 600) * (1 - reset);
  const colT = ease((ms - 2600) / 500) * (1 - reset);

  const rowY = (i) => TABLE.y + HEAD_H + i * ROW_H;
  const colX = (j) => TABLE.x + LABEL_W + j * COL_W + COL_W / 2;
  const fy = rowY(feature) + ROW_H / 2;
  const sx = colX(1), ex = colX(0);
  const tx = sx + (ex - sx) * fly;
  const ty = fy - Math.sin(Math.PI * fly) * 120;
  const flying = ms >= FLY0 && ms < FLY1 && reset === 0;

  return (
    <div style={tw('flex w-full h-full bg-background')}>
      <div style={{ display: 'flex', position: 'relative', width: 1080, height: 1080 }}>
        {/* Headline crossfade */}
        <div style={{ display: 'flex', position: 'absolute', left: PAD, top: 70, width: 1080 - PAD * 2, height: 200, alignItems: 'flex-end' }}>
          <span style={{ ...fit(before, { width: 1080 - PAD * 2, lines: 2, max: 88, min: 40, className: 'font-bold text-foreground tracking-tighter leading-none' }), position: 'absolute', left: 0, bottom: 0, opacity: 1 - headT, transform: `translateY(${-headT * 20}px)` }}>{before}</span>
          <span style={{ ...fit(after, { width: 1080 - PAD * 2, lines: 2, max: 88, min: 40, className: 'font-bold text-foreground tracking-tighter leading-none text-balance' }), position: 'absolute', left: 0, bottom: 0, opacity: headT, transform: `translateY(${(1 - headT) * 20}px)` }}>{after}</span>
        </div>
        <div style={{ display: 'flex', position: 'absolute', left: PAD, top: 280, opacity: headT }}>
          <span style={fit(note, { width: 1080 - PAD * 2, max: 26, min: 15, className: 'text-muted-foreground' })}>{note}</span>
        </div>

        {/* Table */}
        <div style={{ ...tw('flex bg-card border border-border rounded-3xl'), position: 'absolute', left: TABLE.x, top: TABLE.y + 20, width: TABLE.w, height: HEAD_H + features.length * ROW_H + 10 }} />
        {/* Free column glow */}
        <div style={{ display: 'flex', position: 'absolute', left: TABLE.x + LABEL_W + 8, top: TABLE.y + 28, width: COL_W - 16, height: HEAD_H + features.length * ROW_H - 6, borderRadius: 20, backgroundColor: alpha(hl, 0.1 * colT) }} />
        {/* Row highlight */}
        <div style={{ display: 'flex', position: 'absolute', left: TABLE.x + 8, top: rowY(feature) + 8, width: TABLE.w - 16, height: ROW_H - 16, borderRadius: 14, backgroundColor: alpha(hl, 0.14 * rowT) }} />

        {/* Plan headers */}
        {plans.slice(0, 3).map((p, j) => (
          <div key={j} style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', position: 'absolute', left: TABLE.x + LABEL_W + j * COL_W, top: TABLE.y + 46, width: COL_W }}>
            <span style={fit(p.name, { width: COL_W - 20, max: 24, min: 14, className: 'font-semibold text-foreground text-center' })}>{p.name}</span>
            <div style={{ display: 'flex', alignItems: 'baseline', marginTop: 6 }}>
              <span style={{ fontSize: 38, fontWeight: 700, letterSpacing: -1.5, color: c.foreground }}>{p.price}</span>
              <span style={{ fontSize: 16, color: c['muted-foreground'], marginLeft: 4 }}>/mo</span>
            </div>
          </div>
        ))}

        {features.map((f, i) => (
          <div key={i} style={{ display: 'flex', alignItems: 'center', position: 'absolute', left: TABLE.x, top: rowY(i), width: TABLE.w, height: ROW_H, borderTop: `1px solid ${c.border}` }}>
            <div style={{ display: 'flex', width: LABEL_W, paddingLeft: 36 }}>
              <span style={fit(f, { width: LABEL_W - 50, max: 24, min: 14, className: i === feature ? 'font-semibold text-foreground' : 'text-foreground' })}>{f}</span>
            </div>
            {[0, 1, 2].map((j) => {
              const inc = (INCLUDED[i] || [1, 1, 1])[j];
              const target = i === feature && j === 0;
              return (
                <div key={j} style={{ display: 'flex', width: COL_W, height: ROW_H, alignItems: 'center', justifyContent: 'center', position: 'relative' }}>
                  {inc ? (
                    <Check color={c.muted} ink={c.foreground} />
                  ) : target ? (
                    <div style={{ display: 'flex', position: 'relative', width: 40, height: 44, alignItems: 'center', justifyContent: 'center' }}>
                      <div style={{ display: 'flex', position: 'absolute', opacity: (1 - lockGone) + reset, transform: `translateY(${-lockOpen * 4 * (1 - reset)}px)` }}>
                        <svg width="30" height="36" viewBox="0 0 40 48">
                          <path d={`M12 ${22 - lockOpen * 9 * (1 - reset)} V14 A8 8 0 0 1 28 14 V${22 - lockOpen * 12 * (1 - reset)}`} stroke={c['muted-foreground']} strokeWidth="4.5" fill="none" strokeLinecap="round" />
                          <rect x="6" y="22" width="28" height="22" rx="6" fill={c['muted-foreground']} />
                        </svg>
                      </div>
                      {landed && (
                        <div style={{ display: 'flex', position: 'absolute', opacity: 1 - reset, transform: `scale(${pop})` }}>
                          <Check color={hl} ink={c['primary-foreground']} size={40} />
                        </div>
                      )}
                    </div>
                  ) : (
                    <div style={{ display: 'flex', width: 18, height: 3, borderRadius: 2, backgroundColor: c.border }} />
                  )}
                </div>
              );
            })}
          </div>
        ))}

        {/* Flying check */}
        {flying && (
          <div style={{ display: 'flex', position: 'absolute', left: tx - 20, top: ty - 20, transform: `scale(${1 + 0.35 * Math.sin(Math.PI * fly)})`, boxShadow: '0 12px 30px rgba(0,0,0,0.35)', borderRadius: 20 }}>
            <Check color={hl} ink={c['primary-foreground']} size={40} />
          </div>
        )}
      </div>
    </div>
  );
}
