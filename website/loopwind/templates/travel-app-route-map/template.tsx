export const meta = {
  name: 'travel-app-route-map',
  description: 'A wide App Store style preview for a trip planning app, shown on a phone turned sideways. A route draws itself across a stylised city map while a marker travels along it, pins drop at each stop and the matching row in the itinerary panel lights up with its time, then a saved trip card slides in with the total distance before the route clears for a loop',
  type: 'video',
  size: { width: 1920, height: 886 },
  video: { fps: 30, duration: 10 },
  props: {
    appName: 'string?',
    headline: 'string?',
    sub: 'string?',
    trip: 'string?',
    stops: 'string[]?',
    times: 'string[]?',
    distance: 'string?',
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

const LW = 1200;
const LH = 600;
const LX = 640;
const LY = 143;
const BZ = 16;
const SW = LW - BZ * 2;
const SH = LH - BZ * 2;
const PANEL = 360;
const MW = SW - PANEL;

// route through the map, in map coordinates
const ROUTE = [
  [90, 470],
  [210, 400],
  [300, 410],
  [380, 300],
  [470, 250],
  [560, 290],
  [650, 210],
  [700, 120],
];
const STOP_AT = [0, 3, 5, 7];

function routeInfo() {
  const lens = [0];
  for (let i = 1; i < ROUTE.length; i++) {
    const [ax, ay] = ROUTE[i - 1];
    const [bx, by] = ROUTE[i];
    lens.push(lens[i - 1] + Math.hypot(bx - ax, by - ay));
  }
  return lens;
}
const LENS = routeInfo();
const TOTAL = LENS[LENS.length - 1];
function pointAt(d) {
  d = Math.max(0, Math.min(TOTAL, d));
  for (let i = 1; i < ROUTE.length; i++) {
    if (d <= LENS[i]) {
      const t = (d - LENS[i - 1]) / (LENS[i] - LENS[i - 1] || 1);
      return [ROUTE[i - 1][0] + (ROUTE[i][0] - ROUTE[i - 1][0]) * t, ROUTE[i - 1][1] + (ROUTE[i][1] - ROUTE[i - 1][1]) * t];
    }
  }
  return ROUTE[ROUTE.length - 1];
}

export default function TravelAppRouteMap({
  fit,
  frame,
  config,
  appName = 'Wander',
  headline = 'Plan the perfect day in minutes',
  sub = 'Drop your stops, we draw the route.',
  trip = 'Lisbon in a day',
  stops = ['Hotel Alfama', 'Castle viewpoint', 'Riverside market', 'Sunset terrace'],
  times = ['09:00', '10:30', '13:00', '18:45'],
  distance = '6.4 km · 1 h 25 min walk',
}) {
  const P = palette(config.colors);
  const ms = (frame / 30) * 1000;
  const draw = seg(ms, 700, 5600, inOut);
  const clear = seg(ms, 9100, 700, inOut);
  const d = draw * TOTAL;
  const [mx, my] = pointAt(d);
  const reached = (k) => d >= LENS[STOP_AT[k]] - 1;
  const reachT = (k) => {
    // time in ms the marker reaches stop k
    const target = LENS[STOP_AT[k]] / TOTAL;
    let lo = 0, hi = 1;
    for (let i = 0; i < 20; i++) {
      const mid = (lo + hi) / 2;
      if (inOut(mid) < target) lo = mid;
      else hi = mid;
    }
    return 700 + lo * 5600;
  };
  const pin = (k) => (k === 0 ? seg(ms, 250, 450, (t) => 1 - Math.exp(-6 * clamp(t)) * Math.cos(9 * clamp(t))) : seg(ms, reachT(k) - 150, 450, (t) => 1 - Math.exp(-6 * clamp(t)) * Math.cos(9 * clamp(t)))) * (1 - clear);
  let cur = 0;
  for (let k = 0; k < stops.length && k < 4; k++) if (reached(k)) cur = k;
  if (ms > 9100) cur = 0;
  const saved = seg(ms, 6700, 600, (t) => 1 - Math.pow(1 - clamp(t), 4)) * (1 - seg(ms, 8900, 500, inOut));
  const zoom = 1.06 - 0.06 * seg(ms, 0, 6300, inOut) + 0.06 * seg(ms, 9000, 1000, inOut);
  const routePath = ROUTE.map(([x, y], i) => `${i ? 'L' : 'M'}${x} ${y}`).join(' ');

  const water = mix(P.card, P.text, 0.09);
  const park = mix(P.card, P.text, 0.05);
  const road = mix(P.card, P.text, 0.16);
  const block = mix(P.card, P.text, 0.03);

  return (
    <div style={{ display: 'flex', width: '100%', height: '100%', position: 'relative', backgroundColor: P.bg, overflow: 'hidden' }}>
      <div style={{ display: 'flex', flexDirection: 'column', position: 'absolute', left: 90, top: 0, width: 480, height: 886, justifyContent: 'center' }}>
        <span style={{ fontSize: 30, fontWeight: 700, color: P.muted }}>{appName}</span>
        <div style={{ display: 'flex', height: 300, alignItems: 'center' }}>
          <span style={{ ...fit(headline, { width: 480, lines: 3, max: 84, min: 40, className: 'font-bold tracking-tight', lineHeight: 1.04 }), color: P.fg }}>{headline}</span>
        </div>
        <span style={{ ...fit(sub, { width: 480, lines: 2, max: 32, min: 20 }), color: P.muted }}>{sub}</span>
      </div>

      {/* landscape phone */}
      <div style={{ display: 'flex', position: 'absolute', left: LX, top: LY, width: LW, height: LH, borderRadius: 96, backgroundColor: P.bezel, backgroundImage: `linear-gradient(160deg, ${mix(P.bezel, '#ffffff', 0.2)} 0%, ${P.bezel} 14%, ${P.bezel} 100%)`, boxShadow: '0 40px 90px rgba(0,0,0,0.30), 0 10px 24px rgba(0,0,0,0.16)' }}>
        <div style={{ display: 'flex', position: 'absolute', left: BZ, top: BZ, width: SW, height: SH, borderRadius: 80, backgroundColor: P.card, overflow: 'hidden' }}>
          {/* map */}
          <div style={{ display: 'flex', position: 'absolute', left: PANEL, top: 0, width: MW, height: SH, overflow: 'hidden', backgroundColor: block }}>
            <div style={{ display: 'flex', position: 'absolute', left: 0, top: 0, width: MW, height: SH, transform: `scale(${zoom})`, transformOrigin: `${mx}px ${my}px` }}>
              <svg width={MW} height={SH} viewBox={`0 0 ${MW} ${SH}`} style={{ position: 'absolute', left: 0, top: 0 }}>
                <path d={`M0 ${SH} L0 500 C120 520 220 540 330 ${SH} Z`} fill={water} />
                <path d={`M0 520 C140 500 240 520 360 ${SH}`} stroke={water} strokeWidth="40" fill="none" />
                <path d={`M520 ${SH} C560 470 700 440 ${MW} 430 L${MW} ${SH} Z`} fill={water} />
                <path d="M420 60 L560 40 L600 150 L470 170 Z" fill={park} />
                <path d="M120 140 L260 110 L280 230 L150 250 Z" fill={park} />
                {[
                  'M0 330 C200 320 400 360 ' + MW + ' 340',
                  'M0 180 C250 200 500 150 ' + MW + ' 170',
                  'M160 0 C180 200 140 400 200 ' + SH,
                  'M360 0 C380 160 330 380 420 ' + SH,
                  'M600 0 C580 200 640 300 620 ' + SH,
                  'M0 70 L' + MW + ' 90',
                ].map((pth, i) => (
                  <path key={i} d={pth} stroke={road} strokeWidth={i < 2 ? 16 : 11} fill="none" strokeLinecap="round" />
                ))}
                {[
                  'M60 260 L140 255 M250 280 L330 300 M460 210 L540 230 M650 380 L740 370 M250 420 L310 470 M470 380 L520 450',
                ].map((pth) => (
                  <path key={pth} d={pth} stroke={road} strokeWidth="6" fill="none" strokeLinecap="round" />
                ))}
                <path d={routePath} stroke={alpha(P.hl, 0.22)} strokeWidth="18" fill="none" strokeLinecap="round" strokeLinejoin="round" strokeDasharray={`${TOTAL} ${TOTAL}`} strokeDashoffset={TOTAL - d} opacity={draw > 0.002 ? 1 - clear : 0} />
                <path d={routePath} stroke={P.hl} strokeWidth="7" fill="none" strokeLinecap="round" strokeLinejoin="round" strokeDasharray={`${TOTAL} ${TOTAL}`} strokeDashoffset={TOTAL - d} opacity={draw > 0.002 ? 1 - clear : 0} />
              </svg>
              {STOP_AT.slice(0, Math.min(4, stops.length)).map((ri, k) => {
                const [px, py] = ROUTE[ri];
                const s = pin(k);
                return (
                  <div key={k} style={{ display: 'flex', position: 'absolute', left: px - 22, top: py - 58, width: 44, height: 58, opacity: clamp(s * 3), transform: `translateY(${(1 - s) * -30}px) scale(${0.6 + 0.4 * s})`, transformOrigin: '22px 58px' }}>
                    <svg width="44" height="58" viewBox="0 0 44 58">
                      <path d="M22 56 C22 56 4 34 4 21 A18 18 0 0 1 40 21 C40 34 22 56 22 56 Z" fill={reached(k) ? P.hl : P.text} />
                      <circle cx="22" cy="21" r="8" fill={P.card} />
                    </svg>
                  </div>
                );
              })}
              <div style={{ display: 'flex', position: 'absolute', left: mx - 17, top: my - 17, width: 34, height: 34, borderRadius: 17, backgroundColor: P.card, alignItems: 'center', justifyContent: 'center', boxShadow: '0 4px 12px rgba(0,0,0,0.3)', opacity: 1 - clear }}>
                <div style={{ display: 'flex', width: 20, height: 20, borderRadius: 10, backgroundColor: P.hl }} />
              </div>
            </div>
            {/* saved card */}
            <div style={{ display: 'flex', alignItems: 'center', gap: 18, position: 'absolute', right: 70, bottom: 36 - (1 - saved) * 160, width: 420, padding: '20px 24px', borderRadius: 28, backgroundColor: P.card, boxShadow: '0 16px 40px rgba(0,0,0,0.25)', opacity: clamp(saved * 2) }}>
              <div style={{ display: 'flex', width: 52, height: 52, borderRadius: 26, backgroundColor: P.hl, alignItems: 'center', justifyContent: 'center' }}>
                <svg width="28" height="28" viewBox="0 0 24 24">
                  <path d="M5 12.5 L10 17 L19 7" stroke={P.hlFg} strokeWidth="3" fill="none" strokeLinecap="round" strokeLinejoin="round" />
                </svg>
              </div>
              <div style={{ display: 'flex', flexDirection: 'column', flex: 1 }}>
                <span style={{ fontSize: 22, fontWeight: 700, color: P.text }}>Trip saved</span>
                <span style={{ ...fit(distance, { width: 300, lines: 1, max: 18, min: 13 }), color: P.muted }}>{distance}</span>
              </div>
            </div>
          </div>

          {/* itinerary panel */}
          <div style={{ display: 'flex', flexDirection: 'column', position: 'absolute', left: 0, top: 0, width: PANEL, height: SH, padding: '44px 26px 0 64px', backgroundColor: P.card, borderRight: `1.5px solid ${P.hair}` }}>
            <span style={{ fontSize: 19, color: P.muted }}>Today</span>
            <span style={{ ...fit(trip, { width: PANEL - 90, lines: 1, max: 34, min: 18, className: 'font-bold tracking-tight' }), color: P.text }}>{trip}</span>
            <div style={{ display: 'flex', flexDirection: 'column', position: 'relative', marginTop: 24 }}>
              <div style={{ display: 'flex', position: 'absolute', left: 11, top: 24, width: 3, height: 3 * 92, backgroundColor: P.line }} />
              <div style={{ display: 'flex', position: 'absolute', left: 11, top: 24, width: 3, height: 3 * 92 * draw * (1 - clear), backgroundColor: P.hl }} />
              {stops.slice(0, 4).map((s, k) => {
                const on = k === cur;
                const done = reached(k) && ms < 9100;
                return (
                  <div key={k} style={{ display: 'flex', alignItems: 'center', gap: 16, height: 92 }}>
                    <div style={{ display: 'flex', width: 25, height: 25, borderRadius: 13, backgroundColor: done ? P.hl : P.line, alignItems: 'center', justifyContent: 'center' }}>
                      <div style={{ display: 'flex', width: 9, height: 9, borderRadius: 5, backgroundColor: P.card, opacity: done ? 1 : 0 }} />
                    </div>
                    <div style={{ display: 'flex', flexDirection: 'column', flex: 1, padding: '10px 14px', borderRadius: 16, backgroundColor: on ? P.tile : 'transparent' }}>
                      <span style={{ ...fit(s, { width: 200, lines: 1, max: 22, min: 14, className: on ? 'font-bold' : '' }), color: P.text }}>{s}</span>
                      <span style={{ fontSize: 18, color: on ? P.hl : P.muted, fontWeight: on ? 700 : 400 }}>{times[k] || ''}</span>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        </div>
        {/* camera island on the left edge */}
        <div style={{ display: 'flex', position: 'absolute', left: 30, top: LH / 2 - 60, width: 30, height: 120, borderRadius: 15, backgroundColor: mix(P.bezel, '#000000', 0.7) }} />
      </div>
    </div>
  );
}
