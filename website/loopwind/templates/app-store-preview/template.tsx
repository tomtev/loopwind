export const meta = {
  name: 'app-store-preview',
  description: 'A portrait App Store preview in three scenes: the phone stays put while the headline and screen change from today list to week plan to insights. Colours come from loopwind.json: background, foreground, card, muted-foreground and primary',
  type: 'video',
  size: { width: 886, height: 1920 },
  // 3 scenes × 2700ms − 2 transitions × 500ms = 7100ms
  video: { fps: 30, duration: 7.1 },
  props: {
    appName: 'string?',
    accent: 'string?',
    headlines: 'string[]?',
  },
};

// Palette, filled from loopwind.json when the template renders (the sub-components read it)
const C = {};

// Device geometry (shared by the background frame and every scene's screen)
const PHONE = { x: 93, y: 650, w: 700, h: 1460, bezel: 18, r: 108 };
const SCREEN = { x: PHONE.x + PHONE.bezel, y: PHONE.y + PHONE.bezel, w: PHONE.w - PHONE.bezel * 2, h: PHONE.h - PHONE.bezel * 2, r: PHONE.r - PHONE.bezel };

const clamp = (x) => Math.max(0, Math.min(1, x));
const easeOut = (t) => 1 - Math.pow(1 - t, 3);
const at = (ms, start, dur) => easeOut(clamp((ms - start) / dur));

// Colour helpers. Every colour comes from loopwind.json (config.colors), so the template follows any brand.
// Parse a hex colour (#rgb or #rrggbb) to [r, g, b], or null for anything else
function rgb(color) {
  const h = String(color || '').replace('#', '');
  if (!/^[0-9a-f]{3}([0-9a-f]{3})?$/i.test(h)) return null;
  const f = h.length === 3 ? h.split('').map((x) => x + x).join('') : h;
  return [0, 2, 4].map((i) => parseInt(f.slice(i, i + 2), 16));
}
// Perceived brightness 0-1 of a hex colour (non-hex colours count as light)
function brightness(color) {
  const c = rgb(color);
  return c ? (0.299 * c[0] + 0.587 * c[1] + 0.114 * c[2]) / 255 : 1;
}
// Mix two hex colours: t=0 → a, t=1 → b (non-hex colours are returned as they are)
function mix(a, b, t) {
  const [x, y] = [rgb(a), rgb(b)];
  if (!x || !y) return a;
  return '#' + x.map((v, i) => Math.round(v + (y[i] - v) * t).toString(16).padStart(2, '0')).join('');
}
// A hex colour at the given opacity
function alpha(color, a) {
  const c = rgb(color);
  return c ? `rgba(${c[0]},${c[1]},${c[2]},${a})` : color;
}

// App icon with a Dock-style finish: bright rim at the top fading down, soft top sheen,
// slightly darker bottom edge, small drop shadow.
function GlossIcon({ size, color, children }) {
  const r = size * 0.225;
  const rim = Math.max(1, Math.round(size * 0.02));
  const inner = size - rim * 2;
  return (
    <div
      style={{
        display: 'flex',
        position: 'relative',
        width: size,
        height: size,
        flexShrink: 0,
        borderRadius: r,
        backgroundImage: `linear-gradient(180deg, ${mix(color, '#ffffff', 0.55)} 0%, ${mix(color, '#ffffff', 0.1)} 22%, ${mix(color, '#000000', 0.12)} 78%, ${mix(color, '#000000', 0.4)} 100%)`,
        boxShadow: `0 ${Math.round(size * 0.03)}px ${Math.round(size * 0.06)}px rgba(0,0,0,0.16), 0 ${Math.round(size * 0.08)}px ${Math.round(size * 0.16)}px rgba(0,0,0,0.12)`,
      }}
    >
      <div
        style={{
          display: 'flex',
          position: 'absolute',
          top: rim,
          left: rim,
          width: inner,
          height: inner,
          borderRadius: r - rim,
          overflow: 'hidden',
          alignItems: 'center',
          justifyContent: 'center',
          backgroundImage: `linear-gradient(180deg, ${mix(color, '#ffffff', 0.1)} 0%, ${mix(color, '#000000', 0.12)} 100%)`,
        }}
      >
        {children}
        <div style={{ display: 'flex', position: 'absolute', top: 0, left: 0, width: inner, height: inner * 0.46, backgroundImage: 'linear-gradient(180deg, rgba(255,255,255,0.18) 0%, rgba(255,255,255,0.06) 55%, rgba(255,255,255,0) 100%)' }} />
        <div style={{ display: 'flex', position: 'absolute', bottom: 0, left: 0, width: inner, height: inner * 0.14, backgroundImage: 'linear-gradient(180deg, rgba(0,0,0,0) 0%, rgba(0,0,0,0.1) 100%)' }} />
      </div>
    </div>
  );
}

function AppRow({ name, accent }) {
  return (
    <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 16, position: 'absolute', left: 0, top: 82, width: 886 }}>
      <GlossIcon size={60} color={C.icon}>
        {/* The loopwind swirl */}
        <svg width="38" height="38" viewBox="6 3 84 84" fill="none">
          <path d="M50 15 C20 15, 10 45, 30 65 C45 80, 70 75, 75 55 C80 35, 60 25, 50 35 C40 45, 45 60, 55 60 C65 60, 70 50, 65 42" stroke={C.mark} strokeWidth="8.5" strokeLinecap="round" />
        </svg>
      </GlossIcon>
      <span style={{ fontSize: 34, fontWeight: 700, color: C.ink, letterSpacing: -0.8 }}>{name}</span>
    </div>
  );
}

function Device({ name, accent }) {
  return (
    <div style={{ display: 'flex', width: '100%', height: '100%', backgroundColor: C.page, position: 'relative' }}>
      <AppRow name={name} accent={accent} />
      <div
        style={{
          display: 'flex',
          position: 'absolute',
          left: PHONE.x,
          top: PHONE.y,
          width: PHONE.w,
          height: PHONE.h,
          borderRadius: PHONE.r,
          backgroundColor: C.bezel,
          backgroundImage: `linear-gradient(180deg, ${mix(C.bezel, '#ffffff', 0.2)} 0%, ${C.bezel} 3%, ${C.bezel} 100%)`,
          boxShadow: '0 2px 6px rgba(0,0,0,0.08), 0 24px 48px rgba(0,0,0,0.10)',
        }}
      />
      <div style={{ display: 'flex', flexDirection: 'column', position: 'absolute', left: SCREEN.x, top: SCREEN.y, width: SCREEN.w, height: SCREEN.h, borderRadius: SCREEN.r, backgroundColor: C.screen }}>
        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', height: 96, padding: '0 50px 0 62px' }}>
          <span style={{ fontSize: 30, fontWeight: 700, color: C.text }}>9:41</span>
          <div style={{ display: 'flex', width: 190, height: 56, borderRadius: 28, backgroundColor: mix(C.bezel, '#000000', 0.6) }} />
          <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
            <div style={{ display: 'flex', alignItems: 'flex-end', gap: 3 }}>
              {[8, 12, 16, 20].map((h) => (
                <div key={h} style={{ display: 'flex', width: 5, height: h, borderRadius: 1, backgroundColor: C.text }} />
              ))}
            </div>
            <div style={{ display: 'flex', width: 42, height: 20, borderRadius: 6, border: `2px solid ${C.faint}`, padding: 2 }}>
              <div style={{ display: 'flex', width: 28, height: 12, borderRadius: 3, backgroundColor: C.text }} />
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

function Headline({ tw, text, sub }) {
  return (
    <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', position: 'absolute', left: 0, top: 200, width: 886 }}>
      {text.split('\n').map((l, i) => (
        <span key={l} style={{ ...tw(`ease-out-cubic enter-fade-in-up/${220 + i * 90}/600`), fontSize: 88, fontWeight: 700, color: C.ink, letterSpacing: -3.6, lineHeight: 1.04 }}>
          {l}
        </span>
      ))}
      <span style={{ ...tw('ease-out enter-fade-in/480/600'), fontSize: 34, color: C.sub, marginTop: 34, letterSpacing: -0.3 }}>{sub}</span>
    </div>
  );
}

// Screen area of the phone; scene content goes inside, below the status bar
function Screen({ tw, children }) {
  return (
    <div style={{ ...tw('ease-out enter-fade-in/180/380'), display: 'flex', flexDirection: 'column', position: 'absolute', left: SCREEN.x, top: SCREEN.y + 96, width: SCREEN.w, height: SCREEN.h - 96, padding: '24px 52px 0', overflow: 'hidden' }}>
      {children}
    </div>
  );
}

function Check({ t, accent, size = 44 }) {
  return (
    <div style={{ display: 'flex', position: 'relative', width: size, height: size }}>
      <div style={{ display: 'flex', position: 'absolute', top: 0, left: 0, width: size, height: size, borderRadius: size / 2, border: `3px solid ${C.line}` }} />
      <div style={{ display: 'flex', position: 'absolute', top: 0, left: 0, width: size, height: size, borderRadius: size / 2, backgroundColor: accent, opacity: t, alignItems: 'center', justifyContent: 'center' }}>
        <div style={{ display: 'flex', width: size * 0.24, height: size * 0.44, marginTop: -size * 0.08, borderRight: `4px solid ${C.check}`, borderBottom: `4px solid ${C.check}`, transform: 'rotate(45deg)' }} />
      </div>
    </div>
  );
}

function TodayScreen({ tw, ms, accent }) {
  const tasks = [
    { title: 'Review Q3 roadmap', meta: '9:30 · Work', t: 1 },
    { title: 'Invoice Halden & Co.', meta: '11:00 · Finance', t: 1 },
    { title: 'Design critique with Mira', meta: '13:30 · Work', t: at(ms, 1250, 300) },
    { title: 'Pick up dry cleaning', meta: '17:15 · Errands', t: 0 },
    { title: 'Read 20 pages', meta: 'Evening · Personal', t: 0 },
  ];
  const done = tasks.reduce((a, b) => a + b.t, 0);
  return (
    <Screen tw={tw}>
      <span style={{ fontSize: 26, fontWeight: 700, color: accent, letterSpacing: 0.4 }}>TUESDAY, MARCH 12</span>
      <span style={{ fontSize: 76, fontWeight: 700, color: C.ink, letterSpacing: -2.6, marginTop: 6 }}>Today</span>
      <div style={{ display: 'flex', flexDirection: 'column', marginTop: 34, padding: '30px 34px', borderRadius: 32, backgroundColor: C.card }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'baseline' }}>
          <span style={{ fontSize: 36, fontWeight: 700, color: C.text, letterSpacing: -0.8 }}>{Math.round(done)} of 5 done</span>
          <span style={{ fontSize: 26, color: C.muted }}>{Math.round((done / 5) * 100)}%</span>
        </div>
        <div style={{ display: 'flex', height: 10, borderRadius: 5, backgroundColor: C.line, marginTop: 20 }}>
          <div style={{ display: 'flex', width: `${(done / 5) * 100}%`, height: 10, borderRadius: 5, backgroundColor: accent }} />
        </div>
      </div>
      <span style={{ fontSize: 24, fontWeight: 700, color: C.muted, marginTop: 46, letterSpacing: 0.5 }}>SCHEDULED</span>
      <div style={{ display: 'flex', flexDirection: 'column', marginTop: 6 }}>
        {tasks.map((task) => (
          <div key={task.title} style={{ display: 'flex', alignItems: 'center', gap: 26, padding: '28px 0', borderBottom: `2px solid ${C.hair}` }}>
            <Check t={task.t} accent={accent} />
            <div style={{ display: 'flex', flexDirection: 'column', flex: 1 }}>
              <div style={{ display: 'flex', position: 'relative', alignSelf: 'flex-start' }}>
                <span style={{ fontSize: 33, color: C.text, opacity: 1 - 0.55 * task.t, letterSpacing: -0.4 }}>{task.title}</span>
                <div style={{ display: 'flex', position: 'absolute', left: 0, top: 21, height: 2, width: `${task.t * 100}%`, backgroundColor: C.faint }} />
              </div>
              <span style={{ fontSize: 25, color: C.muted, marginTop: 4 }}>{task.meta}</span>
            </div>
          </div>
        ))}
      </div>
    </Screen>
  );
}

function WeekScreen({ tw, accent }) {
  const days = [['M', 10], ['T', 11], ['W', 12], ['T', 13], ['F', 14], ['S', 15], ['S', 16]];
  const hours = ['9:00', '10:00', '11:00', '12:00', '13:00', '14:00', '15:00', '16:00'];
  const ROW = 108;
  const events = [
    { start: 0.2, len: 0.8, title: 'Standup', meta: 'Zoom · 15 min', hl: false },
    { start: 1.25, len: 1.5, title: 'Write launch brief', meta: 'Focus block', hl: true },
    { start: 3.1, len: 0.9, title: 'Lunch with Theo', meta: 'Corner Bistro', hl: false },
    { start: 4.4, len: 1.1, title: 'Design critique', meta: 'Studio B · 4 people', hl: false },
    { start: 5.9, len: 1.4, title: 'Review analytics', meta: 'Focus block', hl: true },
  ];
  return (
    <Screen tw={tw}>
      <span style={{ fontSize: 26, fontWeight: 700, color: accent, letterSpacing: 0.4 }}>MARCH 2026</span>
      <span style={{ fontSize: 76, fontWeight: 700, color: C.ink, letterSpacing: -2.6, marginTop: 6 }}>This week</span>
      <div style={{ display: 'flex', justifyContent: 'space-between', marginTop: 30 }}>
        {days.map(([d, n], i) => (
          <div key={n} style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 10, width: 70 }}>
            <span style={{ fontSize: 22, color: C.muted }}>{d}</span>
            <div style={{ display: 'flex', width: 62, height: 62, borderRadius: 31, alignItems: 'center', justifyContent: 'center', backgroundColor: i === 2 ? C.ink : 'transparent' }}>
              <span style={{ fontSize: 28, fontWeight: 700, color: i === 2 ? C.screen : C.text }}>{n}</span>
            </div>
          </div>
        ))}
      </div>
      <div style={{ display: 'flex', position: 'relative', marginTop: 40, height: ROW * hours.length }}>
        {hours.map((h, i) => (
          <div key={h} style={{ display: 'flex', alignItems: 'center', position: 'absolute', left: 0, top: i * ROW, width: SCREEN.w - 104 }}>
            <span style={{ fontSize: 20, color: C.faint, width: 84 }}>{h}</span>
            <div style={{ display: 'flex', flex: 1, height: 2, backgroundColor: C.hair }} />
          </div>
        ))}
        {events.map((e, i) => (
          <div
            key={e.title}
            style={{
              ...tw(`ease-out-cubic enter-fade-in-up/${300 + i * 140}/550`),
              display: 'flex',
              position: 'absolute',
              left: 96,
              top: e.start * ROW + 12,
              width: SCREEN.w - 104 - 96,
              height: e.len * ROW - 10,
              borderRadius: 18,
              backgroundColor: e.hl ? C.hlBg : C.card,
              overflow: 'hidden',
            }}
          >
            <div style={{ display: 'flex', width: 6, backgroundColor: e.hl ? accent : C.line }} />
            <div style={{ display: 'flex', flexDirection: 'column', padding: '14px 20px' }}>
              <span style={{ fontSize: 28, fontWeight: 700, color: C.text, letterSpacing: -0.4 }}>{e.title}</span>
              <span style={{ fontSize: 22, color: e.hl ? accent : C.muted, marginTop: 2 }}>{e.meta}</span>
            </div>
          </div>
        ))}
      </div>
    </Screen>
  );
}

function InsightsScreen({ tw, ms, accent }) {
  const bars = [52, 68, 45, 80, 74, 92, 60];
  const days = ['M', 'T', 'W', 'T', 'F', 'S', 'S'];
  const rows = [
    ['Work', '38 tasks', 0.82],
    ['Personal', '21 tasks', 0.64],
    ['Errands', '12 tasks', 0.9],
  ];
  return (
    <Screen tw={tw}>
      <span style={{ fontSize: 26, fontWeight: 700, color: accent, letterSpacing: 0.4 }}>LAST 7 DAYS</span>
      <span style={{ fontSize: 76, fontWeight: 700, color: C.ink, letterSpacing: -2.6, marginTop: 6 }}>Insights</span>
      <div style={{ display: 'flex', gap: 20, marginTop: 34 }}>
        <div style={{ display: 'flex', flexDirection: 'column', flex: 1, padding: '28px 30px', borderRadius: 32, backgroundColor: C.card }}>
          <span style={{ fontSize: 24, color: C.muted }}>Completed</span>
          <span style={{ fontSize: 64, fontWeight: 700, color: C.ink, letterSpacing: -2.4, marginTop: 4 }}>{Math.round(86 * at(ms, 300, 1100))}%</span>
        </div>
        <div style={{ display: 'flex', flexDirection: 'column', flex: 1, padding: '28px 30px', borderRadius: 32, backgroundColor: C.card }}>
          <span style={{ fontSize: 24, color: C.muted }}>Streak</span>
          <div style={{ display: 'flex', alignItems: 'baseline', gap: 8, marginTop: 4 }}>
            <span style={{ fontSize: 64, fontWeight: 700, color: C.ink, letterSpacing: -2.4 }}>12</span>
            <span style={{ fontSize: 30, color: C.muted }}>days</span>
          </div>
        </div>
      </div>
      <span style={{ fontSize: 24, fontWeight: 700, color: C.muted, marginTop: 46, letterSpacing: 0.5 }}>TASKS PER DAY</span>
      <div style={{ display: 'flex', alignItems: 'flex-end', gap: 22, height: 300, marginTop: 22 }}>
        {bars.map((h, i) => {
          const g = at(ms, 350 + i * 90, 700);
          return (
            <div key={i} style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'flex-end', flex: 1, height: 300, gap: 12 }}>
              <div style={{ display: 'flex', width: '100%', height: Math.max(6, h * 2.4 * g), borderRadius: 10, backgroundColor: i === 5 ? accent : C.line }} />
              <span style={{ fontSize: 22, color: i === 5 ? C.text : C.muted }}>{days[i]}</span>
            </div>
          );
        })}
      </div>
      <div style={{ display: 'flex', flexDirection: 'column', marginTop: 40 }}>
        {rows.map(([name, count, pct]) => (
          <div key={name} style={{ display: 'flex', alignItems: 'center', padding: '24px 0', borderTop: `2px solid ${C.hair}` }}>
            <span style={{ fontSize: 32, color: C.text, width: 200 }}>{name}</span>
            <div style={{ display: 'flex', flex: 1, height: 10, borderRadius: 5, backgroundColor: C.hair, marginRight: 28 }}>
              <div style={{ display: 'flex', width: `${pct * 100 * at(ms, 700, 900)}%`, height: 10, borderRadius: 5, backgroundColor: C.text }} />
            </div>
            <span style={{ fontSize: 26, color: C.muted, width: 120, textAlign: 'right' }}>{count}</span>
          </div>
        ))}
      </div>
    </Screen>
  );
}

export default function AppStorePreview({
  scenes,
  config,
  appName = 'Daybook',
  accent,
  headlines = ['Your whole day,\none calm list.', 'Plan the week\nin a few taps.', 'See how far\nyou’ve come.'],
}) {
  const b = config.colors;
  const screen = b.card;
  const text = b['card-foreground'];
  const hl = Math.abs(brightness(b.primary) - brightness(screen)) > 0.25 ? b.primary : text;
  Object.assign(C, {
    page: b.background, ink: b.foreground, sub: b['muted-foreground'], screen, text, muted: b['muted-foreground'],
    faint: mix(b['muted-foreground'], screen, 0.3), line: mix(screen, text, 0.12), hair: mix(screen, text, 0.06), card: mix(screen, text, 0.04),
    bezel: mix(brightness(b.background) < brightness(b.foreground) ? b.background : b.foreground, '#ffffff', 0.1),
    check: accent ? '#ffffff' : hl === b.primary ? b['primary-foreground'] : screen,
    // accent prop overrides the brand's primary
    icon: accent || b.primary, mark: accent ? '#ffffff' : b['primary-foreground'],
    hlBg: alpha(accent || hl, 0.12),
  });
  accent = accent || hl;
  const subs = [`${appName} sorts what’s due, so you don’t have to.`, 'Drag tasks into time blocks that fit.', 'Gentle stats that keep you going.'];
  const D = 2700;
  const ms = (frame) => (frame / 30) * 1000;
  return scenes(
    [
      {
        duration: D,
        render: ({ tw, frame }) => (
          <div style={{ ...tw(`ease-in exit-fade-out/${D - 520}/280`), display: 'flex', width: '100%', height: '100%', position: 'relative' }}>
            <Headline tw={tw} text={headlines[0]} sub={subs[0]} />
            <TodayScreen tw={tw} ms={ms(frame)} accent={accent} />
          </div>
        ),
      },
      {
        duration: D,
        render: ({ tw }) => (
          <div style={{ ...tw(`ease-in exit-fade-out/${D - 520}/280`), display: 'flex', width: '100%', height: '100%', position: 'relative' }}>
            <Headline tw={tw} text={headlines[1]} sub={subs[1]} />
            <WeekScreen tw={tw} accent={accent} />
          </div>
        ),
      },
      {
        duration: D,
        render: ({ tw, frame }) => (
          <div style={{ ...tw(`ease-in exit-fade-out/${D - 520}/280`), display: 'flex', width: '100%', height: '100%', position: 'relative' }}>
            <Headline tw={tw} text={headlines[2]} sub={subs[2]} />
            <InsightsScreen tw={tw} ms={ms(frame)} accent={accent} />
          </div>
        ),
      },
    ],
    { background: () => <Device name={appName} accent={accent} />, loop: true, transition: 'fade', transitionDuration: 500 }
  );
}
