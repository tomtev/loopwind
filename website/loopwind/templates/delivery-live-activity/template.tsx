export const meta = {
  name: 'delivery-live-activity',
  description: 'A 9:16 promo for a food delivery app’s live activity, close up on the top of a phone. The pill-shaped island at the top shows a compact countdown, springs open into a wide card with the courier’s progress, folds back to the countdown as the minutes drop, and opens once more when the order arrives. A lock screen card below follows the same order through its steps, and it all returns to the start for a loop',
  type: 'video',
  size: { width: 1080, height: 1920 },
  video: { fps: 30, duration: 10 },
  props: {
    appName: 'string?',
    headline: 'string?',
    restaurant: 'string?',
    courier: 'string?',
    steps: 'string[]?',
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

const PW = 1240;
const PHH = 2400;
const PX = (1080 - PW) / 2;
const PY = 420;
const D = phoneDims(PW, PHH);
const CX = D.sw / 2;

function Bag({ size, bg, ink }) {
  return (
    <div style={{ display: 'flex', width: size, height: size, borderRadius: size * 0.28, backgroundColor: bg, alignItems: 'center', justifyContent: 'center', flexShrink: 0 }}>
      <svg width={size * 0.6} height={size * 0.6} viewBox="0 0 24 24">
        <path d="M5 8 H19 L18 20 H6 Z M9 8 V6.5 A3 3 0 0 1 15 6.5 V8" stroke={ink} strokeWidth="2.2" fill="none" strokeLinejoin="round" strokeLinecap="round" />
      </svg>
    </div>
  );
}

function Scooter({ color, size = 40 }) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24">
      <circle cx="6" cy="17" r="3" fill="none" stroke={color} strokeWidth="2" />
      <circle cx="18" cy="17" r="3" fill="none" stroke={color} strokeWidth="2" />
      <path d="M6 17 H13 L16 9 H19 M15 6 H18 M9 13 H14" stroke={color} strokeWidth="2" fill="none" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  );
}

export default function DeliveryLiveActivity({
  fit,
  frame,
  config,
  appName = 'Dashly',
  headline = 'Watch your order arrive, live',
  restaurant = 'Nonna’s Kitchen',
  courier = 'Marco',
  steps = ['Ordered', 'Preparing', 'On the way', 'Delivered'],
}) {
  const P = palette(config.colors);
  const c = config.colors;
  const ms = (frame / 30) * 1000;
  const tones = [c.background, c.foreground, c.card].sort((a, b) => brightness(a) - brightness(b));
  const islandBg = tones[0];
  const ink = tones[2];
  const inkSub = mix(ink, islandBg, 0.4);
  const islandHl = Math.abs(brightness(c.primary) - brightness(islandBg)) > 0.25 ? c.primary : ink;
  const islandHlFg = islandHl === c.primary ? c['primary-foreground'] : islandBg;

  const spring = (t) => {
    t = clamp(t);
    return 1 - Math.exp(-6 * t) * Math.cos(7.5 * t);
  };
  const open1 = spring((ms - 1400) / 800) - spring((ms - 4500) / 800);
  const open2 = spring((ms - 6900) / 800) - spring((ms - 9000) / 700);
  const open = Math.max(open1, open2);
  const phase2 = ms > 5700;

  // progress 0..1 along the route
  const prog = 0.32 + 0.33 * seg(ms, 2000, 2500, inOut) + 0.35 * seg(ms, 5200, 2000, inOut);
  const progLoop = prog * (1 - seg(ms, 9000, 800, inOut)) + 0.32 * seg(ms, 9000, 800, inOut);
  const minutes = Math.max(0, Math.round(12 * (1 - (progLoop - 0.32) / 0.68)));
  const arrived = progLoop > 0.985;
  const stepIdx = arrived ? 3 : progLoop > 0.45 ? 2 : 1;

  const cw = 380;
  const chh = 76;
  const ew = 960;
  const eh = 262;
  const w = cw + (ew - cw) * open;
  const h = chh + (eh - chh) * open;
  const r = 38 + (90 - 38) * clamp(open);
  const islandTop = 30;
  const compactOp = 1 - clamp(open * 2.5);
  const expOp = clamp((open - 0.45) * 2.2);

  return (
    <div style={{ display: 'flex', width: '100%', height: '100%', position: 'relative', backgroundColor: P.bg, overflow: 'hidden' }}>
      <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', position: 'absolute', left: 90, top: 100, width: 900 }}>
        <span style={{ fontSize: 32, fontWeight: 700, color: P.muted }}>{appName}</span>
        <div style={{ display: 'flex', width: 900, height: 220, alignItems: 'center', justifyContent: 'center' }}>
          <span style={{ ...fit(headline, { lines: 2, max: 96, min: 44, className: 'font-bold tracking-tight text-center text-balance', lineHeight: 1.04 }), color: P.fg, textAlign: 'center' }}>{headline}</span>
        </div>
      </div>

      <Phone P={P} w={PW} h={PHH} x={PX} y={PY} screen={mix(P.bg, P.fg, 0.05)} status={false}>
        <div style={{ display: 'flex', position: 'absolute', left: 0, top: 0, width: D.sw, height: D.sh, backgroundImage: `linear-gradient(180deg, ${mix(P.bg, P.fg, 0.12)} 0%, ${mix(P.bg, P.fg, 0.03)} 50%, ${P.bg} 100%)` }} />
        {/* status row */}
        <span style={{ position: 'absolute', left: 110, top: 46, fontSize: 40, fontWeight: 700, color: P.fg, opacity: 1 - clamp(open * 3) }}>9:41</span>
        <div style={{ display: 'flex', position: 'absolute', right: 100, top: 54, gap: 10, alignItems: 'center', opacity: 1 - clamp(open * 3) }}>
          <div style={{ display: 'flex', alignItems: 'flex-end', gap: 4 }}>
            {[10, 16, 22, 28].map((hh) => (
              <div key={hh} style={{ display: 'flex', width: 7, height: hh, borderRadius: 2, backgroundColor: P.fg }} />
            ))}
          </div>
          <div style={{ display: 'flex', width: 54, height: 28, borderRadius: 8, border: `3px solid ${alpha(P.fg, 0.45)}`, padding: 3 }}>
            <div style={{ display: 'flex', width: '70%', height: '100%', borderRadius: 4, backgroundColor: P.fg }} />
          </div>
        </div>

        {/* lock screen clock */}
        <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', position: 'absolute', left: 0, top: 200, width: D.sw, opacity: 1 - 0.5 * clamp(open) }}>
          <span style={{ fontSize: 34, fontWeight: 600, color: P.fg, opacity: 0.8 }}>Friday 15 May</span>
          <span style={{ fontSize: 230, fontWeight: 700, color: P.fg, letterSpacing: -10, lineHeight: 1 }}>19:30</span>
        </div>

        {/* lock screen live activity card */}
        <div style={{ display: 'flex', flexDirection: 'column', position: 'absolute', left: 120, top: 540, width: D.sw - 240, padding: '40px 44px', borderRadius: 52, backgroundColor: mix(mix(P.bg, P.fg, 0.05), P.fg, 0.1), boxShadow: '0 20px 50px rgba(0,0,0,0.2)' }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: 22 }}>
            <Bag size={92} bg={P.hl === P.text ? P.fg : config.colors.primary} ink={P.hl === P.text ? P.bg : config.colors['primary-foreground']} />
            <div style={{ display: 'flex', flexDirection: 'column', flex: 1 }}>
              <span style={{ ...fit(restaurant, { width: 460, lines: 1, max: 40, min: 24, className: 'font-bold' }), color: P.fg }}>{restaurant}</span>
              <span style={{ fontSize: 30, color: P.muted }}>{steps[stepIdx]}</span>
            </div>
            <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'flex-end' }}>
              <span style={{ fontSize: 62, fontWeight: 700, color: P.fg, letterSpacing: -2 }}>{arrived ? 'Now' : `${minutes} min`}</span>
            </div>
          </div>
          <div style={{ display: 'flex', position: 'relative', height: 56, marginTop: 26 }}>
            <div style={{ display: 'flex', position: 'absolute', left: 0, top: 22, width: '100%', height: 10, borderRadius: 5, backgroundColor: alpha(P.fg, 0.14) }} />
            <div style={{ display: 'flex', position: 'absolute', left: 0, top: 22, width: `${progLoop * 100}%`, height: 10, borderRadius: 5, backgroundColor: P.hl === P.text ? P.fg : config.colors.primary }} />
            {[0, 1 / 3, 2 / 3, 1].map((f, i) => (
              <div key={i} style={{ display: 'flex', position: 'absolute', left: `${f * 100}%`, top: 15, width: 24, height: 24, marginLeft: -12, borderRadius: 12, backgroundColor: progLoop >= f - 0.01 ? (P.hl === P.text ? P.fg : config.colors.primary) : mix(mix(P.bg, P.fg, 0.05), P.fg, 0.25) }} />
            ))}
          </div>
          <div style={{ display: 'flex', justifyContent: 'space-between', marginTop: 4 }}>
            {steps.slice(0, 4).map((s, i) => (
              <span key={i} style={{ fontSize: 25, color: i === stepIdx ? P.fg : P.muted, fontWeight: i === stepIdx ? 700 : 400 }}>{s}</span>
            ))}
          </div>
        </div>

        {/* notifications */}
        {[
          [2300, 'Your order is on its way', `${courier} picked it up from ${restaurant}.`],
          [7200, 'Your order has arrived', `${courier} is at the door. Enjoy your meal!`],
        ].map(([t0, a, b], i) => {
          const inP = seg(ms, t0, 600, (t) => 1 - Math.exp(-6 * clamp(t)) * Math.cos(8 * clamp(t)));
          const outP = seg(ms, 9000, 700, inOut);
          const later = i === 0 ? seg(ms, 7200, 500, inOut) : 0;
          return (
            <div key={i} style={{ display: 'flex', alignItems: 'center', gap: 24, position: 'absolute', left: 120, top: 1000 + later * 190 - (1 - inP) * 60, width: D.sw - 240, height: 160, padding: '0 36px', borderRadius: 44, backgroundColor: mix(mix(P.bg, P.fg, 0.05), P.fg, 0.08), opacity: clamp(inP * 1.5) * (1 - outP), boxShadow: '0 14px 34px rgba(0,0,0,0.18)' }}>
              <Bag size={78} bg={P.hl === P.text ? P.fg : config.colors.primary} ink={P.hl === P.text ? P.bg : config.colors['primary-foreground']} />
              <div style={{ display: 'flex', flexDirection: 'column', flex: 1 }}>
                <div style={{ display: 'flex', justifyContent: 'space-between' }}>
                  <span style={{ fontSize: 30, fontWeight: 700, color: P.fg }}>{a}</span>
                  <span style={{ fontSize: 24, color: P.muted }}>{i === 0 && ms > 7200 ? '5m ago' : 'now'}</span>
                </div>
                <span style={{ ...fit(b, { width: 700, lines: 1, max: 28, min: 18 }), color: P.fg, opacity: 0.8 }}>{b}</span>
              </div>
            </div>
          );
        })}

        {/* island */}
        <div style={{ display: 'flex', position: 'absolute', left: CX - w / 2, top: islandTop, width: w, height: h, borderRadius: r, backgroundColor: islandBg, overflow: 'hidden', boxShadow: open > 0.05 ? '0 20px 50px rgba(0,0,0,0.35)' : 'none' }}>
          {/* compact */}
          <div style={{ display: 'flex', position: 'absolute', left: 0, top: 0, width: w, height: chh, alignItems: 'center', justifyContent: 'space-between', padding: '0 18px', opacity: compactOp }}>
            <Bag size={46} bg={islandHl} ink={islandHlFg} />
            <span style={{ fontSize: 32, fontWeight: 700, color: islandHl }}>{arrived ? 'Now' : `${minutes} min`}</span>
          </div>
          {/* expanded */}
          <div style={{ display: 'flex', flexDirection: 'column', position: 'absolute', left: 0, top: 0, width: ew, height: eh, padding: '40px 46px', opacity: expOp }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: 22 }}>
              <Bag size={80} bg={islandHl} ink={islandHlFg} />
              <div style={{ display: 'flex', flexDirection: 'column', flex: 1 }}>
                <span style={{ fontSize: 26, color: inkSub }}>{phase2 ? 'Arriving now' : `${courier} picked up your order`}</span>
                <span style={{ ...fit(phase2 ? `${courier} is outside` : restaurant, { width: 520, lines: 1, max: 40, min: 24, className: 'font-bold' }), color: ink }}>{phase2 ? `${courier} is outside` : restaurant}</span>
              </div>
              <span style={{ fontSize: 60, fontWeight: 700, color: islandHl, letterSpacing: -2 }}>{arrived ? 'Now' : `${minutes}m`}</span>
            </div>
            <div style={{ display: 'flex', position: 'relative', height: 70, marginTop: 40 }}>
              <div style={{ display: 'flex', position: 'absolute', left: 0, top: 46, width: ew - 92, height: 10, borderRadius: 5, backgroundColor: alpha(ink, 0.18) }} />
              <div style={{ display: 'flex', position: 'absolute', left: 0, top: 46, width: (ew - 92) * progLoop, height: 10, borderRadius: 5, backgroundColor: islandHl }} />
              <div style={{ display: 'flex', position: 'absolute', left: (ew - 92) * progLoop - 26, top: 0 }}>
                <Scooter color={ink} size={50} />
              </div>
            </div>
          </div>
        </div>
      </Phone>
    </div>
  );
}
