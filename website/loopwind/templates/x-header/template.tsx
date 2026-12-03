export const meta = {
  name: 'x-header',
  description: 'A light, editorial X/Twitter profile header with a headline column and a product note card, keeping the profile-photo corner clear. Colours come from loopwind.json',
  type: 'image',
  size: { width: 1500, height: 500 },
  props: {
    brand: 'string?',
    headline: 'string?',
    subline: 'string?',
    url: 'string?',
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

// Light, editorial X header. The bottom-left corner (profile photo) is left empty.
export default function XHeader({
  tw,
  brand = 'Fieldnote',
  headline = 'Research notes that keep their context.',
  subline = 'Interviews, highlights and decisions in one shared notebook.',
  url = 'fieldnote.app',
  accent,
  config,
}) {
  const c = config.colors;
  const INK = c.foreground;
  const MUTED = c['muted-foreground'];
  const SOFT = mix(c['muted-foreground'], c.background, 0.2);
  const LINE = c.border;
  // Accent: the prop, else primary when it stands out on the background, else the text colour
  accent = accent || (Math.abs(brightness(c.primary) - brightness(c.background)) > 0.25 ? c.primary : c.foreground);
  return (
    <div style={{ ...tw('flex w-full h-full'), backgroundColor: c.background, position: 'relative' }}>
      {/* Hairline grid */}
      {[500, 1120].map((x) => (
        <div key={x} style={{ display: 'flex', position: 'absolute', left: x, top: 0, width: 1, height: 500, backgroundColor: LINE }} />
      ))}
      <div style={{ display: 'flex', position: 'absolute', left: 0, top: 112, width: 1500, height: 1, backgroundColor: LINE }} />

      {/* Top row: wordmark + meta */}
      <div style={{ display: 'flex', position: 'absolute', left: 64, top: 44, alignItems: 'center', gap: 14 }}>
        <svg width="30" height="30" viewBox="0 0 30 30">
          <rect x="1" y="1" width="28" height="28" rx="7" fill={INK} />
          <path d="M10 9h11M10 15h8M10 21h5" stroke={c.background} strokeWidth="2.4" strokeLinecap="round" />
        </svg>
        <span style={{ fontSize: 26, fontWeight: 700, color: INK, letterSpacing: -0.6 }}>{brand}</span>
      </div>
      <div style={{ display: 'flex', position: 'absolute', left: 540, top: 50, alignItems: 'center', gap: 10 }}>
        <div style={{ display: 'flex', width: 8, height: 8, borderRadius: 4, backgroundColor: accent }} />
        <span style={{ fontSize: 18, color: MUTED, letterSpacing: 0.2 }}>Public beta</span>
      </div>
      <span style={{ display: 'flex', position: 'absolute', left: 1160, top: 50, fontSize: 18, color: MUTED }}>{url}</span>

      {/* Headline column */}
      <div style={{ display: 'flex', flexDirection: 'column', position: 'absolute', left: 540, top: 168, width: 540 }}>
        <span style={{ fontSize: 58, fontWeight: 700, color: INK, lineHeight: 1.04, letterSpacing: -2.4 }}>{headline}</span>
        <span style={{ fontSize: 22, color: MUTED, lineHeight: 1.4, marginTop: 24, width: 440 }}>{subline}</span>
      </div>

      {/* Note card */}
      <div
        style={{
          display: 'flex',
          flexDirection: 'column',
          position: 'absolute',
          left: 1160,
          top: 168,
          width: 276,
          padding: 22,
          borderRadius: 14,
          backgroundColor: c.card,
          border: `1px solid ${LINE}`,
          boxShadow: '0 1px 2px rgba(0,0,0,0.05)',
        }}
      >
        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
          <span style={{ fontSize: 13, color: SOFT, letterSpacing: 0.6 }}>INTERVIEW 14</span>
          <span style={{ fontSize: 13, color: mix(SOFT, c.card, 0.35) }}>Mar 12</span>
        </div>
        <span style={{ fontSize: 17, color: c['card-foreground'], lineHeight: 1.4, marginTop: 14 }}>
          “We export to a spreadsheet every Friday just to find what we decided.”
        </span>
        <div style={{ display: 'flex', gap: 8, marginTop: 18 }}>
          <div style={{ display: 'flex', padding: '5px 10px', borderRadius: 6, backgroundColor: mix(c.card, accent, 0.12) }}>
            <span style={{ fontSize: 13, color: accent, fontWeight: 700 }}>Pain point</span>
          </div>
          <div style={{ display: 'flex', padding: '5px 10px', borderRadius: 6, border: `1px solid ${LINE}` }}>
            <span style={{ fontSize: 13, color: MUTED }}>Onboarding</span>
          </div>
        </div>
      </div>
    </div>
  );
}
