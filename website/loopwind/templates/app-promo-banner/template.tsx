export const meta = {
  name: 'app-promo-banner',
  description: 'A wide dark promo banner: the headline fades in word by word, UI cards slide in with live typing and checking, and download buttons appear. Colours come from loopwind.json: the darker of background/foreground is the canvas, primary the accent',
  type: 'video',
  size: { width: 1500, height: 500 },
  video: { fps: 30, duration: 6 },
  props: {
    appName: 'string?',
    headline: 'string?',
    subline: 'string?',
    accent: 'string?',
  },
};

// Palette, filled from loopwind.json when the template renders (the sub-components read it)
const C = {};

const clamp = (x) => Math.max(0, Math.min(1, x));
const easeOut = (t) => 1 - Math.pow(1 - t, 3);
const easeIn = (t) => t * t * t;
const at = (ms, start, dur) => easeOut(clamp((ms - start) / dur));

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
        boxShadow: `0 ${Math.round(size * 0.03)}px ${Math.round(size * 0.06)}px rgba(0,0,0,0.3), 0 ${Math.round(size * 0.08)}px ${Math.round(size * 0.16)}px rgba(0,0,0,0.2)`,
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

function StoreButton({ small, label, children }) {
  return (
    <div style={{ display: 'flex', alignItems: 'center', gap: 10, height: 50, padding: '0 18px 0 14px', borderRadius: 12, border: `1px solid ${C.btnLine}`, backgroundColor: C.card }}>
      {children}
      <div style={{ display: 'flex', flexDirection: 'column' }}>
        <span style={{ fontSize: 10, color: C.muted, letterSpacing: 0.2 }}>{small}</span>
        <span style={{ fontSize: 17, fontWeight: 700, color: C.text, letterSpacing: -0.3, marginTop: -1 }}>{label}</span>
      </div>
    </div>
  );
}

// Check drawn with borders (SVGs drop out inside translated parents)
function Check({ t, accent }) {
  return (
    <div style={{ display: 'flex', position: 'relative', width: 16, height: 16, flexShrink: 0 }}>
      <div style={{ display: 'flex', position: 'absolute', top: 0, left: 0, width: 16, height: 16, borderRadius: 5, border: `1.5px solid ${C.box}` }} />
      <div style={{ display: 'flex', position: 'absolute', top: 0, left: 0, width: 16, height: 16, borderRadius: 5, backgroundColor: accent, opacity: t, alignItems: 'center', justifyContent: 'center' }}>
        <div style={{ display: 'flex', width: 4, height: 8, marginTop: -2, borderRight: `2px solid ${C.check}`, borderBottom: `2px solid ${C.check}`, transform: 'rotate(45deg)' }} />
      </div>
    </div>
  );
}

function Card({ x, children }) {
  return (
    <div
      style={{
        display: 'flex',
        flexDirection: 'column',
        position: 'absolute',
        top: 96,
        left: 0,
        width: 244,
        height: 308,
        padding: 20,
        borderRadius: 18,
        backgroundColor: C.card,
        border: `1px solid ${C.border}`,
        transform: `translateX(${x}px)`,
      }}
    >
      {children}
    </div>
  );
}

function Tag({ children, color = C.muted }) {
  return <span style={{ fontSize: 11, fontWeight: 700, color, letterSpacing: 0.5 }}>{children}</span>;
}

function Avatar({ letter, bg, ml = 0 }) {
  return (
    <div style={{ display: 'flex', width: 28, height: 28, borderRadius: 14, backgroundColor: bg, border: `2px solid ${C.card}`, alignItems: 'center', justifyContent: 'center', marginLeft: ml }}>
      <span style={{ fontSize: 11, fontWeight: 700, color: C.bg }}>{letter}</span>
    </div>
  );
}

export default function AppPromoBanner({
  tw,
  config,
  frame = 0,
  appName = 'Fieldnote',
  headline = 'Notes that keep up with you.',
  subline = 'Write, plan and share from any device.',
  accent,
}) {
  const p = darkPalette(config.colors);
  Object.assign(C, {
    bg: p.bg, card: p.card, border: p.border, hair: mix(p.card, p.fg, 0.06), text: p.fg, muted: p.muted, faint: mix(p.muted, p.card, 0.3),
    body: mix(p.fg, p.card, 0.15), item: mix(p.fg, p.card, 0.08), chip: mix(p.card, p.fg, 0.06), box: mix(p.card, p.fg, 0.2),
    btnLine: mix(p.bg, p.fg, 0.16), check: accent ? '#ffffff' : p.hlFg,
  });
  // accent prop overrides the brand's primary
  const mark = accent ? '#ffffff' : p.hlFg;
  accent = accent || p.hl;
  const ms = (frame / 30) * 1000;
  const words = headline.split(' ');

  // Cards slide in from beyond the right edge, staggered; slide back out (rightmost first) for the loop
  const slots = [690, 952, 1214];
  const cardX = (i) => {
    const inT = at(ms, 700 + i * 150, 900);
    const outT = easeIn(clamp((ms - (5000 + (2 - i) * 80)) / 550));
    return slots[i] + (1 - inT) * (1600 - slots[i] + i * 40) + outT * 1000;
  };

  // Typed note body
  const body = 'Ship offline mode first. Mira owns the sync spec; Theo drafts pricing by Friday.';
  const typed = body.slice(0, Math.round(body.length * clamp((ms - 1700) / 1600)));
  const caretOn = ms < 3500 && Math.floor(ms / 400) % 2 === 0;

  const checked = at(ms, 3600, 300);
  const synced = at(ms, 4100, 400);

  return (
    <div style={{ display: 'flex', width: '100%', height: '100%', position: 'relative', overflow: 'hidden', backgroundColor: C.bg }}>
      {/* Copy */}
      <div style={{ display: 'flex', flexDirection: 'column', justifyContent: 'center', paddingLeft: 90, width: 600 }}>
        <div style={tw('flex items-center gap-4 ease-out enter-fade-in/0/600 exit-fade-out/5150/450')}>
          <GlossIcon size={48} color={accent}>
            {/* The loopwind swirl */}
            <svg width="28" height="28" viewBox="6 3 84 84" fill="none">
              <path d="M50 15 C20 15, 10 45, 30 65 C45 80, 70 75, 75 55 C80 35, 60 25, 50 35 C40 45, 45 60, 55 60 C65 60, 70 50, 65 42" stroke={mark} strokeWidth="8.5" strokeLinecap="round" />
            </svg>
          </GlossIcon>
          <span style={{ fontSize: 22, fontWeight: 700, color: C.text, letterSpacing: -0.4 }}>{appName}</span>
        </div>
        <div style={{ display: 'flex', flexWrap: 'wrap', marginTop: 28, width: 520 }}>
          {words.map((w, i) => (
            <span
              key={i}
              style={{
                ...tw(`ease-out-cubic enter-fade-in-up/${150 + i * 70}/550 exit-fade-out/${5150 + i * 25}/400`),
                fontSize: 56,
                fontWeight: 700,
                color: C.text,
                letterSpacing: -2.4,
                lineHeight: 1.06,
                marginRight: 14,
              }}
            >
              {w}
            </span>
          ))}
        </div>
        <span style={{ ...tw('ease-out enter-fade-in/700/600 exit-fade-out/5200/400'), fontSize: 20, color: C.muted, marginTop: 18 }}>{subline}</span>
        <div style={{ display: 'flex', gap: 10, marginTop: 30 }}>
          <div style={tw('flex ease-out enter-fade-in/1300/500 exit-fade-out/5250/400')}>
            <StoreButton small="Download on the" label="App Store">
              <svg width="20" height="20" viewBox="0 0 24 24" fill="none">
                <path d="M12 4v11M7 10.5l5 5 5-5M5 20h14" stroke={C.text} strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
              </svg>
            </StoreButton>
          </div>
          <div style={tw('flex ease-out enter-fade-in/1420/500 exit-fade-out/5270/400')}>
            <StoreButton small="Get it on" label="Google Play">
              <svg width="20" height="20" viewBox="0 0 24 24" fill="none">
                <path d="M6 4l13 8-13 8z" stroke={C.text} strokeWidth="2" strokeLinejoin="round" />
              </svg>
            </StoreButton>
          </div>
        </div>
      </div>

      {/* Card 1: a note being typed */}
      <Card x={cardX(0)}>
        <Tag color={accent}>MEETING NOTES</Tag>
        <span style={{ fontSize: 22, fontWeight: 700, color: C.text, letterSpacing: -0.5, marginTop: 8 }}>Q3 planning</span>
        <span style={{ fontSize: 11, color: C.faint, marginTop: 4 }}>Today, 10:42</span>
        <div style={{ display: 'flex', flexWrap: 'wrap', alignItems: 'center', marginTop: 16 }}>
          <span style={{ fontSize: 14, color: C.body, lineHeight: 1.55 }}>
            {typed}
            {caretOn ? '|' : ' '}
          </span>
        </div>
        <div style={{ display: 'flex', gap: 6, marginTop: 'auto' }}>
          <div style={{ display: 'flex', padding: '4px 9px', borderRadius: 999, backgroundColor: C.chip }}>
            <span style={{ fontSize: 11, color: C.muted }}>#product</span>
          </div>
          <div style={{ display: 'flex', padding: '4px 9px', borderRadius: 999, backgroundColor: C.chip }}>
            <span style={{ fontSize: 11, color: C.muted }}>#roadmap</span>
          </div>
        </div>
      </Card>

      {/* Card 2: checklist */}
      <Card x={cardX(1)}>
        <Tag>CHECKLIST</Tag>
        <span style={{ fontSize: 22, fontWeight: 700, color: C.text, letterSpacing: -0.5, marginTop: 8 }}>Trip to Lisbon</span>
        <span style={{ fontSize: 11, color: C.faint, marginTop: 4 }}>{checked > 0.5 ? '3' : '2'} of 5 done</span>
        <div style={{ display: 'flex', flexDirection: 'column', marginTop: 12 }}>
          {[
            ['Book flights', 1],
            ['Pack travel adapter', 1],
            ['Reserve dinner, Fri 8pm', checked],
            ['Download offline maps', 0],
            ['Exchange some euros', 0],
          ].map(([label, t]) => (
            <div key={label} style={{ display: 'flex', alignItems: 'center', gap: 10, padding: '8px 0', borderBottom: `1px solid ${C.hair}` }}>
              <Check t={t} accent={accent} />
              <span style={{ fontSize: 13, color: t > 0.5 ? C.faint : C.item }}>{label}</span>
            </div>
          ))}
        </div>
      </Card>

      {/* Card 3: shared doc */}
      <Card x={cardX(2)}>
        <Tag>SHARED</Tag>
        <span style={{ fontSize: 22, fontWeight: 700, color: C.text, letterSpacing: -0.5, marginTop: 8 }}>Reading list</span>
        <div style={{ display: 'flex', alignItems: 'center', marginTop: 12 }}>
          <Avatar letter="M" bg={mix(C.text, C.bg, 0.06)} />
          <Avatar letter="T" bg={mix(C.text, C.bg, 0.16)} ml={-8} />
          <Avatar letter="A" bg={mix(C.text, C.bg, 0.34)} ml={-8} />
          <span style={{ fontSize: 12, color: C.muted, marginLeft: 10 }}>3 people</span>
        </div>
        <div style={{ display: 'flex', flexDirection: 'column', marginTop: 14 }}>
          {[
            ['The Quiet Hours', 'Added by Mira'],
            ['Notes on Craft', 'Added by Theo'],
            ['A Field Guide to Fog', 'Added by you'],
          ].map(([t, m]) => (
            <div key={t} style={{ display: 'flex', flexDirection: 'column', padding: '8px 0', borderBottom: `1px solid ${C.hair}` }}>
              <span style={{ fontSize: 13, color: C.item }}>{t}</span>
              <span style={{ fontSize: 11, color: C.faint }}>{m}</span>
            </div>
          ))}
        </div>
        <div style={{ display: 'flex', alignItems: 'center', gap: 7, marginTop: 'auto', opacity: synced }}>
          <div style={{ display: 'flex', width: 7, height: 7, borderRadius: 4, backgroundColor: accent }} />
          <span style={{ fontSize: 12, color: C.muted }}>Synced just now</span>
        </div>
      </Card>
    </div>
  );
}
