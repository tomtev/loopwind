export const meta = {
  name: 'short-first-100-users',
  description: 'A 9:16 "how we got our first 100 users" short: a big user counter sits at the top and climbs as a vertical timeline draws downwards, each milestone dot popping with its week, what we did and how many users it brought, while a ring of avatar dots fills towards 100. Captions pop word by word. Text stays clear of the bottom fifth and right edge where the app buttons sit',
  type: 'video',
  size: { width: 1080, height: 1920 },
  video: { fps: 30, duration: 11 },
  props: {
    hook: 'string?',
    goal: 'number?',
    unit: 'string?',
    steps: { type: 'list', label: 'Milestones', optional: true, min: 3, max: 5, item: { when: 'string', what: 'string', users: 'number' } },
    outro: 'string?',
  },
};

const X0 = 64;
const SAFE_W = 930 - X0;

function rgb(c) {
  const h = String(c || '').replace('#', '');
  const f = h.length === 3 ? h.split('').map((x) => x + x).join('') : h.slice(0, 6);
  return [0, 2, 4].map((i) => parseInt(f.slice(i, i + 2), 16) || 0);
}
const lum = (c) => {
  const [r, g, b] = rgb(c);
  return (0.299 * r + 0.587 * g + 0.114 * b) / 255;
};
const clamp = (v) => Math.max(0, Math.min(1, v));
const out3 = (t) => 1 - Math.pow(1 - clamp(t), 3);
const in2 = (t) => Math.pow(clamp(t), 2.2);
const back = (t) => {
  t = clamp(t);
  return 1 + 2.4 * Math.pow(t - 1, 3) + 1.4 * Math.pow(t - 1, 2);
};

const HOOK = 1500;
const STEP = 1700;
const TOP = 650;
const ROW = 196;

export default function ShortFirst100Users({
  tw,
  fit,
  config,
  frame,
  counter,
  hook = 'how we got our first 100 users',
  goal = 100,
  unit = 'users',
  steps = [
    { when: 'Week 1', what: 'DMed 40 people who complained about invoicing', users: 9 },
    { when: 'Week 3', what: 'Wrote one honest post about our pricing', users: 31 },
    { when: 'Week 5', what: 'Answered every question in two founder forums', users: 26 },
    { when: 'Week 7', what: 'Gave customers a link to invite their accountant', users: 34 },
  ],
  outro = 'zero ads. just showing up.',
}) {
  const c = config.colors;
  const hl = Math.abs(lum(c.primary) - lum(c.background)) > 0.25 ? c.primary : c.foreground;
  const hlFg = hl === c.primary ? c['primary-foreground'] : c.background;
  const capShadow = lum(c.foreground) > 0.5 ? '0 5px 0 rgba(0,0,0,0.55), 0 0 22px rgba(0,0,0,0.45)' : 'none';
  const ms = (frame / 30) * 1000;
  const list = steps.slice(0, 5);
  const n = list.length;
  const endAt = HOOK + n * STEP;
  const endFade = in2((ms - 10500) / 450);

  // Running total: each milestone adds its users while its row lands
  const cum = [];
  list.reduce((a, s, i) => ((cum[i] = a + (Number(s.users) || 0)), cum[i]), 0);
  let total = 0;
  let prevTotal = 0;
  const totalAt = (t) => {
    let v = 0;
    list.forEach((s, i) => {
      v += (Number(s.users) || 0) * out3((t - (HOOK + i * STEP + 350)) / 900);
    });
    return Math.round(v);
  };
  total = totalAt(ms);
  prevTotal = totalAt(ms - 33.4);
  const goalN = Math.max(1, Number(goal) || 100);
  const done = total >= goalN || ms > endAt;

  // Hook: big in the middle, then it settles above the counter
  const words = hook.split(' ');
  const st = fit(hook, { width: SAFE_W, lines: 3, max: 104, min: 48, className: 'font-bold tracking-tight leading-[1.06]' });
  const settle = out3((ms - (HOOK - 350)) / 450);
  const hookScale = 1 - 0.5 * settle;
  const hookY = 700 + (200 - 700) * settle;

  // Text size shared by every milestone
  const TX = 150;
  const TW = SAFE_W - TX - 20;
  const whatSize = Math.min(...list.map((s) => fit(s.what, { width: TW, lines: 2, max: 52, min: 28, className: 'font-bold leading-[1.15]' }).fontSize));

  // Timeline line grows to the latest milestone
  const lineTo = (() => {
    let y = 0;
    list.forEach((_, i) => {
      y = Math.max(y, i * ROW * out3((ms - (HOOK + i * STEP)) / 400));
    });
    return y;
  })();

  // Avatar ring: one dot per user, up to 100 dots
  const DOTS = Math.min(100, goalN);
  const lit = Math.round((Math.min(total, goalN) / goalN) * DOTS);
  const RC = 108;

  const outroWords = String(outro || '').split(' ');
  const ost = fit(outro || '', { width: SAFE_W - 40, lines: 2, max: 60, min: 36, className: 'font-bold tracking-tight leading-[1.08]' });
  const outroLocal = ms - (endAt + 100);

  return (
    <div style={tw('flex w-full h-full bg-background relative overflow-hidden')}>
      <div style={{ ...tw('flex absolute inset-0'), opacity: 1 - endFade }}>
        {/* Hook */}
        <div style={{ ...tw('flex flex-wrap absolute'), left: X0, top: hookY, width: SAFE_W, columnGap: st.fontSize * 0.26, transform: `scale(${hookScale})`, transformOrigin: '0% 0%' }}>
          {words.map((w, i) => {
            const t = (ms - (80 + i * 100)) / 180;
            const isNum = /\d/.test(w);
            return (
              <span key={i} style={{ ...st, display: 'flex', color: isNum ? hl : c.foreground, opacity: t < 0 ? 0 : 1, transform: `scale(${t < 0 ? 0.4 : 0.55 + 0.45 * back(t)})`, textShadow: capShadow }}>
                {w}
              </span>
            );
          })}
        </div>

        {/* Counter with avatar ring */}
        <div style={{ ...tw('flex items-center gap-10 absolute'), left: X0, top: 340, opacity: out3((ms - HOOK + 200) / 300) }}>
          <div style={{ ...tw('flex relative'), width: RC * 2 + 24, height: RC * 2 + 24 }}>
            {Array.from({ length: DOTS }, (_, i) => {
              const a = (i / DOTS) * Math.PI * 2 - Math.PI / 2;
              const on = i < lit;
              return (
                <div key={i} style={{ ...tw('flex absolute rounded-full'), width: 12, height: 12, left: RC + 6 + Math.cos(a) * RC, top: RC + 6 + Math.sin(a) * RC, backgroundColor: on ? hl : c.muted, transform: `scale(${on ? 1.15 : 0.8})` }} />
              );
            })}
            <div style={{ ...tw('flex absolute items-center justify-center'), left: 0, top: 0, width: RC * 2 + 24, height: RC * 2 + 24 }}>
              <span style={{ ...tw('text-[64px] font-bold'), color: done ? hl : c.foreground, transform: `scale(${done ? 1 + 0.12 * (1 - out3((ms - endAt) / 400)) : 1})` }}>
                {counter(total, { previous: prevTotal })}
              </span>
            </div>
          </div>
          <div style={tw('flex flex-col')}>
            <span style={{ ...fit(unit, { width: 420, lines: 1, max: 60, min: 30, className: 'font-bold' }), color: c.foreground }}>{unit}</span>
            <span style={tw('text-3xl text-muted-foreground')}>{`of ${goalN}`}</span>
          </div>
        </div>

        {/* Timeline */}
        <div style={{ ...tw('flex absolute rounded-full'), left: X0 + 38, top: TOP + 26, width: 6, height: lineTo, backgroundColor: hl, opacity: 0.5 }} />
        {list.map((s, i) => {
          const local = ms - (HOOK + i * STEP);
          if (local < 0) return null;
          const pop = back(local / 300);
          const rise = out3((local - 120) / 400);
          const gain = Math.round((Number(s.users) || 0) * out3((local - 350) / 900));
          const gainPrev = Math.round((Number(s.users) || 0) * out3((local - 383) / 900));
          return (
            <div key={i} style={{ ...tw('flex absolute'), left: X0, top: TOP + i * ROW, width: SAFE_W, height: ROW }}>
              <div style={{ ...tw('flex absolute rounded-full items-center justify-center'), left: 18, top: 6, width: 46, height: 46, backgroundColor: hl, transform: `scale(${pop})` }}>
                <div style={{ ...tw('flex w-4 h-4 rounded-full'), backgroundColor: hlFg }} />
              </div>
              <div style={{ ...tw('flex flex-col absolute'), left: TX - 50, top: 0, width: TW + 50, opacity: rise, transform: `translateY(${(1 - rise) * 30}px)` }}>
                <div style={tw('flex items-baseline gap-5')}>
                  <span style={tw('text-4xl font-bold text-muted-foreground')}>{s.when}</span>
                  <span style={{ ...tw('text-5xl font-bold'), color: hl }}>{counter(gain, { prefix: '+', previous: gainPrev })}</span>
                </div>
                <span style={{ ...tw('font-bold leading-[1.15] mt-2'), fontSize: whatSize, color: c.foreground }}>{s.what}</span>
              </div>
            </div>
          );
        })}

        {/* Outro caption */}
        {outroLocal > 0 && (
          <div style={{ ...tw('flex flex-wrap absolute'), left: X0, top: TOP + n * ROW + 24, width: SAFE_W, columnGap: ost.fontSize * 0.26 }}>
            {outroWords.map((w, i) => {
              const t = (outroLocal - i * 110) / 180;
              return (
                <span key={i} style={{ ...ost, display: 'flex', color: i === outroWords.length - 1 ? hl : c.foreground, opacity: t < 0 ? 0 : 1, transform: `scale(${t < 0 ? 0.4 : 0.55 + 0.45 * back(t)})`, textShadow: capShadow }}>
                  {w}
                </span>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
}
