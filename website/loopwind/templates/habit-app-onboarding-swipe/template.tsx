export const meta = {
  name: 'habit-app-onboarding-swipe',
  description: 'A portrait App Store preview that walks through a habit app’s onboarding. A finger swipes the phone from page to page with a parallax slide: a habit calendar filling in, choosing habits that tick on, a reminder time rolling into place, and a streak flame that grows. The page dots stretch to follow, the last page’s button is tapped, and it fades back to the first page for a seamless loop',
  type: 'video',
  size: { width: 886, height: 1920 },
  video: { fps: 30, duration: 10 },
  props: {
    appName: 'string?',
    headline: 'string?',
    pages: { type: 'list', label: 'Onboarding pages', optional: true, min: 4, max: 4, item: { title: 'string', body: 'string' } },
    habits: 'string[]?',
    reminder: 'string?',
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

const PW = 660;
const PHH = 1360;
const PX = (886 - PW) / 2;
const PY = 470;
const D = phoneDims(PW, PHH);
const ILL = 560;

function Calendar({ P, t }) {
  const filled = [1, 1, 0, 1, 1, 1, 0, 1, 1, 1, 1, 0, 1, 1, 1, 1, 1, 1, 0, 1, 1, 1, 1, 1, 1, 1, 1, 1];
  return (
    <div style={{ display: 'flex', flexWrap: 'wrap', width: 7 * 64, gap: 0 }}>
      {filled.map((f, i) => {
        const on = f && seg(t, 150 + i * 45, 260);
        return (
          <div key={i} style={{ display: 'flex', width: 64, height: 64, alignItems: 'center', justifyContent: 'center' }}>
            <div style={{ display: 'flex', width: 46, height: 46, borderRadius: 14, backgroundColor: P.line }}>
              <div style={{ display: 'flex', width: 46, height: 46, borderRadius: 14, backgroundColor: i > 22 ? P.hl : P.text, opacity: on ? on : 0, transform: `scale(${0.5 + 0.5 * (on || 0)})` }} />
            </div>
          </div>
        );
      })}
    </div>
  );
}

function HabitPick({ P, t, habits, fit }) {
  return (
    <div style={{ display: 'flex', flexDirection: 'column', width: 500, gap: 16 }}>
      {habits.slice(0, 4).map((h, i) => {
        const on = i !== 2 ? seg(t, 300 + i * 260, 240) : 0;
        return (
          <div key={i} style={{ display: 'flex', alignItems: 'center', gap: 20, height: 104, padding: '0 26px', borderRadius: 28, backgroundColor: P.tile }}>
            <div style={{ display: 'flex', width: 58, height: 58, borderRadius: 18, backgroundColor: P.line, alignItems: 'center', justifyContent: 'center' }}>
              <span style={{ fontSize: 26, fontWeight: 700, color: P.text }}>{h[0]}</span>
            </div>
            <div style={{ display: 'flex', flex: 1 }}>
              <span style={{ ...fit(h, { width: 280, lines: 1, max: 28, min: 18, className: 'font-semibold' }), color: P.text }}>{h}</span>
            </div>
            <div style={{ display: 'flex', position: 'relative', width: 76, height: 44, borderRadius: 22, backgroundColor: mix(P.line, P.hl, on) }}>
              <div style={{ display: 'flex', position: 'absolute', top: 4, left: 4 + 32 * on, width: 36, height: 36, borderRadius: 18, backgroundColor: P.card, boxShadow: '0 2px 5px rgba(0,0,0,0.25)' }} />
            </div>
          </div>
        );
      })}
    </div>
  );
}

function Reminder({ P, t, reminder }) {
  const [hh, mm] = reminder.split(':').map((x) => parseInt(x, 10) || 0);
  const roll = seg(t, 200, 1200, inOut);
  const rows = [-2, -1, 0, 1, 2];
  const hour = (k) => String((hh + k + 24 - Math.round((1 - roll) * 4)) % 24).padStart(2, '0');
  const min = (k) => String(((mm + (k - Math.round((1 - roll) * 3)) * 5) % 60 + 60) % 60).padStart(2, '0');
  const days = ['M', 'T', 'W', 'T', 'F', 'S', 'S'];
  return (
    <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', width: 500 }}>
      <div style={{ display: 'flex', position: 'relative', width: 420, height: 330, alignItems: 'center', justifyContent: 'center' }}>
        <div style={{ display: 'flex', position: 'absolute', left: 0, top: 130, width: 420, height: 72, borderRadius: 20, backgroundColor: P.tile }} />
        <div style={{ display: 'flex', gap: 60 }}>
          {[hour, min].map((fn, c) => (
            <div key={c} style={{ display: 'flex', flexDirection: 'column', alignItems: 'center' }}>
              {rows.map((k) => (
                <span key={k} style={{ fontSize: k === 0 ? 60 : 44 - Math.abs(k) * 6, fontWeight: k === 0 ? 700 : 500, color: k === 0 ? P.text : P.muted, opacity: k === 0 ? 1 : 0.7 - Math.abs(k) * 0.2, height: 66, lineHeight: 1.1 }}>{fn(k)}</span>
              ))}
            </div>
          ))}
        </div>
      </div>
      <div style={{ display: 'flex', gap: 12, marginTop: 26 }}>
        {days.map((d, i) => {
          const on = i < 5 ? seg(t, 900 + i * 80, 220) : 0;
          return (
            <div key={i} style={{ display: 'flex', width: 58, height: 58, borderRadius: 29, backgroundColor: mix(P.tile, P.hl, on), alignItems: 'center', justifyContent: 'center' }}>
              <span style={{ fontSize: 22, fontWeight: 700, color: on > 0.5 ? P.hlFg : P.text }}>{d}</span>
            </div>
          );
        })}
      </div>
    </div>
  );
}

function Streak({ P, t }) {
  const g = seg(t, 150, 900, (x) => 1 - Math.exp(-6 * clamp(x)) * Math.cos(8 * clamp(x)));
  const flick = Math.sin(t / 140) * 0.03;
  return (
    <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', width: 500 }}>
      <div style={{ display: 'flex', position: 'relative', width: 300, height: 300, alignItems: 'center', justifyContent: 'center' }}>
        <div style={{ display: 'flex', position: 'absolute', left: 30, top: 30, width: 240, height: 240, borderRadius: 120, backgroundColor: P.tile, transform: `scale(${0.6 + 0.4 * g})` }} />
        <svg width="190" height="220" viewBox="0 0 100 120" style={{ transform: `scale(${(0.3 + 0.7 * g) * (1 + flick)})` }}>
          <path d="M50 4 C58 26 82 40 82 72 C82 98 66 116 50 116 C34 116 18 98 18 72 C18 54 30 44 36 30 C40 44 44 50 50 52 C56 40 54 20 50 4 Z" fill={P.hl} />
          <path d="M50 64 C56 74 66 82 66 94 C66 106 58 112 50 112 C42 112 34 106 34 94 C34 86 40 80 44 74 C46 80 48 82 50 82 C52 76 52 70 50 64 Z" fill={P.hlFg} opacity="0.85" />
        </svg>
      </div>
      <span style={{ fontSize: 34, fontWeight: 700, color: P.text, marginTop: 10, opacity: seg(t, 600, 400) }}>Day 1</span>
    </div>
  );
}

export default function HabitAppOnboardingSwipe({
  fit,
  frame,
  config,
  appName = 'Ritual',
  headline = 'Small habits, every single day',
  pages = [
    { title: 'Welcome to Ritual', body: 'Track the little things that make a big difference.' },
    { title: 'Pick your habits', body: 'Start with two or three. You can add more later.' },
    { title: 'Set a gentle nudge', body: 'One reminder a day, at a time that suits you.' },
    { title: 'Your streak starts now', body: 'Check in daily and watch it grow.' },
  ],
  habits = ['Drink water', 'Read 10 pages', 'Morning stretch', 'No phone in bed'],
  reminder = '07:30',
}) {
  const P = palette(config.colors);
  const ms = (frame / 30) * 1000;
  const DW = 2500;
  const SWP = 520;
  // continuous page position: 0 → 3, then fade back to 0
  let pos = 0;
  for (let k = 0; k < 3; k++) pos += seg(ms, (k + 1) * DW - SWP, SWP, inOut);
  const reset = seg(ms, 9450, 450, inOut);
  const pageT = (i) => ms - (i === 0 ? 0 : i * DW - SWP * 0.4);
  const ILLS = [
    (t) => <Calendar P={P} t={t} />,
    (t) => <HabitPick P={P} t={t} habits={habits} fit={fit} />,
    (t) => <Reminder P={P} t={t} reminder={reminder} />,
    (t) => <Streak P={P} t={t} />,
  ];
  // finger
  let fx = D.sw * 0.78;
  let fop = 0;
  for (let k = 0; k < 3; k++) {
    const s = (k + 1) * DW - SWP;
    if (ms > s - 260 && ms < s + SWP + 200) {
      const u = seg(ms, s, SWP, inOut);
      fx = D.sw * 0.78 - u * D.sw * 0.55;
      fop = seg(ms, s - 260, 200) * (1 - seg(ms, s + SWP, 200));
    }
  }
  const tapAt = 8900;
  const tap = clamp((ms - tapAt) / 450);
  const btnPress = seg(ms, tapAt, 110) * (1 - seg(ms, tapAt + 150, 250));
  const last = pos > 2.5;

  const screens = (
    <div style={{ display: 'flex', position: 'absolute', left: 0, top: 0, width: D.sw, height: D.sh }}>
      {pages.slice(0, 4).map((p, i) => {
        const off = (i - pos) * D.sw;
        return (
          <div key={i} style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', position: 'absolute', left: 0, top: 0, width: D.sw, height: D.sh }}>
            <div style={{ display: 'flex', position: 'absolute', left: (D.sw - 500) / 2 + off * 1.35, top: D.sb + 60, width: 500, height: ILL, alignItems: 'center', justifyContent: 'center' }}>{ILLS[i](pageT(i))}</div>
            <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', position: 'absolute', left: 50 + off, top: D.sb + 60 + ILL + 40, width: D.sw - 100 }}>
              <div style={{ display: 'flex', width: D.sw - 100, justifyContent: 'center' }}>
                <span style={{ ...fit(p.title, { lines: 1, max: 50, min: 30, className: 'font-bold tracking-tight' }), color: P.text, textAlign: 'center' }}>{p.title}</span>
              </div>
              <div style={{ display: 'flex', width: D.sw - 140, height: 90, justifyContent: 'center', marginTop: 14 }}>
                <span style={{ ...fit(p.body, { lines: 2, max: 28, min: 18, className: 'text-center text-balance', lineHeight: 1.4 }), color: P.muted, textAlign: 'center' }}>{p.body}</span>
              </div>
            </div>
          </div>
        );
      })}
    </div>
  );

  return (
    <div style={{ display: 'flex', width: '100%', height: '100%', position: 'relative', backgroundColor: P.bg, overflow: 'hidden' }}>
      <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', position: 'absolute', left: 63, top: 110, width: 760 }}>
        <span style={{ fontSize: 32, fontWeight: 700, color: P.muted }}>{appName}</span>
        <div style={{ display: 'flex', width: 760, height: 220, alignItems: 'center', justifyContent: 'center' }}>
          <span style={{ ...fit(headline, { lines: 2, max: 90, min: 44, className: 'font-bold tracking-tight text-center text-balance', lineHeight: 1.04 }), color: P.fg, textAlign: 'center' }}>{headline}</span>
        </div>
      </div>

      <Phone P={P} w={PW} h={PHH} x={PX} y={PY}>
        <div style={{ display: 'flex', position: 'absolute', left: 0, top: 0, width: D.sw, height: D.sh, opacity: 1 - reset }}>{screens}</div>
        {reset > 0 && (
          <div style={{ display: 'flex', position: 'absolute', left: 0, top: 0, width: D.sw, height: D.sh, opacity: reset }}>
            <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', position: 'absolute', left: 0, top: 0, width: D.sw, height: D.sh }}>
              <div style={{ display: 'flex', position: 'absolute', left: (D.sw - 500) / 2, top: D.sb + 60, width: 500, height: ILL, alignItems: 'center', justifyContent: 'center' }}>{ILLS[0](0)}</div>
              <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', position: 'absolute', left: 50, top: D.sb + 60 + ILL + 40, width: D.sw - 100 }}>
                <div style={{ display: 'flex', width: D.sw - 100, justifyContent: 'center' }}>
                  <span style={{ ...fit(pages[0].title, { lines: 1, max: 50, min: 30, className: 'font-bold tracking-tight' }), color: P.text }}>{pages[0].title}</span>
                </div>
                <div style={{ display: 'flex', width: D.sw - 140, height: 90, justifyContent: 'center', marginTop: 14 }}>
                  <span style={{ ...fit(pages[0].body, { lines: 2, max: 28, min: 18, className: 'text-center text-balance', lineHeight: 1.4 }), color: P.muted, textAlign: 'center' }}>{pages[0].body}</span>
                </div>
              </div>
            </div>
          </div>
        )}
        {/* page dots */}
        <div style={{ display: 'flex', position: 'absolute', left: 0, top: D.sh - 250, width: D.sw, justifyContent: 'center', gap: 12 }}>
          {[0, 1, 2, 3].map((i) => {
            const p = pos * (1 - reset);
            const w = 16 + 30 * clamp(1 - Math.abs(p - i));
            return <div key={i} style={{ display: 'flex', width: w, height: 16, borderRadius: 8, backgroundColor: mix(P.line, P.hl, clamp(1 - Math.abs(p - i))) }} />;
          })}
        </div>
        {/* button */}
        <div style={{ display: 'flex', position: 'absolute', left: 50, top: D.sh - 190, width: D.sw - 100, height: 104, borderRadius: 30, backgroundColor: P.hl, alignItems: 'center', justifyContent: 'center', transform: `scale(${1 - 0.04 * btnPress})` }}>
          <span style={{ fontSize: 32, fontWeight: 700, color: P.hlFg }}>{last && reset < 0.5 ? 'Get started' : 'Continue'}</span>
        </div>
        {/* touch */}
        <div style={{ display: 'flex', position: 'absolute', left: fx - 40, top: D.sh * 0.42 - 40, width: 80, height: 80, borderRadius: 40, backgroundColor: alpha(P.text, 0.28), opacity: fop }} />
        <div style={{ display: 'flex', position: 'absolute', left: D.sw / 2 - 70 * tap, top: D.sh - 138 - 70 * tap, width: 140 * tap, height: 140 * tap, borderRadius: 70, backgroundColor: alpha(P.hlFg, 0.35 * (1 - tap)) }} />
      </Phone>
    </div>
  );
}
