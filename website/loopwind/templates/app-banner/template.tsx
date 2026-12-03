export const meta = {
  name: 'app-banner',
  description: 'A dark, wide app banner with a glossy icon, headline, store buttons and rating beside three finance-app phone screens. Colours come from loopwind.json: the darker of background/foreground is the canvas, primary the accent',
  type: 'image',
  size: { width: 1500, height: 500 },
  props: {
    appName: 'string?',
    tagline: 'string?',
    rating: 'string?',
    ratingCount: 'string?',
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

// Palette, filled from loopwind.json when the template renders (the sub-components read it)
const C = {};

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
      <svg width={size * 0.58} height={size * 0.58} viewBox="6 3 84 84" fill="none">
        <path d="M50 15 C20 15, 10 45, 30 65 C45 80, 70 75, 75 55 C80 35, 60 25, 50 35 C40 45, 45 60, 55 60 C65 60, 70 50, 65 42" stroke={mark} strokeWidth="8.5" strokeLinecap="round" />
      </svg>
    </GlossIcon>
  );
}

function Star() {
  return (
    <svg width="16" height="16" viewBox="0 0 24 24" fill="none">
      <path d="M12 3.5l2.6 5.4 5.9.8-4.3 4.1 1 5.9L12 16.9l-5.2 2.8 1-5.9-4.3-4.1 5.9-.8z" fill={C.star} />
    </svg>
  );
}

function StoreButton({ label, small, icon }) {
  return (
    <div style={{ display: 'flex', alignItems: 'center', gap: 10, height: 50, padding: '0 18px 0 14px', borderRadius: 12, border: `1px solid ${C.btnLine}`, backgroundColor: C.btn }}>
      {icon}
      <div style={{ display: 'flex', flexDirection: 'column' }}>
        <span style={{ fontSize: 10, color: C.muted, letterSpacing: 0.2 }}>{small}</span>
        <span style={{ fontSize: 17, fontWeight: 700, color: C.text, letterSpacing: -0.3, marginTop: -1 }}>{label}</span>
      </div>
    </div>
  );
}

function Phone({ left, top, children }) {
  return (
    <div
      style={{
        display: 'flex',
        position: 'absolute',
        left,
        top,
        width: 210,
        height: 520,
        borderRadius: 34,
        padding: 6,
        backgroundColor: C.frame,
        backgroundImage: `linear-gradient(180deg, ${mix(C.frame, '#ffffff', 0.18)} 0%, ${mix(C.frame, '#ffffff', 0.03)} 5%, ${C.frame} 100%)`,
        border: `1px solid ${mix(C.frame, '#ffffff', 0.06)}`,
      }}
    >
      <div style={{ display: 'flex', flexDirection: 'column', flex: 1, borderRadius: 29, backgroundColor: C.screen, padding: '0 14px', overflow: 'hidden' }}>
        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', height: 30, padding: '0 4px' }}>
          <span style={{ fontSize: 9, fontWeight: 700, color: C.text }}>9:41</span>
          <div style={{ display: 'flex', width: 54, height: 15, borderRadius: 8, backgroundColor: '#000' }} />
          <div style={{ display: 'flex', width: 14, height: 6, borderRadius: 2, border: `1px solid ${C.muted}` }} />
        </div>
        {children}
      </div>
    </div>
  );
}

function Label({ children, color = C.muted, mt = 0 }) {
  return <span style={{ fontSize: 8, fontWeight: 700, color, letterSpacing: 0.5, marginTop: mt }}>{children}</span>;
}

function Budget({ name, spent, total, pct, accent }) {
  return (
    <div style={{ display: 'flex', flexDirection: 'column', padding: '9px 0', borderBottom: `1px solid ${C.line}` }}>
      <div style={{ display: 'flex', justifyContent: 'space-between' }}>
        <span style={{ fontSize: 10, color: C.text }}>{name}</span>
        <span style={{ fontSize: 9, color: C.muted }}>{spent} / {total}</span>
      </div>
      <div style={{ display: 'flex', height: 4, borderRadius: 2, backgroundColor: C.track, marginTop: 6 }}>
        <div style={{ display: 'flex', width: `${pct}%`, height: 4, borderRadius: 2, backgroundColor: pct > 90 ? C.text : accent }} />
      </div>
    </div>
  );
}

function Txn({ name, cat, amount, income }) {
  return (
    <div style={{ display: 'flex', alignItems: 'center', gap: 8, padding: '8px 0', borderBottom: `1px solid ${C.line}` }}>
      <div style={{ display: 'flex', width: 24, height: 24, borderRadius: 7, backgroundColor: C.card, alignItems: 'center', justifyContent: 'center' }}>
        <span style={{ fontSize: 9, fontWeight: 700, color: C.muted }}>{name[0]}</span>
      </div>
      <div style={{ display: 'flex', flexDirection: 'column', flex: 1 }}>
        <span style={{ fontSize: 10, color: C.text }}>{name}</span>
        <span style={{ fontSize: 8, color: C.faint }}>{cat}</span>
      </div>
      <span style={{ fontSize: 10, fontWeight: 700, color: income ? C.accent : C.text }}>{amount}</span>
    </div>
  );
}

export default function AppBanner({
  tw,
  config,
  appName = 'Ledgerly',
  tagline = 'Money, minus the spreadsheet.',
  rating = '4.9',
  ratingCount = '12K ratings',
  accent,
}) {
  const p = darkPalette(config.colors);
  const screen = mix(p.bg, p.fg, 0.04);
  Object.assign(C, {
    bg: p.bg, screen, card: mix(screen, p.fg, 0.05), line: mix(screen, p.fg, 0.08), text: p.fg, muted: p.muted, faint: mix(p.muted, screen, 0.35),
    frame: mix(p.bg, p.fg, 0.14), track: mix(screen, p.fg, 0.1), bar: mix(screen, p.fg, 0.18), star: mix(p.fg, p.bg, 0.08),
    btn: mix(p.bg, p.fg, 0.05), btnLine: mix(p.bg, p.fg, 0.16),
  });
  // accent prop overrides the brand's primary
  const mark = accent ? '#ffffff' : p.hlFg;
  accent = accent || p.hl;
  C.accent = accent;
  const spend = [30, 52, 41, 66, 48, 74, 58, 62, 45, 80, 70, 54];

  return (
    <div style={{ display: 'flex', width: '100%', height: '100%', position: 'relative', overflow: 'hidden', backgroundColor: C.bg }}>
      {/* Copy */}
      <div style={{ display: 'flex', flexDirection: 'column', justifyContent: 'center', paddingLeft: 96, width: 760 }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: 14 }}>
          <AppMark size={52} accent={accent} mark={mark} />
          <div style={{ display: 'flex', flexDirection: 'column' }}>
            <span style={{ fontSize: 22, fontWeight: 700, color: C.text, letterSpacing: -0.4 }}>{appName}</span>
            <span style={{ fontSize: 14, color: C.muted }}>Personal finance</span>
          </div>
        </div>
        <span style={{ fontSize: 60, fontWeight: 700, color: C.text, marginTop: 30, letterSpacing: -2.6, lineHeight: 1.05 }}>{tagline}</span>
        <div style={{ display: 'flex', alignItems: 'center', gap: 28, marginTop: 34 }}>
          <div style={{ display: 'flex', gap: 10 }}>
            <StoreButton
              small="Download on the"
              label="App Store"
              icon={
                <svg width="20" height="20" viewBox="0 0 24 24" fill="none">
                  <path d="M12 4v11M7 10.5l5 5 5-5M5 20h14" stroke={C.text} strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
                </svg>
              }
            />
            <StoreButton
              small="Get it on"
              label="Google Play"
              icon={
                <svg width="20" height="20" viewBox="0 0 24 24" fill="none">
                  <path d="M6 4l13 8-13 8z" stroke={C.text} strokeWidth="2" strokeLinejoin="round" />
                </svg>
              }
            />
          </div>
          <div style={{ display: 'flex', flexDirection: 'column', gap: 4 }}>
            <div style={{ display: 'flex', gap: 2 }}>
              <Star /><Star /><Star /><Star /><Star />
            </div>
            <span style={{ fontSize: 13, color: C.muted }}>{rating} · {ratingCount}</span>
          </div>
        </div>
      </div>

      {/* Phone 1: overview */}
      <Phone left={846} top={96}>
        <Label mt={10}>MARCH SPENDING</Label>
        <div style={{ display: 'flex', alignItems: 'baseline', gap: 4, marginTop: 3 }}>
          <span style={{ fontSize: 26, fontWeight: 700, color: C.text, letterSpacing: -1 }}>$2,418</span>
          <span style={{ fontSize: 10, color: C.muted }}>.60</span>
        </div>
        <span style={{ fontSize: 9, color: accent, marginTop: 2 }}>$382 under budget</span>
        <div style={{ display: 'flex', alignItems: 'flex-end', gap: 4, height: 70, marginTop: 14 }}>
          {spend.map((h, i) => (
            <div key={i} style={{ display: 'flex', flex: 1, height: `${h}%`, borderRadius: 2, backgroundColor: i === spend.length - 1 ? accent : C.bar }} />
          ))}
        </div>
        <div style={{ display: 'flex', gap: 8, marginTop: 14 }}>
          <div style={{ display: 'flex', flexDirection: 'column', flex: 1, padding: '8px 10px', borderRadius: 10, backgroundColor: C.card }}>
            <Label>INCOME</Label>
            <span style={{ fontSize: 13, fontWeight: 700, color: C.text, marginTop: 2 }}>$6,200</span>
          </div>
          <div style={{ display: 'flex', flexDirection: 'column', flex: 1, padding: '8px 10px', borderRadius: 10, backgroundColor: C.card }}>
            <Label>SAVED</Label>
            <span style={{ fontSize: 13, fontWeight: 700, color: C.text, marginTop: 2 }}>$1,140</span>
          </div>
        </div>
        <Label mt={14}>UPCOMING</Label>
        <Txn name="Rent" cat="Due Apr 1" amount="$1,650" />
        <Txn name="Phone plan" cat="Due Apr 4" amount="$38" />
      </Phone>

      {/* Phone 2: budgets */}
      <Phone left={1080} top={44}>
        <span style={{ fontSize: 18, fontWeight: 700, color: C.text, marginTop: 10, letterSpacing: -0.5 }}>Budgets</span>
        <span style={{ fontSize: 9, color: C.muted, marginTop: 2 }}>12 days left in March</span>
        <div style={{ display: 'flex', flexDirection: 'column', marginTop: 8 }}>
          <Budget name="Groceries" spent="$412" total="$500" pct={82} accent={accent} />
          <Budget name="Eating out" spent="$188" total="$200" pct={94} accent={accent} />
          <Budget name="Transport" spent="$64" total="$150" pct={43} accent={accent} />
          <Budget name="Home" spent="$120" total="$250" pct={48} accent={accent} />
          <Budget name="Fun" spent="$35" total="$120" pct={29} accent={accent} />
        </div>
      </Phone>

      {/* Phone 3: transactions */}
      <Phone left={1314} top={128}>
        <span style={{ fontSize: 18, fontWeight: 700, color: C.text, marginTop: 10, letterSpacing: -0.5 }}>Activity</span>
        <Label mt={10}>TODAY</Label>
        <Txn name="Corner Market" cat="Groceries" amount="−$23.40" />
        <Txn name="Metro card" cat="Transport" amount="−$12.00" />
        <Label mt={10}>YESTERDAY</Label>
        <Txn name="Salary" cat="Income" amount="+$3,100" income />
        <Txn name="Juniper Café" cat="Eating out" amount="−$8.75" />
        <Txn name="Bookshop" cat="Fun" amount="−$19.90" />
      </Phone>
    </div>
  );
}
