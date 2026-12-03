export const meta = {
  name: 'weather-widget-home-screen',
  description: 'A 9:16 promo for a weather app’s home screen widgets. The home screen starts to jiggle, a large forecast widget drops in at the top and pushes the app icons down, then a rain widget and a sunset widget pop in beside each other. The temperature counts up, the hourly forecast fills in, and the widgets lift away at the end so the loop restarts on the plain home screen',
  type: 'video',
  size: { width: 1080, height: 1920 },
  video: { fps: 30, duration: 10 },
  props: {
    headline: 'string?',
    subtitle: 'string?',
    appName: 'string?',
    city: 'string?',
    temperature: 'number?',
    condition: 'string?',
  },
};

// ---------- colour + easing helpers (all colours come from loopwind.json) ----------
function rgb(c) {
  const h = String(c || '').replace('#', '');
  if (!/^[0-9a-f]{3}([0-9a-f]{3})?$/i.test(h)) return null;
  const f = h.length === 3 ? h.split('').map((x) => x + x).join('') : h;
  return [0, 2, 4].map((i) => parseInt(f.slice(i, i + 2), 16));
}
const brightness = (c) => {
  const v = rgb(c);
  return v ? (0.299 * v[0] + 0.587 * v[1] + 0.114 * v[2]) / 255 : 1;
};
function mix(a, b, t) {
  const x = rgb(a), y = rgb(b);
  if (!x || !y) return a;
  return '#' + x.map((v, i) => Math.round(v + (y[i] - v) * t).toString(16).padStart(2, '0')).join('');
}
function alpha(c, a) {
  const v = rgb(c);
  return v ? `rgba(${v[0]},${v[1]},${v[2]},${a})` : c;
}
const clamp = (x) => Math.max(0, Math.min(1, x));
const out3 = (t) => 1 - Math.pow(1 - clamp(t), 3);
const inOut = (t) => {
  t = clamp(t);
  return t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2;
};
const seg = (ms, s, d, e = out3) => e((ms - s) / d);

function palette(c) {
  const dark = brightness(c.background) < brightness(c.foreground);
  const P = { bg: c.background, fg: c.foreground, card: c.card, text: c['card-foreground'], muted: c['muted-foreground'], border: c.border };
  P.hl = Math.abs(brightness(c.primary) - brightness(c.card)) > 0.25 ? c.primary : P.text;
  P.hlFg = P.hl === c.primary ? c['primary-foreground'] : c.card;
  P.line = mix(c.card, P.text, 0.12);
  P.hair = mix(c.card, P.text, 0.07);
  P.tile = mix(c.card, P.text, 0.045);
  P.bezel = mix(dark ? c.background : c.foreground, '#ffffff', 0.13);
  return P;
}

// ---------- device ----------
function StatusBar({ P, w, sb, color }) {
  const fs = Math.round(w * 0.043);
  const ink = color || P.text;
  return (
    <div style={{ display: 'flex', position: 'absolute', left: 0, top: 0, width: '100%', height: sb, alignItems: 'center', justifyContent: 'space-between', padding: `0 ${w * 0.075}px 0 ${w * 0.09}px` }}>
      <span style={{ fontSize: fs, fontWeight: 700, color: ink }}>9:41</span>
      <div style={{ display: 'flex', width: w * 0.28, height: w * 0.08, borderRadius: w * 0.04, backgroundColor: mix(P.bezel, '#000000', 0.7) }} />
      <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
        <div style={{ display: 'flex', alignItems: 'flex-end', gap: 3 }}>
          {[0.4, 0.6, 0.8, 1].map((k) => (
            <div key={k} style={{ display: 'flex', width: 5, height: fs * 0.62 * k, borderRadius: 1, backgroundColor: ink }} />
          ))}
        </div>
        <div style={{ display: 'flex', width: fs * 1.35, height: fs * 0.66, borderRadius: 6, border: `2px solid ${alpha(ink, 0.45)}`, padding: 2 }}>
          <div style={{ display: 'flex', width: '72%', height: '100%', borderRadius: 3, backgroundColor: ink }} />
        </div>
      </div>
    </div>
  );
}

const phoneDims = (w, h) => {
  const bz = Math.round(w * 0.028);
  return { bz, sw: w - bz * 2, sh: h - bz * 2, sb: Math.round(w * 0.133), r: Math.round(w * 0.16) };
};
function Phone({ P, w, h, x = 0, y = 0, screen, children, style = {}, statusColor, status = true }) {
  const d = phoneDims(w, h);
  return (
    <div
      style={{
        display: 'flex',
        position: 'absolute',
        left: x,
        top: y,
        width: w,
        height: h,
        borderRadius: d.r,
        backgroundColor: P.bezel,
        backgroundImage: `linear-gradient(160deg, ${mix(P.bezel, '#ffffff', 0.2)} 0%, ${P.bezel} 14%, ${P.bezel} 100%)`,
        boxShadow: '0 40px 90px rgba(0,0,0,0.30), 0 10px 24px rgba(0,0,0,0.16)',
        ...style,
      }}
    >
      <div style={{ display: 'flex', position: 'absolute', left: d.bz, top: d.bz, width: d.sw, height: d.sh, borderRadius: d.r - d.bz, backgroundColor: screen || P.card, overflow: 'hidden' }}>
        {children}
        {status && <StatusBar P={P} w={w} sb={d.sb} color={statusColor} />}
      </div>
    </div>
  );
}

const PW = 700;
const PHH = 1440;
const PX = 190;
const PY = 430;
const D = phoneDims(PW, PHH);
const COLS = 4;
const ICON = 118;
const PADX = 50;
const GAP = (D.sw - PADX * 2 - COLS * ICON) / (COLS - 1);
const ROW = 172;
const TOP = D.sb + 40;

function Sun({ size, P }) {
  return (
    <svg width={size} height={size} viewBox="0 0 40 40">
      {[0, 45, 90, 135, 180, 225, 270, 315].map((a) => (
        <path key={a} d="M20 3 V8" stroke={P.hl} strokeWidth="3" strokeLinecap="round" transform={`rotate(${a} 20 20)`} />
      ))}
      <circle cx="20" cy="20" r="8" fill={P.hl} />
    </svg>
  );
}
function Cloud({ size, P, sun = false }) {
  return (
    <svg width={size} height={size} viewBox="0 0 40 40">
      {sun && <circle cx="25" cy="14" r="8" fill={P.hl} />}
      <path d="M11 31 H29 A7 7 0 0 0 29 17 A9 9 0 0 0 12 19 A6 6 0 0 0 11 31 Z" fill={P.text} />
    </svg>
  );
}
function Rain({ size, P }) {
  return (
    <svg width={size} height={size} viewBox="0 0 40 40">
      <path d="M11 25 H29 A7 7 0 0 0 29 11 A9 9 0 0 0 12 13 A6 6 0 0 0 11 25 Z" fill={P.muted} />
      {[13, 20, 27].map((x) => (
        <path key={x} d={`M${x} 29 L${x - 2} 35`} stroke={P.hl} strokeWidth="3" strokeLinecap="round" />
      ))}
    </svg>
  );
}

// Plain app icons: rounded tiles with a simple glyph
const DOCK = [
  ['Phone', 'M9 7 L12 7 L14 12 L12 13.5 C13 16 15.5 18.5 18 19.5 L19.5 17.5 L24.5 19.5 V22.5 C24.5 24 23 25 21.5 25 C13 24.5 7.5 19 7 10.5 C7 8.5 8 7 9 7 Z'],
  ['Messages', 'M7 15 C7 10 11 8 16 8 C21 8 25 10 25 15 C25 20 21 22 16 22 C14.5 22 13 21.8 12 21.4 L8 24 L9 19.6 C7.7 18.4 7 16.8 7 15 Z'],
  ['Browser', 'M16 7 A9 9 0 1 0 16.01 7 M19.5 12.5 L17.5 17.5 L12.5 19.5 L14.5 14.5 Z'],
  ['Settings', 'M16 12 A4 4 0 1 0 16.01 12 M16 6 V9 M16 23 V26 M6 16 H9 M23 16 H26 M9 9 L11 11 M21 21 L23 23 M23 9 L21 11 M11 21 L9 23'],
];
const APPS = [
  ['Mail', 'M6 9 L16 16 L26 9 M6 9 H26 V23 H6 Z'],
  ['Notes', 'M9 7 H23 V25 H9 Z M12 12 H20 M12 16 H20 M12 20 H17'],
  ['Photos', 'M8 22 L13 15 L17 19 L20 16 L24 22 Z M19 10 A2 2 0 1 0 19.01 10'],
  ['Maps', 'M7 9 L13 7 L19 9 L25 7 V23 L19 25 L13 23 L7 25 Z M13 7 V23 M19 9 V25'],
  ['Clock', 'M16 7 A9 9 0 1 0 16.01 7 M16 11 V16 L20 18'],
  ['Music', 'M12 22 V9 L23 7 V20 M12 22 A3 3 0 1 1 11.99 22 M23 20 A3 3 0 1 1 22.99 20'],
  ['Wallet', 'M6 10 H24 V24 H6 Z M18 15 H26 V19 H18 Z'],
  ['Files', 'M6 9 H13 L15 11 H26 V24 H6 Z'],
  ['Camera', 'M6 11 H11 L13 8 H19 L21 11 H26 V24 H6 Z M16 13 A4 4 0 1 0 16.01 13'],
  ['Books', 'M8 8 H14 V24 H8 Z M16 8 H22 L25 24 H19 Z'],
  ['Health', 'M16 24 C9 19 7 16 7 12.5 A4.5 4.5 0 0 1 16 10 A4.5 4.5 0 0 1 25 12.5 C25 16 23 19 16 24 Z'],
  ['Home', 'M7 15 L16 8 L25 15 V24 H7 Z M13 24 V18 H19 V24'],
  ['Podcasts', 'M16 13 A3 3 0 1 0 16.01 13 M10 20 A8 8 0 1 1 22 20 M16 19 V25'],
  ['Calendar', 'M7 9 H25 V24 H7 Z M7 13 H25 M11 6 V10 M21 6 V10'],
  ['Calculator', 'M9 7 H23 V25 H9 Z M12 10 H20 V13 H12 Z M12 17 H13 M16 17 H17 M20 17 H21 M12 21 H13 M16 21 H17 M20 21 H21'],
  ['Nimbus', 'M10 23 H22 A5 5 0 0 0 22 13 A7 7 0 0 0 9.5 14.5 A4.3 4.3 0 0 0 10 23 Z'],
  ['Contacts', 'M16 15 A4 4 0 1 0 16.01 15 M9 25 C9 20 23 20 23 25'],
  ['Stocks', 'M7 21 L12 15 L16 18 L25 9 M20 9 H25 V14'],
  ['Translate', 'M7 9 H17 M12 7 V9 M9 9 C10 14 14 17 17 18 M15 9 C14 14 10 17 7 18 M18 25 L21.5 16 L25 25 M19 22 H24'],
  ['Voice', 'M8 16 V16 M12 12 V20 M16 8 V24 M20 12 V20 M24 15 V17'],
  ['Find', 'M14 9 A5 5 0 1 0 14.01 9 M18 18 L24 24'],
  ['Tips', 'M16 7 A6 6 0 0 0 12 18 V21 H20 V18 A6 6 0 0 0 16 7 M13 24 H19'],
  ['Weather', 'M16 10 A6 6 0 1 0 16.01 10 M16 4 V6 M16 26 V28 M4 16 H6 M26 16 H28'],
];

function AppIcon({ P, glyph, size, accent }) {
  const bg = accent ? P.hl : mix(P.card, P.text, 0.1);
  const ink = accent ? P.hlFg : P.text;
  return (
    <div style={{ display: 'flex', width: size, height: size, borderRadius: size * 0.225, backgroundColor: bg, alignItems: 'center', justifyContent: 'center', boxShadow: '0 6px 14px rgba(0,0,0,0.18)' }}>
      <svg width={size * 0.56} height={size * 0.56} viewBox="4 4 24 24">
        <path d={glyph} stroke={ink} strokeWidth="1.8" fill="none" strokeLinecap="round" strokeLinejoin="round" />
      </svg>
    </div>
  );
}

function Widget({ P, x, y, w, h, t, children }) {
  // t: 0 → 1 drop in with a little overshoot; values above 1 are ignored
  const s = 0.6 + 0.4 * t;
  return (
    <div style={{ display: 'flex', position: 'absolute', left: x, top: y, width: w, height: h, borderRadius: 44, backgroundColor: mix(P.card, P.text, 0.07), overflow: 'hidden', opacity: clamp(t * 3), transform: `scale(${s})`, boxShadow: '0 16px 36px rgba(0,0,0,0.22)' }}>
      {children}
    </div>
  );
}

const spring = (t) => {
  t = clamp(t);
  return 1 - Math.exp(-6 * t) * Math.cos(9 * t);
};

export default function WeatherWidgetHomeScreen({
  fit,
  frame,
  config,
  headline = 'Your forecast, right on your home screen',
  subtitle = 'Widgets that refresh every 15 minutes.',
  appName = 'Nimbus',
  city = 'Bergen',
  temperature = 14,
  condition = 'Partly cloudy',
}) {
  const P = palette(config.colors);
  const ms = (frame / 30) * 1000;
  const END = 8700;
  const away = seg(ms, END, 800, inOut);
  const a1 = spring((ms - 1300) / 1100) * (1 - away);
  const a2 = spring((ms - 3000) / 1100) * (1 - away);
  const shiftRows = 2 * seg(ms, 1250, 700, inOut) * (1 - away) + 2 * seg(ms, 2950, 700, inOut) * (1 - away);
  const jiggle = seg(ms, 700, 300) * (1 - seg(ms, 5200, 300));
  const W = D.sw - PADX * 2;
  const HW = (W - GAP) / 2;
  const WH = ROW * 2 - 38;
  const temp = Math.round(temperature * seg(ms, 1600, 1400));
  const hours = [
    ['Now', 'cloudsun', temperature],
    ['15', 'sun', temperature + 1],
    ['16', 'sun', temperature + 2],
    ['17', 'cloud', temperature + 1],
    ['18', 'rain', temperature - 1],
    ['19', 'rain', temperature - 2],
  ];
  const glyph = (k, s) => (k === 'sun' ? <Sun size={s} P={P} /> : k === 'rain' ? <Rain size={s} P={P} /> : <Cloud size={s} P={P} sun={k === 'cloudsun'} />);
  const rain = [0.1, 0.2, 0.35, 0.6, 0.8, 0.7, 0.5, 0.45, 0.3, 0.2, 0.15, 0.1];
  const sunsetP = 0.15 + 0.6 * seg(ms, 3400, 2400, inOut);
  const arc = (p) => {
    const a = Math.PI * (1 - p);
    return [HW / 2 + Math.cos(a) * 110, 170 - Math.sin(a) * 92];
  };
  const [sx, sy] = arc(sunsetP);

  return (
    <div style={{ display: 'flex', width: '100%', height: '100%', position: 'relative', backgroundColor: P.bg, overflow: 'hidden' }}>
      <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', position: 'absolute', left: 90, top: 110, width: 900 }}>
        <div style={{ display: 'flex', width: 900, height: 200, alignItems: 'center', justifyContent: 'center' }}>
          <span style={{ ...fit(headline, { lines: 2, max: 84, min: 44, className: 'font-bold tracking-tight text-center text-balance', lineHeight: 1.05 }), color: P.fg, textAlign: 'center' }}>{headline}</span>
        </div>
        <div style={{ display: 'flex', width: 800, justifyContent: 'center', marginTop: 16 }}>
          <span style={{ ...fit(subtitle, { lines: 1, max: 34, min: 20 }), color: P.muted }}>{`${appName} · ${subtitle}`}</span>
        </div>
      </div>

      <Phone P={P} w={PW} h={PHH} x={PX} y={PY} screen={mix(P.bg, P.fg, 0.05)}>
        {/* wallpaper */}
        <div style={{ display: 'flex', position: 'absolute', left: 0, top: 0, width: D.sw, height: D.sh, backgroundImage: `linear-gradient(170deg, ${mix(P.bg, P.fg, 0.1)} 0%, ${mix(P.bg, P.fg, 0.03)} 60%, ${P.bg} 100%)` }} />
        <div style={{ display: 'flex', position: 'absolute', left: -200, top: 760, width: 900, height: 900, borderRadius: 450, backgroundColor: alpha(P.fg, 0.035) }} />

        {/* app icons, pushed down as widgets arrive */}
        {APPS.map(([n0, g], i) => {
          const name = n0 === 'Nimbus' ? appName : n0;
          const r = Math.floor(i / COLS) + shiftRows;
          const c = i % COLS;
          const vis = 1 - clamp((r - 5.3) / 0.5);
          const wob = Math.sin(ms / 70 + i * 1.7) * 2.2 * jiggle;
          return (
            <div key={name} style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', position: 'absolute', left: PADX + c * (ICON + GAP) - 10, top: TOP + r * ROW, width: ICON + 20, opacity: vis, transform: `rotate(${wob}deg)` }}>
              <AppIcon P={P} glyph={g} size={ICON} accent={name === appName} />
              <span style={{ fontSize: 21, color: P.fg, marginTop: 10 }}>{name}</span>
            </div>
          );
        })}

        {/* large forecast widget */}
        <Widget P={P} x={PADX} y={TOP} w={W} h={WH} t={a1}>
          <div style={{ display: 'flex', flexDirection: 'column', width: W, padding: '30px 34px' }}>
            <div style={{ display: 'flex', justifyContent: 'space-between' }}>
              <div style={{ display: 'flex', flexDirection: 'column' }}>
                <span style={{ fontSize: 26, fontWeight: 600, color: P.text }}>{city}</span>
                <span style={{ fontSize: 76, fontWeight: 300, color: P.text, letterSpacing: -3, lineHeight: 1 }}>{`${temp}°`}</span>
              </div>
              <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'flex-end' }}>
                <Cloud size={62} P={P} sun />
                <span style={{ fontSize: 21, color: P.text, marginTop: 4 }}>{condition}</span>
                <span style={{ fontSize: 19, color: P.muted }}>{`H:${temperature + 3}°  L:${temperature - 5}°`}</span>
              </div>
            </div>
            <div style={{ display: 'flex', justifyContent: 'space-between', marginTop: 22 }}>
              {hours.map(([h, k, v], i) => {
                const o = seg(ms, 1900 + i * 110, 400);
                return (
                  <div key={i} style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 6, opacity: o, transform: `translateY(${(1 - o) * 12}px)` }}>
                    <span style={{ fontSize: 18, color: P.muted }}>{h}</span>
                    {glyph(k, 36)}
                    <span style={{ fontSize: 21, fontWeight: 600, color: P.text }}>{`${v}°`}</span>
                  </div>
                );
              })}
            </div>
          </div>
        </Widget>

        {/* rain widget */}
        <Widget P={P} x={PADX} y={TOP + ROW * 2} w={HW} h={WH} t={a2}>
          <div style={{ display: 'flex', flexDirection: 'column', width: HW, padding: '28px 28px' }}>
            <span style={{ fontSize: 22, fontWeight: 600, color: P.text }}>Rain</span>
            <span style={{ fontSize: 19, color: P.muted, marginTop: 2 }}>Starts around 18:10</span>
            <div style={{ display: 'flex', alignItems: 'flex-end', gap: 5, height: 120, marginTop: 'auto' }}>
              {rain.map((v, i) => (
                <div key={i} style={{ display: 'flex', flex: 1, height: Math.max(4, 120 * v * seg(ms, 3300 + i * 50, 600)), borderRadius: 4, backgroundColor: v > 0.4 ? P.hl : P.line }} />
              ))}
            </div>
          </div>
        </Widget>

        {/* sunset widget */}
        <Widget P={P} x={PADX + HW + GAP} y={TOP + ROW * 2} w={HW} h={WH} t={spring((ms - 3200) / 1100) * (1 - away)}>
          <div style={{ display: 'flex', flexDirection: 'column', position: 'relative', width: HW, padding: '28px 28px' }}>
            <span style={{ fontSize: 22, fontWeight: 600, color: P.text }}>Sunset</span>
            <span style={{ fontSize: 44, fontWeight: 600, color: P.text, letterSpacing: -1.5 }}>21:47</span>
            <svg width={HW} height="200" viewBox={`0 0 ${HW} 200`} style={{ position: 'absolute', left: 0, top: 110 }}>
              <path d={`M${HW / 2 - 110} 170 A110 92 0 0 1 ${HW / 2 + 110} 170`} stroke={mix(P.card, P.text, 0.25)} strokeWidth="4" fill="none" />
              <path d={`M20 170 H${HW - 20}`} stroke={P.line} strokeWidth="2" />
              <circle cx={sx} cy={sy} r="13" fill={P.hl} />
            </svg>
          </div>
        </Widget>

        {/* dock */}
        <div style={{ display: 'flex', position: 'absolute', left: 28, top: D.sh - 196, width: D.sw - 56, height: 166, borderRadius: 56, backgroundColor: alpha(P.fg, 0.08), alignItems: 'center', justifyContent: 'space-around', padding: '0 18px' }}>
          {DOCK.map(([n, g]) => (
            <AppIcon key={n} P={P} glyph={g} size={ICON} />
          ))}
        </div>

        {/* edit-mode Done label while icons jiggle */}
        <div style={{ display: 'flex', position: 'absolute', right: 40, top: D.sb + 2, opacity: jiggle }}>
          <span style={{ fontSize: 24, fontWeight: 700, color: P.fg }}>Done</span>
        </div>
      </Phone>
    </div>
  );
}
