export const meta = {
  name: 'linkedin-banner',
  description: 'A light company banner pairing a confident headline with a small reconciled-payouts card, clear of the profile photo. Colours come from loopwind.json',
  type: 'image',
  size: { width: 1584, height: 396 },
  props: {
    brand: 'string?',
    headline: 'string?',
    facts: 'string[]?',
    rows: { type: 'list', label: 'Rows', optional: true, min: 1, max: 6, item: { id: 'string', amount: 'string' } },
    accent: 'string?',
  },
};

// Mix two hex colours: t=0 → a, t=1 → b (non-hex colours are returned as a)
function mix(a, b, t) {
  const p = (h) => {
    const x = String(h).replace('#', '');
    const f = x.length === 3 ? x.split('').map((v) => v + v).join('') : x;
    return /^[0-9a-f]{6}$/i.test(f) ? [0, 2, 4].map((i) => parseInt(f.slice(i, i + 2), 16)) : null;
  };
  const [x, y] = [p(a), p(b)];
  if (!x || !y) return a;
  return '#' + x.map((v, i) => Math.round(v + (y[i] - v) * t).toString(16).padStart(2, '0')).join('');
}

// Perceived brightness 0-1 of a hex colour (non-hex colours count as light)
function brightness(color) {
  const h = String(color || '').replace('#', '');
  if (!/^[0-9a-f]{3}([0-9a-f]{3})?$/i.test(h)) return 1;
  const f = h.length === 3 ? h.split('').map((x) => x + x).join('') : h;
  const [r, g, b] = [0, 2, 4].map((i) => parseInt(f.slice(i, i + 2), 16) / 255);
  return 0.299 * r + 0.587 * g + 0.114 * b;
}

function Check({ color, ink }) {
  return (
    <svg width="18" height="18" viewBox="0 0 18 18">
      <circle cx="9" cy="9" r="9" fill={color} />
      <path d="M5 9.4 L7.8 12 L13 6.4" stroke={ink} strokeWidth="1.9" fill="none" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  );
}

// Light LinkedIn banner. The left ~500px is left empty for the profile photo / logo overlap.
export default function LinkedinBanner({
  tw,
  brand = 'Ledgerline',
  headline = 'Marketplace payouts, reconciled before month-end.',
  facts = ['SOC 2 Type II', '140+ marketplaces', 'ledgerline.com'],
  rows = [
    { id: 'Payout 48213', amount: '€12,480.00' },
    { id: 'Payout 48214', amount: '€3,915.20' },
    { id: 'Payout 48215', amount: '€27,006.75' },
  ],
  accent,
  config,
}) {
  const c = config.colors;
  const INK = c.foreground;
  const MUTED = c['muted-foreground'];
  const SOFT = mix(c['muted-foreground'], c.background, 0.2);
  const LINE = c.border;
  // Accent: the prop, else primary when it stands out on the background, else the text colour
  // Ink on top of the accent colour
  const onAccent = accent ? c.card : Math.abs(brightness(c.primary) - brightness(c.background)) > 0.25 ? c['primary-foreground'] : c.background;
  accent = accent || (Math.abs(brightness(c.primary) - brightness(c.background)) > 0.25 ? c.primary : c.foreground);
  return (
    <div style={{ ...tw('flex w-full h-full'), backgroundColor: c.background, position: 'relative' }}>
      {/* Hairline grid: quiet structure in the empty left area */}
      {[132, 264].map((y) => (
        <div key={y} style={{ display: 'flex', position: 'absolute', left: 0, top: y, width: 520, height: 1, backgroundColor: LINE }} />
      ))}
      <div style={{ display: 'flex', position: 'absolute', left: 520, top: 0, width: 1, height: 396, backgroundColor: LINE }} />

      {/* Headline */}
      <div style={{ display: 'flex', flexDirection: 'column', position: 'absolute', left: 580, top: 70, width: 520 }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
          <svg width="22" height="22" viewBox="0 0 22 22">
            <rect x="0" y="0" width="22" height="22" rx="5" fill={INK} />
            <path d="M6 6 V16 H16" stroke={c.background} strokeWidth="2.4" fill="none" strokeLinecap="round" strokeLinejoin="round" />
          </svg>
          <span style={{ fontSize: 20, fontWeight: 700, color: INK, letterSpacing: -0.4 }}>{brand}</span>
        </div>
        <span style={{ fontSize: 46, fontWeight: 700, color: INK, lineHeight: 1.06, letterSpacing: -1.8, marginTop: 28 }}>
          {headline}
        </span>
        <div style={{ display: 'flex', alignItems: 'center', gap: 14, marginTop: 28 }}>
          {facts.map((f, i) => (
            <div key={f} style={{ display: 'flex', alignItems: 'center', gap: 14 }}>
              {i > 0 && <div style={{ display: 'flex', width: 1, height: 14, backgroundColor: c.border }} />}
              <span style={{ fontSize: 17, color: MUTED }}>{f}</span>
            </div>
          ))}
        </div>
      </div>

      {/* Ledger card */}
      <div
        style={{
          display: 'flex',
          flexDirection: 'column',
          position: 'absolute',
          left: 1150,
          top: 70,
          width: 370,
          borderRadius: 14,
          backgroundColor: c.card,
          border: `1px solid ${LINE}`,
          boxShadow: '0 1px 2px rgba(0,0,0,0.05)',
        }}
      >
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', padding: '16px 20px' }}>
          <span style={{ fontSize: 14, color: SOFT, letterSpacing: 0.6 }}>TODAY</span>
          <span style={{ fontSize: 14, color: accent, fontWeight: 700 }}>3 of 3 matched</span>
        </div>
        {rows.map((r) => (
          <div
            key={r.id}
            style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', padding: '15px 20px', borderTop: `1px solid ${LINE}` }}
          >
            <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
              <Check color={accent} ink={onAccent} />
              <span style={{ fontSize: 16, color: c['card-foreground'] }}>{r.id}</span>
            </div>
            <span style={{ fontSize: 16, color: c['card-foreground'], fontWeight: 700 }}>{r.amount}</span>
          </div>
        ))}
      </div>
    </div>
  );
}
