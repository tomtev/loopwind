export const meta = {
  name: 'changelog-card-deal',
  description: 'Release notes dealt like cards: each change flies up from below and lands on a growing stack, pushing the earlier cards back so their edges peek out above it. When the hand is complete the stack is swept away and the deal starts again, so it loops.',
  type: 'video',
  size: { width: 1080, height: 1350 },
  video: { fps: 30, duration: 9 },
  props: {
    product: 'string?',
    title: 'string?',
    date: 'string?',
    cards: {
      type: 'list',
      label: 'Changes',
      optional: true,
      min: 2,
      max: 6,
      item: { label: 'string', title: 'string', text: { type: 'text', optional: true }, author: { type: 'string', optional: true } },
    },
  },
};

const clamp = (v) => Math.max(0, Math.min(1, v));
const easeOut = (t) => 1 - Math.pow(1 - clamp(t), 3);
const easeBack = (t) => {
  t = clamp(t);
  const c1 = 1.4;
  return 1 + (c1 + 1) * Math.pow(t - 1, 3) + c1 * Math.pow(t - 1, 2);
};
const easeIn = (t) => Math.pow(clamp(t), 2.2);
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

const defaultCards = [
  { label: 'New', title: 'Recurring invoices', text: 'Set a schedule once and Ledgerly sends, chases and reconciles every month.', author: 'Maya Lind' },
  { label: 'New', title: 'Multi-currency payouts', text: 'Get paid in 32 currencies and settle to your local account at the mid-market rate.', author: 'Omar Haddad' },
  { label: 'Improved', title: 'Faster bank sync', text: 'Transactions now arrive within a minute of hitting your bank, not overnight.', author: 'Jun Park' },
  { label: 'Improved', title: 'Cleaner PDF exports', text: 'Line items, taxes and notes line up on every page, in every language.', author: 'Ines Duarte' },
  { label: 'Fixed', title: 'Rounding on partial refunds', text: 'Refunds split across several items now add up to the cent.', author: 'Theo Brandt' },
];

const initials = (n) => String(n || '').split(' ').filter(Boolean).slice(0, 2).map((w) => w[0]).join('').toUpperCase();

export default function ChangelogCardDeal({
  tw,
  fit,
  frame,
  config,
  product = 'Ledgerly',
  title = 'Release notes 4.2',
  date = 'November 2026',
  cards = defaultCards,
}) {
  const c = config.colors;
  const hl = Math.abs(brightness(c.primary) - brightness(c.card)) > 0.2 ? c.primary : c.foreground;
  const hlBg = Math.abs(brightness(c.primary) - brightness(c.background)) > 0.2 ? c.primary : c.foreground;
  const list = cards.slice(0, 6);
  const n = list.length;
  const TOTAL = 270;
  const f = frame % TOTAL;
  const START = 2;
  const SWEEP = 242; // stack leaves
  const GAPF = Math.floor((SWEEP - 26 - START) / n);
  const FLY = 20;
  const landAt = (i) => START + i * GAPF + FLY;
  const dealt = list.filter((_, i) => f >= START + i * GAPF).length;
  const sweep = easeIn((f - SWEEP) / 24);

  const CW = 840;
  const CH = 640;
  const stackTop = 540;

  // How many cards have landed on top of card i (eased, so the stack slides back smoothly)
  const above = (i) => {
    let k = 0;
    for (let j = i + 1; j < n; j++) k += easeOut((f - landAt(j) + 4) / 14);
    return k;
  };

  const rule = mix(c.background, c.foreground, 0.14);

  return (
    <div style={tw('flex flex-col w-full h-full bg-background relative overflow-hidden')}>
      {/* Header */}
      <div style={{ ...tw('flex flex-col absolute'), left: 120, top: 110, width: CW }}>
        <div style={tw('flex items-center gap-3')}>
          <div style={{ display: 'flex', width: 30, height: 30, borderRadius: 8, backgroundColor: hlBg, alignItems: 'center', justifyContent: 'center' }}>
            <div style={{ display: 'flex', width: 12, height: 12, borderRadius: 3, backgroundColor: c.background, transform: 'rotate(45deg)' }} />
          </div>
          <span style={fit(product, { width: 400, max: 30, min: 18, className: 'font-bold text-foreground' })}>{product}</span>
        </div>
        <div style={{ display: 'flex', width: CW, marginTop: 34 }}>
          <span style={fit(title, { width: CW, lines: 2, max: 88, min: 44, className: 'font-bold tracking-tight text-foreground', lineHeight: 1.02 })}>{title}</span>
        </div>
        <div style={{ display: 'flex', alignItems: 'center', gap: 16, marginTop: 14 }}>
          <span style={fit(date, { width: 400, max: 30, min: 18, className: 'text-muted-foreground' })}>{date}</span>
        </div>
      </div>

      {/* Stack */}
      {list.map((card, i) => {
        const t0 = START + i * GAPF;
        if (f < t0) return null;
        const fl = easeBack((f - t0) / FLY);
        const k = above(i);
        const rot = (i % 2 === 0 ? -1.6 : 1.4) * (1 - Math.min(k, 1) * 0.3);
        const flyY = (1 - fl) * 900;
        const flyX = (1 - fl) * (i % 2 === 0 ? 160 : -160);
        const flyR = (1 - fl) * (i % 2 === 0 ? 14 : -14);
        const y = stackTop - k * 38 + flyY + sweep * 40 * (n - i);
        const x = 120 + flyX - sweep * 1300;
        const s = 1 - Math.min(k, 4) * 0.045;
        const shade = Math.min(k, 3) * 0.12;
        return (
          <div
            key={i}
            style={{
              ...tw('flex flex-col absolute bg-card rounded-[36px] border border-border'),
              left: x,
              top: y,
              width: CW,
              height: CH,
              padding: 56,
              transform: `rotate(${rot + flyR + sweep * -8}deg) scale(${s})`,
              transformOrigin: '50% 0%',
              boxShadow: '0 30px 60px rgba(0,0,0,0.28)',
            }}
          >
            <div style={tw('flex items-center justify-between')}>
              <span style={fit(card.label, { width: 400, max: 32, min: 18, className: 'font-bold', style: { color: hl } })}>{card.label}</span>
              <span style={{ fontSize: 28, color: c['muted-foreground'] }}>{`${String(i + 1).padStart(2, '0')} / ${String(n).padStart(2, '0')}`}</span>
            </div>
            <div style={{ display: 'flex', width: CW - 112, height: 150, marginTop: 30, alignItems: 'flex-start' }}>
              <span style={fit(card.title, { width: CW - 112, height: 150, lines: 2, max: 68, min: 34, className: 'font-bold tracking-tight text-card-foreground', lineHeight: 1.06 })}>{card.title}</span>
            </div>
            <div style={{ display: 'flex', width: CW - 112, height: 170, marginTop: 14 }}>
              <span style={fit(card.text || '', { width: CW - 112, height: 170, lines: 3, max: 32, min: 18, className: 'text-muted-foreground', lineHeight: 1.35 })}>{card.text || ''}</span>
            </div>
            <div style={tw('flex flex-1 items-end')}>
              <div style={{ display: 'flex', alignItems: 'center', gap: 16, width: '100%', paddingTop: 24, borderTop: `2px solid ${rule}` }}>
                <div style={{ display: 'flex', width: 48, height: 48, borderRadius: 24, backgroundColor: mix(c.card, c.foreground, 0.12), alignItems: 'center', justifyContent: 'center' }}>
                  <span style={{ fontSize: 18, fontWeight: 700, color: c.foreground }}>{initials(card.author)}</span>
                </div>
                <span style={fit(card.author || '', { width: 500, max: 26, min: 16, className: 'text-card-foreground' })}>{card.author || ''}</span>
              </div>
            </div>
            {/* Cards further back dim a little */}
            <div style={{ display: 'flex', position: 'absolute', left: 0, top: 0, right: 0, bottom: 0, borderRadius: 36, backgroundColor: c.background, opacity: shade }} />
          </div>
        );
      })}

      {/* Deal progress */}
      <div style={{ ...tw('flex absolute items-center'), left: 120, bottom: 110, gap: 12 }}>
        {list.map((_, i) => {
          const on = easeOut((f - landAt(i) + FLY) / 10) * (1 - sweep);
          return <div key={i} style={{ display: 'flex', width: 56, height: 8, borderRadius: 4, backgroundColor: mix(rule, hlBg, on) }} />;
        })}
        <span style={{ fontSize: 26, color: c['muted-foreground'], marginLeft: 12 }}>{`${Math.max(0, Math.min(n, sweep > 0.5 ? 0 : dealt))} of ${n} changes`}</span>
      </div>
    </div>
  );
}
