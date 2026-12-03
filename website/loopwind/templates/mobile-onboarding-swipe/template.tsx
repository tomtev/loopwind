export const meta = {
  name: 'mobile-onboarding-swipe',
  description: 'Mobile onboarding in a phone: a finger swipes through four welcome screens with drawn illustrations and page dots, then taps Get started',
  type: 'video',
  size: { width: 1080, height: 1350 },
  video: { fps: 30, duration: 10 },
  props: {
    app: 'string?',
    headline: 'string?',
    screens: { type: 'list', label: 'Screens', min: 4, max: 4, optional: true, item: { title: 'string', body: 'string' } },
    nextLabel: 'string?',
    cta: 'string?',
    skipLabel: 'string?',
  },
};

// ── Colour helpers for the loopwind.json tokens ────────────────────────────
function rgb(c: string) {
  const h = String(c || '').replace('#', '');
  const f = h.length === 3 ? h.split('').map((x) => x + x).join('') : h.slice(0, 6);
  return [0, 2, 4].map((i) => parseInt(f.slice(i, i + 2), 16) || 0);
}
function mix(a: string, b: string, t: number) {
  const [x, y] = [rgb(a), rgb(b)];
  return '#' + x.map((v, i) => Math.round(v + (y[i] - v) * t).toString(16).padStart(2, '0')).join('');
}
function brightness(c: string) {
  const [r, g, b] = rgb(c);
  return (0.299 * r + 0.587 * g + 0.114 * b) / 255;
}
const hl = (c: Record<string, string>, surface: string) => (Math.abs(brightness(c.primary) - brightness(surface)) > 0.2 ? c.primary : c.foreground);
const onHl = (c: Record<string, string>, surface: string) => (hl(c, surface) === c.primary ? c['primary-foreground'] : c.background);

const clamp = (v: number) => Math.max(0, Math.min(1, v));
const outCubic = (t: number) => 1 - Math.pow(1 - t, 3);
const inOut = (t: number) => (t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2);
const outBack = (t: number) => { const c1 = 1.5, c3 = c1 + 1; return 1 + c3 * Math.pow(t - 1, 3) + c1 * Math.pow(t - 1, 2); };

const defaultScreens = [
  { title: 'Plan your week in minutes', body: 'Drop tasks onto your calendar and Kindle finds the time.' },
  { title: 'Build habits that stick', body: 'Small daily goals with streaks that keep you going.' },
  { title: 'Stay in sync with your team', body: 'Shared lists update the moment anyone checks something off.' },
  { title: 'You’re all set', body: 'Your first week is ready. Let’s make it a good one.' },
];

// Phone geometry (canvas px)
const PX = 280, PY = 214, PW = 520, PH = 1080, BZ = 12;
const SW = PW - BZ * 2, SH = PH - BZ * 2;
const SX = PX + BZ, SY = PY + BZ;

export default function MobileOnboardingSwipe({
  tw, fit, frame, config,
  app = 'Kindle Planner',
  headline = 'Onboarding people actually finish',
  screens = defaultScreens,
  nextLabel = 'Next',
  cta = 'Get started',
  skipLabel = 'Skip',
}) {
  const c = config.colors;
  const t = (frame / meta.video.fps) * 1000;
  const A = hl(c, c.card);
  const onA = onHl(c, c.card);
  const soft = mix(c.card, c.foreground, 0.07);
  const mid = mix(c.card, c.foreground, 0.16);
  const strong = mix(c.card, c.foreground, 0.3);

  // Swipes: finger lands, drags left, lifts
  const SWIPES = [1500, 3500, 5500];
  const DRAG = 520;
  const TAP = 7500;
  const RESET = 8700; // screen 1 fades back in for the loop
  let pos = 0;
  SWIPES.forEach((s) => { pos += inOut(clamp((t - s) / DRAG)); });
  const reset = inOut(clamp((t - RESET) / 600));
  const shown = t >= RESET + 600 ? 0 : pos;

  // Finger dot: position and visibility
  let fx = SW * 0.62, fy = SH * 0.42, fo = 0, fs = 1;
  SWIPES.forEach((s) => {
    const land = clamp((t - (s - 220)) / 220);
    const lift = clamp((t - (s + DRAG)) / 200);
    if (t > s - 260 && t < s + DRAG + 220) {
      const d = inOut(clamp((t - s) / DRAG));
      fx = SW * (0.78 - 0.56 * d);
      fy = SH * 0.44 - 18 * d;
      fo = outCubic(land) * (1 - lift);
      fs = 1.3 - 0.3 * outCubic(land) + 0.3 * lift;
    }
  });
  const btnY = SH - 150;
  if (t > TAP - 260 && t < TAP + 420) {
    const land = clamp((t - (TAP - 220)) / 220);
    const lift = clamp((t - (TAP + 160)) / 220);
    fx = SW / 2 + 40;
    fy = btnY + 34;
    fo = outCubic(land) * (1 - lift);
    fs = 1.3 - 0.3 * outCubic(land) + 0.3 * lift;
  }
  const pressed = t >= TAP - 40 && t < TAP + 180;
  const ripple = clamp((t - TAP) / 500);

  const idx = Math.round(shown);
  const last = screens.length - 1;
  const lastness = clamp(shown - (last - 1));

  // Illustrations, drawn in a 416 x 420 box
  const Illo = (i: number) => {
    const local = t - (i === 0 ? 0 : SWIPES[i - 1] + DRAG * 0.6);
    const on = i === 0 ? 1 : clamp(local / 500);
    const bob = Math.sin((t / 1000) * Math.PI * 0.9 + i) * 6;
    if (i === 0) {
      // Calendar grid with blocks dropping in
      const days = ['M', 'T', 'W', 'T', 'F'];
      const blocks = [[0, 1, 2], [1, 0, 1], [2, 2, 3], [3, 1, 1], [4, 3, 2]];
      return (
        <div style={{ display: 'flex', flexDirection: 'column', width: 360, height: 360, borderRadius: 32, backgroundColor: soft, padding: 24, gap: 12, transform: `translateY(${bob}px)` }}>
          <div style={tw('flex justify-between')}>
            {days.map((d, k) => <span key={k} style={{ width: 56, textAlign: 'center', fontSize: 18, fontWeight: 600, color: c['muted-foreground'] }}>{d}</span>)}
          </div>
          <div style={{ display: 'flex', flex: 1, position: 'relative' }}>
            {[0, 1, 2, 3, 4].map((k) => (
              <div key={k} style={{ display: 'flex', position: 'absolute', left: 0, right: 0, top: k * 56, height: 1, backgroundColor: mid }} />
            ))}
            {blocks.map(([col, row, len], k) => {
              const loopIn = t > RESET ? outBack(clamp((t - RESET - 150 - k * 100) / 450)) : 1;
              return (
                <div key={k} style={{ display: 'flex', position: 'absolute', left: col * 63 + 2, top: row * 56 + 6, width: 56, height: len * 56 - 12, borderRadius: 12, backgroundColor: k === 2 ? A : strong, transform: `scale(${loopIn})` }} />
              );
            })}
          </div>
        </div>
      );
    }
    if (i === 1) {
      // Streak ring
      const r = 120, C = 2 * Math.PI * r;
      const fill = 0.15 + 0.6 * outCubic(clamp((local - 100) / 1100));
      const days = Math.round(3 + 18 * outCubic(clamp((local - 100) / 1100)));
      return (
        <div style={{ display: 'flex', width: 360, height: 360, alignItems: 'center', justifyContent: 'center', position: 'relative', transform: `translateY(${bob}px)` }}>
          <svg width="300" height="300" viewBox="0 0 300 300" style={{ position: 'absolute' }}>
            <circle cx="150" cy="150" r={r} stroke={soft} strokeWidth="28" fill="none" />
            <circle cx="150" cy="150" r={r} stroke={A} strokeWidth="28" fill="none" strokeLinecap="round" strokeDasharray={`${C * fill} ${C}`} transform="rotate(-90 150 150)" />
          </svg>
          <div style={tw('flex flex-col items-center')}>
            <span style={{ fontSize: 84, fontWeight: 700, color: c.foreground, letterSpacing: -3, lineHeight: 1 }}>{days}</span>
            <span style={{ fontSize: 20, color: c['muted-foreground'], marginTop: 6 }}>day streak</span>
          </div>
        </div>
      );
    }
    if (i === 2) {
      // Shared list with avatars
      const rows = [0.9, 0.7, 0.8];
      return (
        <div style={{ display: 'flex', flexDirection: 'column', width: 360, height: 360, justifyContent: 'center', gap: 16, transform: `translateY(${bob}px)` }}>
          {rows.map((w, k) => {
            const tick = outBack(clamp((local - 200 - k * 300) / 380));
            return (
              <div key={k} style={{ display: 'flex', alignItems: 'center', gap: 16, height: 84, padding: '0 20px', borderRadius: 22, backgroundColor: soft, opacity: on }}>
                <div style={{ display: 'flex', width: 34, height: 34, borderRadius: 17, backgroundColor: mid, alignItems: 'center', justifyContent: 'center' }}>
                  <div style={{ display: 'flex', width: 34, height: 34, borderRadius: 17, backgroundColor: A, transform: `scale(${tick})`, alignItems: 'center', justifyContent: 'center' }}>
                    <svg width="18" height="18" viewBox="0 0 20 20"><path d="M4.5 10.5 L8.5 14.5 L15.5 6" stroke={onA} strokeWidth="3" fill="none" strokeLinecap="round" strokeLinejoin="round" /></svg>
                  </div>
                </div>
                <div style={{ display: 'flex', flex: 1, flexDirection: 'column', gap: 8 }}>
                  <div style={{ display: 'flex', width: `${w * 100}%`, height: 12, borderRadius: 6, backgroundColor: strong }} />
                  <div style={{ display: 'flex', width: `${w * 60}%`, height: 10, borderRadius: 5, backgroundColor: mid }} />
                </div>
                <div style={{ display: 'flex', width: 38, height: 38, borderRadius: 19, backgroundColor: k === 1 ? A : strong, border: `3px solid ${soft}` }} />
              </div>
            );
          })}
        </div>
      );
    }
    // All set: a big check with bars rising behind it
    const pop = outBack(clamp((local - 150) / 500));
    return (
      <div style={{ display: 'flex', width: 360, height: 360, alignItems: 'center', justifyContent: 'center', position: 'relative', transform: `translateY(${bob}px)` }}>
        <div style={{ display: 'flex', position: 'absolute', left: 30, right: 30, bottom: 40, height: 220, alignItems: 'flex-end', gap: 14 }}>
          {[0.35, 0.55, 0.45, 0.75, 0.6].map((h, k) => (
            <div key={k} style={{ display: 'flex', flex: 1, height: `${h * 100 * outCubic(clamp((local - k * 80) / 600))}%`, borderRadius: 12, backgroundColor: soft }} />
          ))}
        </div>
        <div style={{ display: 'flex', width: 150, height: 150, borderRadius: 75, backgroundColor: A, alignItems: 'center', justifyContent: 'center', transform: `scale(${pop})`, boxShadow: '0 20px 40px rgba(0,0,0,0.25)' }}>
          <svg width="76" height="76" viewBox="0 0 20 20"><path d="M4.5 10.5 L8.5 14.5 L15.5 6" stroke={onA} strokeWidth="2.6" fill="none" strokeLinecap="round" strokeLinejoin="round" /></svg>
        </div>
      </div>
    );
  };

  const Screen = (s: any, i: number) => (
    <div key={i} style={{ display: 'flex', flexDirection: 'column', width: SW, height: SH, padding: '0 40px', alignItems: 'center' }}>
      <div style={{ display: 'flex', height: 470, marginTop: 120, alignItems: "center", justifyContent: "center", transform: "scale(1.12)" }}>{Illo(i)}</div>
      <div style={{ display: 'flex', width: SW - 80, height: 112, marginTop: 20, alignItems: 'flex-end', justifyContent: 'center' }}>
        <span style={{ ...fit(s.title, { width: SW - 80, height: 112, lines: 2, max: 44, min: 24, className: 'font-bold tracking-tight leading-tight text-balance' }), color: c.foreground, textAlign: 'center' }}>{s.title}</span>
      </div>
      <div style={{ display: 'flex', width: SW - 80, height: 70, marginTop: 14, justifyContent: 'center' }}>
        <span style={{ ...fit(s.body, { width: SW - 80, height: 70, lines: 2, max: 22, min: 14, className: 'leading-snug text-balance' }), color: c['muted-foreground'], textAlign: 'center' }}>{s.body}</span>
      </div>
    </div>
  );

  const clock = '9:41';

  return (
    <div style={tw('flex w-full h-full relative bg-background')}>
      {/* Header */}
      <div style={{ display: 'flex', flexDirection: 'column', position: 'absolute', left: 90, top: 64, width: 900, alignItems: 'center' }}>
        <span style={{ fontSize: 24, fontWeight: 600, color: c['muted-foreground'] }}>{app}</span>
        <div style={{ display: 'flex', width: 900, height: 76, marginTop: 8, justifyContent: 'center' }}>
          <span style={{ ...fit(headline, { width: 900, height: 76, max: 60, min: 30, className: 'font-bold tracking-tight' }), color: c.foreground }}>{headline}</span>
        </div>
      </div>

      {/* Phone */}
      <div style={{ display: 'flex', position: 'absolute', left: PX, top: PY, width: PW, height: PH, borderRadius: 72, backgroundColor: mix(c.background, c.foreground, 0.16), boxShadow: '0 40px 80px rgba(0,0,0,0.35)' }}>
        <div style={{ display: 'flex', flexDirection: 'column', position: 'absolute', left: BZ, top: BZ, width: SW, height: SH, borderRadius: 60, backgroundColor: c.card, overflow: 'hidden' }}>
          {/* Sliding track */}
          <div style={{ display: 'flex', position: 'absolute', left: 0, top: 0, width: SW * screens.length, height: SH, transform: `translateX(${-shown * SW}px)` }}>
            {screens.map((s, i) => Screen(s, i))}
          </div>
          {/* Loop: screen 1 fades back over the last screen */}
          {reset > 0 && t < RESET + 600 ? (
            <div style={{ display: 'flex', position: 'absolute', left: 0, top: 0, width: SW, height: SH, backgroundColor: c.card, opacity: reset }}>{Screen(screens[0], 0)}</div>
          ) : null}

          {/* Status bar */}
          <div style={{ display: 'flex', position: 'absolute', left: 0, top: 0, width: SW, height: 64, alignItems: 'center', justifyContent: 'space-between', padding: '0 40px' }}>
            <span style={{ fontSize: 20, fontWeight: 600, color: c.foreground }}>{clock}</span>
            <div style={{ display: 'flex', width: 120, height: 32, borderRadius: 16, backgroundColor: mix(c.background, c.foreground, 0.16) }} />
            <div style={tw('flex items-end gap-1')}>
              {[8, 12, 16].map((h, k) => <div key={k} style={{ display: 'flex', width: 5, height: h, borderRadius: 2, backgroundColor: c.foreground }} />)}
              <div style={{ display: 'flex', width: 30, height: 14, borderRadius: 4, marginLeft: 6, backgroundColor: c.foreground }} />
            </div>
          </div>
          {/* Skip */}
          <div style={{ display: 'flex', position: 'absolute', right: 34, top: 84, opacity: 1 - (t >= RESET ? 1 - reset : lastness) }}>
            <span style={{ fontSize: 20, fontWeight: 500, color: c['muted-foreground'] }}>{skipLabel}</span>
          </div>

          {/* Page dots */}
          <div style={{ display: 'flex', position: 'absolute', left: 0, top: btnY - 64, width: SW, justifyContent: 'center', gap: 10 }}>
            {screens.map((_, k) => {
              const cur = t >= RESET ? (k === 0 ? reset : k === last ? 1 - reset : 0) : clamp(1 - Math.abs(shown - k));
              return <div key={k} style={{ display: 'flex', width: 10 + 22 * cur, height: 10, borderRadius: 5, backgroundColor: mix(mid, A, cur) }} />;
            })}
          </div>

          {/* Button */}
          {(() => {
            const g = t >= RESET ? 1 - reset : lastness;
            return (
              <div style={{ display: 'flex', position: 'absolute', left: 40, top: btnY, width: SW - 80, height: 72, borderRadius: 22, backgroundColor: mix(soft, A, g), alignItems: 'center', justifyContent: 'center', transform: `scale(${pressed ? 0.96 : 1})`, overflow: 'hidden' }}>
                <div style={{ display: 'flex', position: 'absolute', left: fx - 40 - 120 * ripple, top: 34 - 120 * ripple, width: 240 * ripple, height: 240 * ripple, borderRadius: 999, backgroundColor: onA, opacity: ripple > 0 && ripple < 1 ? (1 - ripple) * 0.25 : 0 }} />
                <span style={{ ...fit(nextLabel, { width: SW - 140, max: 24, min: 14, className: 'font-semibold' }), color: c.foreground, position: "absolute", opacity: clamp(1 - g * 2) }}>{nextLabel}</span>
                <span style={{ ...fit(cta, { width: SW - 140, max: 24, min: 14, className: 'font-semibold' }), color: onA, position: "absolute", opacity: clamp(g * 2 - 1) }}>{cta}</span>
              </div>
            );
          })()}

          {/* Home indicator */}
          <div style={{ display: 'flex', position: 'absolute', left: SW / 2 - 70, bottom: 14, width: 140, height: 6, borderRadius: 3, backgroundColor: c.foreground, opacity: 0.6 }} />

          {/* Finger */}
          <div style={{ display: 'flex', position: 'absolute', left: fx - 34, top: fy - 34, width: 68, height: 68, borderRadius: 34, backgroundColor: c.foreground, opacity: 0.22 * fo, transform: `scale(${fs})` }} />
          <div style={{ display: 'flex', position: 'absolute', left: fx - 22, top: fy - 22, width: 44, height: 44, borderRadius: 22, backgroundColor: c.foreground, opacity: 0.35 * fo, transform: `scale(${fs})` }} />
        </div>
      </div>
    </div>
  );
}
