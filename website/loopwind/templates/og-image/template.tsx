export const meta = {
  name: 'og-image',
  description: 'Light docs-style share image with a title, description and a small product panel on the right. Pass a cover image to replace the panel. Colours come from loopwind.json',
  type: 'image',
  size: { width: 1200, height: 630 },
  props: {
    title: 'string?',
    description: 'string?',
    cover: 'string?',
    brand: 'string?',
    section: 'string?',
    url: 'string?',
    updated: 'string?',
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

// Default right-hand panel when no cover image is passed: a small delivery log
function DeliveryLog({ accent, c }) {
  const INK = c.foreground;
  const MUTED = c['muted-foreground'];
  const SOFT = mix(c['muted-foreground'], c.card, 0.2);
  const LINE = c.border;
  const rows = [
    { n: '1', code: '503', note: 'Service unavailable', at: '0 s', ok: false },
    { n: '2', code: '503', note: 'Service unavailable', at: '+30 s', ok: false },
    { n: '3', code: '504', note: 'Gateway timeout', at: '+2 m', ok: false },
    { n: '4', code: '200', note: 'Delivered', at: '+8 m', ok: true },
  ];
  return (
    <div
      style={{
        display: 'flex',
        flexDirection: 'column',
        width: 400,
        borderRadius: 14,
        backgroundColor: c.card,
        border: `1px solid ${LINE}`,
        boxShadow: '0 1px 2px rgba(0,0,0,0.05)',
      }}
    >
      <div style={{ display: 'flex', flexDirection: 'column', padding: '22px 24px 18px' }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
          <span style={{ fontSize: 13, color: SOFT, letterSpacing: 0.8 }}>EVENT</span>
          <span style={{ fontSize: 13, color: mix(c['muted-foreground'], c.card, 0.4) }}>evt_8Kq2mT</span>
        </div>
        <span style={{ fontSize: 20, fontWeight: 700, color: INK, marginTop: 8, letterSpacing: -0.3 }}>invoice.paid</span>
      </div>
      {rows.map((r) => (
        <div key={r.n} style={{ display: 'flex', flexDirection: 'column' }}>
          <div style={{ display: 'flex', height: 1, backgroundColor: LINE }} />
          <div style={{ display: 'flex', alignItems: 'center', padding: '15px 24px' }}>
            <span style={{ fontSize: 14, color: mix(c['muted-foreground'], c.card, 0.4), width: 26 }}>{r.n}</span>
            <div
              style={{
                display: 'flex',
                justifyContent: 'center',
                width: 46,
                padding: '3px 0',
                borderRadius: 5,
                backgroundColor: r.ok ? accent : c.muted,
                border: r.ok ? `1px solid ${accent}` : `1px solid ${LINE}`,
              }}
            >
              <span style={{ fontSize: 13, fontWeight: 700, color: r.ok ? c['primary-foreground'] : MUTED }}>{r.code}</span>
            </div>
            <span style={{ fontSize: 15, color: r.ok ? INK : MUTED, marginLeft: 12, flex: 1 }}>{r.note}</span>
            <span style={{ fontSize: 14, color: SOFT }}>{r.at}</span>
          </div>
        </div>
      ))}
    </div>
  );
}

// Light documentation-style OG image: left text column, right visual panel.
export default function OGImage({
  tw,
  image,
  title = 'Webhooks that retry themselves',
  description = 'Failed deliveries back off and try again for up to 72 hours, with every attempt logged.',
  cover,
  brand = 'Tessel',
  section = 'Docs / Guides',
  url = 'tessel.dev/docs/webhooks',
  updated = 'Updated Nov 2026',
  accent,
  config,
}) {
  const c = config.colors;
  const INK = c.foreground;
  const MUTED = c['muted-foreground'];
  const SOFT = mix(c['muted-foreground'], c.background, 0.2);
  const LINE = c.border;
  // The 200 badge uses the accent prop with primary-foreground text, so it defaults to primary
  accent = accent || c.primary;
  return (
    <div style={{ ...tw('flex w-full h-full'), backgroundColor: c.background }}>
      {/* Left column */}
      <div style={{ display: 'flex', flexDirection: 'column', width: 640, padding: '56px 0 52px 64px' }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
          <svg width="28" height="28" viewBox="0 0 28 28">
            <rect x="0" y="0" width="28" height="28" rx="7" fill={INK} />
            <rect x="7" y="7" width="6" height="6" rx="1" fill={c.background} />
            <rect x="15" y="7" width="6" height="6" rx="1" fill={c.background} opacity="0.5" />
            <rect x="7" y="15" width="6" height="6" rx="1" fill={c.background} opacity="0.5" />
            <rect x="15" y="15" width="6" height="6" rx="1" fill={c.background} />
          </svg>
          <span style={{ fontSize: 24, fontWeight: 700, color: INK, letterSpacing: -0.5 }}>{brand}</span>
          <div style={{ display: 'flex', width: 1, height: 18, backgroundColor: c.border, marginLeft: 6, marginRight: 4 }} />
          <span style={{ fontSize: 20, color: MUTED }}>{section}</span>
        </div>

        <div style={{ display: 'flex', flex: 1 }} />

        <span style={{ fontSize: 64, fontWeight: 700, color: INK, lineHeight: 1.02, letterSpacing: -2.6, width: 540 }}>{title}</span>
        <span style={{ fontSize: 23, color: MUTED, lineHeight: 1.4, marginTop: 22, width: 500 }}>{description}</span>

        <div style={{ display: 'flex', flex: 1 }} />

        <div style={{ display: 'flex', width: 512, height: 1, backgroundColor: LINE }} />
        <div style={{ display: 'flex', justifyContent: 'space-between', width: 512, marginTop: 18 }}>
          <span style={{ fontSize: 18, color: INK }}>{url}</span>
          <span style={{ fontSize: 18, color: SOFT }}>{updated}</span>
        </div>
      </div>

      {/* Right panel */}
      {cover ? (
        <div style={{ display: 'flex', flex: 1 }}>
          <img src={image('cover')} style={{ width: '100%', height: '100%', objectFit: 'cover' }} />
        </div>
      ) : (
        <div
          style={{
            display: 'flex',
            flex: 1,
            alignItems: 'center',
            justifyContent: 'center',
            backgroundColor: c.muted,
            position: 'relative',
          }}
        >
          <div style={{ display: 'flex', position: 'absolute', left: 0, top: 0, width: 1, height: 630, backgroundColor: c.border }} />
          <DeliveryLog accent={accent} c={c} />
        </div>
      )}
    </div>
  );
}
