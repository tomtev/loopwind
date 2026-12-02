export const meta = {
  name: 'linkedin-banner',
  description: 'A light company banner pairing a confident headline with a small reconciled-payouts card, clear of the profile photo',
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

function Check({ color }) {
  return (
    <svg width="18" height="18" viewBox="0 0 18 18">
      <circle cx="9" cy="9" r="9" fill={color} />
      <path d="M5 9.4 L7.8 12 L13 6.4" stroke="#ffffff" strokeWidth="1.9" fill="none" strokeLinecap="round" strokeLinejoin="round" />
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
  accent = '#16a34a',
}) {
  const line = '#e2e1de';
  return (
    <div style={{ ...tw('flex w-full h-full'), backgroundColor: '#f5f5f4', position: 'relative' }}>
      {/* Hairline grid: quiet structure in the empty left area */}
      {[132, 264].map((y) => (
        <div key={y} style={{ display: 'flex', position: 'absolute', left: 0, top: y, width: 520, height: 1, backgroundColor: line }} />
      ))}
      <div style={{ display: 'flex', position: 'absolute', left: 520, top: 0, width: 1, height: 396, backgroundColor: line }} />

      {/* Headline */}
      <div style={{ display: 'flex', flexDirection: 'column', position: 'absolute', left: 580, top: 70, width: 520 }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
          <svg width="22" height="22" viewBox="0 0 22 22">
            <rect x="0" y="0" width="22" height="22" rx="5" fill="#0a0a0a" />
            <path d="M6 6 V16 H16" stroke="#f5f5f4" strokeWidth="2.4" fill="none" strokeLinecap="round" strokeLinejoin="round" />
          </svg>
          <span style={{ fontSize: 20, fontWeight: 700, color: '#0a0a0a', letterSpacing: -0.4 }}>{brand}</span>
        </div>
        <span style={{ fontSize: 46, fontWeight: 700, color: '#0a0a0a', lineHeight: 1.06, letterSpacing: -1.8, marginTop: 28 }}>
          {headline}
        </span>
        <div style={{ display: 'flex', alignItems: 'center', gap: 14, marginTop: 28 }}>
          {facts.map((f, i) => (
            <div key={f} style={{ display: 'flex', alignItems: 'center', gap: 14 }}>
              {i > 0 && <div style={{ display: 'flex', width: 1, height: 14, backgroundColor: '#c7c5c0' }} />}
              <span style={{ fontSize: 17, color: '#57534e' }}>{f}</span>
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
          backgroundColor: '#ffffff',
          border: `1px solid ${line}`,
          boxShadow: '0 1px 2px rgba(0,0,0,0.05)',
        }}
      >
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', padding: '16px 20px' }}>
          <span style={{ fontSize: 14, color: '#78716c', letterSpacing: 0.6 }}>TODAY</span>
          <span style={{ fontSize: 14, color: accent, fontWeight: 700 }}>3 of 3 matched</span>
        </div>
        {rows.map((r) => (
          <div
            key={r.id}
            style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', padding: '15px 20px', borderTop: `1px solid ${line}` }}
          >
            <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
              <Check color={accent} />
              <span style={{ fontSize: 16, color: '#1c1917' }}>{r.id}</span>
            </div>
            <span style={{ fontSize: 16, color: '#1c1917', fontWeight: 700 }}>{r.amount}</span>
          </div>
        ))}
      </div>
    </div>
  );
}
