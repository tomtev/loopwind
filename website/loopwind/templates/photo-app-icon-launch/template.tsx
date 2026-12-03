export const meta = {
  name: 'photo-app-icon-launch',
  description: 'A 9:16 launch sequence for a photo editing app. On the home screen the app icon is tapped and grows to fill the phone, becoming the splash screen; the logo then glides up into the header as the photo library fills in. A photo opens in the editor and an exposure slider is dragged until the picture brightens, then it fades back to the home screen for a seamless loop',
  type: 'video',
  size: { width: 1080, height: 1920 },
  video: { fps: 30, duration: 9 },
  props: {
    appName: 'string?',
    headline: 'string?',
    subtitle: 'string?',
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

const PW = 740;
const PHH = 1500;
const PX = 170;
const PY = 90;
const D = phoneDims(PW, PHH);
const ICON = 124;
const COLS = 4;
const PADX = 54;
const GAP = (D.sw - PADX * 2 - COLS * ICON) / (COLS - 1);
const ROW = 180;
const TOP = D.sb + 40;
const APP_I = 5; // grid slot of our icon

function Photo({ P, k, w, h, light = 0 }) {
  const sky = [mix(P.card, P.text, 0.1), mix(P.card, P.text, 0.18), mix(P.card, P.text, 0.06), mix(P.card, P.text, 0.14)][k % 4];
  const shapes = [
    <g key="a"><circle cx="70" cy="34" r="12" fill={P.hl} /><path d="M0 70 L30 45 L55 62 L80 38 L100 55 V100 H0 Z" fill={mix(P.card, P.text, 0.3)} /><path d="M0 85 L40 66 L70 80 L100 70 V100 H0 Z" fill={mix(P.card, P.text, 0.45)} /></g>,
    <g key="b"><circle cx="50" cy="60" r="20" fill={P.hl} /><rect x="0" y="62" width="100" height="38" fill={mix(P.card, P.text, 0.35)} /><path d="M0 72 H100 M10 80 H90 M20 88 H80" stroke={mix(P.card, P.text, 0.5)} strokeWidth="2" /></g>,
    <g key="c"><rect x="8" y="40" width="16" height="60" fill={mix(P.card, P.text, 0.4)} /><rect x="28" y="26" width="20" height="74" fill={mix(P.card, P.text, 0.3)} /><rect x="52" y="48" width="14" height="52" fill={mix(P.card, P.text, 0.45)} /><rect x="70" y="32" width="22" height="68" fill={mix(P.card, P.text, 0.35)} /><circle cx="84" cy="16" r="7" fill={P.hl} /></g>,
    <g key="d"><path d="M0 100 C20 60 40 50 50 20 C60 50 80 60 100 100 Z" fill={mix(P.card, P.text, 0.32)} /><circle cx="22" cy="24" r="9" fill={P.hl} /></g>,
  ][k % 4];
  return (
    <div style={{ display: 'flex', position: 'relative', width: w, height: h, overflow: 'hidden', flexShrink: 0 }}>
      <svg width={w} height={h} viewBox="0 0 100 100" preserveAspectRatio="xMidYMid slice">
        <rect x="0" y="0" width="100" height="100" fill={sky} />
        {shapes}
      </svg>
      {light > 0 && <div style={{ display: 'flex', position: 'absolute', left: 0, top: 0, width: w, height: h, backgroundColor: `rgba(255,255,255,${0.32 * light})` }} />}
    </div>
  );
}

function Mark({ size, color, bg }) {
  // aperture-like mark
  return (
    <svg width={size} height={size} viewBox="0 0 24 24">
      <circle cx="12" cy="12" r="9" fill="none" stroke={color} strokeWidth="2.2" />
      <path d="M12 3 L15 11 M21 12 L13 14.5 M12 21 L9 13 M3 12 L11 9.5" stroke={color} strokeWidth="2" strokeLinecap="round" />
    </svg>
  );
}

const GLYPHS = [
  'M6 9 L16 16 L26 9 M6 9 H26 V23 H6 Z',
  'M9 7 H23 V25 H9 Z M12 12 H20 M12 16 H20',
  'M7 9 L13 7 L19 9 L25 7 V23 L19 25 L13 23 L7 25 Z',
  'M16 7 A9 9 0 1 0 16.01 7 M16 11 V16 L20 18',
  'M12 22 V9 L23 7 V20',
  null,
  'M6 10 H24 V24 H6 Z M18 15 H26 V19 H18 Z',
  'M6 9 H13 L15 11 H26 V24 H6 Z',
  'M7 9 H25 V24 H7 Z M7 13 H25',
  'M7 15 L16 8 L25 15 V24 H7 Z',
  'M8 8 H14 V24 H8 Z M16 8 H22 L25 24 H19 Z',
  'M16 12 A4 4 0 1 0 16.01 12 M16 6 V9 M16 23 V26 M6 16 H9 M23 16 H26',
];
const NAMES = ['Mail', 'Notes', 'Maps', 'Clock', 'Music', '', 'Wallet', 'Files', 'Calendar', 'Home', 'Books', 'Settings'];

export default function PhotoAppIconLaunch({
  fit,
  frame,
  config,
  appName = 'Lumen',
  headline = 'Edit like a pro in seconds',
  subtitle = 'Tap, slide, done.',
}) {
  const P = palette(config.colors);
  const ms = (frame / 30) * 1000;
  const TAP = 900;
  const press = seg(ms, TAP, 120) * (1 - seg(ms, TAP + 150, 200));
  const grow = seg(ms, TAP + 300, 650, inOut);
  const splash = seg(ms, TAP + 700, 300);
  const toHeader = seg(ms, 2900, 650, inOut);
  const libIn = (i) => seg(ms, 3200 + i * 60, 400);
  const OPEN = 4300;
  const openP = seg(ms, OPEN + 100, 500, inOut);
  const slide = seg(ms, 5100, 1700, inOut);
  const back = seg(ms, 8250, 650, inOut);
  const appVis = 1 - back;
  const homeVis = grow < 1 || back > 0;

  // icon rect → full screen
  const ic = { x: PADX + (APP_I % COLS) * (ICON + GAP), y: TOP + Math.floor(APP_I / COLS) * ROW };
  const rx = ic.x * (1 - grow);
  const ry = ic.y * (1 - grow);
  const rw = ICON + (D.sw - ICON) * grow;
  const rh = ICON + (D.sh - ICON) * grow;
  const rr = ICON * 0.225 + (D.r - D.bz - ICON * 0.225) * grow;
  const iconBg = mix(P.hl, P.card, grow);
  const markCol = mix(P.hlFg, P.hl, grow);

  // logo: center of splash → header
  const logoSize = 150 - 90 * toHeader;
  const lx = (D.sw / 2 - 75) * (1 - toHeader) + 40 * toHeader;
  const ly = (D.sh / 2 - 120) * (1 - toHeader) + (D.sb + 10) * toHeader;

  const gridW = D.sw - 80;
  const cell = (gridW - 2 * 10) / 3;
  const tapStart = clamp((ms - TAP) / 450);
  const tapPhoto = clamp((ms - OPEN) / 450);
  const tapPhotoXY = { x: 40 + cell / 2, y: D.sb + 190 + cell / 2 };

  return (
    <div style={{ display: 'flex', width: '100%', height: '100%', position: 'relative', backgroundColor: P.bg, overflow: 'hidden' }}>
      <Phone P={P} w={PW} h={PHH} x={PX} y={PY} screen={mix(P.bg, P.fg, 0.05)} statusColor={P.fg}>
        {/* home screen */}
        {homeVis && (
          <div style={{ display: 'flex', position: 'absolute', left: 0, top: 0, width: D.sw, height: D.sh, opacity: 1 - 0.6 * grow * (1 - back) }}>
            <div style={{ display: 'flex', position: 'absolute', left: 0, top: 0, width: D.sw, height: D.sh, backgroundImage: `linear-gradient(170deg, ${mix(P.bg, P.fg, 0.12)} 0%, ${mix(P.bg, P.fg, 0.03)} 60%, ${P.bg} 100%)` }} />
            {GLYPHS.map((g, i) => {
              const x = PADX + (i % COLS) * (ICON + GAP);
              const y = TOP + Math.floor(i / COLS) * ROW;
              const mine = i === APP_I;
              return (
                <div key={i} style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', position: 'absolute', left: x - 12, top: y, width: ICON + 24, transform: mine ? `scale(${1 - 0.08 * press})` : 'none' }}>
                  <div style={{ display: 'flex', width: ICON, height: ICON, borderRadius: ICON * 0.225, backgroundColor: mine ? P.hl : mix(P.card, P.text, 0.1), alignItems: 'center', justifyContent: 'center', opacity: mine && grow > 0 ? back : 1 }}>
                    {mine ? (
                      <Mark size={ICON * 0.6} color={P.hlFg} />
                    ) : (
                      <svg width={ICON * 0.55} height={ICON * 0.55} viewBox="4 4 24 24">
                        <path d={g} stroke={P.text} strokeWidth="1.8" fill="none" strokeLinecap="round" strokeLinejoin="round" />
                      </svg>
                    )}
                  </div>
                  <span style={{ fontSize: 22, color: P.fg, marginTop: 10 }}>{mine ? appName : NAMES[i]}</span>
                </div>
              );
            })}
            <div style={{ display: 'flex', position: 'absolute', left: 28, top: D.sh - 200, width: D.sw - 56, height: 170, borderRadius: 56, backgroundColor: alpha(P.fg, 0.08), alignItems: 'center', justifyContent: 'space-around' }}>
              {['M9 7 L12 7 L14 12 L12 13.5 C13 16 15.5 18.5 18 19.5 L19.5 17.5 L24.5 19.5 V22.5 C24.5 24 23 25 21.5 25 C13 24.5 7.5 19 7 10.5 C7 8.5 8 7 9 7 Z', 'M7 15 C7 10 11 8 16 8 C21 8 25 10 25 15 C25 20 21 22 16 22 C14.5 22 13 21.8 12 21.4 L8 24 L9 19.6 C7.7 18.4 7 16.8 7 15 Z', 'M16 7 A9 9 0 1 0 16.01 7 M19.5 12.5 L17.5 17.5 L12.5 19.5 L14.5 14.5 Z', 'M6 11 H11 L13 8 H19 L21 11 H26 V24 H6 Z M16 13 A4 4 0 1 0 16.01 13'].map((g) => (
                <div key={g} style={{ display: 'flex', width: ICON, height: ICON, borderRadius: ICON * 0.225, backgroundColor: mix(P.card, P.text, 0.1), alignItems: 'center', justifyContent: 'center' }}>
                  <svg width={ICON * 0.55} height={ICON * 0.55} viewBox="4 4 24 24">
                    <path d={g} stroke={P.text} strokeWidth="1.8" fill="none" strokeLinecap="round" strokeLinejoin="round" />
                  </svg>
                </div>
              ))}
            </div>
            <div style={{ display: 'flex', position: 'absolute', left: ic.x + ICON / 2 - 70 * tapStart, top: ic.y + ICON / 2 - 70 * tapStart, width: 140 * tapStart, height: 140 * tapStart, borderRadius: 70, backgroundColor: alpha(P.fg, 0.3 * (1 - tapStart)) }} />
          </div>
        )}

        {/* the icon growing into the app */}
        {grow > 0 && (
          <div style={{ display: 'flex', position: 'absolute', left: rx, top: ry, width: rw, height: rh, borderRadius: rr, backgroundColor: iconBg, overflow: 'hidden', opacity: appVis }}>
            {/* library */}
            <div style={{ display: 'flex', flexDirection: 'column', position: 'absolute', left: 0, top: 0, width: D.sw, height: D.sh, padding: `${D.sb + 10}px 40px 0` }}>
              <div style={{ display: 'flex', alignItems: 'center', height: 60, paddingLeft: 76, opacity: toHeader }}>
                <span style={{ fontSize: 34, fontWeight: 700, color: P.text, letterSpacing: -0.6 }}>{appName}</span>
              </div>
              <div style={{ display: 'flex', gap: 10, marginTop: 30, opacity: libIn(0) }}>
                {['All photos', 'Edited', 'Favourites'].map((t, i) => (
                  <span key={t} style={{ fontSize: 24, fontWeight: i === 0 ? 700 : 400, color: i === 0 ? P.text : P.muted, marginRight: 18 }}>{t}</span>
                ))}
              </div>
              <div style={{ display: 'flex', flexWrap: 'wrap', gap: 10, marginTop: 34 }}>
                {Array.from({ length: 12 }, (_, i) => (
                  <div key={i} style={{ display: 'flex', borderRadius: 14, overflow: 'hidden', opacity: libIn(i), transform: `scale(${0.9 + 0.1 * libIn(i)})` }}>
                    <Photo P={P} k={i} w={cell} h={cell} />
                  </div>
                ))}
              </div>
              <div style={{ display: 'flex', position: 'absolute', left: tapPhotoXY.x - 70 * tapPhoto, top: tapPhotoXY.y + 100 - 70 * tapPhoto, width: 140 * tapPhoto, height: 140 * tapPhoto, borderRadius: 70, backgroundColor: alpha(P.text, 0.3 * (1 - tapPhoto)) }} />
            </div>

            {/* editor */}
            {openP > 0 && (
              <div style={{ display: 'flex', flexDirection: 'column', position: 'absolute', left: 0, top: 0, width: D.sw, height: D.sh, backgroundColor: P.card, opacity: openP, padding: `${D.sb + 10}px 0 0` }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', padding: '0 40px', height: 60 }}>
                  <span style={{ fontSize: 26, color: P.muted }}>Cancel</span>
                  <span style={{ fontSize: 26, fontWeight: 700, color: P.text }}>Adjust</span>
                  <span style={{ fontSize: 26, fontWeight: 700, color: P.hl }}>Done</span>
                </div>
                <div style={{ display: 'flex', marginTop: 30, transform: `scale(${0.85 + 0.15 * openP})` }}>
                  <Photo P={P} k={0} w={D.sw} h={D.sw * 1.1} light={slide} />
                </div>
                <div style={{ display: 'flex', justifyContent: 'center', gap: 34, marginTop: 34 }}>
                  {['Exposure', 'Contrast', 'Warmth', 'Grain'].map((t, i) => (
                    <span key={t} style={{ fontSize: 24, fontWeight: i === 0 ? 700 : 400, color: i === 0 ? P.text : P.muted }}>{t}</span>
                  ))}
                </div>
                <span style={{ fontSize: 44, fontWeight: 700, color: P.text, alignSelf: 'center', marginTop: 26 }}>{`+${(slide * 0.6).toFixed(2)}`}</span>
                {/* ruler slider */}
                <div style={{ display: 'flex', position: 'relative', height: 90, marginTop: 14, overflow: 'hidden' }}>
                  <div style={{ display: 'flex', position: 'absolute', left: D.sw / 2 - 300 - slide * 240, top: 20, gap: 18 }}>
                    {Array.from({ length: 48 }, (_, i) => (
                      <div key={i} style={{ display: 'flex', width: 3, height: i % 5 === 0 ? 50 : 30, marginTop: i % 5 === 0 ? 0 : 10, borderRadius: 2, backgroundColor: P.line }} />
                    ))}
                  </div>
                  <div style={{ display: 'flex', position: 'absolute', left: D.sw / 2 - 3, top: 8, width: 6, height: 74, borderRadius: 3, backgroundColor: P.hl }} />
                </div>
                <div style={{ display: 'flex', position: 'absolute', left: 0, bottom: 0, width: D.sw, height: 170, justifyContent: 'space-around', alignItems: 'flex-start', paddingTop: 26, borderTop: `1.5px solid ${P.hair}` }}>
                  {[
                    ['Crop', 'M7 3 V17 H21 M3 7 H17 V21'],
                    ['Adjust', 'M4 7 H14 M18 7 H20 M4 17 H8 M12 17 H20 M14 5 V9 M8 15 V19'],
                    ['Filters', 'M9 9 A5 5 0 1 0 9.01 9 M15 9 A5 5 0 1 0 15.01 9 M12 14 A5 5 0 1 0 12.01 14'],
                    ['Retouch', 'M4 20 L14 10 M14 10 L17 4 L20 7 L14 10'],
                  ].map(([l, d], i) => (
                    <div key={l} style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 8 }}>
                      <svg width="40" height="40" viewBox="0 0 24 24">
                        <path d={d} stroke={i === 1 ? P.hl : P.muted} strokeWidth="2" fill="none" strokeLinecap="round" strokeLinejoin="round" />
                      </svg>
                      <span style={{ fontSize: 20, fontWeight: i === 1 ? 700 : 400, color: i === 1 ? P.text : P.muted }}>{l}</span>
                    </div>
                  ))}
                </div>
                <div style={{ display: 'flex', position: 'absolute', left: D.sw / 2 + 60 - slide * 240 - 40, top: D.sb + 10 + 60 + 30 + D.sw * 1.1 + 34 + 30 + 26 + 54 + 14 + 45 - 40, width: 80, height: 80, borderRadius: 40, backgroundColor: alpha(P.text, 0.28), opacity: seg(ms, 4900, 200) * (1 - seg(ms, 6900, 250)) }} />
              </div>
            )}

            {/* splash logo, then header logo */}
            <div style={{ display: 'flex', position: 'absolute', left: grow < 1 ? rw / 2 - logoSize / 2 : lx, top: grow < 1 ? rh / 2 - logoSize / 2 - 45 * grow : ly, width: logoSize, height: logoSize, opacity: 1 - openP }}>
              <Mark size={logoSize} color={markCol} />
            </div>
            <div style={{ display: 'flex', position: 'absolute', left: 0, top: D.sh / 2 + 70, width: D.sw, justifyContent: 'center', opacity: splash * (1 - toHeader) }}>
              <span style={{ fontSize: 52, fontWeight: 700, color: P.text, letterSpacing: -1 }}>{appName}</span>
            </div>
          </div>
        )}
      </Phone>

      <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', position: 'absolute', left: 90, top: 1640, width: 900 }}>
        <div style={{ display: 'flex', width: 900, height: 110, alignItems: 'center', justifyContent: 'center' }}>
          <span style={{ ...fit(headline, { lines: 1, max: 84, min: 40, className: 'font-bold tracking-tight' }), color: P.fg }}>{headline}</span>
        </div>
        <span style={{ ...fit(subtitle, { width: 800, lines: 1, max: 36, min: 22 }), color: P.muted, marginTop: 8 }}>{subtitle}</span>
      </div>
    </div>
  );
}
