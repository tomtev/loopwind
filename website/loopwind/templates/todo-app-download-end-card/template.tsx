export const meta = {
  name: 'todo-app-download-end-card',
  description: 'A 16:9 download end card for a to-do app. A tilted phone on the left ticks off the day’s tasks one by one while, on the right, the app icon springs in, the name and tagline rise, five rating stars fill in turn and two generic store download buttons slide up. A finger taps the first button, which presses in, and everything fades softly at the end so it loops',
  type: 'video',
  size: { width: 1920, height: 1080 },
  video: { fps: 30, duration: 8 },
  props: {
    appName: 'string?',
    tagline: 'string?',
    rating: 'number?',
    ratingsCount: 'string?',
    badges: { type: 'list', label: 'Download buttons', optional: true, min: 1, max: 2, item: { small: 'string', big: 'string' } },
    note: 'string?',
    tasks: 'string[]?',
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

const PW = 440;
const PHH = 900;
const D = phoneDims(PW, PHH);

function Tick({ P, t, size = 34 }) {
  return (
    <div style={{ display: 'flex', position: 'relative', width: size, height: size, flexShrink: 0 }}>
      <div style={{ display: 'flex', position: 'absolute', left: 0, top: 0, width: size, height: size, borderRadius: size / 2, backgroundColor: P.line }} />
      <div style={{ display: 'flex', position: 'absolute', left: 0, top: 0, width: size, height: size, borderRadius: size / 2, backgroundColor: P.hl, alignItems: 'center', justifyContent: 'center', opacity: t, transform: `scale(${0.6 + 0.4 * t})` }}>
        <svg width={size * 0.6} height={size * 0.6} viewBox="0 0 24 24">
          <path d="M5 12.5 L10 17 L19 7" stroke={P.hlFg} strokeWidth="3.4" fill="none" strokeLinecap="round" strokeLinejoin="round" />
        </svg>
      </div>
    </div>
  );
}

function Star({ fill, color, empty, size = 44, op = 1 }) {
  return (
    <div style={{ display: 'flex', position: 'relative', width: size, height: size, opacity: op }}>
      <svg width={size} height={size} viewBox="0 0 24 24" style={{ position: 'absolute', left: 0, top: 0 }}>
        <path d="M12 2.5 L14.9 8.6 L21.5 9.4 L16.6 13.9 L17.9 20.5 L12 17.2 L6.1 20.5 L7.4 13.9 L2.5 9.4 L9.1 8.6 Z" fill={empty} />
      </svg>
      <div style={{ display: 'flex', position: 'absolute', left: 0, top: 0, width: size * fill, height: size, overflow: 'hidden' }}>
        <svg width={size} height={size} viewBox="0 0 24 24">
          <path d="M12 2.5 L14.9 8.6 L21.5 9.4 L16.6 13.9 L17.9 20.5 L12 17.2 L6.1 20.5 L7.4 13.9 L2.5 9.4 L9.1 8.6 Z" fill={color} />
        </svg>
      </div>
    </div>
  );
}

export default function TodoAppDownloadEndCard({
  fit,
  split,
  frame,
  config,
  appName = 'Tickly',
  tagline = 'The calm to-do list for busy days',
  rating = 4.8,
  ratingsCount = '12K ratings',
  badges = [
    { small: 'Download on the', big: 'App Store' },
    { small: 'Get it on', big: 'Google Play' },
  ],
  note = 'Free to download',
  tasks = ['Send the venue deposit', 'Book dentist for Ana', 'Draft Q3 goals', 'Water the plants', 'Return library books', 'Plan Sunday lunch'],
}) {
  const P = palette(config.colors);
  const c = config.colors;
  const ms = (frame / 30) * 1000;
  const fadeAll = 1 - seg(ms, 7350, 600, inOut);
  const springy = (t) => {
    t = clamp(t);
    return 1 - Math.exp(-6 * t) * Math.cos(9 * t);
  };
  const icon = springy((ms - 150) / 900);
  const done = (i) => seg(ms, 900 + i * 620, 260);
  const doneCount = tasks.slice(0, 6).reduce((a, _, i) => a + (done(i) > 0.5 ? 1 : 0), 0);
  const ringP = doneCount / Math.min(6, tasks.length);
  const badgeIn = (i) => seg(ms, 1500 + i * 140, 700);
  const press = seg(ms, 4700, 120) * (1 - seg(ms, 4900, 260));
  const tap = clamp((ms - 4700) / 500);
  const fingerOp = seg(ms, 4100, 200) * (1 - seg(ms, 5300, 250));
  // badge = solid dark button, whichever of background/foreground is darker
  const dark = brightness(c.background) < brightness(c.foreground) ? c.background : c.foreground;
  const darkInk = dark === c.background ? c.foreground : c.background;
  const badgeBg = brightness(P.bg) < 0.5 ? mix(P.bg, P.fg, 0.1) : dark;
  const R = 2 * Math.PI * 30;

  const RX = 820;
  return (
    <div style={{ display: 'flex', width: '100%', height: '100%', position: 'relative', backgroundColor: P.bg, overflow: 'hidden' }}>
      <div style={{ display: 'flex', position: 'absolute', left: 0, top: 0, width: 1920, height: 1080, opacity: fadeAll }}>
        {/* phone */}
        <div style={{ display: 'flex', position: 'absolute', left: 230, top: 110 + (1 - seg(ms, 0, 900)) * 60, width: PW, height: PHH, transform: 'rotate(-7deg)', opacity: seg(ms, 0, 500) }}>
          <Phone P={P} w={PW} h={PHH}>
            <div style={{ display: 'flex', flexDirection: 'column', width: D.sw, padding: `${D.sb + 16}px 30px 0` }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                <div style={{ display: 'flex', flexDirection: 'column' }}>
                  <span style={{ fontSize: 17, color: P.muted }}>Thursday</span>
                  <span style={{ fontSize: 40, fontWeight: 700, color: P.text, letterSpacing: -1.2 }}>Today</span>
                </div>
                <div style={{ display: 'flex', position: 'relative', width: 72, height: 72, alignItems: 'center', justifyContent: 'center' }}>
                  <svg width="72" height="72" viewBox="0 0 72 72" style={{ position: 'absolute', left: 0, top: 0 }}>
                    <circle cx="36" cy="36" r="30" stroke={P.line} strokeWidth="7" fill="none" />
                    <circle cx="36" cy="36" r="30" stroke={P.hl} strokeWidth="7" fill="none" strokeLinecap="round" opacity={ringP > 0 ? 1 : 0} strokeDasharray={`${R * ringP} ${R}`} transform="rotate(-90 36 36)" />
                  </svg>
                  <span style={{ fontSize: 18, fontWeight: 700, color: P.text }}>{`${doneCount}/${Math.min(6, tasks.length)}`}</span>
                </div>
              </div>
              <div style={{ display: 'flex', flexDirection: 'column', marginTop: 22 }}>
                {tasks.slice(0, 6).map((t, i) => {
                  const d = done(i);
                  return (
                    <div key={i} style={{ display: 'flex', alignItems: 'center', gap: 16, padding: '19px 0', borderBottom: `1.5px solid ${P.hair}` }}>
                      <Tick P={P} t={d} />
                      <div style={{ display: 'flex', position: 'relative', flex: 1 }}>
                        <span style={{ ...fit(t, { width: 290, lines: 1, max: 21, min: 14 }), color: P.text, opacity: 1 - 0.5 * d }}>{t}</span>
                      </div>
                    </div>
                  );
                })}
              </div>
              <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', height: 58, borderRadius: 18, backgroundColor: P.tile, marginTop: 24 }}>
                <span style={{ fontSize: 19, fontWeight: 600, color: P.muted }}>+ Add a task</span>
              </div>
            </div>
          </Phone>
        </div>

        {/* right column */}
        <div style={{ display: 'flex', flexDirection: 'column', position: 'absolute', left: RX, top: 215, width: 900 }}>
          <div style={{ display: 'flex', width: 150, height: 150, borderRadius: 36, backgroundColor: P.hl, alignItems: 'center', justifyContent: 'center', transform: `scale(${icon})`, boxShadow: '0 20px 50px rgba(0,0,0,0.3)' }}>
            <svg width="92" height="92" viewBox="0 0 24 24">
              <path d="M5 12.5 L10 17 L19 7" stroke={P.hlFg} strokeWidth="2.8" fill="none" strokeLinecap="round" strokeLinejoin="round" />
            </svg>
          </div>
          <div style={{ display: 'flex', width: 900, height: 140, alignItems: 'center', marginTop: 26 }}>
            <span style={{ ...fit(appName, { lines: 1, max: 130, min: 60, className: 'font-bold tracking-tight' }), color: P.fg, letterSpacing: -4 }}>{split(appName, { by: 'chars', preset: 'rise', start: 350, stagger: 40 })}</span>
          </div>
          <div style={{ display: 'flex', width: 820, opacity: seg(ms, 750, 600), transform: `translateY(${(1 - seg(ms, 750, 700)) * 24}px)` }}>
            <span style={{ ...fit(tagline, { lines: 2, max: 46, min: 26, className: 'text-balance', lineHeight: 1.2 }), color: P.muted }}>{tagline}</span>
          </div>
          <div style={{ display: 'flex', alignItems: 'center', gap: 8, marginTop: 34 }}>
            {[0, 1, 2, 3, 4].map((i) => (
              <Star key={i} size={54} op={seg(ms, 850 + i * 110, 300)} fill={clamp(Math.min(1, rating - i)) * seg(ms, 1000 + i * 110, 300)} color={P.hl} empty={mix(P.bg, P.fg, 0.16)} />
            ))}
            <span style={{ fontSize: 34, fontWeight: 700, color: P.fg, marginLeft: 14, opacity: seg(ms, 1600, 400) }}>{rating.toFixed(1)}</span>
            <span style={{ fontSize: 28, color: P.muted, marginLeft: 8, opacity: seg(ms, 1650, 400) }}>{ratingsCount}</span>
          </div>
          <div style={{ display: 'flex', position: 'relative', gap: 22, marginTop: 52 }}>
            {badges.slice(0, 2).map((b, i) => (
              <div key={i} style={{ display: 'flex', alignItems: 'center', gap: 18, height: 100, padding: '0 34px 0 26px', borderRadius: 22, backgroundColor: badgeBg, opacity: badgeIn(i), transform: `translateY(${(1 - badgeIn(i)) * 40}px) scale(${i === 0 ? 1 - 0.05 * press : 1})`, boxShadow: '0 10px 24px rgba(0,0,0,0.2)' }}>
                <div style={{ display: 'flex', width: 52, height: 52, borderRadius: 26, backgroundColor: P.hl, alignItems: 'center', justifyContent: 'center' }}>
                  <svg width="30" height="30" viewBox="0 0 24 24">
                    <path d="M12 4 V15 M7 10.5 L12 15.5 L17 10.5 M5 20 H19" stroke={P.hlFg} strokeWidth="2.6" fill="none" strokeLinecap="round" strokeLinejoin="round" />
                  </svg>
                </div>
                <div style={{ display: 'flex', flexDirection: 'column' }}>
                  <span style={{ ...fit(b.small, { width: 220, lines: 1, max: 20, min: 14 }), color: brightness(P.bg) < 0.5 ? P.fg : darkInk, opacity: 0.8 }}>{b.small}</span>
                  <span style={{ ...fit(b.big, { width: 220, lines: 1, max: 34, min: 22, className: 'font-bold' }), color: brightness(P.bg) < 0.5 ? P.fg : darkInk, letterSpacing: -0.6 }}>{b.big}</span>
                </div>
              </div>
            ))}
            <div style={{ display: 'flex', position: 'absolute', left: 160 - 50 * tap, top: 50 - 50 * tap, width: 100 * tap, height: 100 * tap, borderRadius: 50, backgroundColor: alpha(P.fg, 0.3 * (1 - tap)) }} />
            <div style={{ display: 'flex', position: 'absolute', left: 160 - 30 + (1 - seg(ms, 4100, 600, inOut)) * 120, top: 50 - 30 + (1 - seg(ms, 4100, 600, inOut)) * 140, width: 60, height: 60, borderRadius: 30, backgroundColor: alpha(P.fg, 0.32), opacity: fingerOp, transform: `scale(${1 - 0.15 * press})` }} />
          </div>
          <span style={{ fontSize: 24, color: P.muted, marginTop: 26, opacity: seg(ms, 2000, 500) }}>{note}</span>
        </div>
      </div>
    </div>
  );
}
