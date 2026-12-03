export const meta = {
  name: 'changelog-release-columns',
  description: 'A release sorted into three columns, New, Improved and Fixed: cards drop into their column one after another with a little bounce while each column count ticks up under the version title. At the end the cards fall away and the empty board loops.',
  type: 'video',
  size: { width: 1920, height: 1080 },
  video: { fps: 30, duration: 9 },
  props: {
    product: 'string?',
    version: 'string?',
    date: 'string?',
    newLabel: 'string?',
    improvedLabel: 'string?',
    fixedLabel: 'string?',
    items: {
      type: 'list',
      label: 'Changes',
      optional: true,
      min: 3,
      max: 12,
      item: { kind: { type: 'select', options: ['new', 'improved', 'fixed'] }, title: 'string', area: 'string?' },
    },
  },
};

const clamp = (v) => Math.max(0, Math.min(1, v));
const easeOut = (t) => 1 - Math.pow(1 - clamp(t), 3);
const easeIn = (t) => Math.pow(clamp(t), 2.2);
const backOut = (t) => {
  t = clamp(t);
  const s = 1.5;
  return 1 + (s + 1) * Math.pow(t - 1, 3) + s * Math.pow(t - 1, 2);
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

const defaultItems = [
  { kind: 'new', title: 'Recurring invoices', area: 'Billing' },
  { kind: 'improved', title: 'PDF export keeps your fonts', area: 'Documents' },
  { kind: 'fixed', title: 'Totals rounding on 3-decimal currencies', area: 'Billing' },
  { kind: 'new', title: 'Client portal with magic links', area: 'Clients' },
  { kind: 'improved', title: 'Search finds line items', area: 'Search' },
  { kind: 'fixed', title: 'Reminder emails sent twice', area: 'Email' },
  { kind: 'new', title: 'Stripe payouts in 30 currencies', area: 'Payments' },
  { kind: 'improved', title: 'Faster dashboard on big accounts', area: 'Dashboard' },
  { kind: 'fixed', title: 'Dark text on dark logos', area: 'Branding' },
];

export default function ChangelogReleaseColumns({
  tw,
  fit,
  frame,
  config,
  product = 'Tally',
  version = 'Release 5.8',
  date = 'December 2026',
  newLabel = 'New',
  improvedLabel = 'Improved',
  fixedLabel = 'Fixed',
  items = defaultItems,
}) {
  const c = config.colors;
  const hl = Math.abs(brightness(c.primary) - brightness(c.card)) > 0.2 ? c.primary : c.foreground;
  const ms = (frame / 30) * 1000;
  const list = items.slice(0, 12);
  const cols = [
    { kind: 'new', label: newLabel, dot: hl },
    { kind: 'improved', label: improvedLabel, dot: c.foreground },
    { kind: 'fixed', label: fixedLabel, dot: c['muted-foreground'] },
  ];
  const START = 900;
  const STEP = Math.min(520, 5200 / list.length);
  const OUT = 7900;
  const head = 1;
  const rule = mix(c.background, c.foreground, 0.1);
  const perCol = Math.max(...['new', 'improved', 'fixed'].map((k) => list.filter((x) => x.kind === k).length), 1);
  const GAP = 18;
  const CARD_H = Math.min(190, (640 - GAP * (perCol - 1)) / perCol);

  return (
    <div style={tw('flex flex-col w-full h-full bg-background px-[96px] pt-[80px] pb-[60px]')}>
      <div style={{ display: 'flex', alignItems: 'flex-end', justifyContent: 'space-between', opacity: head, transform: `translateY(${(1 - head) * 20}px)` }}>
        <div style={tw('flex flex-col')}>
          <span style={fit(product, { width: 700, max: 30, min: 18, className: 'font-bold text-muted-foreground' })}>{product}</span>
          <div style={{ display: 'flex', width: 1100, marginTop: 6 }}>
            <span style={fit(version, { width: 1100, max: 96, min: 48, className: 'font-bold tracking-tighter text-foreground', lineHeight: 1 })}>{version}</span>
          </div>
        </div>
        <span style={fit(date, { width: 500, max: 36, min: 18, className: 'text-muted-foreground' })}>{date}</span>
      </div>

      <div style={tw('flex flex-1 gap-8 mt-14')}>
        {cols.map((col, ci) => {
          const own = list.map((it, i) => ({ it, i })).filter((x) => x.it.kind === col.kind);
          const landed = own.filter((x, k) => ms >= START + x.i * STEP + 350 && ms < OUT + (own.length - 1 - k) * 70 + ci * 60 + 250).length;
          return (
            <div key={ci} style={{ display: 'flex', flexDirection: 'column', flex: 1, opacity: 1 }}>
              <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', paddingBottom: 18, borderBottom: `2px solid ${rule}` }}>
                <div style={tw('flex items-center gap-4')}>
                  <div style={{ display: 'flex', width: 14, height: 14, borderRadius: 7, backgroundColor: col.dot }} />
                  <span style={fit(col.label, { width: 380, max: 36, min: 20, className: 'font-bold tracking-tight text-foreground' })}>{col.label}</span>
                </div>
                <span style={{ fontSize: 34, fontWeight: 700, color: landed ? c.foreground : c['muted-foreground'] }}>{String(landed)}</span>
              </div>
              <div style={{ display: 'flex', flexDirection: 'column', position: 'relative', flex: 1, marginTop: 24, overflow: 'hidden' }}>
                {own.map((x, k) => {
                  const at = START + x.i * STEP;
                  const p = backOut((ms - at) / 520);
                  const vis = ms >= at ? clamp((ms - at) / 120) : 0;
                  const out = easeIn((ms - OUT - (own.length - 1 - k) * 70 - ci * 60) / 500);
                  const y = k * (CARD_H + GAP) - (1 - p) * 70 + out * 700;
                  const accent = col.kind === 'new';
                  return (
                    <div key={k} style={{ ...tw('flex flex-col justify-center absolute left-0 right-0 rounded-2xl bg-card border border-border px-7'), top: 0, height: CARD_H, opacity: vis * (1 - out), transform: `translateY(${y}px) rotate(${(1 - p) * (ci - 1) * 3 + out * (ci - 1) * 6}deg)`, boxShadow: '0 14px 30px rgba(0,0,0,0.18)' }}>
                      <div style={{ display: 'flex', position: 'absolute', left: 0, top: 26, width: 4, height: CARD_H - 52, borderRadius: 2, backgroundColor: accent ? hl : rule }} />
                      <span style={fit(x.it.title, { width: 470, lines: 2, max: 36, min: 18, className: 'font-bold tracking-tight text-card-foreground', lineHeight: 1.15 })}>{x.it.title}</span>
                      {x.it.area && <span style={{ fontSize: 24, color: c['muted-foreground'], marginTop: 10 }}>{x.it.area}</span>}
                    </div>
                  );
                })}
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}
