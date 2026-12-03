export const meta = {
  name: 'fitness-app-preview-swipe',
  description: 'A portrait App Store preview for a fitness app in three feature scenes. A large phone bleeds off the bottom edge while its screen swipes sideways from activity rings closing, to a run route drawing itself live, to a weekly progress chart; the headline above changes with each screen and the last screen swipes back to the first for a seamless loop',
  type: 'video',
  size: { width: 886, height: 1920 },
  video: { fps: 30, duration: 9 },
  props: {
    appName: 'string?',
    features: {
      type: 'list',
      label: 'Feature scenes',
      optional: true,
      min: 3,
      max: 3,
      item: { title: 'string', subtitle: 'string' },
    },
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
function StatusBar({ P, w, sb }) {
  const fs = Math.round(w * 0.043);
  return (
    <div style={{ display: 'flex', position: 'absolute', left: 0, top: 0, width: '100%', height: sb, alignItems: 'center', justifyContent: 'space-between', padding: `0 ${w * 0.075}px 0 ${w * 0.09}px` }}>
      <span style={{ fontSize: fs, fontWeight: 700, color: P.text }}>9:41</span>
      <div style={{ display: 'flex', width: w * 0.28, height: w * 0.08, borderRadius: w * 0.04, backgroundColor: mix(P.bezel, '#000000', 0.7) }} />
      <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
        <div style={{ display: 'flex', alignItems: 'flex-end', gap: 3 }}>
          {[0.4, 0.6, 0.8, 1].map((k) => (
            <div key={k} style={{ display: 'flex', width: 5, height: fs * 0.62 * k, borderRadius: 1, backgroundColor: P.text }} />
          ))}
        </div>
        <div style={{ display: 'flex', width: fs * 1.35, height: fs * 0.66, borderRadius: 6, border: `2px solid ${alpha(P.text, 0.45)}`, padding: 2 }}>
          <div style={{ display: 'flex', width: '72%', height: '100%', borderRadius: 3, backgroundColor: P.text }} />
        </div>
      </div>
    </div>
  );
}

const PH = { x: 83, y: 600, w: 720, h: 1480 };
const BZ = Math.round(PH.w * 0.028);
const SW = PH.w - BZ * 2;
const SH = PH.h - BZ * 2;
const SB = 96;

// ---------- screens ----------
function Ring({ r, sw, p, color, track }) {
  const C = 2 * Math.PI * r;
  return (
    <>
      <circle cx="160" cy="160" r={r} stroke={track} strokeWidth={sw} fill="none" />
      <circle cx="160" cy="160" r={r} stroke={color} opacity={p > 0.01 ? 1 : 0} strokeWidth={sw} fill="none" strokeLinecap="round" strokeDasharray={`${C} ${C}`} strokeDashoffset={C * (1 - Math.max(0.001, p))} transform="rotate(-90 160 160)" />
    </>
  );
}

function Title({ P, kicker, title }) {
  return (
    <div style={{ display: 'flex', flexDirection: 'column' }}>
      <span style={{ fontSize: 26, color: P.muted }}>{kicker}</span>
      <span style={{ fontSize: 60, fontWeight: 700, color: P.text, letterSpacing: -2, marginTop: 2 }}>{title}</span>
    </div>
  );
}

function TodayScreen({ P, t }) {
  const goals = [
    { label: 'Move', v: 486, g: 600, unit: 'kcal', c: P.hl },
    { label: 'Exercise', v: 32, g: 30, unit: 'min', c: P.text },
    { label: 'Stand', v: 9, g: 12, unit: 'hrs', c: P.muted },
  ];
  const k = (i) => seg(t, 250 + i * 160, 1500);
  return (
    <div style={{ display: 'flex', flexDirection: 'column', width: SW, height: SH, padding: `${SB + 20}px 44px 0` }}>
      <Title P={P} kicker="Thursday, 14 May" title="Today" />
      <div style={{ display: 'flex', alignItems: 'center', gap: 34, marginTop: 30, padding: 30, borderRadius: 36, backgroundColor: P.tile }}>
        <svg width="260" height="260" viewBox="0 0 320 320">
          <Ring r={140} sw={34} p={(goals[0].v / goals[0].g) * k(0)} color={goals[0].c} track={P.line} />
          <Ring r={98} sw={34} p={Math.min(1, goals[1].v / goals[1].g) * k(1)} color={goals[1].c} track={P.line} />
          <Ring r={56} sw={34} p={(goals[2].v / goals[2].g) * k(2)} color={goals[2].c} track={P.line} />
        </svg>
        <div style={{ display: 'flex', flexDirection: 'column', gap: 20 }}>
          {goals.map((g, i) => (
            <div key={g.label} style={{ display: 'flex', flexDirection: 'column' }}>
              <span style={{ fontSize: 22, color: P.muted }}>{g.label}</span>
              <div style={{ display: 'flex', alignItems: 'baseline', gap: 6 }}>
                <span style={{ fontSize: 40, fontWeight: 700, color: i === 0 ? P.hl : P.text, letterSpacing: -1 }}>{Math.round(g.v * k(i))}</span>
                <span style={{ fontSize: 22, color: P.muted }}>{`/${g.g} ${g.unit}`}</span>
              </div>
            </div>
          ))}
        </div>
      </div>
      <span style={{ fontSize: 30, fontWeight: 700, color: P.text, marginTop: 44 }}>Workouts</span>
      {[
        ['Outdoor run', '5.21 km · 26:40', 'Run'],
        ['Strength', '40 min · 312 kcal', 'Lift'],
        ['Evening walk', '2.4 km · 31:05', 'Walk'],
      ].map(([a, b, ic], i) => (
        <div key={a} style={{ display: 'flex', alignItems: 'center', gap: 24, padding: '22px 0', borderBottom: `2px solid ${P.hair}`, opacity: seg(t, 600 + i * 120, 500) }}>
          <div style={{ display: 'flex', width: 72, height: 72, borderRadius: 22, backgroundColor: i === 0 ? P.hl : P.tile, alignItems: 'center', justifyContent: 'center' }}>
            <span style={{ fontSize: 20, fontWeight: 700, color: i === 0 ? P.hlFg : P.text }}>{ic}</span>
          </div>
          <div style={{ display: 'flex', flexDirection: 'column', flex: 1 }}>
            <span style={{ fontSize: 30, fontWeight: 600, color: P.text }}>{a}</span>
            <span style={{ fontSize: 23, color: P.muted, marginTop: 2 }}>{b}</span>
          </div>
          <span style={{ fontSize: 23, color: P.muted }}>{['7:12', '12:30', '19:45'][i]}</span>
        </div>
      ))}
    </div>
  );
}

const ROUTE = [[70, 420], [120, 330], [210, 300], [250, 210], [360, 180], [430, 250], [520, 230], [540, 120]];
const segLen = ROUTE.slice(1).map((p, i) => Math.hypot(p[0] - ROUTE[i][0], p[1] - ROUTE[i][1]));
const ROUTE_LEN = segLen.reduce((a, b) => a + b, 0);
function pointAt(f) {
  let d = f * ROUTE_LEN;
  for (let i = 0; i < segLen.length; i++) {
    if (d <= segLen[i]) {
      const u = d / segLen[i];
      return [ROUTE[i][0] + (ROUTE[i + 1][0] - ROUTE[i][0]) * u, ROUTE[i][1] + (ROUTE[i + 1][1] - ROUTE[i][1]) * u];
    }
    d -= segLen[i];
  }
  return ROUTE[ROUTE.length - 1];
}

function RunScreen({ P, t }) {
  const f = 0.04 + 0.96 * seg(t, 200, 2300, inOut);
  const [hx, hy] = pointAt(f);
  const secs = Math.round(1258 + f * 200);
  const clock = `${Math.floor(secs / 60)}:${String(secs % 60).padStart(2, '0')}`;
  const MAPW = SW - 88;
  return (
    <div style={{ display: 'flex', flexDirection: 'column', width: SW, height: SH, padding: `${SB + 20}px 44px 0` }}>
      <Title P={P} kicker="Outdoor run" title="In progress" />
      <div style={{ display: 'flex', position: 'relative', width: MAPW, height: 520, marginTop: 28, borderRadius: 36, backgroundColor: P.tile, overflow: 'hidden' }}>
        <svg width={MAPW} height="520" viewBox={`0 0 ${MAPW} 520`}>
          {/* streets */}
          {[90, 200, 310, 430].map((y) => (
            <path key={y} d={`M0 ${y} L${MAPW} ${y - 40}`} stroke={P.line} strokeWidth="14" fill="none" />
          ))}
          {[110, 260, 400, 520].map((x) => (
            <path key={x} d={`M${x} 0 L${x + 30} 520`} stroke={P.line} strokeWidth="10" fill="none" />
          ))}
          <path d={`M30 520 C 160 420, 120 300, 300 260 S 560 120, ${MAPW} 60`} stroke={P.hair} strokeWidth="40" fill="none" />
          <polyline points={ROUTE.map((p) => p.join(',')).join(' ')} stroke={P.hl} strokeWidth="12" fill="none" strokeLinecap="round" strokeLinejoin="round" strokeDasharray={`${ROUTE_LEN} ${ROUTE_LEN}`} strokeDashoffset={ROUTE_LEN * (1 - f)} />
          <circle cx={ROUTE[0][0]} cy={ROUTE[0][1]} r="12" fill={P.card} stroke={P.text} strokeWidth="5" />
          <circle cx={hx} cy={hy} r="30" fill={alpha(P.hl, 0.22)} />
          <circle cx={hx} cy={hy} r="15" fill={P.hl} stroke={P.card} strokeWidth="5" />
        </svg>
      </div>
      <span style={{ fontSize: 120, fontWeight: 700, color: P.text, letterSpacing: -4, marginTop: 34, lineHeight: 1 }}>{clock}</span>
      <span style={{ fontSize: 24, color: P.muted, marginTop: 6 }}>Elapsed time</span>
      <div style={{ display: 'flex', marginTop: 34, gap: 18 }}>
        {[
          [(3.9 + f * 0.92).toFixed(2), 'km'],
          [`5'0${Math.round(2 + f * 3)}"`, 'avg pace'],
          [`${Math.round(146 + f * 8)}`, 'bpm'],
        ].map(([v, l], i) => (
          <div key={l} style={{ display: 'flex', flexDirection: 'column', flex: 1, padding: '20px 22px', borderRadius: 26, backgroundColor: P.tile }}>
            <span style={{ fontSize: 40, fontWeight: 700, color: i === 0 ? P.hl : P.text, letterSpacing: -1 }}>{v}</span>
            <span style={{ fontSize: 21, color: P.muted }}>{l}</span>
          </div>
        ))}
      </div>
    </div>
  );
}

function ProgressScreen({ P, t }) {
  const bars = [4.2, 6.8, 0, 5.2, 3.1, 8.4, 4.7];
  const total = bars.reduce((a, b) => a + b, 0);
  const g = seg(t, 200, 1300);
  return (
    <div style={{ display: 'flex', flexDirection: 'column', width: SW, height: SH, padding: `${SB + 20}px 44px 0` }}>
      <Title P={P} kicker="11 – 17 May" title="This week" />
      <div style={{ display: 'flex', alignItems: 'baseline', gap: 10, marginTop: 30 }}>
        <span style={{ fontSize: 96, fontWeight: 700, color: P.text, letterSpacing: -3.5 }}>{(total * g).toFixed(1)}</span>
        <span style={{ fontSize: 34, color: P.muted }}>km</span>
        <span style={{ fontSize: 26, fontWeight: 600, color: P.hl, marginLeft: 18 }}>+18% vs last week</span>
      </div>
      <div style={{ display: 'flex', alignItems: 'flex-end', gap: 18, height: 330, marginTop: 30, padding: '0 6px' }}>
        {bars.map((b, i) => {
          const gi = seg(t, 250 + i * 80, 800);
          return (
            <div key={i} style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'flex-end', flex: 1, height: 330, gap: 12 }}>
              <div style={{ display: 'flex', width: '100%', height: Math.max(8, b * 31 * gi), borderRadius: 12, backgroundColor: i === 5 ? P.hl : P.line }} />
              <span style={{ fontSize: 22, color: i === 5 ? P.text : P.muted }}>{'MTWTFSS'[i]}</span>
            </div>
          );
        })}
      </div>
      <div style={{ display: 'flex', alignItems: 'center', gap: 24, marginTop: 44, padding: 28, borderRadius: 32, backgroundColor: P.tile, opacity: seg(t, 900, 500), transform: `translateY(${(1 - seg(t, 900, 600)) * 30}px)` }}>
        <div style={{ display: 'flex', width: 84, height: 84, borderRadius: 42, backgroundColor: P.hl, alignItems: 'center', justifyContent: 'center' }}>
          <svg width="40" height="40" viewBox="0 0 24 24">
            <path d="M5 12.5 L10 17 L19 7" stroke={P.hlFg} strokeWidth="3" fill="none" strokeLinecap="round" strokeLinejoin="round" />
          </svg>
        </div>
        <div style={{ display: 'flex', flexDirection: 'column' }}>
          <span style={{ fontSize: 30, fontWeight: 700, color: P.text }}>New personal best</span>
          <span style={{ fontSize: 24, color: P.muted, marginTop: 2 }}>5K in 24:18 on Saturday</span>
        </div>
      </div>
      {[
        ['Longest run', '12.6 km'],
        ['Active days', '6 of 7'],
      ].map(([a, b]) => (
        <div key={a} style={{ display: 'flex', justifyContent: 'space-between', padding: '24px 4px', borderBottom: `2px solid ${P.hair}` }}>
          <span style={{ fontSize: 28, color: P.text }}>{a}</span>
          <span style={{ fontSize: 28, fontWeight: 600, color: P.text }}>{b}</span>
        </div>
      ))}
    </div>
  );
}

export default function FitnessAppPreviewSwipe({
  tw,
  fit,
  frame,
  config,
  appName = 'Stride',
  features: copy = [
    { title: 'Close your rings every day', subtitle: 'Goals that adapt to how you move.' },
    { title: 'Every run, mapped live', subtitle: 'Pace, distance and heart rate at a glance.' },
    { title: 'Watch your progress add up', subtitle: 'Weekly totals and new personal bests.' },
  ],
}) {
  const P = palette(config.colors);
  const ms = (frame / 30) * 1000;
  const D = 3000;
  const T = 520; // swipe length at the end of each scene
  const idx = Math.min(2, Math.floor(ms / D));
  const local = ms - idx * D;
  const swipe = inOut((local - (D - T)) / T);
  const offset = (idx + swipe) * SW;
  const screens = [TodayScreen, RunScreen, ProgressScreen, TodayScreen];
  // The phone leans into each swipe a little
  const lean = Math.sin(swipe * Math.PI);

  return (
    <div style={{ display: 'flex', width: '100%', height: '100%', position: 'relative', backgroundColor: P.bg, overflow: 'hidden' }}>
      {/* app name */}
      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 16, position: 'absolute', top: 96, left: 0, width: 886 }}>
        <div style={{ display: 'flex', width: 56, height: 56, borderRadius: 15, backgroundColor: P.hl, alignItems: 'center', justifyContent: 'center' }}>
          <svg width="34" height="34" viewBox="0 0 24 24">
            <path d="M4 16 L9 9 L13 13 L20 5" stroke={P.hlFg} strokeWidth="3" fill="none" strokeLinecap="round" strokeLinejoin="round" />
          </svg>
        </div>
        <span style={{ fontSize: 34, fontWeight: 700, color: P.fg, letterSpacing: -0.6 }}>{appName}</span>
      </div>

      {/* headline per scene */}
      {copy.slice(0, 3).map((s, i) => {
        const l = ms - i * D;
        const op = seg(l, 120, 450) * (1 - seg(l, D - T - 80, 300, inOut));
        const y = (1 - seg(l, 120, 700)) * 40;
        return (
          <div key={i} style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', position: 'absolute', left: 63, top: 196, width: 760, opacity: op, transform: `translateY(${y}px)` }}>
            <div style={{ display: 'flex', justifyContent: 'center', width: 760, height: 200, alignItems: 'center' }}>
              <span style={{ ...fit(s.title, { lines: 2, max: 88, min: 44, className: 'font-bold tracking-tight text-center text-balance', lineHeight: 1.06 }), color: P.fg, textAlign: 'center' }}>{s.title}</span>
            </div>
            <div style={{ display: 'flex', justifyContent: 'center', width: 760, marginTop: 18 }}>
              <span style={{ ...fit(s.subtitle, { lines: 2, max: 34, min: 22, className: 'text-center', lineHeight: 1.3 }), color: P.muted, textAlign: 'center' }}>{s.subtitle}</span>
            </div>
          </div>
        );
      })}

      {/* phone */}
      <div
        style={{
          display: 'flex',
          position: 'absolute',
          left: PH.x,
          top: PH.y,
          width: PH.w,
          height: PH.h,
          borderRadius: 116,
          backgroundColor: P.bezel,
          backgroundImage: `linear-gradient(160deg, ${mix(P.bezel, '#ffffff', 0.2)} 0%, ${P.bezel} 14%, ${P.bezel} 100%)`,
          boxShadow: '0 40px 90px rgba(0,0,0,0.30), 0 10px 24px rgba(0,0,0,0.16)',
          transform: `translateY(${lean * 14}px) rotate(${lean * -1.2}deg)`,
        }}
      >
        <div style={{ display: 'flex', position: 'absolute', left: BZ, top: BZ, width: SW, height: SH, borderRadius: 96, backgroundColor: P.card, overflow: 'hidden' }}>
          <div style={{ display: 'flex', position: 'absolute', left: -offset, top: 0, width: SW * 4, height: SH }}>
            {screens.map((S, i) => (
              <div key={i} style={{ display: 'flex', width: SW, height: SH, flexShrink: 0 }}>
                <S P={P} t={i === 3 ? 0 : ms - i * D} />
              </div>
            ))}
          </div>
          <StatusBar P={P} w={PH.w} sb={SB} />
        </div>
      </div>
    </div>
  );
}
