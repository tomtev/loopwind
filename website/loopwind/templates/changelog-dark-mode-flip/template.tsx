export const meta = {
  name: 'changelog-dark-mode-flip',
  description: 'A dark mode release: the theme switch in a product dashboard slides on and the whole interface flips from light to dark behind a sweeping edge, holds, then flips back, so it loops. Both themes are built from the brand colours.',
  type: 'video',
  size: { width: 1080, height: 1080 },
  video: { fps: 30, duration: 8 },
  props: {
    product: 'string?',
    title: 'string?',
    lightLabel: 'string?',
    darkLabel: 'string?',
    stats: { type: 'list', label: 'Dashboard stats', optional: true, min: 1, max: 3, item: { value: 'string', label: 'string' } },
  },
};

const clamp = (v) => Math.max(0, Math.min(1, v));
const inOut = (t) => {
  t = clamp(t);
  return t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2;
};
const easeOut = (t) => 1 - Math.pow(1 - clamp(t), 3);
function rgb(c) {
  const h = String(c || '').replace('#', '');
  const f = h.length === 3 ? h.split('').map((x) => x + x).join('') : h.slice(0, 6);
  return [0, 2, 4].map((i) => parseInt(f.slice(i, i + 2), 16) || 0);
}
function mix(a, b, t) {
  const [x, y] = [rgb(a), rgb(b)];
  return '#' + x.map((v, i) => Math.round(v + (y[i] - v) * t).toString(16).padStart(2, '0')).join('');
}
const brightness = (c) => {
  const [r, g, b] = rgb(c);
  return (0.299 * r + 0.587 * g + 0.114 * b) / 255;
};

const defaultStats = [
  { value: '$48.2k', label: 'Revenue' },
  { value: '1,284', label: 'Orders' },
  { value: '3.9%', label: 'Conversion' },
];

const W = 900;
const H = 600;

function UI({ P, fit, toggle, stats, bars, labels, mode }) {
  const knob = inOut(toggle);
  return (
    <div style={{ display: 'flex', flexDirection: 'column', width: W, height: H, backgroundColor: P.bg }}>
      {/* Top bar */}
      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', height: 72, padding: '0 28px', borderBottom: `1px solid ${P.line}` }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
          <div style={{ display: 'flex', width: 28, height: 28, borderRadius: 8, backgroundColor: P.fg }} />
          <div style={{ display: 'flex', width: 120, height: 10, borderRadius: 5, backgroundColor: P.line }} />
        </div>
        <div style={{ display: 'flex', alignItems: 'center', gap: 14 }}>
          <span style={{ ...fit(mode ? labels[1] : labels[0], { width: 150, max: 20, min: 12, className: 'font-bold' }), color: P.muted }}>{mode ? labels[1] : labels[0]}</span>
          {/* Sun / moon switch */}
          <div style={{ display: 'flex', position: 'relative', width: 76, height: 40, borderRadius: 20, backgroundColor: mix(P.line, P.hl, knob) }}>
            <div style={{ display: 'flex', position: 'absolute', top: 4, left: 4 + knob * 36, width: 32, height: 32, borderRadius: 16, backgroundColor: P.knob, alignItems: 'center', justifyContent: 'center', boxShadow: '0 2px 6px rgba(0,0,0,0.25)' }}>
              {knob < 0.5 ? (
                <svg width="18" height="18" viewBox="0 0 24 24">
                  <circle cx="12" cy="12" r="4.5" fill={P.knobInk} />
                  {[0, 45, 90, 135, 180, 225, 270, 315].map((a) => (
                    <path key={a} d={`M12 2.5 V5`} stroke={P.knobInk} strokeWidth="2.2" strokeLinecap="round" transform={`rotate(${a} 12 12)`} />
                  ))}
                </svg>
              ) : (
                <svg width="18" height="18" viewBox="0 0 24 24">
                  <path d="M20 14.5A8 8 0 0 1 9.5 4a8 8 0 1 0 10.5 10.5z" fill={P.knobInk} />
                </svg>
              )}
            </div>
          </div>
        </div>
      </div>
      <div style={{ display: 'flex', flex: 1 }}>
        {/* Sidebar */}
        <div style={{ display: 'flex', flexDirection: 'column', width: 190, padding: 24, gap: 18, backgroundColor: P.side, borderRight: `1px solid ${P.line}` }}>
          {[96, 74, 110, 66, 88].map((w, i) => (
            <div key={i} style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
              <div style={{ display: 'flex', width: 16, height: 16, borderRadius: 4, backgroundColor: i === 0 ? P.hl : P.line }} />
              <div style={{ display: 'flex', width: w, height: 8, borderRadius: 4, backgroundColor: i === 0 ? P.muted : P.line }} />
            </div>
          ))}
        </div>
        {/* Main */}
        <div style={{ display: 'flex', flexDirection: 'column', flex: 1, padding: 28, gap: 20 }}>
          <div style={{ display: 'flex', gap: 16 }}>
            {stats.map((s, i) => (
              <div key={i} style={{ display: 'flex', flexDirection: 'column', flex: 1, padding: 18, borderRadius: 14, backgroundColor: P.card, border: `1px solid ${P.line}` }}>
                <span style={{ ...fit(s.label, { width: 170, max: 16, min: 11 }), color: P.muted }}>{s.label}</span>
                <span style={{ ...fit(s.value, { width: 170, max: 34, min: 16, className: 'font-bold tracking-tight' }), color: P.fg, marginTop: 6 }}>{s.value}</span>
              </div>
            ))}
          </div>
          <div style={{ display: 'flex', flexDirection: 'column', flex: 1, padding: 20, borderRadius: 14, backgroundColor: P.card, border: `1px solid ${P.line}` }}>
            <div style={{ display: 'flex', width: 140, height: 10, borderRadius: 5, backgroundColor: P.line }} />
            <div style={{ display: 'flex', flex: 1, alignItems: 'flex-end', gap: 14, marginTop: 16 }}>
              {bars.map((b, i) => (
                <div key={i} style={{ display: 'flex', flex: 1, height: `${b * 100}%`, borderRadius: 6, backgroundColor: i === bars.length - 2 ? P.hl : P.bar }} />
              ))}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

export default function ChangelogDarkModeFlip({
  tw,
  fit,
  frame,
  config,
  product = 'Stockroom',
  title = 'Dark mode is here',
  lightLabel = 'Light',
  darkLabel = 'Dark',
  stats = defaultStats,
}) {
  const c = config.colors;
  const darkFirst = brightness(c.background) <= brightness(c.foreground);
  const darkTok = darkFirst ? c.background : c.foreground;
  const lightTok = darkFirst ? c.foreground : c.background;
  const hlOn = (bg) => (Math.abs(brightness(c.primary) - brightness(bg)) > 0.2 ? c.primary : mix(bg, bg === lightTok ? darkTok : lightTok, 0.85));

  const LIGHT = {
    bg: lightTok,
    side: mix(lightTok, darkTok, 0.035),
    card: mix(lightTok, darkTok, 0.02),
    fg: darkTok,
    muted: mix(lightTok, darkTok, 0.55),
    line: mix(lightTok, darkTok, 0.1),
    bar: mix(lightTok, darkTok, 0.14),
    hl: hlOn(lightTok),
    knob: lightTok,
    knobInk: mix(lightTok, darkTok, 0.6),
  };
  const DARK = {
    bg: darkTok,
    side: mix(darkTok, lightTok, 0.03),
    card: mix(darkTok, lightTok, 0.045),
    fg: lightTok,
    muted: mix(darkTok, lightTok, 0.55),
    line: mix(darkTok, lightTok, 0.12),
    bar: mix(darkTok, lightTok, 0.16),
    hl: hlOn(darkTok),
    knob: lightTok,
    knobInk: darkTok,
  };

  const f = frame % 240;
  // Switch on at 30, sweep to dark 40–76; switch off at 150, sweep back 160–196
  const toggle = clamp((f - 30) / 12) - clamp((f - 150) / 12);
  const wipe = inOut((f - 40) / 36) - inOut((f - 160) / 36);
  const isDark = f >= 40 && f < 196;
  const bars = [0.42, 0.58, 0.5, 0.72, 0.64, 0.86, 0.7].map((b, i) => b * (0.92 + 0.08 * Math.sin((f / 240) * Math.PI * 2 * 2 + i)));
  const list = stats.slice(0, 3);
  const labels = [lightLabel, darkLabel];

  const X = 90;
  const Y = 380;
  const edge = wipe * W;

  return (
    <div style={tw('flex flex-col w-full h-full bg-background relative overflow-hidden')}>
      <div style={{ ...tw('flex flex-col absolute'), left: X, top: 96, width: W }}>
        <span style={fit(product, { width: 400, max: 30, min: 18, className: 'font-bold text-muted-foreground' })}>{product}</span>
        <div style={{ display: 'flex', width: W, height: 200, marginTop: 14, alignItems: 'flex-start' }}>
          <span style={fit(title, { width: W, height: 200, lines: 2, max: 104, min: 48, className: 'font-bold tracking-tight text-foreground', lineHeight: 1.0 })}>{title}</span>
        </div>
      </div>

      <div style={{ display: 'flex', position: 'absolute', left: X, top: Y, width: W, height: H, borderRadius: 28, overflow: 'hidden', border: `1px solid ${mix(c.background, c.foreground, 0.16)}`, boxShadow: '0 40px 80px rgba(0,0,0,0.35)' }}>
        <div style={{ display: 'flex', position: 'absolute', left: 0, top: 0 }}>
          <UI P={LIGHT} fit={fit} toggle={toggle} stats={list} bars={bars} labels={labels} mode={isDark} />
        </div>
        {edge > 0.5 && (
          <div style={{ display: 'flex', position: 'absolute', left: 0, top: 0, width: edge, height: H, overflow: 'hidden' }}>
            <UI P={DARK} fit={fit} toggle={toggle} stats={list} bars={bars} labels={labels} mode={isDark} />
          </div>
        )}
        {edge > 0.5 && edge < W - 0.5 && (
          <div style={{ display: 'flex', position: 'absolute', left: edge - 2, top: 0, width: 4, height: H, backgroundColor: DARK.hl, boxShadow: '0 0 30px rgba(0,0,0,0.4)' }} />
        )}
      </div>

      {/* Mode caption under the window */}
      <div style={{ ...tw('flex absolute items-center'), left: X, top: Y + H + 30, gap: 14 }}>
        {[0, 1].map((m) => {
          const on = m === 1 ? wipe : 1 - wipe;
          return (
            <div key={m} style={{ display: 'flex', alignItems: 'center', gap: 10, marginRight: 20 }}>
              <div style={{ display: 'flex', width: 14, height: 14, borderRadius: 7, backgroundColor: mix(mix(c.background, c.foreground, 0.2), c.foreground, on) }} />
              <span style={{ ...fit(labels[m], { width: 200, max: 24, min: 14, className: 'font-bold' }), color: mix(c['muted-foreground'], c.foreground, on) }}>{labels[m]}</span>
            </div>
          );
        })}
      </div>
    </div>
  );
}
