export const meta = {
  name: 'app-store-screenshot',
  description: 'An App Store screenshot with a tight two-line headline over a phone showing a realistic daily task list. Colours come from loopwind.json: background, foreground, card, muted-foreground and primary',
  type: 'image',
  size: { width: 1290, height: 2796 },
  props: {
    headline: 'string?',
    subhead: 'string?',
    screenTitle: 'string?',
    accent: 'string?',
    theme: 'string?',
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

function StatusBar({ color, island }) {
  return (
    <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', height: 120, padding: '0 64px 0 76px' }}>
      <span style={{ fontSize: 40, fontWeight: 700, color, letterSpacing: -0.5 }}>9:41</span>
      <div style={{ display: 'flex', width: 250, height: 74, borderRadius: 37, backgroundColor: island }} />
      <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
        <svg width="44" height="30" viewBox="0 0 22 15" fill="none">
          <rect x="0" y="10" width="4" height="5" rx="1" fill={color} />
          <rect x="6" y="7" width="4" height="8" rx="1" fill={color} />
          <rect x="12" y="4" width="4" height="11" rx="1" fill={color} />
          <rect x="18" y="0" width="4" height="15" rx="1" fill={color} />
        </svg>
        <svg width="64" height="30" viewBox="0 0 32 15" fill="none">
          <rect x="0.75" y="0.75" width="27" height="13.5" rx="4" stroke={color} strokeWidth="1.5" opacity="0.4" />
          <rect x="3" y="3" width="20" height="9" rx="2" fill={color} />
          <rect x="29.5" y="5" width="2" height="5" rx="1" fill={color} opacity="0.4" />
        </svg>
      </div>
    </div>
  );
}

function Checkbox({ done, accent, check, line }) {
  return (
    <div
      style={{
        display: 'flex',
        width: 56,
        height: 56,
        borderRadius: 28,
        alignItems: 'center',
        justifyContent: 'center',
        backgroundColor: done ? accent : 'transparent',
        border: done ? 'none' : `4px solid ${line}`,
      }}
    >
      {done ? (
        <svg width="30" height="30" viewBox="0 0 24 24" fill="none">
          <path d="M5 12.5l4.5 4.5L19 7.5" stroke={check} strokeWidth="3.2" strokeLinecap="round" strokeLinejoin="round" />
        </svg>
      ) : null}
    </div>
  );
}

function Task({ title, meta, tag, done, accent, check, c, last }) {
  return (
    <div style={{ display: 'flex', alignItems: 'flex-start', gap: 36, padding: '38px 0', borderBottom: last ? 'none' : `2px solid ${c.hair}` }}>
      <Checkbox done={done} accent={accent} check={check} line={c.line} />
      <div style={{ display: 'flex', flexDirection: 'column', flex: 1, gap: 10, marginTop: 4 }}>
        <span style={{ fontSize: 44, fontWeight: 400, color: done ? c.faint : c.text, letterSpacing: -0.6, textDecoration: done ? 'line-through' : 'none' }}>
          {title}
        </span>
        <div style={{ display: 'flex', alignItems: 'center', gap: 14 }}>
          <span style={{ fontSize: 34, color: c.muted }}>{meta}</span>
          {tag ? (
            <div style={{ display: 'flex', alignItems: 'center', gap: 14 }}>
              <div style={{ display: 'flex', width: 6, height: 6, borderRadius: 3, backgroundColor: c.faint }} />
              <span style={{ fontSize: 34, color: c.muted }}>{tag}</span>
            </div>
          ) : null}
        </div>
      </div>
    </div>
  );
}

export default function AppStoreScreenshot({
  tw,
  config,
  headline = 'Plan the day\nin one glance.',
  subhead = 'Everything due today, in the order you’ll do it.',
  screenTitle = 'Today',
  accent,
  theme,
}) {
  // Brand colours from loopwind.json. theme 'light' / 'dark' forces the lighter / darker of background and foreground as the page.
  const b = config.colors;
  const darkBrand = brightness(b.background) < brightness(b.foreground);
  const dark = theme === 'dark' ? true : theme === 'light' ? false : darkBrand;
  const own = dark === darkBrand;
  const page = own ? b.background : b.foreground;
  const ink = own ? b.foreground : b.background;
  const screen = own ? b.card : mix(page, ink, 0.03);
  const text = own ? b['card-foreground'] : ink;
  const muted = own ? b['muted-foreground'] : mix(ink, page, 0.5);
  const c = {
    page, head: ink, sub: muted, screen, text, muted,
    faint: mix(muted, screen, 0.4), hair: mix(screen, text, 0.07), line: mix(screen, text, 0.2), track: mix(screen, text, 0.1),
    card: mix(screen, text, 0.05), bezel: mix(darkBrand ? b.background : b.foreground, '#ffffff', 0.1),
  };
  // Accent: primary, unless it's too close to the screen colour to read
  const hl = accent || (Math.abs(brightness(b.primary) - brightness(screen)) > 0.25 ? b.primary : text);
  const check = accent ? '#ffffff' : hl === b.primary ? b['primary-foreground'] : screen;
  accent = hl;

  const tasks = [
    { title: 'Review Q3 roadmap draft', meta: '9:30', tag: 'Work', done: true },
    { title: 'Send invoice to Halden & Co.', meta: '11:00', tag: 'Finance', done: true },
    { title: 'Design critique with Mira', meta: '13:30', tag: 'Work', done: false },
    { title: 'Pick up dry cleaning', meta: '17:15', tag: 'Errands', done: false },
    { title: 'Read 20 pages', meta: 'Evening', tag: 'Personal', done: false },
  ];

  return (
    <div style={{ display: 'flex', flexDirection: 'column', width: '100%', height: '100%', backgroundColor: c.page, alignItems: 'center', overflow: 'hidden' }}>
      {/* Copy */}
      <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', paddingTop: 230 }}>
        {headline.split('\n').map((line) => (
          <span key={line} style={{ fontSize: 128, fontWeight: 700, color: c.head, letterSpacing: -5.5, lineHeight: 1.04 }}>
            {line}
          </span>
        ))}
        <span style={{ fontSize: 50, color: c.sub, marginTop: 52, letterSpacing: -0.6, maxWidth: 900, textAlign: 'center', lineHeight: 1.3 }}>
          {subhead}
        </span>
      </div>

      {/* Phone, cropped by the bottom edge */}
      <div
        style={{
          display: 'flex',
          marginTop: 150,
          width: 1060,
          height: 2200,
          borderRadius: 160,
          padding: 22,
          backgroundColor: c.bezel,
          backgroundImage: `linear-gradient(180deg, ${mix(c.bezel, '#ffffff', 0.2)} 0%, ${c.bezel} 3%, ${c.bezel} 100%)`,
          boxShadow: '0 2px 6px rgba(0,0,0,0.08), 0 30px 60px rgba(0,0,0,0.10)',
        }}
      >
        <div style={{ display: 'flex', flexDirection: 'column', flex: 1, borderRadius: 140, backgroundColor: c.screen, overflow: 'hidden' }}>
          <StatusBar color={c.text} island={mix(c.bezel, '#000000', 0.6)} />

          <div style={{ display: 'flex', flexDirection: 'column', padding: '40px 76px 0' }}>
            <span style={{ fontSize: 36, fontWeight: 700, color: accent, letterSpacing: 0.5 }}>TUESDAY, MARCH 12</span>
            <div style={{ display: 'flex', alignItems: 'flex-end', justifyContent: 'space-between', marginTop: 10 }}>
              <span style={{ fontSize: 104, fontWeight: 700, color: c.text, letterSpacing: -3.5 }}>{screenTitle}</span>
              <div style={{ display: 'flex', width: 96, height: 96, borderRadius: 48, backgroundColor: c.card, alignItems: 'center', justifyContent: 'center', marginBottom: 14 }}>
                <svg width="44" height="44" viewBox="0 0 24 24" fill="none">
                  <path d="M12 5v14M5 12h14" stroke={c.text} strokeWidth="2.2" strokeLinecap="round" />
                </svg>
              </div>
            </div>

            {/* Progress summary */}
            <div style={{ display: 'flex', alignItems: 'center', gap: 40, marginTop: 50, padding: '44px 48px', borderRadius: 44, backgroundColor: c.card }}>
              <svg width="132" height="132" viewBox="0 0 44 44" fill="none">
                <circle cx="22" cy="22" r="18" stroke={c.track} strokeWidth="5" />
                <path d="M22 4 A18 18 0 0 1 39.1 27.6" stroke={accent} strokeWidth="5" strokeLinecap="round" />
              </svg>
              <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
                <span style={{ fontSize: 50, fontWeight: 700, color: c.text, letterSpacing: -1.2 }}>2 of 5 done</span>
                <span style={{ fontSize: 36, color: c.muted }}>Next up: Design critique at 13:30</span>
              </div>
            </div>

            <span style={{ fontSize: 36, fontWeight: 700, color: c.muted, marginTop: 70, letterSpacing: 0.5 }}>SCHEDULED</span>
            <div style={{ display: 'flex', flexDirection: 'column', marginTop: 6 }}>
              {tasks.map((t, i) => (
                <Task key={t.title} {...t} accent={accent} check={check} c={c} last={i === tasks.length - 1} />
              ))}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
