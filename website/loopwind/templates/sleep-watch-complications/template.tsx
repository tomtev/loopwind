export const meta = {
  name: 'sleep-watch-complications',
  description: 'A square promo for a sleep app on a smartwatch. The watch face fills in its complications one by one: a sleep score gauge, bedtime, resting heart rate and the next alarm. A tap on the score opens the app, where last night’s sleep stages draw across the screen and the total counts up, then it scrolls to tonight’s wind-down reminder and closes back to the face for a seamless loop',
  type: 'video',
  size: { width: 1080, height: 1080 },
  video: { fps: 30, duration: 10 },
  props: {
    headline: 'string?',
    appName: 'string?',
    score: 'number?',
    bedtime: 'string?',
    alarm: 'string?',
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

const CW = 490;
const CH = 580;
const CX = 540 - CW / 2;
const CY = 238;
const BZ2 = 22;
const SW2 = CW - BZ2 * 2;
const SH2 = CH - BZ2 * 2;

function Gauge({ size, p, W, label }) {
  const r = size / 2 - 7;
  const C = 2 * Math.PI * r;
  const arc = 0.75;
  return (
    <div style={{ display: 'flex', position: 'relative', width: size, height: size, alignItems: 'center', justifyContent: 'center' }}>
      <svg width={size} height={size} viewBox={`0 0 ${size} ${size}`} style={{ position: 'absolute', left: 0, top: 0 }}>
        <circle cx={size / 2} cy={size / 2} r={r} stroke={W.line} strokeWidth="9" fill="none" strokeLinecap="round" strokeDasharray={`${C * arc} ${C}`} transform={`rotate(135 ${size / 2} ${size / 2})`} />
        <circle cx={size / 2} cy={size / 2} r={r} stroke={W.hl} strokeWidth="9" fill="none" strokeLinecap="round" opacity={p > 0.01 ? 1 : 0} strokeDasharray={`${C * arc * p} ${C}`} transform={`rotate(135 ${size / 2} ${size / 2})`} />
      </svg>
      <span style={{ fontSize: size * 0.3, fontWeight: 700, color: W.ink }}>{label}</span>
    </div>
  );
}

function Moon({ size, color }) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24">
      <path d="M20 14.5 A8 8 0 1 1 9.5 4 A6.5 6.5 0 0 0 20 14.5 Z" fill={color} />
    </svg>
  );
}

function Face({ W, ms, score, bedtime, alarm }) {
  const c = (i) => seg(ms, 300 + i * 260, 600);
  const pop = (i) => ({ opacity: c(i), transform: `scale(${0.7 + 0.3 * c(i)})` });
  return (
    <div style={{ display: 'flex', position: 'absolute', left: 0, top: 0, width: SW2, height: SH2 }}>
      <div style={{ display: 'flex', position: 'absolute', left: 26, top: 26, ...pop(0) }}>
        <Gauge size={112} p={(score / 100) * seg(ms, 450, 1300)} W={W} label={String(Math.round(score * seg(ms, 450, 1300)))} />
      </div>
      <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'flex-end', position: 'absolute', right: 30, top: 40, ...pop(1) }}>
        <Moon size={30} color={W.hl} />
        <span style={{ fontSize: 30, fontWeight: 700, color: W.ink, marginTop: 6 }}>{bedtime}</span>
        <span style={{ fontSize: 18, color: W.sub }}>Bedtime</span>
      </div>
      <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', position: 'absolute', left: 0, top: 168, width: SW2 }}>
        <span style={{ fontSize: 120, fontWeight: 600, color: W.ink, letterSpacing: -5, lineHeight: 1 }}>10:09</span>
        <span style={{ fontSize: 24, color: W.hl, fontWeight: 600, marginTop: 4 }}>Thu 14</span>
      </div>
      <div style={{ display: 'flex', flexDirection: 'column', position: 'absolute', left: 34, bottom: 34, ...pop(2) }}>
        <div style={{ display: 'flex', alignItems: 'flex-end', gap: 4, height: 30 }}>
          {[10, 18, 12, 26, 14, 20, 9].map((h, i) => (
            <div key={i} style={{ display: 'flex', width: 6, height: h * seg(ms, 900 + i * 40, 400), borderRadius: 3, backgroundColor: W.sub }} />
          ))}
        </div>
        <span style={{ fontSize: 30, fontWeight: 700, color: W.ink, marginTop: 6 }}>52</span>
        <span style={{ fontSize: 18, color: W.sub }}>Resting bpm</span>
      </div>
      <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'flex-end', position: 'absolute', right: 34, bottom: 34, ...pop(3) }}>
        <svg width="30" height="30" viewBox="0 0 24 24">
          <circle cx="12" cy="13" r="7.5" stroke={W.ink} strokeWidth="2.2" fill="none" />
          <path d="M12 9 V13 L14.5 15 M4 5 L7 2.5 M20 5 L17 2.5" stroke={W.ink} strokeWidth="2.2" fill="none" strokeLinecap="round" />
        </svg>
        <span style={{ fontSize: 30, fontWeight: 700, color: W.ink, marginTop: 6 }}>{alarm}</span>
        <span style={{ fontSize: 18, color: W.sub }}>Alarm</span>
      </div>
    </div>
  );
}

// Sleep stages: [row, start, end] with row 0 Awake, 1 REM, 2 Core, 3 Deep; time in 0..1
const STAGES = [
  [0, 0, 0.03], [2, 0.03, 0.12], [3, 0.12, 0.24], [2, 0.24, 0.31], [1, 0.31, 0.37], [2, 0.37, 0.46], [3, 0.46, 0.53],
  [2, 0.53, 0.62], [1, 0.62, 0.7], [0, 0.7, 0.72], [2, 0.72, 0.82], [1, 0.82, 0.92], [2, 0.92, 0.97], [0, 0.97, 1],
];

function AppView({ W, t, scroll }) {
  const draw = seg(t, 200, 1600, inOut);
  const mins = Math.round(462 * seg(t, 200, 1600));
  const rows = ['Awake', 'REM', 'Core', 'Deep'];
  const col = [W.sub, W.ink, alpha(W.hl, 0.6), W.hl];
  const CHW = SW2 - 68;
  return (
    <div style={{ display: 'flex', flexDirection: 'column', position: 'absolute', left: 0, top: -scroll, width: SW2, padding: '30px 34px' }}>
      <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
        <Moon size={26} color={W.hl} />
        <span style={{ fontSize: 24, fontWeight: 700, color: W.hl }}>Last night</span>
      </div>
      <div style={{ display: 'flex', alignItems: 'baseline', gap: 6, marginTop: 8 }}>
        <span style={{ fontSize: 64, fontWeight: 700, color: W.ink, letterSpacing: -2 }}>{`${Math.floor(mins / 60)}h`}</span>
        <span style={{ fontSize: 64, fontWeight: 700, color: W.ink, letterSpacing: -2 }}>{`${String(mins % 60).padStart(2, '0')}m`}</span>
      </div>
      <span style={{ fontSize: 20, color: W.sub }}>23:04 – 06:46</span>
      <div style={{ display: 'flex', position: 'relative', height: 4 * 36, marginTop: 22 }}>
        {rows.map((r, i) => (
          <div key={r} style={{ display: 'flex', position: 'absolute', left: 0, top: i * 36 + 16, width: CHW, height: 2, backgroundColor: W.line }} />
        ))}
        <div style={{ display: 'flex', position: 'absolute', left: 0, top: 0, width: CHW * draw, height: 4 * 36, overflow: 'hidden' }}>
          {STAGES.map(([row, a, b], i) => (
            <div key={i} style={{ display: 'flex', position: 'absolute', left: a * CHW, top: row * 36 + 4, width: Math.max(4, (b - a) * CHW - 2), height: 26, borderRadius: 7, backgroundColor: col[row] }} />
          ))}
        </div>
      </div>
      <div style={{ display: 'flex', gap: 14, marginTop: 16 }}>
        {[['Deep', '1h 12m', 3], ['REM', '1h 48m', 1], ['Core', '4h 20m', 2]].map(([a, b, k]) => (
          <div key={a} style={{ display: 'flex', alignItems: 'center', gap: 7 }}>
            <div style={{ display: 'flex', width: 12, height: 12, borderRadius: 4, backgroundColor: col[k] }} />
            <span style={{ fontSize: 15, color: W.sub, whiteSpace: 'nowrap' }}>{`${a} ${b}`}</span>
          </div>
        ))}
      </div>
      <div style={{ display: 'flex', flexDirection: 'column', marginTop: 40, padding: '24px 26px', borderRadius: 30, backgroundColor: W.line }}>
        <span style={{ fontSize: 22, color: W.sub }}>Tonight</span>
        <span style={{ fontSize: 27, fontWeight: 700, color: W.ink, marginTop: 4 }}>Wind down at 22:30</span>
        <div style={{ display: 'flex', height: 64, borderRadius: 32, backgroundColor: W.hl, alignItems: 'center', justifyContent: 'center', marginTop: 18 }}>
          <span style={{ fontSize: 24, fontWeight: 700, color: W.hlFg }}>Set reminder</span>
        </div>
      </div>
    </div>
  );
}

export default function SleepWatchComplications({
  fit,
  frame,
  config,
  headline = 'Sleep better, straight from your wrist',
  appName = 'Hush',
  score = 86,
  bedtime = '22:45',
  alarm = '6:50',
}) {
  const P = palette(config.colors);
  const c = config.colors;
  const darkBg = brightness(c.background) < brightness(c.foreground);
  const screen = mix(darkBg ? c.background : c.foreground, '#000000', 0.35);
  const ink = darkBg ? c.foreground : c.background;
  const W = {
    screen,
    ink,
    sub: mix(ink, screen, 0.42),
    line: mix(screen, ink, 0.12),
  };
  W.hl = Math.abs(brightness(c.primary) - brightness(screen)) > 0.25 ? c.primary : ink;
  W.hlFg = W.hl === c.primary ? c['primary-foreground'] : screen;
  const caseCol = mix(darkBg ? c.foreground : c.foreground, darkBg ? c.background : '#ffffff', darkBg ? 0.8 : 0.1);

  const ms = (frame / 30) * 1000;
  const TAP = 3500;
  const open = seg(ms, TAP + 150, 650, inOut) * (1 - seg(ms, 8900, 650, inOut));
  const scroll = 190 * seg(ms, 6600, 900, inOut) * (1 - seg(ms, 8900, 500));
  const tap = clamp((ms - TAP) / 500);
  // the face rests (and re-fills) before the loop point
  const faceMs = ms < 8900 ? ms : ms - 10000;
  const rip = { x: 26 + 56, y: 26 + 56 };

  return (
    <div style={{ display: 'flex', width: '100%', height: '100%', position: 'relative', backgroundColor: P.bg, overflow: 'hidden' }}>
      <div style={{ display: 'flex', position: 'absolute', left: 100, top: 60, width: 880, height: 140, alignItems: 'center', justifyContent: 'center' }}>
        <span style={{ ...fit(headline, { lines: 2, max: 64, min: 34, className: 'font-bold tracking-tight text-center text-balance', lineHeight: 1.06 }), color: P.fg, textAlign: 'center' }}>{headline}</span>
      </div>

      {/* band */}
      <div style={{ display: 'flex', position: 'absolute', left: CX + 70, top: 170, width: CW - 140, height: 740, borderRadius: 60, backgroundImage: `linear-gradient(180deg, ${alpha(caseCol, 0)} 0%, ${mix(caseCol, '#000000', 0.25)} 22%, ${mix(caseCol, '#000000', 0.25)} 78%, ${alpha(caseCol, 0)} 100%)` }} />
      {/* crown + button */}
      <div style={{ display: 'flex', position: 'absolute', left: CX + CW - 6, top: CY + 120, width: 26, height: 74, borderRadius: 10, backgroundColor: mix(caseCol, '#ffffff', 0.15) }} />
      <div style={{ display: 'flex', position: 'absolute', left: CX + CW - 4, top: CY + 230, width: 16, height: 90, borderRadius: 8, backgroundColor: caseCol }} />
      {/* case */}
      <div style={{ display: 'flex', position: 'absolute', left: CX, top: CY, width: CW, height: CH, borderRadius: 120, backgroundColor: caseCol, backgroundImage: `linear-gradient(150deg, ${mix(caseCol, '#ffffff', 0.25)} 0%, ${caseCol} 20%, ${caseCol} 80%, ${mix(caseCol, '#000000', 0.25)} 100%)`, boxShadow: '0 40px 80px rgba(0,0,0,0.35)' }}>
        <div style={{ display: 'flex', position: 'absolute', left: BZ2, top: BZ2, width: SW2, height: SH2, borderRadius: 98, backgroundColor: W.screen, overflow: 'hidden' }}>
          <div style={{ display: 'flex', position: 'absolute', left: 0, top: 0, width: SW2, height: SH2, opacity: 1 - open, transform: `scale(${1 + open * 0.25})` }}>
            <Face W={W} ms={faceMs} score={score} bedtime={bedtime} alarm={alarm} />
          </div>
          <div style={{ display: 'flex', position: 'absolute', left: 0, top: 0, width: SW2, height: SH2, opacity: open, transform: `scale(${0.6 + 0.4 * open})` }}>
            <AppView W={W} t={ms - TAP - 300} scroll={scroll} />
          </div>
          {/* tap ripple */}
          <div style={{ display: 'flex', position: 'absolute', left: rip.x - 70 * tap, top: rip.y - 70 * tap, width: 140 * tap, height: 140 * tap, borderRadius: 70, backgroundColor: alpha(W.ink, 0.25 * (1 - tap)) }} />
        </div>
      </div>

      <div style={{ display: 'flex', position: 'absolute', left: 0, top: 940, width: 1080, justifyContent: 'center', alignItems: 'center', gap: 14 }}>
        <Moon size={34} color={P.hl === P.text ? P.fg : P.hl} />
        <span style={{ fontSize: 34, fontWeight: 700, color: P.fg }}>{appName}</span>
        <span style={{ fontSize: 30, color: P.muted }}>for your watch</span>
      </div>
    </div>
  );
}
