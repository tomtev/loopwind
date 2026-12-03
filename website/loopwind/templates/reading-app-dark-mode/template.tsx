export const meta = {
  name: 'reading-app-dark-mode',
  description: 'A square promo for a reading app’s dark mode. Three phones show the library, a book page and the appearance settings in a light theme; a finger flips the switch below and the dark theme spreads out from it in a growing circle across all three screens. A few seconds later the switch flips back and the light theme washes in again, so the video loops seamlessly',
  type: 'video',
  size: { width: 1080, height: 1080 },
  video: { fps: 30, duration: 8 },
  props: {
    headline: 'string?',
    appName: 'string?',
    toggleLabel: 'string?',
    bookTitle: 'string?',
    chapter: 'string?',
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

function themes(c) {
  const tones = [c.background, c.foreground, c.card].sort((a, b) => brightness(a) - brightness(b));
  const darkS = tones[0];
  const lightS = tones[2];
  const mk = (surface, text) => {
    const T = { surface, text, sub: mix(text, surface, 0.45), tile: mix(surface, text, 0.06), line: mix(surface, text, 0.12) };
    T.hl = Math.abs(brightness(c.primary) - brightness(surface)) > 0.25 ? c.primary : text;
    T.hlFg = T.hl === c.primary ? c['primary-foreground'] : surface;
    T.bezel = mix(darkS, '#ffffff', 0.14);
    return T;
  };
  return { light: mk(lightS, darkS), dark: mk(darkS, lightS) };
}

function Shell({ T, x, y, w, h, children }) {
  const bz = Math.round(w * 0.035);
  const r = Math.round(w * 0.16);
  return (
    <div style={{ display: 'flex', position: 'absolute', left: x, top: y, width: w, height: h, borderRadius: r, backgroundColor: T.bezel }}>
      <div style={{ display: 'flex', flexDirection: 'column', position: 'absolute', left: bz, top: bz, width: w - bz * 2, height: h - bz * 2, borderRadius: r - bz, backgroundColor: T.surface, overflow: 'hidden', padding: `${w * 0.15}px ${w * 0.07}px 0` }}>
        <div style={{ display: 'flex', position: 'absolute', left: (w - bz * 2) / 2 - w * 0.14, top: w * 0.035, width: w * 0.28, height: w * 0.075, borderRadius: w * 0.04, backgroundColor: T.bezel }} />
        {children}
      </div>
    </div>
  );
}

const BOOKS = [
  ['The Salt Road', 0],
  ['Night Ferry', 1],
  ['Quiet Hours', 2],
  ['North of Here', 3],
];

function Cover({ T, title, k, w, h }) {
  const fills = [T.hl, T.text, T.line, T.sub];
  const bg = fills[k % 4];
  const ink = bg === T.hl ? T.hlFg : bg === T.text ? T.surface : T.text;
  return (
    <div style={{ display: 'flex', flexDirection: 'column', justifyContent: 'space-between', width: w, height: h, borderRadius: 8, backgroundColor: bg, padding: 10, flexShrink: 0 }}>
      <span style={{ fontSize: 13, fontWeight: 700, color: ink, lineHeight: 1.1 }}>{title}</span>
      <div style={{ display: 'flex', width: 18, height: 3, backgroundColor: ink, opacity: 0.6 }} />
    </div>
  );
}

function Library({ T, bookTitle }) {
  return (
    <>
      <span style={{ fontSize: 26, fontWeight: 700, color: T.text, letterSpacing: -0.6 }}>Library</span>
      <div style={{ display: 'flex', alignItems: 'center', gap: 12, marginTop: 14, padding: 12, borderRadius: 16, backgroundColor: T.tile }}>
        <Cover T={T} title={bookTitle} k={0} w={52} h={74} />
        <div style={{ display: 'flex', flexDirection: 'column', flex: 1 }}>
          <span style={{ fontSize: 12, color: T.sub }}>Continue</span>
          <span style={{ fontSize: 15, fontWeight: 700, color: T.text }}>{bookTitle}</span>
          <div style={{ display: 'flex', height: 4, borderRadius: 2, backgroundColor: T.line, marginTop: 8 }}>
            <div style={{ display: 'flex', width: '33%', height: 4, borderRadius: 2, backgroundColor: T.hl }} />
          </div>
        </div>
      </div>
      <span style={{ fontSize: 15, fontWeight: 700, color: T.text, marginTop: 18 }}>Up next</span>
      <div style={{ display: 'flex', flexWrap: 'wrap', gap: 12, marginTop: 10 }}>
        {BOOKS.slice(1).concat([['Small Lights', 4]]).map(([t, k]) => (
          <div key={t} style={{ display: 'flex', flexDirection: 'column', width: 96 }}>
            <Cover T={T} title={t} k={k} w={96} h={134} />
            <span style={{ fontSize: 12, color: T.sub, marginTop: 5 }}>{['4 h left', '6 h left', 'New', 'Sample'][k - 1]}</span>
          </div>
        ))}
      </div>
    </>
  );
}

function Reader({ T, chapter, bookTitle, scroll }) {
  const text = 'The ferry left before dawn. Mara stood at the rail and watched the harbour lights shrink to a single row, then to nothing at all. Somewhere below, an engine settled into its long night rhythm. She had packed one bag, the letter, and her father’s compass, which had never once pointed anywhere useful. The sea was flat and black, and the air smelled of diesel and salt.';
  return (
    <>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
        <span style={{ fontSize: 13, color: T.sub }}>{bookTitle}</span>
        <span style={{ fontSize: 13, color: T.sub }}>Aa</span>
      </div>
      <div style={{ display: 'flex', flexDirection: 'column', marginTop: 18 - scroll }}>
        <span style={{ fontSize: 14, color: T.hl, fontWeight: 700 }}>{chapter}</span>
        <span style={{ fontSize: 26, fontWeight: 700, color: T.text, letterSpacing: -0.6, marginTop: 4, lineHeight: 1.15 }}>Leaving the harbour</span>
        <span style={{ fontSize: 16, color: T.text, lineHeight: 1.62, marginTop: 14 }}>{text}</span>
      </div>
      <div style={{ display: 'flex', position: 'absolute', left: 24, right: 24, bottom: 24, flexDirection: 'column', gap: 8 }}>
        <div style={{ display: 'flex', height: 4, borderRadius: 2, backgroundColor: T.line }}>
          <div style={{ display: 'flex', width: '33%', height: 4, borderRadius: 2, backgroundColor: T.text }} />
        </div>
        <span style={{ fontSize: 12, color: T.sub }}>Page 112 of 340</span>
      </div>
    </>
  );
}

function Settings({ T, dark }) {
  const opts = ['Light', 'Dark', 'Auto'];
  return (
    <>
      <span style={{ fontSize: 26, fontWeight: 700, color: T.text, letterSpacing: -0.6 }}>Appearance</span>
      <span style={{ fontSize: 13, color: T.sub, marginTop: 18 }}>Theme</span>
      <div style={{ display: 'flex', marginTop: 8, padding: 4, borderRadius: 12, backgroundColor: T.tile }}>
        {opts.map((o, i) => {
          const on = (dark ? 1 : 0) === i;
          return (
            <div key={o} style={{ display: 'flex', flex: 1, height: 34, borderRadius: 9, alignItems: 'center', justifyContent: 'center', backgroundColor: on ? T.hl : 'transparent' }}>
              <span style={{ fontSize: 13, fontWeight: 700, color: on ? T.hlFg : T.text }}>{o}</span>
            </div>
          );
        })}
      </div>
      <span style={{ fontSize: 13, color: T.sub, marginTop: 18 }}>Text size</span>
      <div style={{ display: 'flex', alignItems: 'center', gap: 10, marginTop: 10 }}>
        <span style={{ fontSize: 12, color: T.text }}>A</span>
        <div style={{ display: 'flex', flex: 1, height: 4, borderRadius: 2, backgroundColor: T.line, position: 'relative' }}>
          <div style={{ display: 'flex', width: '55%', height: 4, borderRadius: 2, backgroundColor: T.hl }} />
          <div style={{ display: 'flex', position: 'absolute', left: '50%', top: -8, width: 20, height: 20, borderRadius: 10, backgroundColor: T.surface, boxShadow: '0 2px 6px rgba(0,0,0,0.3)' }} />
        </div>
        <span style={{ fontSize: 20, color: T.text }}>A</span>
      </div>
      {[
        ['Font', 'Original'],
        ['Line spacing', 'Relaxed'],
        ['Page turns', 'Slide'],
        ['Night shift', 'After 21:00'],
      ].map(([a, b]) => (
        <div key={a} style={{ display: 'flex', justifyContent: 'space-between', padding: '13px 0', borderBottom: `1.5px solid ${T.line}`, marginTop: a === 'Font' ? 12 : 0 }}>
          <span style={{ fontSize: 14, color: T.text }}>{a}</span>
          <span style={{ fontSize: 14, color: T.sub }}>{b}</span>
        </div>
      ))}
    </>
  );
}

function Phones({ T, dark, scroll, bookTitle, chapter }) {
  return (
    <>
      <Shell T={T} x={70} y={300} w={290} h={590}>
        <Library T={T} bookTitle={bookTitle} />
      </Shell>
      <Shell T={T} x={720} y={300} w={290} h={590}>
        <Settings T={T} dark={dark} />
      </Shell>
      <Shell T={T} x={375} y={240} w={330} h={680}>
        <Reader T={T} chapter={chapter} bookTitle={bookTitle} scroll={scroll} />
      </Shell>
    </>
  );
}

export default function ReadingAppDarkMode({
  fit,
  frame,
  config,
  headline = 'Easy on the eyes, day or night',
  appName = 'Folio',
  toggleLabel = 'Dark mode',
  bookTitle = 'The Salt Road',
  chapter = 'Chapter 7',
}) {
  const P = palette(config.colors);
  const { light, dark } = themes(config.colors);
  const ms = (frame / 30) * 1000;
  const ON = 1100;
  const OFF = 5000;
  const knob = seg(ms, ON, 320, inOut) * (1 - seg(ms, OFF, 320, inOut));
  const growOn = seg(ms, ON + 80, 1300, (t) => { t = clamp(t); return t * t * (3 - 2 * t); });
  const growOff = seg(ms, OFF + 80, 1300, (t) => { t = clamp(t); return t * t * (3 - 2 * t); });
  const cx = 540;
  const cy = 1000;
  const RMAX = 1200;
  // which theme is underneath, and which one is spreading on top
  const offPhase = ms >= OFF;
  const base = offPhase ? dark : light;
  const top = offPhase ? light : dark;
  const R = (offPhase ? growOff : growOn) * RMAX;
  const scroll = 0;
  const tap = (t0) => clamp((ms - t0) / 450);
  const tapT = ms < OFF - 300 ? tap(ON - 80) : tap(OFF - 80);
  const fingerOp = (ms > ON - 380 && ms < ON + 500) || (ms > OFF - 380 && ms < OFF + 500) ? 1 : 0;
  const isDarkTop = !offPhase;
  const darkState = offPhase ? growOff < 0.5 : growOn > 0.5;

  const trackOn = P.hl;
  const trackOff = mix(P.bg, P.fg, 0.2);
  return (
    <div style={{ display: 'flex', width: '100%', height: '100%', position: 'relative', backgroundColor: P.bg, overflow: 'hidden' }}>
      <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', position: 'absolute', left: 90, top: 54, width: 900 }}>
        <span style={{ fontSize: 26, fontWeight: 700, color: P.muted }}>{appName}</span>
        <div style={{ display: 'flex', width: 900, height: 140, alignItems: 'center', justifyContent: 'center' }}>
          <span style={{ ...fit(headline, { lines: 2, max: 68, min: 36, className: 'font-bold tracking-tight text-center text-balance', lineHeight: 1.05 }), color: P.fg, textAlign: 'center' }}>{headline}</span>
        </div>
      </div>

      <div style={{ display: 'flex', position: 'absolute', left: 0, top: 0, width: 1080, height: 1080 }}>
        <Phones T={base} dark={offPhase} scroll={scroll} bookTitle={bookTitle} chapter={chapter} />
      </div>
      {R > 1 && (
        <div style={{ display: 'flex', position: 'absolute', left: cx - R, top: cy - R, width: R * 2, height: R * 2, borderRadius: R, overflow: 'hidden' }}>
          <div style={{ display: 'flex', position: 'absolute', left: -(cx - R), top: -(cy - R), width: 1080, height: 1080 }}>
            <Phones T={top} dark={isDarkTop} scroll={scroll} bookTitle={bookTitle} chapter={chapter} />
          </div>
        </div>
      )}

      {/* switch */}
      <div style={{ display: 'flex', position: 'absolute', left: 0, top: 960, width: 1080, justifyContent: 'center', alignItems: 'center', gap: 22 }}>
        <svg width="34" height="34" viewBox="0 0 24 24">
          <path d="M20 14.5 A8 8 0 1 1 9.5 4 A6.5 6.5 0 0 0 20 14.5 Z" fill={darkState ? P.fg : 'none'} stroke={P.fg} strokeWidth="1.8" />
        </svg>
        <span style={{ fontSize: 30, fontWeight: 600, color: P.fg }}>{toggleLabel}</span>
        <div style={{ display: 'flex', position: 'relative', width: 96, height: 56, borderRadius: 28, backgroundColor: mix(trackOff, trackOn, knob) }}>
          <div style={{ display: 'flex', position: 'absolute', left: 4 + knob * 40, top: 4, width: 48, height: 48, borderRadius: 24, backgroundColor: light.surface, boxShadow: '0 3px 8px rgba(0,0,0,0.3)' }} />
          <div style={{ display: 'flex', position: 'absolute', left: 28 + knob * 40 - 40 * tapT, top: 28 - 40 * tapT, width: 80 * tapT, height: 80 * tapT, borderRadius: 40 * tapT, backgroundColor: alpha(P.fg, 0.25 * (1 - tapT)), opacity: fingerOp }} />
        </div>
      </div>
    </div>
  );
}
