export const meta = {
  name: 'meditation-app-paywall',
  description: 'A portrait subscription promo for a meditation app, built around its paywall. A breathing circle swells and settles at the top while the Plus benefits tick in, a finger switches the plan from monthly to yearly, the free trial timeline fills from today to the billing day, then the trial button is tapped and a welcome sheet slides up before it all resets for a loop',
  type: 'video',
  size: { width: 886, height: 1920 },
  video: { fps: 30, duration: 9 },
  props: {
    appName: 'string?',
    headline: 'string?',
    planName: 'string?',
    benefits: 'string[]?',
    yearlyPrice: 'string?',
    yearlyNote: 'string?',
    monthlyPrice: 'string?',
    cta: 'string?',
    bestValue: 'string?',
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
const PX = 93;
const PY = 470;
const D = phoneDims(PW, PHH);

function Tick({ P, t }) {
  return (
    <div style={{ display: 'flex', width: 40, height: 40, borderRadius: 20, backgroundColor: mix(P.line, P.hl, t), alignItems: 'center', justifyContent: 'center', flexShrink: 0 }}>
      <svg width="24" height="24" viewBox="0 0 24 24" style={{ opacity: t }}>
        <path d="M5 12.5 L10 17 L19 7" stroke={P.hlFg} strokeWidth="3" fill="none" strokeLinecap="round" strokeLinejoin="round" />
      </svg>
    </div>
  );
}

export default function MeditationAppPaywall({
  fit,
  frame,
  config,
  appName = 'Stillwater',
  headline = 'Try Plus free for 7 days',
  planName = 'Stillwater Plus',
  benefits = ['400+ guided sessions', 'Sleep stories every night', 'Offline listening', 'Cancel anytime'],
  yearlyPrice = '€39.99 / year',
  yearlyNote = '€3.33 a month',
  monthlyPrice = '€6.99 / month',
  cta = 'Start free trial',
  bestValue = 'Save 52%',
}) {
  const P = palette(config.colors);
  const ms = (frame / 30) * 1000;
  const reset = seg(ms, 8350, 600, inOut);
  const breath = (1 - Math.cos((2 * Math.PI * ms) / 4500)) / 2; // 0..1, two full breaths
  const ben = (i) => seg(ms, 500 + i * 260, 320) * (1 - reset);
  const TAP_PLAN = 2400;
  const yearly = seg(ms, TAP_PLAN + 80, 350, inOut) * (1 - reset);
  const trial = seg(ms, 3300, 1700, inOut) * (1 - reset);
  const TAP_CTA = 5800;
  const press = seg(ms, TAP_CTA, 110) * (1 - seg(ms, TAP_CTA + 140, 240));
  const sheet = seg(ms, TAP_CTA + 350, 600, (t) => 1 - Math.pow(1 - clamp(t), 4)) * (1 - seg(ms, 8100, 450, inOut));
  const ok = seg(ms, TAP_CTA + 800, 500);
  const ripple = (t0) => clamp((ms - t0) / 450);
  const rp = ripple(TAP_PLAN);
  const rc = ripple(TAP_CTA);

  // finger path: rest → yearly card → button → away
  const yCardY = 663;
  const ctaY = D.sh - 150;
  const fpos = (() => {
    const a = { x: D.sw * 0.7, y: D.sh + 80 };
    const b = { x: D.sw * 0.62, y: yCardY + 50 };
    const c = { x: D.sw * 0.55, y: ctaY + 50 };
    const m1 = seg(ms, TAP_PLAN - 650, 650, inOut);
    const m2 = seg(ms, TAP_CTA - 900, 900, inOut);
    const m3 = seg(ms, TAP_CTA + 300, 600, inOut);
    let x = a.x + (b.x - a.x) * m1;
    let y = a.y + (b.y - a.y) * m1;
    x += (c.x - b.x) * m2;
    y += (c.y - b.y) * m2;
    x += (a.x - c.x) * m3;
    y += (a.y - c.y) * m3;
    return { x, y };
  })();

  const plan = (on, title, price, note, badge) => (
    <div style={{ display: 'flex', alignItems: 'center', gap: 20, height: 116, padding: '0 28px', borderRadius: 28, backgroundColor: mix(P.tile, P.line, on) }}>
      <div style={{ display: 'flex', width: 34, height: 34, borderRadius: 17, backgroundColor: mix(P.line, P.hl, on), alignItems: 'center', justifyContent: 'center' }}>
        <div style={{ display: 'flex', width: 14, height: 14, borderRadius: 7, backgroundColor: P.card, opacity: on }} />
      </div>
      <div style={{ display: 'flex', flexDirection: 'column', flex: 1 }}>
        <span style={{ fontSize: 28, fontWeight: 700, color: P.text }}>{title}</span>
        <span style={{ fontSize: 22, color: P.muted }}>{note}</span>
      </div>
      <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'flex-end', gap: 6 }}>
        {badge && (
          <div style={{ display: 'flex', padding: '4px 12px', borderRadius: 8, backgroundColor: P.hl }}>
            <span style={{ fontSize: 18, fontWeight: 700, color: P.hlFg }}>{badge}</span>
          </div>
        )}
        <span style={{ fontSize: 24, fontWeight: 700, color: P.text }}>{price}</span>
      </div>
    </div>
  );

  return (
    <div style={{ display: 'flex', width: '100%', height: '100%', position: 'relative', backgroundColor: P.bg, overflow: 'hidden' }}>
      <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', position: 'absolute', left: 63, top: 110, width: 760 }}>
        <span style={{ fontSize: 32, fontWeight: 700, color: P.muted }}>{appName}</span>
        <div style={{ display: 'flex', width: 760, height: 220, alignItems: 'center', justifyContent: 'center' }}>
          <span style={{ ...fit(headline, { lines: 2, max: 96, min: 44, className: 'font-bold tracking-tight text-center text-balance', lineHeight: 1.04 }), color: P.fg, textAlign: 'center' }}>{headline}</span>
        </div>
      </div>

      <Phone P={P} w={PW} h={PHH} x={PX} y={PY}>
        <div style={{ display: 'flex', flexDirection: 'column', position: 'absolute', left: 0, top: 0, width: D.sw, height: D.sh, padding: `${D.sb + 10}px 44px 0` }}>
          {/* breathing circle */}
          <div style={{ display: 'flex', alignItems: 'center', gap: 34, alignSelf: 'center' }}>
            <div style={{ display: 'flex', position: 'relative', width: 200, height: 200 }}>
              {[1, 0.72, 0.46].map((k, i) => {
                const s = k * (0.7 + 0.3 * breath);
                return <div key={i} style={{ display: 'flex', position: 'absolute', left: 100 - 100 * s, top: 100 - 100 * s, width: 200 * s, height: 200 * s, borderRadius: 100 * s, backgroundColor: i === 2 ? P.hl : mix(P.card, P.text, 0.06 + i * 0.07) }} />;
              })}
            </div>
            <div style={{ display: 'flex', flexDirection: 'column', width: 220 }}>
              <span style={{ fontSize: 22, color: P.muted }}>Today’s session</span>
              <span style={{ fontSize: 34, fontWeight: 700, color: P.text }}>{breath > 0.5 ? 'Breathe out' : 'Breathe in'}</span>
            </div>
          </div>
          <div style={{ display: 'flex', justifyContent: 'center', marginTop: 20 }}>
            <span style={{ ...fit(planName, { width: D.sw - 88, lines: 1, max: 48, min: 28, className: 'font-bold tracking-tight' }), color: P.text }}>{planName}</span>
          </div>
          <div style={{ display: 'flex', flexDirection: 'column', gap: 18, marginTop: 26 }}>
            {benefits.slice(0, 4).map((b, i) => (
              <div key={i} style={{ display: 'flex', alignItems: 'center', gap: 18 }}>
                <Tick P={P} t={ben(i)} />
                <span style={{ ...fit(b, { width: D.sw - 150, lines: 1, max: 28, min: 18 }), color: P.text }}>{b}</span>
              </div>
            ))}
          </div>
          <div style={{ display: 'flex', flexDirection: 'column', gap: 16, marginTop: 34 }}>
            {plan(yearly, 'Yearly', yearlyPrice, yearlyNote, bestValue)}
            {plan(1 - yearly, 'Monthly', monthlyPrice, 'Billed monthly', null)}
          </div>
          {/* trial timeline */}
          <div style={{ display: 'flex', position: 'relative', height: 120, marginTop: 30 }}>
            <div style={{ display: 'flex', position: 'absolute', left: 10, top: 14, width: D.sw - 108, height: 6, borderRadius: 3, backgroundColor: P.line }} />
            <div style={{ display: 'flex', position: 'absolute', left: 10, top: 14, width: (D.sw - 108) * trial, height: 6, borderRadius: 3, backgroundColor: P.hl }} />
            {[
              [0, 'Today', 'Full access'],
              [0.62, 'Day 5', 'Reminder'],
              [1, 'Day 7', 'Trial ends'],
            ].map(([f, a, b]) => (
              <div key={a} style={{ display: 'flex', flexDirection: 'column', alignItems: f === 0 ? 'flex-start' : f === 1 ? 'flex-end' : 'center', position: 'absolute', left: f === 1 ? D.sw - 98 - 160 : 10 + f * (D.sw - 108) - (f === 0 ? 0 : 80), top: 0, width: 160 }}>
                <div style={{ display: 'flex', width: 34, height: 34, borderRadius: 17, backgroundColor: trial >= f - 0.01 ? P.hl : P.line }} />
                <span style={{ fontSize: 22, fontWeight: 700, color: P.text, marginTop: 10 }}>{a}</span>
                <span style={{ fontSize: 19, color: P.muted }}>{b}</span>
              </div>
            ))}
          </div>
          {/* CTA */}
          <div style={{ display: 'flex', position: 'absolute', left: 44, top: ctaY, width: D.sw - 88, height: 104, borderRadius: 30, backgroundColor: P.hl, alignItems: 'center', justifyContent: 'center', overflow: 'hidden', transform: `scale(${1 - 0.04 * press})` }}>
            <span style={{ ...fit(cta, { width: D.sw - 160, lines: 1, max: 32, min: 20, className: 'font-bold' }), color: P.hlFg }}>{cta}</span>
            <div style={{ display: 'flex', position: 'absolute', left: ((ms % 3000) / 3000) * (D.sw + 200) - 200, top: 0, width: 120, height: 104, backgroundImage: 'linear-gradient(90deg, rgba(255,255,255,0) 0%, rgba(255,255,255,0.18) 50%, rgba(255,255,255,0) 100%)' }} />
          </div>
        </div>

        {/* welcome sheet */}
        <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', position: 'absolute', left: 0, top: D.sh - 640 * sheet, width: D.sw, height: 640, borderRadius: '48px 48px 0 0', backgroundColor: mix(P.card, P.text, 0.06), padding: '60px 50px 0', boxShadow: '0 -20px 50px rgba(0,0,0,0.3)' }}>
          <div style={{ display: 'flex', width: 130, height: 130, borderRadius: 65, backgroundColor: P.hl, alignItems: 'center', justifyContent: 'center', transform: `scale(${0.5 + 0.5 * ok})` }}>
            <svg width="70" height="70" viewBox="0 0 24 24">
              <path d="M5 12.5 L10 17 L19 7" stroke={P.hlFg} strokeWidth="2.8" fill="none" strokeLinecap="round" strokeLinejoin="round" />
            </svg>
          </div>
          <span style={{ fontSize: 44, fontWeight: 700, color: P.text, marginTop: 30, opacity: ok }}>Welcome to Plus</span>
          <span style={{ fontSize: 26, color: P.muted, marginTop: 10, textAlign: 'center', opacity: ok }}>Your first session is ready when you are.</span>
        </div>

        {/* touch */}
        <div style={{ display: 'flex', position: 'absolute', left: fpos.x - 40, top: fpos.y - 40, width: 80, height: 80, borderRadius: 40, backgroundColor: alpha(P.text, 0.28) }} />
        <div style={{ display: 'flex', position: 'absolute', left: D.sw * 0.62 - 70 * rp, top: yCardY + 50 - 70 * rp, width: 140 * rp, height: 140 * rp, borderRadius: 70, backgroundColor: alpha(P.text, 0.25 * (1 - rp)) }} />
        <div style={{ display: 'flex', position: 'absolute', left: D.sw * 0.55 - 70 * rc, top: ctaY + 50 - 70 * rc, width: 140 * rc, height: 140 * rc, borderRadius: 70, backgroundColor: alpha(P.hlFg, 0.35 * (1 - rc)) }} />
      </Phone>
    </div>
  );
}
