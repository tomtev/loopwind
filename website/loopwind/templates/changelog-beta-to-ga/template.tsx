export const meta = {
  name: 'changelog-beta-to-ga',
  description: 'A beta-to-GA graduation: the graduation criteria tick off one by one, then the solid Beta label flips over to Generally available and the beta numbers count up below. Everything fades out at the end, so it loops.',
  type: 'video',
  size: { width: 1080, height: 1080 },
  video: { fps: 30, duration: 9 },
  props: {
    product: 'string?',
    feature: 'string?',
    before: 'string?',
    after: 'string?',
    criteria: 'string[]?',
    stats: {
      type: 'list',
      label: 'Stats',
      optional: true,
      max: 3,
      item: { value: 'number', decimals: 'number?', suffix: 'string?', label: 'string' },
    },
  },
};

const clamp = (v) => Math.max(0, Math.min(1, v));
const easeOut = (t) => 1 - Math.pow(1 - clamp(t), 3);
const easeIn = (t) => Math.pow(clamp(t), 2.2);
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

const defaultCriteria = ['99.99% uptime for 90 days', 'Stable API, versioned and documented', 'SOC 2 controls cover every run', 'Support on every plan'];
const defaultStats = [
  { value: 12400, label: 'teams in the beta' },
  { value: 3.1, decimals: 1, suffix: 'M', label: 'workflow runs' },
  { value: 840, label: 'pieces of feedback' },
];

export default function ChangelogBetaToGa({
  tw,
  fit,
  frame,
  count,
  config,
  product = 'Orbitflow',
  feature = 'Workflows',
  before = 'Beta',
  after = 'Generally available',
  criteria = defaultCriteria,
  stats = defaultStats,
}) {
  const c = config.colors;
  const hl = Math.abs(brightness(c.primary) - brightness(c.background)) > 0.2 ? c.primary : c.foreground;
  const hlFg = hl === c.primary ? c['primary-foreground'] : c.background;
  const hlCard = Math.abs(brightness(c.primary) - brightness(c.card)) > 0.2 ? c.primary : c['card-foreground'];
  const hlCardFg = hlCard === c.primary ? c['primary-foreground'] : c.card;
  const ms = (frame / 30) * 1000;
  const list = criteria.slice(0, 5);
  const rule = mix(c.card, c.foreground, 0.12);

  const at = (s, d = 600) => easeOut((ms - s) / d);
  const CHECK0 = 1100;
  const CHECK = 480;
  const flipAt = CHECK0 + list.length * CHECK + 250;
  const flip = clamp((ms - flipAt) / 520);
  const outBeta = 1 - easeIn(flip * 2); // first half: beta folds away
  const inGa = easeOut(flip * 2 - 1); // second half: GA unfolds
  const statsAt = flipAt + 600;
  const OUT = 8350;
  const gOut = 1 - inOut((ms - OUT) / 550);
  const gScale = 1 - 0.03 * inOut((ms - OUT) / 550);

  return (
    <div style={tw('flex w-full h-full bg-background')}>
      <div style={{ ...tw('flex flex-col w-full h-full px-[88px] py-[80px]'), opacity: gOut, transform: `scale(${gScale})` }}>
        <div style={{ ...tw('flex items-center gap-3'), opacity: at(0) }}>
          <div style={{ display: 'flex', width: 30, height: 30, borderRadius: 15, backgroundColor: c.foreground, alignItems: 'center', justifyContent: 'center' }}>
            <div style={{ display: 'flex', width: 12, height: 12, borderRadius: 6, backgroundColor: c.background }} />
          </div>
          <span style={fit(product, { width: 400, max: 26, min: 16, className: 'font-bold text-foreground' })}>{product}</span>
        </div>

        {/* Feature name + label */}
        <div style={{ ...tw('flex mt-14'), width: 904, opacity: at(120, 700), transform: `translateY(${(1 - at(120, 700)) * 30}px)` }}>
          <span style={fit(feature, { width: 904, max: 150, min: 60, className: 'font-bold tracking-tighter text-foreground', lineHeight: 1 })}>{feature}</span>
        </div>
        <div style={{ ...tw('flex relative mt-6'), height: 64, opacity: at(300, 600) }}>
          <div style={{ display: 'flex', position: 'absolute', left: 0, top: 0, height: 64, alignItems: 'center', padding: '0 26px', borderRadius: 14, backgroundColor: c.muted, transform: `scaleY(${outBeta})`, opacity: outBeta > 0 ? 1 : 0 }}>
            <span style={fit(before, { width: 400, max: 30, min: 18, className: 'font-bold text-muted-foreground' })}>{before}</span>
          </div>
          <div style={{ display: 'flex', position: 'absolute', left: 0, top: 0, height: 64, alignItems: 'center', gap: 14, padding: '0 26px', borderRadius: 14, backgroundColor: hl, transform: `scaleY(${inGa})`, opacity: inGa > 0 ? 1 : 0, boxShadow: '0 16px 36px rgba(0,0,0,0.25)' }}>
            <svg width="26" height="26" viewBox="0 0 24 24">
              <path d="M5 12.5 L10 17.5 L19 7" stroke={hlFg} strokeWidth="3.2" fill="none" strokeLinecap="round" strokeLinejoin="round" />
            </svg>
            <span style={{ ...fit(after, { width: 700, max: 30, min: 18, className: 'font-bold' }), color: hlFg }}>{after}</span>
          </div>
        </div>

        {/* Criteria */}
        <div style={{ ...tw('flex flex-col mt-14 rounded-3xl bg-card border border-border px-9 py-4'), opacity: at(500, 700), transform: `translateY(${(1 - at(500, 700)) * 30}px)` }}>
          {list.map((t, i) => {
            const d = easeOut((ms - CHECK0 - i * CHECK) / 320);
            return (
              <div key={i} style={{ display: 'flex', alignItems: 'center', gap: 20, height: 66, borderTop: i ? `1px solid ${rule}` : 'none' }}>
                <div style={{ display: 'flex', position: 'relative', width: 32, height: 32, alignItems: 'center', justifyContent: 'center' }}>
                  <div style={{ display: 'flex', position: 'absolute', width: 32, height: 32, borderRadius: 9, backgroundColor: rule }} />
                  <div style={{ display: 'flex', position: 'absolute', width: 32, height: 32, borderRadius: 9, backgroundColor: hlCard, transform: `scale(${0.6 + 0.4 * d})`, opacity: d }} />
                  <svg width="20" height="20" viewBox="0 0 24 24" style={{ opacity: d }}>
                    <path d="M5 12.5 L10 17.5 L19 7" stroke={hlCardFg} strokeWidth="3.4" fill="none" strokeLinecap="round" strokeLinejoin="round" strokeDasharray="24" strokeDashoffset={24 * (1 - d)} />
                  </svg>
                </div>
                <span style={{ ...fit(t, { width: 760, max: 28, min: 16, className: 'font-bold' }), color: mix(c['muted-foreground'], c['card-foreground'], d) }}>{t}</span>
              </div>
            );
          })}
        </div>

        <div style={tw('flex flex-1')} />
        {/* Stats */}
        <div style={tw('flex')}>
          {stats.slice(0, 3).map((s, i) => {
            const a = at(statsAt + i * 120, 600);
            return (
              <div key={i} style={{ ...tw('flex flex-col flex-1'), opacity: a, transform: `translateY(${(1 - a) * 20}px)` }}>
                <div style={{ display: 'flex', fontSize: 60, fontWeight: 700, letterSpacing: -2, lineHeight: 1, color: i === 0 ? hl : c.foreground }}>
                  {count(s.value, { start: statsAt + i * 120, duration: 1500, decimals: s.decimals || 0, suffix: s.suffix || '' })}
                </div>
                <span style={{ ...fit(s.label, { width: 280, max: 22, min: 13, className: 'text-muted-foreground' }), marginTop: 10 }}>{s.label}</span>
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
}
