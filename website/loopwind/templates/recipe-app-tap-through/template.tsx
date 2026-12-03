export const meta = {
  name: 'recipe-app-tap-through',
  description: 'A landscape App Store preview for a recipe app on a phone held sideways. A finger taps through the app with touch ripples: it picks a recipe from the list and the detail slides in, taps plus twice so the servings and every ingredient amount scale up, then starts cooking mode with a timer ring and moves to the next step. The caption on the left follows each tap, and it settles back to the first recipe for a seamless loop',
  type: 'video',
  size: { width: 1920, height: 886 },
  video: { fps: 30, duration: 10 },
  props: {
    appName: 'string?',
    captions: 'string[]?',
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

const LW = 1260;
const LH = 620;
const LX = 580;
const LY = (886 - LH) / 2;
const LB = 18;
const SW = LW - LB * 2;
const SH = LH - LB * 2;
const SIDE = 380;

const RECIPES = [
  { name: 'Lemon orzo with peas', meta: '25 min · Vegetarian', art: 0, base: 2, ing: [['orzo', 200, 'g'], ['frozen peas', 150, 'g'], ['lemon', 1, ''], ['parmesan', 40, 'g'], ['butter', 20, 'g']] },
  { name: 'Miso salmon bowl', meta: '30 min · High protein', art: 1, base: 2, ing: [['salmon fillets', 2, ''], ['white miso', 2, 'tbsp'], ['sushi rice', 160, 'g'], ['cucumber', 1, ''], ['sesame seeds', 1, 'tsp']] },
  { name: 'Charred corn tacos', meta: '20 min · Vegan', art: 2, base: 2, ing: [] },
  { name: 'Tomato & bean soup', meta: '35 min · Batch cook', art: 3, base: 2, ing: [] },
];
const STEPS = [
  'Rinse the rice and cook it with 300 ml water for 12 minutes.',
  'Brush the salmon with miso and sear it skin side down for 3 minutes.',
  'Slice the cucumber thinly and toss it with a pinch of salt.',
];

function Dish({ P, k, size }) {
  const sets = [
    [[0.5, 0.5, 0.3, P.hl], [0.38, 0.42, 0.1, P.text], [0.62, 0.6, 0.09, P.muted]],
    [[0.45, 0.55, 0.26, P.text], [0.62, 0.4, 0.16, P.hl], [0.36, 0.36, 0.08, P.muted]],
    [[0.5, 0.5, 0.28, P.muted], [0.42, 0.45, 0.12, P.hl], [0.6, 0.58, 0.12, P.text]],
    [[0.5, 0.5, 0.32, P.hl], [0.5, 0.5, 0.18, P.text]],
  ][k % 4];
  return (
    <div style={{ display: 'flex', width: size, height: size, borderRadius: size * 0.22, backgroundColor: P.tile, alignItems: 'center', justifyContent: 'center', flexShrink: 0, overflow: 'hidden' }}>
      <svg width={size} height={size} viewBox="0 0 100 100">
        <circle cx="50" cy="50" r="40" fill={P.card} />
        <circle cx="50" cy="50" r="34" fill={P.line} />
        {sets.map(([x, y, r, c], i) => (
          <circle key={i} cx={x * 100} cy={y * 100} r={r * 100} fill={c} />
        ))}
      </svg>
    </div>
  );
}

const fmt = (v) => (v >= 10 ? String(Math.round(v)) : String(Math.round(v * 10) / 10));

export default function RecipeAppTapThrough({
  fit,
  pointer,
  frame,
  config,
  appName = 'Pantry',
  captions = ['Find tonight’s dinner in one tap', 'Scale any recipe to your table', 'Cook step by step, hands free'],
}) {
  const P = palette(config.colors);
  const ms = (frame / 30) * 1000;
  const T_PICK = 1100;
  const T_P1 = 2700;
  const T_P2 = 3500;
  const T_COOK = 4900;
  const T_NEXT = 7300;
  const reset = seg(ms, 9300, 600, inOut);
  const backIn = seg(ms, 9300, 450);
  const pick = seg(ms, T_PICK + 80, 420, inOut) * (1 - reset);
  const sel = pick; // selection moves from row 0 to row 1
  const servings = 2 + (ms > T_P1 + 60 ? 1 : 0) + (ms > T_P2 + 60 ? 1 : 0);
  const scaleNow = 1 + 0.5 * seg(ms, T_P1 + 60, 350) + 0.5 * seg(ms, T_P2 + 60, 350);
  const cook = seg(ms, T_COOK + 80, 500, inOut) * (1 - seg(ms, 8900, 380, inOut));
  const step = ms > T_NEXT + 100 ? 2 : 1;
  const stepX = seg(ms, T_NEXT + 100, 450, inOut);
  const capIdx = ms >= 9300 ? 0 : ms < T_P1 - 300 ? 0 : ms < T_COOK - 200 ? 1 : 2;
  const capT = ms >= 9300 ? ms - 9300 : ms - [0, T_P1 - 300, T_COOK - 200][capIdx];
  const capOp = ms >= 9300 ? seg(capT, 0, 450) : (capIdx === 0 ? 1 : seg(capT, 0, 400)) * (1 - seg(ms, 9000, 300));
  const timerLeft = 180 - Math.max(0, (ms - T_COOK - 600) / 1000) * 1;
  const timerSecs = Math.max(0, Math.round(timerLeft));

  const detailW = SW - SIDE;
  const r = RECIPES[pick > 0.5 ? 1 : 0];
  const detailOp = ms >= 9300 ? backIn : pick > 0.5 ? seg(ms, T_PICK + 280, 300) : 1 - seg(ms, T_PICK + 80, 200);
  const ringR = 70;
  const ringC = 2 * Math.PI * ringR;

  // pointer path, in screen pixels
  const rowY = (i) => 112 + i * 112 + 46;
  const plusX = SW - 66;
  const plusY = 66;
  const cookX = SW - 152;
  const cookY = SH - 66;

  return (
    <div style={{ display: 'flex', width: '100%', height: '100%', position: 'relative', backgroundColor: P.bg, overflow: 'hidden' }}>
      {/* caption */}
      <div style={{ display: 'flex', alignItems: 'center', gap: 16, position: 'absolute', left: 110, top: 170 }}>
        <div style={{ display: 'flex', width: 54, height: 54, borderRadius: 15, backgroundColor: P.hl, alignItems: 'center', justifyContent: 'center' }}>
          <svg width="32" height="32" viewBox="0 0 24 24">
            <path d="M4 13 H20 C20 17.5 16.5 20 12 20 C7.5 20 4 17.5 4 13 Z M8 9 C8 7 10 7 10 5 M12 9 C12 7 14 7 14 5" stroke={P.hlFg} strokeWidth="2" fill="none" strokeLinecap="round" strokeLinejoin="round" />
          </svg>
        </div>
        <span style={{ fontSize: 34, fontWeight: 700, color: P.fg }}>{appName}</span>
      </div>
      <div style={{ display: 'flex', position: 'absolute', left: 110, top: 270, width: 420, height: 300, alignItems: 'flex-start', opacity: capOp, transform: `translateY(${(1 - seg(capT, 0, 500)) * 20}px)` }}>
        <span style={{ ...fit(captions[capIdx] || '', { lines: 4, max: 66, min: 34, className: 'font-bold tracking-tight text-balance', lineHeight: 1.06 }), color: P.fg }}>{captions[capIdx]}</span>
      </div>
      <div style={{ display: 'flex', position: 'absolute', left: 110, top: 640, gap: 10 }}>
        {[0, 1, 2].map((i) => (
          <div key={i} style={{ display: 'flex', width: i === capIdx ? 40 : 12, height: 12, borderRadius: 6, backgroundColor: i === capIdx ? P.hl : mix(P.bg, P.fg, 0.18) }} />
        ))}
      </div>

      {/* landscape phone */}
      <div style={{ display: 'flex', position: 'absolute', left: LX, top: LY, width: LW, height: LH, borderRadius: 100, backgroundColor: P.bezel, backgroundImage: `linear-gradient(160deg, ${mix(P.bezel, '#ffffff', 0.18)} 0%, ${P.bezel} 14%, ${P.bezel} 100%)`, boxShadow: '0 40px 90px rgba(0,0,0,0.3)' }}>
        <div style={{ display: 'flex', position: 'absolute', left: LB, top: LB, width: SW, height: SH, borderRadius: 84, backgroundColor: P.card, overflow: 'hidden' }}>
          {/* sidebar */}
          <div style={{ display: 'flex', flexDirection: 'column', position: 'absolute', left: 0, top: 0, width: SIDE, height: SH, backgroundColor: P.tile, padding: '40px 26px 0 70px' }}>
            <span style={{ fontSize: 30, fontWeight: 700, color: P.text, letterSpacing: -0.6 }}>This week</span>
            <div style={{ display: 'flex', position: 'absolute', left: 58, top: 112 + sel * 112, width: SIDE - 74, height: 98, borderRadius: 22, backgroundColor: P.line }} />
            {RECIPES.map((rc, i) => (
              <div key={i} style={{ display: 'flex', alignItems: 'center', gap: 16, position: 'absolute', left: 70, top: 112 + i * 112 + 9, width: SIDE - 100 }}>
                <Dish P={P} k={rc.art} size={80} />
                <div style={{ display: 'flex', flexDirection: 'column', flex: 1 }}>
                  <span style={{ fontSize: 20, fontWeight: 700, color: P.text }}>{rc.name}</span>
                  <span style={{ fontSize: 16, color: P.muted, marginTop: 2 }}>{rc.meta}</span>
                </div>
              </div>
            ))}
          </div>
          {/* island (landscape: on the left) */}
          <div style={{ display: 'flex', position: 'absolute', left: 16, top: SH / 2 - 60, width: 36, height: 120, borderRadius: 18, backgroundColor: mix(P.bezel, '#000000', 0.6) }} />

          {/* detail */}
          <div style={{ display: 'flex', position: 'absolute', left: SIDE, top: 0, width: detailW, height: SH, overflow: 'hidden' }}>
            <div style={{ display: 'flex', position: 'absolute', left: ms >= 9300 ? 0 : -cook * detailW * 0.3, top: 0, width: detailW, height: SH, opacity: ms >= 9300 ? backIn : ms > 8000 ? 0 : (1 - cook) * detailOp, padding: '40px 40px 0 44px', gap: 34 }}>
              <div style={{ display: 'flex', flexDirection: 'column', width: 300 }}>
                <Dish P={P} k={r.art} size={300} />
                <span style={{ fontSize: 30, fontWeight: 700, color: P.text, letterSpacing: -0.6, marginTop: 20, lineHeight: 1.1 }}>{r.name}</span>
                <span style={{ fontSize: 18, color: P.muted, marginTop: 6 }}>{r.meta}</span>
              </div>
              <div style={{ display: 'flex', flexDirection: 'column', flex: 1 }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                  <span style={{ fontSize: 24, fontWeight: 700, color: P.text }}>Ingredients</span>
                  <div style={{ display: 'flex', alignItems: 'center', gap: 14 }}>
                    <div style={{ display: 'flex', width: 52, height: 52, borderRadius: 16, backgroundColor: P.tile, alignItems: 'center', justifyContent: 'center' }}>
                      <span style={{ fontSize: 30, fontWeight: 600, color: P.text, marginTop: -4 }}>–</span>
                    </div>
                    <span style={{ fontSize: 20, fontWeight: 700, color: P.text, width: 124, textAlign: 'center', whiteSpace: 'nowrap' }}>{`${pick > 0.5 ? servings : 2} servings`}</span>
                    <div style={{ display: 'flex', width: 52, height: 52, borderRadius: 16, backgroundColor: P.hl, alignItems: 'center', justifyContent: 'center' }}>
                      <span style={{ fontSize: 30, fontWeight: 600, color: P.hlFg, marginTop: -4 }}>+</span>
                    </div>
                  </div>
                </div>
                <div style={{ display: 'flex', flexDirection: 'column', marginTop: 14 }}>
                  {r.ing.map(([n, q, u], i) => (
                    <div key={n} style={{ display: 'flex', justifyContent: 'space-between', padding: '15px 0', borderBottom: `1.5px solid ${P.hair}` }}>
                      <span style={{ fontSize: 20, color: P.text }}>{n}</span>
                      <span style={{ fontSize: 20, fontWeight: 700, color: pick > 0.5 && scaleNow > 1.01 && scaleNow < 1.99 && Math.abs(scaleNow - Math.round(scaleNow * 2) / 2) > 0.01 ? P.hl : P.text }}>{`${fmt(q * (pick > 0.5 ? scaleNow : 1))}${u ? ' ' + u : ''}`}</span>
                    </div>
                  ))}
                </div>
                <div style={{ display: 'flex', alignSelf: 'flex-end', marginTop: 'auto', marginBottom: 34, height: 64, padding: '0 34px', borderRadius: 20, backgroundColor: P.hl, alignItems: 'center' }}>
                  <span style={{ fontSize: 22, fontWeight: 700, color: P.hlFg }}>Start cooking</span>
                </div>
              </div>
            </div>

            {/* cooking mode */}
            {cook > 0 && (
              <div style={{ display: 'flex', position: 'absolute', left: (1 - cook) * detailW * 0.4, top: 0, width: detailW, height: SH, opacity: cook, padding: '46px 50px 0 50px', flexDirection: 'column' }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                  <span style={{ fontSize: 20, fontWeight: 700, color: P.hl }}>{`Step ${step + 1} of 5`}</span>
                  <div style={{ display: 'flex', gap: 8 }}>
                    {[0, 1, 2, 3, 4].map((k) => (
                      <div key={k} style={{ display: 'flex', width: k === step ? 36 : 12, height: 12, borderRadius: 6, backgroundColor: k <= step ? P.hl : P.line }} />
                    ))}
                  </div>
                </div>
                <div style={{ display: 'flex', position: 'relative', height: 200, marginTop: 18 }}>
                  {[1, 2].map((s) => (
                    <div key={s} style={{ display: 'flex', position: 'absolute', left: (s - 1 - stepX) * 700, top: 0, width: detailW - 100, opacity: s === 1 ? 1 - stepX : stepX }}>
                      <span style={{ fontSize: 40, fontWeight: 700, color: P.text, letterSpacing: -1, lineHeight: 1.2 }}>{STEPS[s]}</span>
                    </div>
                  ))}
                </div>
                <div style={{ display: 'flex', alignItems: 'center', gap: 34, marginTop: 30 }}>
                  <div style={{ display: 'flex', position: 'relative', width: 160, height: 160, alignItems: 'center', justifyContent: 'center' }}>
                    <svg width="160" height="160" viewBox="0 0 160 160" style={{ position: 'absolute', left: 0, top: 0 }}>
                      <circle cx="80" cy="80" r={ringR} stroke={P.line} strokeWidth="12" fill="none" />
                      <circle cx="80" cy="80" r={ringR} stroke={P.hl} strokeWidth="12" fill="none" strokeLinecap="round" strokeDasharray={`${ringC * (timerLeft / 180)} ${ringC}`} transform="rotate(-90 80 80)" />
                    </svg>
                    <span style={{ fontSize: 34, fontWeight: 700, color: P.text }}>{`${Math.floor(timerSecs / 60)}:${String(timerSecs % 60).padStart(2, '0')}`}</span>
                  </div>
                  <div style={{ display: 'flex', flexDirection: 'column' }}>
                    <span style={{ fontSize: 22, color: P.muted }}>Timer running</span>
                    <span style={{ fontSize: 26, fontWeight: 700, color: P.text }}>Sear salmon</span>
                  </div>
                  <div style={{ display: 'flex', marginLeft: 'auto', height: 64, padding: '0 34px', borderRadius: 20, backgroundColor: P.tile, alignItems: 'center' }}>
                    <span style={{ fontSize: 22, fontWeight: 700, color: P.text }}>Next step</span>
                  </div>
                </div>
              </div>
            )}
          </div>

          {pointer(
            [
              { x: SW - 200, y: SH + 60 },
              { x: SIDE / 2 + 40, y: rowY(1), at: T_PICK, click: true },
              { x: plusX, y: plusY, at: T_P1, click: true },
              { x: plusX, y: plusY, at: T_P2, click: true },
              { x: cookX, y: cookY, at: T_COOK, click: true },
              { x: SW - 145, y: 398, at: T_NEXT, click: true },
              { x: SW - 200, y: SH + 60, at: 8600 },
            ],
            { type: 'touch', size: 60, color: P.text, outline: P.text, fade: false }
          )}
        </div>
      </div>
    </div>
  );
}
