export const meta = {
  name: 'app-feature-graphic',
  description: 'A dark Play Store feature graphic with a glossy app icon, a confident tagline and a running-app phone mockup with a floating achievement card. Colours come from loopwind.json: the darker of background/foreground is the canvas, primary the accent',
  type: 'image',
  size: { width: 1024, height: 500 },
  props: {
    appName: 'string?',
    tagline: 'string?',
    accent: 'string?',
    rating: 'string?',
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

// This design is dark: the darker of the brand's background/foreground is the canvas. When the brand is light,
// the other surfaces are mixed from those two so the layout keeps its contrast.
function darkPalette(c) {
  const own = brightness(c.background) < brightness(c.foreground);
  const bg = own ? c.background : c.foreground;
  const fg = own ? c.foreground : c.background;
  return {
    bg, fg,
    card: own ? c.card : mix(bg, fg, 0.06),
    muted: own ? c['muted-foreground'] : mix(fg, bg, 0.45),
    border: own ? c.border : mix(bg, fg, 0.14),
    // primary if it stands out on the canvas, else the light ink
    hl: Math.abs(brightness(c.primary) - brightness(bg)) > 0.25 ? c.primary : fg,
    hlFg: Math.abs(brightness(c.primary) - brightness(bg)) > 0.25 ? c['primary-foreground'] : bg,
  };
}

// App icon with a Dock-style finish: bright rim at the top fading down, soft top sheen,
// slightly darker bottom edge, small drop shadow.
function GlossIcon({ size, color, children }) {
  const r = size * 0.225;
  const rim = Math.max(1, Math.round(size * 0.02));
  const inner = size - rim * 2;
  return (
    <div
      style={{
        display: 'flex',
        position: 'relative',
        width: size,
        height: size,
        flexShrink: 0,
        borderRadius: r,
        backgroundImage: `linear-gradient(180deg, ${mix(color, '#ffffff', 0.55)} 0%, ${mix(color, '#ffffff', 0.1)} 22%, ${mix(color, '#000000', 0.12)} 78%, ${mix(color, '#000000', 0.4)} 100%)`,
        boxShadow: `0 ${Math.round(size * 0.03)}px ${Math.round(size * 0.06)}px rgba(0,0,0,0.16), 0 ${Math.round(size * 0.08)}px ${Math.round(size * 0.16)}px rgba(0,0,0,0.12)`,
      }}
    >
      <div
        style={{
          display: 'flex',
          position: 'absolute',
          top: rim,
          left: rim,
          width: inner,
          height: inner,
          borderRadius: r - rim,
          overflow: 'hidden',
          alignItems: 'center',
          justifyContent: 'center',
          backgroundImage: `linear-gradient(180deg, ${mix(color, '#ffffff', 0.1)} 0%, ${mix(color, '#000000', 0.12)} 100%)`,
        }}
      >
        {children}
        <div style={{ display: 'flex', position: 'absolute', top: 0, left: 0, width: inner, height: inner * 0.46, backgroundImage: 'linear-gradient(180deg, rgba(255,255,255,0.18) 0%, rgba(255,255,255,0.06) 55%, rgba(255,255,255,0) 100%)' }} />
        <div style={{ display: 'flex', position: 'absolute', bottom: 0, left: 0, width: inner, height: inner * 0.14, backgroundImage: 'linear-gradient(180deg, rgba(0,0,0,0) 0%, rgba(0,0,0,0.1) 100%)' }} />
      </div>
    </div>
  );
}

function AppMark({ size, accent, mark }) {
  return (
    <GlossIcon size={size} color={accent}>
      {/* The loopwind swirl */}
      <svg width={size * 0.62} height={size * 0.62} viewBox="6 3 84 84" fill="none">
        <path d="M50 15 C20 15, 10 45, 30 65 C45 80, 70 75, 75 55 C80 35, 60 25, 50 35 C40 45, 45 60, 55 60 C65 60, 70 50, 65 42" stroke={mark} strokeWidth="8.5" strokeLinecap="round" />
      </svg>
    </GlossIcon>
  );
}

function Stat({ label, value, unit, p }) {
  return (
    <div style={{ display: 'flex', flexDirection: 'column', flex: 1, gap: 2 }}>
      <span style={{ fontSize: 9, color: p.muted, letterSpacing: 0.3 }}>{label}</span>
      <div style={{ display: 'flex', alignItems: 'baseline', gap: 2 }}>
        <span style={{ fontSize: 17, fontWeight: 700, color: p.fg, letterSpacing: -0.4 }}>{value}</span>
        <span style={{ fontSize: 9, color: p.muted }}>{unit}</span>
      </div>
    </div>
  );
}

function RunRow({ day, dist, pace, last, p }) {
  return (
    <div style={{ display: 'flex', alignItems: 'center', padding: '9px 0', borderBottom: last ? 'none' : `1px solid ${p.border}` }}>
      <div style={{ display: 'flex', flexDirection: 'column', flex: 1, gap: 1 }}>
        <span style={{ fontSize: 11, color: p.fg }}>{day}</span>
        <span style={{ fontSize: 9, color: p.muted }}>{pace}</span>
      </div>
      <span style={{ fontSize: 12, fontWeight: 700, color: p.fg }}>{dist}</span>
    </div>
  );
}

export default function AppFeatureGraphic({
  tw,
  config,
  appName = 'Stride',
  tagline = 'Every run, measured simply.',
  accent,
  rating = '4.8',
}) {
  const p = darkPalette(config.colors);
  // accent prop overrides the brand's primary
  const acc = accent || p.hl;
  const accFg = accent ? '#ffffff' : p.hlFg;
  const screen = mix(p.bg, p.fg, 0.04);
  const tile = mix(screen, p.fg, 0.05);
  const frame = mix(p.bg, p.fg, 0.14);
  const bars = [38, 0, 62, 44, 0, 100, 30];
  const days = ['M', 'T', 'W', 'T', 'F', 'S', 'S'];

  return (
    <div style={{ display: 'flex', width: '100%', height: '100%', position: 'relative', overflow: 'hidden', backgroundColor: p.bg }}>
      {/* Copy */}
      <div style={{ display: 'flex', flexDirection: 'column', justifyContent: 'center', paddingLeft: 80, width: 560 }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: 16 }}>
          <AppMark size={60} accent={acc} mark={accFg} />
          <span style={{ fontSize: 30, fontWeight: 700, color: p.fg, letterSpacing: -0.8 }}>{appName}</span>
        </div>
        <span style={{ fontSize: 54, fontWeight: 700, color: p.fg, marginTop: 34, letterSpacing: -2.2, lineHeight: 1.05, maxWidth: 440 }}>
          {tagline}
        </span>
        <div style={{ display: 'flex', alignItems: 'center', gap: 10, marginTop: 26 }}>
          <span style={{ fontSize: 17, color: p.muted }}>{rating} rating</span>
          <div style={{ display: 'flex', width: 3, height: 3, borderRadius: 2, backgroundColor: p.border }} />
          <span style={{ fontSize: 17, color: p.muted }}>Free on Android</span>
        </div>
      </div>

      {/* Phone, cropped by the bottom edge */}
      <div
        style={{
          display: 'flex',
          position: 'absolute',
          top: 52,
          left: 640,
          width: 270,
          height: 560,
          borderRadius: 42,
          padding: 7,
          backgroundColor: frame,
          backgroundImage: `linear-gradient(180deg, ${mix(frame, '#ffffff', 0.18)} 0%, ${mix(frame, '#ffffff', 0.03)} 5%, ${frame} 100%)`,
          border: `1px solid ${mix(frame, '#ffffff', 0.06)}`,
        }}
      >
        <div style={{ display: 'flex', flexDirection: 'column', flex: 1, borderRadius: 36, backgroundColor: screen, padding: '0 18px', overflow: 'hidden' }}>
          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', height: 34, padding: '0 6px' }}>
            <span style={{ fontSize: 10, fontWeight: 700, color: p.fg }}>9:41</span>
            <div style={{ display: 'flex', width: 8, height: 8, borderRadius: 4, backgroundColor: '#000', border: `1px solid ${frame}` }} />
            <div style={{ display: 'flex', width: 16, height: 7, borderRadius: 2, border: `1px solid ${p.muted}` }} />
          </div>

          <span style={{ fontSize: 9, fontWeight: 700, color: acc, marginTop: 10, letterSpacing: 0.4 }}>THIS WEEK</span>
          <div style={{ display: 'flex', alignItems: 'baseline', gap: 4, marginTop: 2 }}>
            <span style={{ fontSize: 34, fontWeight: 700, color: p.fg, letterSpacing: -1.4 }}>32.4</span>
            <span style={{ fontSize: 13, color: p.muted }}>km</span>
          </div>

          {/* Weekly bars */}
          <div style={{ display: 'flex', alignItems: 'flex-end', gap: 8, height: 86, marginTop: 14 }}>
            {bars.map((h, i) => (
              <div key={i} style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', flex: 1, gap: 6 }}>
                <div
                  style={{
                    display: 'flex',
                    width: '100%',
                    height: Math.max(h * 0.66, 3),
                    borderRadius: 3,
                    backgroundColor: i === 5 ? acc : h === 0 ? mix(screen, p.fg, 0.1) : mix(screen, p.fg, 0.22),
                  }}
                />
                <span style={{ fontSize: 8, color: i === 5 ? p.fg : p.muted }}>{days[i]}</span>
              </div>
            ))}
          </div>

          <div style={{ display: 'flex', marginTop: 16, padding: '12px 14px', borderRadius: 12, backgroundColor: tile }}>
            <Stat p={p} label="RUNS" value="5" unit="" />
            <Stat p={p} label="AVG PACE" value="5:12" unit="/km" />
            <Stat p={p} label="TIME" value="2:48" unit="h" />
          </div>

          <span style={{ fontSize: 9, fontWeight: 700, color: p.muted, marginTop: 16, letterSpacing: 0.4 }}>RECENT</span>
          <div style={{ display: 'flex', flexDirection: 'column', marginTop: 2 }}>
            <RunRow p={p} day="Saturday · Long run" pace="5:31 /km · 1:07:42" dist="12.3 km" />
            <RunRow p={p} day="Thursday · Tempo" pace="4:48 /km · 35:02" dist="7.3 km" />
            <RunRow p={p} day="Wednesday · Easy" pace="5:40 /km · 57:48" dist="10.2 km" last />
          </div>
        </div>
      </div>

      {/* Floating achievement card */}
      <div
        style={{
          display: 'flex',
          position: 'absolute',
          top: 270,
          left: 556,
          alignItems: 'center',
          gap: 12,
          padding: '12px 18px 12px 12px',
          borderRadius: 16,
          backgroundColor: p.fg,
          boxShadow: '0 8px 24px rgba(0,0,0,0.35)',
        }}
      >
        <div style={{ display: 'flex', width: 36, height: 36, borderRadius: 10, backgroundColor: acc, alignItems: 'center', justifyContent: 'center' }}>
          <svg width="20" height="20" viewBox="0 0 24 24" fill="none">
            <path d="M5 18 L10 12 L13.5 15 L19 7" stroke={accFg} strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round" />
          </svg>
        </div>
        <div style={{ display: 'flex', flexDirection: 'column' }}>
          <span style={{ fontSize: 13, fontWeight: 700, color: p.bg }}>New 10K best</span>
          <span style={{ fontSize: 11, color: mix(p.bg, p.fg, 0.5) }}>48:12 · 41s faster</span>
        </div>
      </div>
    </div>
  );
}
