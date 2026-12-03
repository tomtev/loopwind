export const meta = {
  name: 'language-app-streak',
  description: 'A 9:16 streak celebration for a language learning app, shown as the full-screen app. A finished lesson tallies accuracy and XP, then a flame grows in the middle while the streak number rolls up by one, today’s dot in the week row fills in and confetti bursts out. A new badge card slides up and everything fades back to the start for a loop',
  type: 'video',
  size: { width: 1080, height: 1920 },
  video: { fps: 30, duration: 9 },
  props: {
    appName: 'string?',
    course: 'string?',
    lesson: 'string?',
    streak: 'number?',
    streakLabel: 'string?',
    badgeTitle: 'string?',
    badgeText: 'string?',
    cta: 'string?',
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

const FLAME = 'M50 4 C58 26 82 40 82 72 C82 98 66 116 50 116 C34 116 18 98 18 72 C18 54 30 44 36 30 C40 44 44 50 50 52 C56 40 54 20 50 4 Z';
const INNER = 'M50 64 C56 74 66 82 66 94 C66 106 58 112 50 112 C42 112 34 106 34 94 C34 86 40 80 44 74 C46 80 48 82 50 82 C52 76 52 70 50 64 Z';

// deterministic pseudo random
const rnd = (i) => {
  const x = Math.sin(i * 127.1 + 311.7) * 43758.5453;
  return x - Math.floor(x);
};

export default function LanguageAppStreak({
  fit,
  frame,
  config,
  appName = 'Parlo',
  course = 'Spanish · Unit 4',
  lesson = 'Ordering food',
  streak = 30,
  streakLabel = 'day streak',
  badgeTitle = '30-day streak badge',
  badgeText = 'You’re in the top 5% of learners this month.',
  cta = 'Continue',
}) {
  const P = palette(config.colors);
  const c = config.colors;
  const ms = (frame / 30) * 1000;
  const pageHl = Math.abs(brightness(c.primary) - brightness(c.background)) > 0.25 ? c.primary : c.foreground;
  const pageHlFg = pageHl === c.primary ? c['primary-foreground'] : c.background;
  const out = seg(ms, 8450, 500, inOut);
  const vis = 1 - out;
  const springy = (t) => {
    t = clamp(t);
    return 1 - Math.exp(-5.5 * t) * Math.cos(8.5 * t);
  };
  const acc = Math.round(92 * seg(ms, 300, 900));
  const xp = seg(ms, 400, 900, inOut);
  const flame = springy((ms - 850) / 1000);
  const roll = seg(ms, 1650, 520, inOut);
  const flick = Math.sin(ms / 120) * 0.025 + Math.sin(ms / 77) * 0.015;
  const today = seg(ms, 2250, 300);
  const BURST = 1900;
  const badge = seg(ms, 3900, 800, (t) => 1 - Math.pow(1 - clamp(t), 4));
  const btn = seg(ms, 4800, 500);
  const pulse = 1 + 0.03 * Math.sin(clamp((ms - 6200) / 1800) * Math.PI * 4) * (ms > 6200 && ms < 8000 ? 1 : 0);

  const days = ['M', 'T', 'W', 'T', 'F', 'S', 'S'];
  const todayIdx = 3;
  const card = brightness(P.bg) > 0.5 ? c.card : mix(P.bg, P.fg, 0.06);

  const confetti = Array.from({ length: 72 }, (_, i) => {
    const t = (ms - BURST) / 1000;
    if (t < 0 || t > 2.4) return null;
    const ang = -Math.PI / 2 + (rnd(i) - 0.5) * Math.PI * 1.5;
    const sp = 900 + rnd(i + 9) * 900;
    const x = 540 + Math.cos(ang) * sp * t;
    const y = 820 + Math.sin(ang) * sp * t + 1300 * t * t;
    const col = [pageHl, P.fg, P.muted][i % 3];
    const w = 18 + rnd(i + 3) * 14;
    return <div key={i} style={{ display: 'flex', position: 'absolute', left: x, top: y, width: w, height: w * 0.45, borderRadius: 3, backgroundColor: col, opacity: 1 - clamp((t - 1.6) / 0.8), transform: `rotate(${rnd(i + 5) * 360 + t * 540 * (rnd(i + 7) > 0.5 ? 1 : -1)}deg)` }} />;
  });

  return (
    <div style={{ display: 'flex', width: '100%', height: '100%', position: 'relative', backgroundColor: P.bg, overflow: 'hidden' }}>
      <div style={{ display: 'flex', position: 'absolute', left: 0, top: 0, width: 1080, height: 1920, opacity: vis }}>
        {/* top bar */}
        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', position: 'absolute', left: 72, top: 110, width: 936, opacity: seg(ms, 0, 400) }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: 16 }}>
            <div style={{ display: 'flex', width: 58, height: 58, borderRadius: 16, backgroundColor: pageHl, alignItems: 'center', justifyContent: 'center' }}>
              <svg width="34" height="34" viewBox="0 0 24 24">
                <path d="M4 6 C4 4.9 4.9 4 6 4 H18 C19.1 4 20 4.9 20 6 V14 C20 15.1 19.1 16 18 16 H10 L6 20 V16 H6 C4.9 16 4 15.1 4 14 Z" fill={pageHlFg} />
              </svg>
            </div>
            <span style={{ fontSize: 36, fontWeight: 700, color: P.fg }}>{appName}</span>
          </div>
          <span style={{ fontSize: 28, color: P.muted }}>{course}</span>
        </div>

        {/* lesson result */}
        <div style={{ display: 'flex', flexDirection: 'column', position: 'absolute', left: 72, top: 230, width: 936, padding: '36px 42px', borderRadius: 40, backgroundColor: card, opacity: seg(ms, 100, 500), transform: `translateY(${(1 - seg(ms, 100, 700)) * 40}px)` }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'baseline' }}>
            <div style={{ display: 'flex', flexDirection: 'column', width: 560 }}>
              <span style={{ fontSize: 26, color: P.muted }}>Lesson complete</span>
              <span style={{ ...fit(lesson, { width: 560, lines: 1, max: 52, min: 30, className: 'font-bold tracking-tight' }), color: P.fg, marginTop: 4 }}>{lesson}</span>
            </div>
            <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'flex-end' }}>
              <span style={{ fontSize: 26, color: P.muted }}>Accuracy</span>
              <span style={{ fontSize: 52, fontWeight: 700, color: P.fg }}>{`${acc}%`}</span>
            </div>
          </div>
          <div style={{ display: 'flex', alignItems: 'center', gap: 20, marginTop: 26 }}>
            <div style={{ display: 'flex', flex: 1, height: 18, borderRadius: 9, backgroundColor: mix(card, P.fg, 0.12) }}>
              <div style={{ display: 'flex', width: `${(0.45 + 0.35 * xp) * 100}%`, height: 18, borderRadius: 9, backgroundColor: pageHl }} />
            </div>
            <span style={{ fontSize: 30, fontWeight: 700, color: pageHl }}>{`+${Math.round(35 * xp)} XP`}</span>
          </div>
        </div>

        {/* flame + number */}
        <div style={{ display: 'flex', position: 'absolute', left: 540 - 230, top: 560, width: 460, height: 460, borderRadius: 230, backgroundColor: mix(P.bg, P.fg, 0.05), transform: `scale(${0.5 + 0.5 * flame})`, opacity: clamp(flame * 2) }} />
        <div style={{ display: 'flex', position: 'absolute', left: 540 - 125, top: 600, width: 250, height: 300, justifyContent: 'center', transform: `scale(${Math.max(0.01, flame) * (1 + flick)})` }}>
          <svg width="250" height="300" viewBox="0 0 100 120">
            <path d={FLAME} fill={pageHl} />
            <path d={INNER} fill={pageHlFg} opacity="0.85" />
          </svg>
        </div>
        <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', position: 'absolute', left: 0, top: 1010, width: 1080, opacity: seg(ms, 1100, 400) }}>
          <div style={{ display: 'flex', position: 'relative', width: 400, height: 200, overflow: 'hidden', justifyContent: 'center' }}>
            <span style={{ position: 'absolute', top: -roll * 200, width: 400, textAlign: 'center', fontSize: 190, fontWeight: 700, color: P.fg, letterSpacing: -8, lineHeight: 1.05, opacity: 1 - roll }}>{String(streak - 1)}</span>
            <span style={{ position: 'absolute', top: (1 - roll) * 200, width: 400, textAlign: 'center', fontSize: 190, fontWeight: 700, color: P.fg, letterSpacing: -8, lineHeight: 1.05, opacity: roll }}>{String(streak)}</span>
          </div>
          <span style={{ ...fit(streakLabel, { width: 700, lines: 1, max: 44, min: 26, className: 'font-semibold text-center' }), color: P.muted, marginTop: 4 }}>{streakLabel}</span>
        </div>

        {/* week */}
        <div style={{ display: 'flex', position: 'absolute', left: 540 - (7 * 96 + 6 * 18) / 2, top: 1310, gap: 18, opacity: seg(ms, 1400, 400) }}>
          {days.map((d, i) => {
            const on = i < todayIdx ? 1 : i === todayIdx ? today : 0;
            return (
              <div key={i} style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 10 }}>
                <div style={{ display: 'flex', width: 96, height: 96, borderRadius: 28, backgroundColor: mix(mix(P.bg, P.fg, 0.1), pageHl, on), alignItems: 'center', justifyContent: 'center', transform: `scale(${i === todayIdx ? 1 + 0.15 * Math.sin(today * Math.PI) : 1})` }}>
                  {on > 0.3 && (
                    <svg width="44" height="44" viewBox="0 0 24 24" style={{ opacity: on }}>
                      <path d="M5 12.5 L10 17 L19 7" stroke={pageHlFg} strokeWidth="3" fill="none" strokeLinecap="round" strokeLinejoin="round" />
                    </svg>
                  )}
                </div>
                <span style={{ fontSize: 24, color: i === todayIdx ? P.fg : P.muted, fontWeight: i === todayIdx ? 700 : 400 }}>{d}</span>
              </div>
            );
          })}
        </div>

        {/* badge card */}
        <div style={{ display: 'flex', alignItems: 'center', gap: 30, position: 'absolute', left: 72, top: 1500 + (1 - badge) * 160, width: 936, padding: '30px 36px', borderRadius: 36, backgroundColor: card, opacity: badge, boxShadow: '0 20px 50px rgba(0,0,0,0.25)' }}>
          <div style={{ display: 'flex', width: 120, height: 120, borderRadius: 32, backgroundColor: pageHl, alignItems: 'center', justifyContent: 'center', transform: `rotate(${(1 - badge) * -20}deg)` }}>
            <svg width="62" height="74" viewBox="0 0 100 120">
              <path d={FLAME} fill={pageHlFg} />
            </svg>
          </div>
          <div style={{ display: 'flex', flexDirection: 'column', width: 690 }}>
            <span style={{ fontSize: 24, color: P.muted }}>New badge unlocked</span>
            <span style={{ ...fit(badgeTitle, { width: 690, lines: 1, max: 42, min: 26, className: 'font-bold tracking-tight' }), color: P.fg, marginTop: 2 }}>{badgeTitle}</span>
            <span style={{ ...fit(badgeText, { width: 690, lines: 2, max: 26, min: 18, lineHeight: 1.3 }), color: P.muted, marginTop: 4 }}>{badgeText}</span>
          </div>
        </div>

        {/* button */}
        <div style={{ display: 'flex', position: 'absolute', left: 72, top: 1730, width: 936, height: 116, borderRadius: 32, backgroundColor: pageHl, alignItems: 'center', justifyContent: 'center', opacity: btn, transform: `scale(${pulse})` }}>
          <span style={{ ...fit(cta, { width: 800, lines: 1, max: 40, min: 24, className: 'font-bold' }), color: pageHlFg }}>{cta}</span>
        </div>

        {confetti}
      </div>
    </div>
  );
}
