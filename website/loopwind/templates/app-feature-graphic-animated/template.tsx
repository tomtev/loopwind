export const meta = {
  name: 'app-feature-graphic-animated',
  description: 'An animated Play Store feature graphic: the icon and headline fade in, a phone rises into view, and tasks get checked off as the progress bar fills. Colours come from loopwind.json: background, foreground, card, muted-foreground and primary',
  type: 'video',
  size: { width: 1024, height: 500 },
  video: { fps: 30, duration: 6 },
  props: {
    appName: 'string?',
    tagline: 'string?',
    subline: 'string?',
    accent: 'string?',
    tasks: 'string[]?',
  },
};

// Palette, filled from loopwind.json when the template renders (the sub-components read it)
const C = {};

const clamp = (x) => Math.max(0, Math.min(1, x));
const easeOut = (t) => 1 - Math.pow(1 - t, 3);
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
      <svg width={size * 0.6} height={size * 0.6} viewBox="6 3 84 84" fill="none">
        <path d="M50 15 C20 15, 10 45, 30 65 C45 80, 70 75, 75 55 C80 35, 60 25, 50 35 C40 45, 45 60, 55 60 C65 60, 70 50, 65 42" stroke={mark} strokeWidth="8.5" strokeLinecap="round" />
      </svg>
    </GlossIcon>
  );
}

// A task row whose checkbox fills and title strikes through as t goes 0 → 1
function Task({ title, meta, t, accent }) {
  return (
    <div style={{ display: 'flex', alignItems: 'center', gap: 12, padding: '11px 0', borderBottom: `1px solid ${C.hair}` }}>
      <div style={{ display: 'flex', position: 'relative', width: 18, height: 18 }}>
        <div style={{ display: 'flex', position: 'absolute', top: 0, left: 0, width: 18, height: 18, borderRadius: 9, border: `1.5px solid ${C.line}` }} />
        <div
          style={{
            display: 'flex',
            position: 'absolute',
            top: 0,
            left: 0,
            width: 18,
            height: 18,
            borderRadius: 9,
            backgroundColor: accent,
            opacity: t,
            alignItems: 'center',
            justifyContent: 'center',
          }}
        >
          {/* Check drawn with borders: SVGs drop out inside translated parents */}
          <div style={{ display: 'flex', width: 5, height: 9, marginTop: -2, borderRight: `2px solid ${C.check}`, borderBottom: `2px solid ${C.check}`, transform: 'rotate(45deg)' }} />
        </div>
      </div>
      <div style={{ display: 'flex', flexDirection: 'column', flex: 1 }}>
        <div style={{ display: 'flex', position: 'relative', alignSelf: 'flex-start' }}>
          <span style={{ fontSize: 12, color: C.text, opacity: 1 - 0.55 * t }}>{title}</span>
          <div style={{ display: 'flex', position: 'absolute', left: 0, top: 8, height: 1, width: `${t * 100}%`, backgroundColor: C.faint }} />
        </div>
        <span style={{ fontSize: 10, color: C.faint, marginTop: 1 }}>{meta}</span>
      </div>
    </div>
  );
}

export default function AppFeatureGraphicAnimated({
  tw,
  config,
  frame = 0,
  appName = 'Cadence',
  tagline = 'Plan less.\nFinish more.',
  subline = 'A calm daily planner for busy people.',
  accent,
  tasks = ['Reply to Jonah’s proposal', 'Draft onboarding copy', 'Book flights to Lisbon', 'Gym, 45 min'],
}) {
  const b = config.colors;
  const screen = b.card;
  const text = b['card-foreground'];
  const hl = Math.abs(brightness(b.primary) - brightness(screen)) > 0.25 ? b.primary : text;
  Object.assign(C, {
    page: b.background, ink: b.foreground, text, muted: b['muted-foreground'], faint: mix(b['muted-foreground'], screen, 0.3),
    line: mix(screen, text, 0.14), hair: mix(screen, text, 0.06), card: mix(screen, text, 0.04), screen,
    bezel: mix(brightness(b.background) < brightness(b.foreground) ? b.background : b.foreground, '#ffffff', 0.1),
    check: accent ? '#ffffff' : hl === b.primary ? b['primary-foreground'] : screen,
  });
  // accent prop overrides the brand's primary
  const mark = accent ? '#ffffff' : b['primary-foreground'];
  const icon = accent || b.primary;
  accent = accent || hl;
  const ms = (frame / 30) * 1000;
  const metas = ['9:00 · Work', '11:30 · Work', '14:00 · Travel', '18:30 · Health'];

  // Task 2 and 3 get checked; task 1 starts done
  const checks = [1, at(ms, 2100, 320), at(ms, 3000, 320), 0];
  const done = checks.reduce((a, b) => a + b, 0);
  // Phone rises in from below, then sinks back out for the loop
  const easeIn = (t) => t * t * t;
  const rise = (1 - at(ms, 300, 1100)) * 480 + easeIn(clamp((ms - 5250) / 650)) * 480;
  const shown = 1 + (ms > 2200 ? 1 : 0) + (ms > 3100 ? 1 : 0);

  return (
    <div style={{ display: 'flex', width: '100%', height: '100%', position: 'relative', overflow: 'hidden', backgroundColor: C.page }}>
      {/* Copy */}
      <div style={{ display: 'flex', flexDirection: 'column', justifyContent: 'center', paddingLeft: 80, width: 560 }}>
        <div style={tw('flex items-center gap-4 ease-out enter-fade-in/0/500 exit-fade-out/5400/500')}>
          <div style={tw('flex ease-spring enter-scale-in/0/700')}>
            <AppMark size={52} accent={icon} mark={mark} />
          </div>
          <span style={{ fontSize: 26, fontWeight: 700, color: C.ink, letterSpacing: -0.6 }}>{appName}</span>
        </div>
        <div style={tw('flex flex-col mt-8 ease-out-cubic enter-fade-in-up/250/700 exit-fade-out/5450/500')}>
          {tagline.split('\n').map((l) => (
            <span key={l} style={{ fontSize: 56, fontWeight: 700, color: C.ink, letterSpacing: -2.4, lineHeight: 1.04 }}>{l}</span>
          ))}
        </div>
        <div style={tw('flex mt-5 ease-out enter-fade-in/500/700 exit-fade-out/5500/500')}>
          <span style={{ color: C.muted, fontSize: 20, letterSpacing: -0.2 }}>{subline}</span>
        </div>
      </div>

      {/* Phone rises in from below, cropped by the bottom edge */}
      <div
        style={{
          display: 'flex',
          transform: `translateY(${rise}px)`,
          position: 'absolute',
          top: 48,
          left: 640,
          width: 280,
          height: 560,
          borderRadius: 44,
          padding: 7,
          backgroundColor: C.bezel,
          backgroundImage: `linear-gradient(180deg, ${mix(C.bezel, '#ffffff', 0.2)} 0%, ${C.bezel} 5%, ${C.bezel} 100%)`,
          boxShadow: '0 2px 6px rgba(0,0,0,0.08), 0 16px 32px rgba(0,0,0,0.10)',
        }}
      >
        <div style={{ display: 'flex', flexDirection: 'column', flex: 1, borderRadius: 37, backgroundColor: C.screen, padding: '0 20px', overflow: 'hidden' }}>
          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', height: 36, padding: '0 6px' }}>
            <span style={{ fontSize: 11, fontWeight: 700, color: C.text }}>9:41</span>
            <div style={{ display: 'flex', width: 70, height: 20, borderRadius: 10, backgroundColor: mix(C.bezel, '#000000', 0.6) }} />
            <div style={{ display: 'flex', width: 18, height: 8, borderRadius: 2, border: `1px solid ${C.text}` }} />
          </div>
          <span style={{ fontSize: 10, fontWeight: 700, color: accent, marginTop: 12, letterSpacing: 0.4 }}>THURSDAY, JUNE 12</span>
          <span style={{ fontSize: 28, fontWeight: 700, color: C.ink, letterSpacing: -1, marginTop: 2 }}>Today</span>

          {/* Progress */}
          <div style={{ display: 'flex', flexDirection: 'column', marginTop: 14, padding: '12px 14px', borderRadius: 14, backgroundColor: C.card }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'baseline' }}>
              <span style={{ fontSize: 13, fontWeight: 700, color: C.text }}>{shown} of 4 done</span>
              <span style={{ fontSize: 10, color: C.muted }}>{Math.round((done / 4) * 100)}%</span>
            </div>
            <div style={{ display: 'flex', height: 5, borderRadius: 3, backgroundColor: C.line, marginTop: 8 }}>
              <div style={{ display: 'flex', width: `${(done / 4) * 100}%`, height: 5, borderRadius: 3, backgroundColor: accent }} />
            </div>
          </div>

          <span style={{ fontSize: 9, fontWeight: 700, color: C.faint, marginTop: 16, letterSpacing: 0.5 }}>SCHEDULED</span>
          <div style={{ display: 'flex', flexDirection: 'column' }}>
            {tasks.slice(0, 4).map((t, i) => (
              <Task key={t} title={t} meta={metas[i] || ''} t={checks[i]} accent={accent} />
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}
