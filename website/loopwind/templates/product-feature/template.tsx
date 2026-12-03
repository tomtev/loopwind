export const meta = {
  name: 'product-feature',
  description: 'A feature spotlight that pairs a headline and checklist with a desktop reports dashboard: stats, area chart and project table. Colours come from loopwind.json: background, foreground, card, border, muted-foreground and primary',
  type: 'image',
  size: { width: 1600, height: 1000 },
  props: {
    eyebrow: 'string?',
    headline: 'string?',
    description: 'string?',
    bullets: 'string[]?',
    accent: 'string?',
  },
};

// Colour helpers. Every colour comes from loopwind.json (config.colors), so the template follows any brand.
// Parse a hex colour (#rgb or #rrggbb) to [r, g, b], or null for anything else
function rgb(color) {
  const h = String(color || '').replace('#', '');
  if (!/^[0-9a-f]{3}([0-9a-f]{3})?$/i.test(h)) return null;
  const f = h.length === 3 ? h.split('').map((x) => x + x).join('') : h;
  return [0, 2, 4].map((i) => parseInt(f.slice(i, i + 2), 16));
}
// Perceived brightness 0-1 of a hex colour (non-hex colours count as light)
function brightness(color) {
  const c = rgb(color);
  return c ? (0.299 * c[0] + 0.587 * c[1] + 0.114 * c[2]) / 255 : 1;
}
// Mix two hex colours: t=0 → a, t=1 → b (non-hex colours are returned as they are)
function mix(a, b, t) {
  const [x, y] = [rgb(a), rgb(b)];
  if (!x || !y) return a;
  return '#' + x.map((v, i) => Math.round(v + (y[i] - v) * t).toString(16).padStart(2, '0')).join('');
}
// A hex colour at the given opacity
function alpha(color, a) {
  const c = rgb(color);
  return c ? `rgba(${c[0]},${c[1]},${c[2]},${a})` : color;
}

// Palette, filled from loopwind.json when the template renders (the sub-components read it)
const C = {};

function Tick({ color }) {
  return (
    <svg width="22" height="22" viewBox="0 0 24 24" fill="none">
      <path d="M5 12.5l4.5 4.5L19 7.5" stroke={color} strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  );
}

function NavItem({ label, active, icon }) {
  return (
    <div
      style={{
        display: 'flex',
        alignItems: 'center',
        gap: 12,
        padding: '9px 12px',
        borderRadius: 8,
        backgroundColor: active ? C.active : 'transparent',
      }}
    >
      <svg width="18" height="18" viewBox="0 0 24 24" fill="none">
        <path d={icon} stroke={active ? C.text : C.faint} strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
      </svg>
      <span style={{ fontSize: 17, color: active ? C.text : C.muted, fontWeight: active ? 700 : 400 }}>{label}</span>
    </div>
  );
}

function Stat({ label, value, delta, up, last }) {
  return (
    <div style={{ display: 'flex', flexDirection: 'column', flex: 1, padding: '22px 26px', borderRight: last ? 'none' : `1px solid ${C.line}` }}>
      <span style={{ fontSize: 15, color: C.muted }}>{label}</span>
      <span style={{ fontSize: 34, fontWeight: 700, color: C.ink, marginTop: 8, letterSpacing: -1.2 }}>{value}</span>
      <span style={{ fontSize: 14, color: up ? C.up : C.muted, marginTop: 4 }}>{delta}</span>
    </div>
  );
}

function Row({ name, owner, hours, share, accent, last }) {
  return (
    <div style={{ display: 'flex', alignItems: 'center', padding: '14px 0', borderBottom: last ? 'none' : `1px solid ${C.hair}` }}>
      <div style={{ display: 'flex', flexDirection: 'column', width: 250 }}>
        <span style={{ fontSize: 16, color: C.text }}>{name}</span>
        <span style={{ fontSize: 13, color: C.faint, marginTop: 2 }}>{owner}</span>
      </div>
      <div style={{ display: 'flex', flex: 1, height: 6, borderRadius: 3, backgroundColor: C.hair, marginRight: 32 }}>
        <div style={{ display: 'flex', width: `${share}%`, height: 6, borderRadius: 3, backgroundColor: accent }} />
      </div>
      <span style={{ fontSize: 16, color: C.text, width: 70, textAlign: 'right' }}>{hours}</span>
    </div>
  );
}

export default function ProductFeature({
  tw,
  config,
  eyebrow = 'Reports',
  headline = 'Know where every hour goes.',
  description = 'Time from every project rolls up into one live report, so planning starts from facts, not guesses.',
  bullets = ['Updates as your team logs time', 'Split by client, project or person', 'Export to CSV or share a link'],
  accent,
}) {
  const b = config.colors;
  const panel = b.card;
  const text = b['card-foreground'];
  const hl = Math.abs(brightness(b.primary) - brightness(panel)) > 0.25 ? b.primary : text;
  Object.assign(C, {
    page: b.background,
    ink: b.foreground,
    text,
    muted: b['muted-foreground'],
    faint: mix(b['muted-foreground'], panel, 0.25),
    line: b.border,
    hair: mix(panel, text, 0.05),
    panel,
    sidebar: mix(panel, b.background, 0.5),
    active: mix(panel, text, 0.07),
    dot: mix(panel, text, 0.14),
    up: accent || hl,
  });
  // accent prop overrides the brand's primary
  accent = accent || hl;
  // Area chart, 30 days
  const pts = [22, 26, 24, 30, 28, 34, 31, 36, 33, 38, 42, 40, 45, 43, 47, 52, 49, 54, 51, 56, 60, 57, 62, 65, 61, 66, 70, 68, 72, 76];
  const W = 640;
  const H = 200;
  const xy = pts.map((p, i) => [(i / (pts.length - 1)) * W, H - (p / 85) * H]);
  const line = xy.map(([x, y], i) => `${i ? 'L' : 'M'}${x.toFixed(1)} ${y.toFixed(1)}`).join(' ');
  const area = `${line} L${W} ${H} L0 ${H} Z`;
  const last = xy[xy.length - 1];

  return (
    <div style={{ display: 'flex', width: '100%', height: '100%', backgroundColor: C.page, position: 'relative', overflow: 'hidden' }}>
      {/* Copy */}
      <div style={{ display: 'flex', flexDirection: 'column', justifyContent: 'center', paddingLeft: 100, width: 600 }}>
        <span style={{ fontSize: 20, fontWeight: 700, color: accent }}>{eyebrow}</span>
        <span style={{ fontSize: 60, fontWeight: 700, color: C.ink, marginTop: 18, letterSpacing: -2.4, lineHeight: 1.04 }}>{headline}</span>
        <span style={{ fontSize: 23, color: C.muted, marginTop: 26, lineHeight: 1.45, letterSpacing: -0.2 }}>{description}</span>
        <div style={{ display: 'flex', flexDirection: 'column', marginTop: 40 }}>
          {bullets.map((b, i) => (
            <div key={b} style={{ display: 'flex', alignItems: 'center', gap: 14, padding: '14px 0', borderTop: `1px solid ${C.line}`, borderBottom: i === bullets.length - 1 ? `1px solid ${C.line}` : 'none' }}>
              <Tick color={C.text} />
              <span style={{ fontSize: 20, color: C.text }}>{b}</span>
            </div>
          ))}
        </div>
      </div>

      {/* App window, cropped by the right and bottom edges */}
      <div
        style={{
          display: 'flex',
          position: 'absolute',
          top: 120,
          left: 690,
          width: 1010,
          height: 960,
          borderRadius: 16,
          backgroundColor: C.panel,
          border: `1px solid ${C.line}`,
          boxShadow: '0 1px 2px rgba(0,0,0,0.04), 0 12px 32px rgba(0,0,0,0.06)',
          overflow: 'hidden',
        }}
      >
        {/* Sidebar */}
        <div style={{ display: 'flex', flexDirection: 'column', width: 200, padding: '22px 12px', backgroundColor: C.sidebar, borderRight: `1px solid ${C.line}` }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: 8, padding: '0 4px' }}>
            <div style={{ display: 'flex', width: 11, height: 11, borderRadius: 6, backgroundColor: C.dot }} />
            <div style={{ display: 'flex', width: 11, height: 11, borderRadius: 6, backgroundColor: C.dot }} />
            <div style={{ display: 'flex', width: 11, height: 11, borderRadius: 6, backgroundColor: C.dot }} />
          </div>
          <div style={{ display: 'flex', alignItems: 'center', gap: 10, marginTop: 26, padding: '0 10px' }}>
            <div style={{ display: 'flex', width: 24, height: 24, borderRadius: 6, backgroundColor: C.ink, alignItems: 'center', justifyContent: 'center' }}>
              <span style={{ fontSize: 13, fontWeight: 700, color: C.page }}>H</span>
            </div>
            <span style={{ fontSize: 17, fontWeight: 700, color: C.text }}>Hourline</span>
          </div>
          <div style={{ display: 'flex', flexDirection: 'column', gap: 2, marginTop: 26 }}>
            <NavItem label="Timesheets" icon="M12 7v5l3 2M12 21a9 9 0 1 0 0-18 9 9 0 0 0 0 18z" />
            <NavItem label="Reports" active icon="M4 20V10M10 20V4M16 20v-7M22 20H2" />
            <NavItem label="Projects" icon="M3 7h18M3 12h18M3 17h12" />
            <NavItem label="Team" icon="M16 19a4 4 0 0 0-8 0M12 12a3 3 0 1 0 0-6 3 3 0 0 0 0 6z" />
            <NavItem label="Invoices" icon="M7 3h10v18l-5-3-5 3z" />
          </div>
        </div>

        {/* Main */}
        <div style={{ display: 'flex', flexDirection: 'column', width: W + 72, padding: '30px 36px' }}>
          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
            <div style={{ display: 'flex', flexDirection: 'column' }}>
              <span style={{ fontSize: 26, fontWeight: 700, color: C.ink, letterSpacing: -0.6 }}>Overview</span>
              <span style={{ fontSize: 15, color: C.muted, marginTop: 4 }}>Mar 1 – Mar 30, 2026 · All projects</span>
            </div>
            <div style={{ display: 'flex', alignItems: 'center', gap: 8, padding: '8px 14px', borderRadius: 8, border: `1px solid ${C.line}` }}>
              <span style={{ fontSize: 15, color: C.text }}>Last 30 days</span>
              <svg width="14" height="14" viewBox="0 0 24 24" fill="none">
                <path d="M6 9l6 6 6-6" stroke={C.muted} strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" />
              </svg>
            </div>
          </div>

          <div style={{ display: 'flex', marginTop: 26, borderRadius: 12, border: `1px solid ${C.line}` }}>
            <Stat label="Tracked" value="1,284h" delta="+12.4% vs Feb" up />
            <Stat label="Billable" value="86%" delta="+3.1 pts" up />
            <Stat label="Avg per person" value="32.1h" delta="−0.6h" last />
          </div>

          {/* Chart */}
          <div style={{ display: 'flex', flexDirection: 'column', marginTop: 30 }}>
            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
              <span style={{ fontSize: 17, fontWeight: 700, color: C.text }}>Hours per day</span>
              <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                <div style={{ display: 'flex', width: 10, height: 10, borderRadius: 3, backgroundColor: accent }} />
                <span style={{ fontSize: 14, color: C.muted }}>Tracked</span>
              </div>
            </div>
            <div style={{ display: 'flex', position: 'relative', marginTop: 18, height: H }}>
              {[0, 1, 2, 3].map((i) => (
                <div key={i} style={{ display: 'flex', position: 'absolute', left: 0, top: (i * H) / 3, width: W, height: 1, backgroundColor: C.hair }} />
              ))}
              <svg width={W} height={H} viewBox={`0 0 ${W} ${H}`} fill="none" style={{ position: 'absolute', top: 0, left: 0 }}>
                <defs>
                  <linearGradient id="fill" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="0%" stopColor={accent} stopOpacity="0.14" />
                    <stop offset="100%" stopColor={accent} stopOpacity="0" />
                  </linearGradient>
                </defs>
                <path d={area} fill="url(#fill)" />
                <path d={line} stroke={accent} strokeWidth="2.5" strokeLinejoin="round" strokeLinecap="round" />
                <circle cx={last[0] - 4} cy={last[1]} r="5" fill={C.panel} stroke={accent} strokeWidth="2.5" />
              </svg>
            </div>
          </div>

          {/* Table */}
          <div style={{ display: 'flex', flexDirection: 'column', marginTop: 34 }}>
            <div style={{ display: 'flex', paddingBottom: 10, borderBottom: `1px solid ${C.line}` }}>
              <span style={{ fontSize: 13, color: C.faint, width: 250 }}>PROJECT</span>
              <span style={{ fontSize: 13, color: C.faint, flex: 1 }}>SHARE</span>
              <span style={{ fontSize: 13, color: C.faint, width: 70, textAlign: 'right' }}>HOURS</span>
            </div>
            <Row name="Northwind redesign" owner="Elena Ruiz" hours="412h" share={64} accent={accent} />
            <Row name="Mobile onboarding" owner="Tom Okafor" hours="296h" share={46} accent={accent} />
            <Row name="Billing migration" owner="Sana Patel" hours="221h" share={34} accent={accent} last />
          </div>
        </div>
      </div>
    </div>
  );
}
