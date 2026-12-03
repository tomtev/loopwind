export const meta = {
  name: 'short-ui-tutorial-circles',
  description: 'A 9:16 how-to short in the circle-and-arrow style: an app screen sits in the middle, and for each step a hand-drawn circle loops around the thing to tap, a curved arrow draws in from the numbered caption, a finger taps it and the screen moves on, through three steps to a success toast. Text stays clear of the bottom fifth and right edge where the app buttons sit',
  type: 'video',
  size: { width: 1080, height: 1920 },
  video: { fps: 30, duration: 10.4 },
  props: {
    app: 'string?',
    steps: 'string[]?',
    done: 'string?',
    toast: 'string?',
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
const inOut = (t) => {
  t = clamp(t);
  return t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2;
};
const back = (t) => {
  t = clamp(t);
  return 1 + 2.4 * Math.pow(t - 1, 3) + 1.4 * Math.pow(t - 1, 2);
};

const STEP = 2400;
// The app screen
const SX = 110;
const SY = 520;
const SW = 780;
const SH = 980;

// A loose, hand-drawn loop around a box: a bit more than one turn, slightly wobbly
function scribble(cx, cy, rx, ry) {
  const pts = [];
  const N = 48;
  for (let i = 0; i <= N; i++) {
    const a = -Math.PI * 0.6 + (i / N) * Math.PI * 2.15;
    const wob = 1 + 0.04 * Math.sin(i * 1.3) + (i / N) * 0.08;
    pts.push([cx + Math.cos(a) * rx * wob, cy + Math.sin(a) * ry * wob]);
  }
  let len = 0;
  for (let i = 1; i < pts.length; i++) len += Math.hypot(pts[i][0] - pts[i - 1][0], pts[i][1] - pts[i - 1][1]);
  return { d: pts.map((p, i) => `${i ? 'L' : 'M'}${p[0].toFixed(1)},${p[1].toFixed(1)}`).join(' '), len };
}

export default function ShortUiTutorialCircles({
  tw,
  fit,
  config,
  frame,
  pointer,
  app = 'Billwise',
  steps = ['Open Reminders', 'Tap New rule', 'Switch on auto-send'],
  done = 'Done. Invoices chase themselves now',
  toast = 'Reminders on · 12 unpaid invoices covered',
}) {
  const c = config.colors;
  const hl = Math.abs(lum(c.primary) - lum(c.background)) > 0.25 ? c.primary : c.foreground;
  const hlCard = Math.abs(lum(c.primary) - lum(c.card)) > 0.25 ? c.primary : c['card-foreground'];
  const hlFg = hl === c.primary ? c['primary-foreground'] : c.background;
  const capShadow = lum(c.foreground) > 0.5 ? '0 5px 0 rgba(0,0,0,0.55), 0 0 22px rgba(0,0,0,0.45)' : 'none';
  const ms = (frame / 30) * 1000;
  const k = Math.min(3, Math.floor(ms / STEP));
  const local = ms - k * STEP;
  const endFade = in2((ms - 10000) / 400);

  // Where to circle on each screen (absolute px)
  const targets = [
    { x: SX + 40, y: SY + 150 + 2 * 116, w: SW - 80, h: 100 },
    { x: SX + SW - 40 - 270, y: SY + 40, w: 270, h: 84 },
    { x: SX + SW - 40 - 140, y: SY + 470, w: 140, h: 84 },
  ];

  // Screen content per step; the screen slides to the next one after each tap
  const slide = k > 0 ? out3(local / 380) : out3(ms / 400);
  const toggleOn = k >= 3 || (k === 2 && local > 1450);

  const Row = ({ label, meta, y, strong = false }) => (
    <div style={{ ...tw('flex items-center justify-between absolute px-8 rounded-3xl'), left: 40, top: y, width: SW - 80, height: 100, backgroundColor: strong ? c.muted : 'transparent' }}>
      <div style={tw('flex items-center gap-5')}>
        <div style={tw('flex w-12 h-12 rounded-2xl bg-muted')} />
        <span style={tw('text-[34px] font-bold text-card-foreground')}>{label}</span>
      </div>
      <span style={tw('text-[30px] text-muted-foreground')}>{meta}</span>
    </div>
  );

  let screen;
  if (k === 0) {
    screen = (
      <div style={tw('flex absolute inset-0')}>
        <span style={{ ...tw('absolute text-[52px] font-bold tracking-tight text-card-foreground'), left: 40, top: 48 }}>{app}</span>
        {[
          ['Invoices', '28'],
          ['Clients', '14'],
          ['Reminders', 'Off'],
          ['Payments', '$18.2k'],
          ['Reports', ''],
          ['Settings', ''],
        ].map(([l, m], i) => (
          <Row key={i} label={l} meta={m} y={150 + i * 116} />
        ))}
      </div>
    );
  } else if (k === 1) {
    screen = (
      <div style={tw('flex absolute inset-0')}>
        <span style={{ ...tw('absolute text-[52px] font-bold tracking-tight text-card-foreground'), left: 40, top: 48 }}>Reminders</span>
        <div style={{ ...tw('flex items-center justify-center absolute rounded-2xl'), left: SW - 40 - 270, top: 40, width: 270, height: 84, backgroundColor: hlCard }}>
          <span style={{ ...tw('text-[32px] font-bold'), color: hlCard === c.primary ? c['primary-foreground'] : c.card }}>+ New rule</span>
        </div>
        <div style={{ ...tw('flex flex-col items-center absolute'), left: 40, top: 300, width: SW - 80 }}>
          <div style={tw('flex w-40 h-40 rounded-[40px] bg-muted')} />
          <span style={tw('text-[40px] font-bold text-card-foreground mt-10')}>No rules yet</span>
          <span style={tw('text-[30px] text-muted-foreground mt-3')}>Unpaid invoices are not being chased</span>
        </div>
      </div>
    );
  } else {
    screen = (
      <div style={tw('flex absolute inset-0')}>
        <span style={{ ...tw('absolute text-[52px] font-bold tracking-tight text-card-foreground'), left: 40, top: 48 }}>New rule</span>
        <span style={{ ...tw('absolute text-[30px] text-muted-foreground'), left: 40, top: 170 }}>Send a reminder after</span>
        <div style={{ ...tw('flex gap-4 absolute'), left: 40, top: 230 }}>
          {['3 days', '7 days', '14 days'].map((d, i) => (
            <div key={i} style={{ ...tw('flex px-8 py-5 rounded-2xl'), backgroundColor: i === 1 ? c['card-foreground'] : c.muted }}>
              <span style={{ ...tw('text-[32px] font-bold'), color: i === 1 ? c.card : c['card-foreground'] }}>{d}</span>
            </div>
          ))}
        </div>
        <div style={{ ...tw('flex items-center justify-between absolute'), left: 40, top: 470, width: SW - 80, height: 84 }}>
          <span style={tw('text-[36px] font-bold text-card-foreground')}>Auto-send</span>
          <div style={{ ...tw('flex rounded-full p-2'), width: 140, height: 84, backgroundColor: toggleOn ? hlCard : c.muted }}>
            <div style={{ ...tw('flex rounded-full'), width: 68, height: 68, backgroundColor: toggleOn ? (hlCard === c.primary ? c['primary-foreground'] : c.card) : c['muted-foreground'], transform: `translateX(${toggleOn ? 56 : 0}px)` }} />
          </div>
        </div>
        <span style={{ ...tw('absolute text-[30px] text-muted-foreground'), left: 40, top: 600, width: SW - 80 }}>Clients get a polite email with a pay link. You get a note when they pay.</span>
      </div>
    );
  }

  // Circle + arrow for the current step
  let marks = null;
  if (k < 3) {
    const t = targets[k];
    const loop = scribble(t.x + t.w / 2, t.y + t.h / 2, t.w / 2 + 34, t.h / 2 + 30);
    const draw = inOut((local - 350) / 550);
    const arrowDraw = inOut((local - 650) / 400);
    const sx = 860;
    const sy = 440;
    const ex = t.x + t.w / 2 + (t.w / 2 + 30) * 0.7;
    const ey = t.y - 30;
    const cx1 = sx + 40;
    const cy1 = (sy + ey) / 2;
    const arrowD = `M${sx},${sy} Q${cx1},${cy1} ${ex},${ey}`;
    const alen = Math.hypot(ex - sx, ey - sy) * 1.15;
    const ang = Math.atan2(ey - cy1, ex - cx1);
    const head = (a) => `${ex + Math.cos(ang + a) * 34},${ey + Math.sin(ang + a) * 34}`;
    const fade = 1 - in2((local - (STEP - 260)) / 260);
    marks = (
      <svg width="1080" height="1920" viewBox="0 0 1080 1920" style={{ position: 'absolute', left: 0, top: 0, opacity: fade }}>
        {draw > 0.01 && <path d={loop.d} stroke={hl} strokeWidth="9" fill="none" strokeLinecap="round" strokeLinejoin="round" strokeDasharray={`${loop.len}`} strokeDashoffset={`${loop.len * (1 - draw)}`} />}
        {arrowDraw > 0.01 && <path d={arrowD} stroke={hl} strokeWidth="8" fill="none" strokeLinecap="round" strokeDasharray={`${alen}`} strokeDashoffset={`${alen * (1 - arrowDraw)}`} />}
        {arrowDraw > 0.95 && <path d={`M${head(Math.PI - 0.5)} L${ex},${ey} L${head(Math.PI + 0.5)}`} stroke={hl} strokeWidth="8" fill="none" strokeLinecap="round" strokeLinejoin="round" />}
      </svg>
    );
  }

  // Caption: numbered step at the top
  const capText = k < 3 ? steps[k] : done;
  const words = capText.split(' ');
  const st = fit(capText, { width: SAFE_W - 130, lines: 2, max: 76, min: 40, className: 'font-bold tracking-tight leading-[1.08]' });
  const capLeave = k < 3 ? in2((local - (STEP - 200)) / 200) : endFade;
  const caption = (
    <div style={{ ...tw('flex items-start gap-6 absolute'), left: X0, top: 250, width: SAFE_W, opacity: 1 - capLeave }}>
      <div style={{ ...tw('flex items-center justify-center rounded-[28px]'), width: 104, height: 104, backgroundColor: hl, transform: `scale(${back(local / 300)})` }}>
        {k < 3 ? (
          <span style={{ ...tw('text-[64px] font-bold leading-none'), color: hlFg }}>{`${k + 1}`}</span>
        ) : (
          <svg width="60" height="60" viewBox="0 0 24 24"><path d="M5 12.5 L10 17.5 L19 7" stroke={hlFg} strokeWidth="3" fill="none" strokeLinecap="round" strokeLinejoin="round" /></svg>
        )}
      </div>
      <div style={{ ...tw('flex flex-wrap flex-1'), columnGap: st.fontSize * 0.26 }}>
        {words.map((w, i) => {
          const at = 100 + i * 120;
          const tt = (local - at) / 180;
          return (
            <span key={i} style={{ ...st, display: 'flex', color: c.foreground, opacity: tt < 0 ? 0 : 1, transform: `scale(${tt < 0 ? 0.4 : 0.55 + 0.45 * back(tt)})`, textShadow: capShadow }}>
              {w}
            </span>
          );
        })}
      </div>
    </div>
  );

  // Success toast on the last beat
  const toastIn = k === 3 ? back((local - 200) / 400) : 0;

  const tapAt = (i) => i * STEP + 1350;
  const tc = (i) => ({ x: targets[i].x + targets[i].w / 2, y: targets[i].y + targets[i].h / 2 });

  return (
    <div style={tw('flex w-full h-full bg-background relative overflow-hidden')}>
      <div style={{ ...tw('flex absolute inset-0'), opacity: 1 - endFade }}>
        <div style={{ ...tw('flex absolute rounded-[48px] bg-card overflow-hidden'), left: SX, top: SY, width: SW, height: SH, boxShadow: '0 40px 80px rgba(0,0,0,0.3)' }}>
          <div style={{ ...tw('flex absolute inset-0'), opacity: slide, transform: `translateX(${(1 - slide) * 120}px)` }}>{screen}</div>
        </div>
        {marks}
        {caption}
        {toastIn > 0 && (
          <div style={{ ...tw('flex items-center gap-5 absolute px-8 py-7 rounded-3xl bg-foreground'), left: SX + 30, top: SY + SH - 200, width: SW - 60, transform: `translateY(${(1 - toastIn) * 80}px)`, opacity: clamp(toastIn * 2), boxShadow: '0 24px 48px rgba(0,0,0,0.35)' }}>
            <div style={{ ...tw('flex w-16 h-16 rounded-full items-center justify-center'), backgroundColor: hl }}>
              <svg width="36" height="36" viewBox="0 0 24 24"><path d="M5 12.5 L10 17.5 L19 7" stroke={hlFg} strokeWidth="3" fill="none" strokeLinecap="round" strokeLinejoin="round" /></svg>
            </div>
            <span style={{ ...fit(toast, { width: SW - 60 - 64 - 84, lines: 2, max: 36, min: 22, className: 'font-bold' }), color: c.background }}>{toast}</span>
          </div>
        )}
        <div style={{ ...tw('flex absolute inset-0'), opacity: clamp((ms - 700) / 250) * (1 - clamp((ms - tapAt(2) - 400) / 300)) }}>
        {pointer(
            [
              { x: 700, y: 1600 },
              { x: 700, y: 1600, at: 800 },
              { x: tc(0).x + 120, y: tc(0).y + 20, at: tapAt(0), click: true },
              { x: tc(1).x, y: tc(1).y, at: tapAt(1), click: true },
              { x: tc(2).x, y: tc(2).y, at: tapAt(2), click: true },
              { x: 760, y: 1750, at: tapAt(2) + 700 },
            ],
            { type: 'touch', size: 48 }
          )}
        </div>
      </div>
    </div>
  );
}
