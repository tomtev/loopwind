export const meta = {
  name: 'product-launch-gallery',
  description: 'A clean launch-gallery image with a centered headline above a browser window showing an invoicing app\'s table and status pills',
  type: 'image',
  size: { width: 1270, height: 760 },
  props: {
    productName: 'string?',
    tagline: 'string?',
    subhead: 'string?',
    url: 'string?',
    accent: 'string?',
  },
};

const C = {
  page: '#fafaf9',
  ink: '#0c0a09',
  text: '#1c1917',
  muted: '#78716c',
  faint: '#a8a29e',
  line: '#e7e5e4',
  hair: '#f2f1ef',
};

function Mark({ size, color }) {
  return (
    <div style={{ display: 'flex', width: size, height: size, borderRadius: size * 0.28, backgroundColor: color, alignItems: 'center', justifyContent: 'center' }}>
      <svg width={size * 0.56} height={size * 0.56} viewBox="0 0 24 24" fill="none">
        <rect x="4" y="4" width="7" height="7" rx="1.5" fill="#fff" />
        <rect x="13" y="13" width="7" height="7" rx="1.5" fill="#fff" />
        <rect x="13" y="4" width="7" height="7" rx="1.5" fill="#fff" opacity="0.45" />
        <rect x="4" y="13" width="7" height="7" rx="1.5" fill="#fff" opacity="0.45" />
      </svg>
    </div>
  );
}

const STATUS = {
  Paid: { fg: '#15803d', bg: '#f0fdf4', dot: '#16a34a' },
  Sent: { fg: '#44403c', bg: '#f5f5f4', dot: '#a8a29e' },
  Overdue: { fg: '#b45309', bg: '#fffbeb', dot: '#d97706' },
  Draft: { fg: '#78716c', bg: '#ffffff', dot: '#d6d3d1' },
};

const COLS = [250, 130, 130, 130, 150];

function Row({ client, email, number, issued, due, amount, status, last }) {
  const s = STATUS[status];
  return (
    <div style={{ display: 'flex', alignItems: 'center', padding: '13px 28px', borderBottom: last ? 'none' : `1px solid ${C.hair}` }}>
      <div style={{ display: 'flex', alignItems: 'center', gap: 12, width: COLS[0] }}>
        <div style={{ display: 'flex', width: 30, height: 30, borderRadius: 15, backgroundColor: '#f0efed', alignItems: 'center', justifyContent: 'center' }}>
          <span style={{ fontSize: 12, fontWeight: 700, color: C.muted }}>{client[0]}</span>
        </div>
        <div style={{ display: 'flex', flexDirection: 'column' }}>
          <span style={{ fontSize: 14, color: C.text }}>{client}</span>
          <span style={{ fontSize: 12, color: C.faint }}>{email}</span>
        </div>
      </div>
      <span style={{ fontSize: 14, color: C.muted, width: COLS[1] }}>{number}</span>
      <span style={{ fontSize: 14, color: C.muted, width: COLS[2] }}>{issued}</span>
      <span style={{ fontSize: 14, color: C.muted, width: COLS[3] }}>{due}</span>
      <span style={{ fontSize: 14, fontWeight: 700, color: C.text, width: COLS[4] }}>{amount}</span>
      <div style={{ display: 'flex', flex: 1, justifyContent: 'flex-end' }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: 6, padding: '4px 10px', borderRadius: 999, backgroundColor: s.bg, border: `1px solid ${status === 'Draft' ? C.line : s.bg}` }}>
          <div style={{ display: 'flex', width: 6, height: 6, borderRadius: 3, backgroundColor: s.dot }} />
          <span style={{ fontSize: 12, color: s.fg }}>{status}</span>
        </div>
      </div>
    </div>
  );
}

export default function ProductLaunchGallery({
  tw,
  productName = 'Tessel',
  tagline = 'Invoices that get paid on time.',
  subhead = 'Send, track and reconcile in one quiet place.',
  url = 'app.tessel.so/invoices',
  accent = '#0c0a09',
}) {
  const rows = [
    { client: 'Northwind Studio', email: 'ap@northwind.studio', number: 'INV-0142', issued: 'Mar 02', due: 'Mar 16', amount: '$4,200.00', status: 'Paid' },
    { client: 'Brightline Labs', email: 'finance@brightline.io', number: 'INV-0141', issued: 'Feb 28', due: 'Mar 14', amount: '$1,850.00', status: 'Sent' },
    { client: 'Oakridge & Co.', email: 'hello@oakridge.co', number: 'INV-0140', issued: 'Feb 20', due: 'Mar 06', amount: '$960.00', status: 'Overdue' },
    { client: 'Fieldnote Press', email: 'books@fieldnote.press', number: 'INV-0139', issued: 'Feb 18', due: 'Mar 04', amount: '$3,125.00', status: 'Paid' },
    { client: 'Marlow Coffee', email: 'ops@marlow.coffee', number: 'INV-0138', issued: '—', due: '—', amount: '$640.00', status: 'Draft' },
  ];

  return (
    <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', width: '100%', height: '100%', backgroundColor: C.page, overflow: 'hidden' }}>
      {/* Header */}
      <div style={{ display: 'flex', alignItems: 'center', gap: 10, marginTop: 52, flexShrink: 0 }}>
        <Mark size={28} color={accent} />
        <span style={{ fontSize: 19, fontWeight: 700, color: C.ink, letterSpacing: -0.3 }}>{productName}</span>
      </div>
      <span style={{ fontSize: 56, fontWeight: 700, color: C.ink, marginTop: 26, letterSpacing: -2.4, lineHeight: 1.1, flexShrink: 0 }}>{tagline}</span>
      <span style={{ fontSize: 21, color: C.muted, marginTop: 16, letterSpacing: -0.2, flexShrink: 0 }}>{subhead}</span>

      {/* Browser window, cropped by the bottom edge */}
      <div
        style={{
          display: 'flex',
          flexDirection: 'column',
          width: 1060,
          height: 560,
          flexShrink: 0,
          marginTop: 44,
          borderRadius: 14,
          backgroundColor: '#ffffff',
          border: `1px solid ${C.line}`,
          boxShadow: '0 1px 2px rgba(0,0,0,0.04), 0 12px 32px rgba(0,0,0,0.06)',
          overflow: 'hidden',
        }}
      >
        {/* Chrome */}
        <div style={{ display: 'flex', alignItems: 'center', height: 42, padding: '0 16px', backgroundColor: '#fafaf9', borderBottom: `1px solid ${C.line}` }}>
          <div style={{ display: 'flex', gap: 7, width: 200 }}>
            <div style={{ display: 'flex', width: 11, height: 11, borderRadius: 6, backgroundColor: '#e2e0dd' }} />
            <div style={{ display: 'flex', width: 11, height: 11, borderRadius: 6, backgroundColor: '#e2e0dd' }} />
            <div style={{ display: 'flex', width: 11, height: 11, borderRadius: 6, backgroundColor: '#e2e0dd' }} />
          </div>
          <div style={{ display: 'flex', flex: 1, justifyContent: 'center' }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: 6, width: 340, height: 26, borderRadius: 7, backgroundColor: '#f0efed', justifyContent: 'center' }}>
              <svg width="11" height="11" viewBox="0 0 24 24" fill="none">
                <rect x="5" y="11" width="14" height="10" rx="2" stroke={C.faint} strokeWidth="2.4" />
                <path d="M8 11V8a4 4 0 0 1 8 0v3" stroke={C.faint} strokeWidth="2.4" />
              </svg>
              <span style={{ fontSize: 12, color: C.muted }}>{url}</span>
            </div>
          </div>
          <div style={{ display: 'flex', width: 200 }} />
        </div>

        {/* Page header */}
        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', padding: '24px 28px 0' }}>
          <div style={{ display: 'flex', flexDirection: 'column' }}>
            <span style={{ fontSize: 22, fontWeight: 700, color: C.ink, letterSpacing: -0.5 }}>Invoices</span>
            <span style={{ fontSize: 13, color: C.muted, marginTop: 3 }}>$10,775.00 outstanding · 3 due this week</span>
          </div>
          <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: 8, padding: '8px 12px', borderRadius: 8, border: `1px solid ${C.line}` }}>
              <svg width="13" height="13" viewBox="0 0 24 24" fill="none">
                <circle cx="11" cy="11" r="7" stroke={C.muted} strokeWidth="2.2" />
                <path d="M20 20l-4-4" stroke={C.muted} strokeWidth="2.2" strokeLinecap="round" />
              </svg>
              <span style={{ fontSize: 13, color: C.faint }}>Search</span>
              <div style={{ display: 'flex', marginLeft: 26, padding: '1px 6px', borderRadius: 4, border: `1px solid ${C.line}` }}>
                <span style={{ fontSize: 11, color: C.faint }}>/</span>
              </div>
            </div>
            <div style={{ display: 'flex', alignItems: 'center', gap: 6, padding: '8px 14px', borderRadius: 8, backgroundColor: accent }}>
              <svg width="12" height="12" viewBox="0 0 24 24" fill="none">
                <path d="M12 5v14M5 12h14" stroke="#fff" strokeWidth="2.6" strokeLinecap="round" />
              </svg>
              <span style={{ fontSize: 13, fontWeight: 700, color: '#fff' }}>New invoice</span>
            </div>
          </div>
        </div>

        {/* Tabs */}
        <div style={{ display: 'flex', gap: 24, padding: '20px 28px 0', borderBottom: `1px solid ${C.line}` }}>
          {[['All', 24, true], ['Draft', 3], ['Sent', 8], ['Overdue', 1], ['Paid', 12]].map(([label, n, on]) => (
            <div key={label} style={{ display: 'flex', alignItems: 'center', gap: 6, paddingBottom: 10, borderBottom: on ? `2px solid ${C.ink}` : '2px solid transparent' }}>
              <span style={{ fontSize: 13, color: on ? C.ink : C.muted, fontWeight: on ? 700 : 400 }}>{label}</span>
              <span style={{ fontSize: 12, color: C.faint }}>{n}</span>
            </div>
          ))}
        </div>

        {/* Table */}
        <div style={{ display: 'flex', padding: '10px 28px', backgroundColor: '#fcfcfb', borderBottom: `1px solid ${C.hair}` }}>
          {['Client', 'Number', 'Issued', 'Due', 'Amount'].map((h, i) => (
            <span key={h} style={{ fontSize: 12, color: C.faint, width: COLS[i] }}>{h}</span>
          ))}
          <div style={{ display: 'flex', flex: 1, justifyContent: 'flex-end' }}>
            <span style={{ fontSize: 12, color: C.faint }}>Status</span>
          </div>
        </div>
        {rows.map((r, i) => (
          <Row key={r.number} {...r} last={i === rows.length - 1} />
        ))}
      </div>
    </div>
  );
}
