export const meta = {
  name: 'short-founder-day-in-life',
  description: 'A 9:16 "day in the life of a founder" short built on clock cuts: an analog clock spins its hands forward to each new time while the digital time flips, and every cut brings a new activity tile and a caption that pops word by word, with a day bar along the bottom tracking from morning to night. Text stays clear of the bottom fifth and right edge where the app buttons sit',
  type: 'video',
  size: { width: 1080, height: 1920 },
  video: { fps: 30, duration: 11 },
  props: {
    hook: 'string?',
    moments: {
      type: 'list',
      label: 'Moments',
      optional: true,
      min: 4,
      max: 6,
      item: { time: 'string', caption: 'string', glyph: { type: 'select', options: ['coffee', 'mail', 'call', 'code', 'chart', 'moon'] } },
    },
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

const HOOK = 1600;
const BEAT = 1500;
const SPIN = 450;

// "6:30" or "18:45" → minutes since midnight
function mins(t) {
  const m = String(t).match(/(\d{1,2}):(\d{2})/);
  return m ? Number(m[1]) * 60 + Number(m[2]) : 0;
}
const fmt = (m) => {
  const h = Math.floor(m / 60) % 24;
  return `${h % 12 === 0 ? 12 : h % 12}:${String(Math.floor(m % 60)).padStart(2, '0')}`;
};

function Glyph({ kind, size, fg }) {
  const s = { stroke: fg, strokeWidth: 1.8, fill: 'none', strokeLinecap: 'round', strokeLinejoin: 'round' };
  const g = {
    coffee: <g {...s}><path d="M5 9 H16 V14 a5 5 0 0 1 -5 5 H10 a5 5 0 0 1 -5 -5 Z" /><path d="M16 10.5 H18 a2.2 2.2 0 0 1 0 4.4 H16" /><path d="M8.5 3.5 C7.8 4.6 9.2 5.4 8.5 6.6 M12 3.5 C11.3 4.6 12.7 5.4 12 6.6" /></g>,
    mail: <g {...s}><rect x="3.5" y="5.5" width="17" height="13" rx="2.5" /><path d="M4.5 7 L12 12.5 L19.5 7" /></g>,
    call: <g {...s}><rect x="3.5" y="6.5" width="12" height="11" rx="2.5" /><path d="M15.5 10.5 L20.5 7.5 V16.5 L15.5 13.5" /></g>,
    code: <g {...s}><path d="M8.5 7.5 L4 12 L8.5 16.5 M15.5 7.5 L20 12 L15.5 16.5 M13.5 5.5 L10.5 18.5" /></g>,
    chart: <g {...s}><path d="M4 19.5 H20" /><path d="M5 15.5 L9.5 11 L13 14 L19.5 6.5" /><path d="M15.5 6.5 H19.5 V10.5" /></g>,
    moon: <g {...s}><path d="M19.5 14.5 A8 8 0 1 1 10 4.5 A6.5 6.5 0 0 0 19.5 14.5 Z" /></g>,
  };
  return (
    <svg width={size} height={size} viewBox="0 0 24 24">
      {g[kind] || g.coffee}
    </svg>
  );
}

export default function ShortFounderDayInLife({
  tw,
  fit,
  config,
  frame,
  hook = 'day in the life of a solo SaaS founder',
  moments = [
    { time: '6:30', caption: 'cold brew and a quick look at overnight signups', glyph: 'coffee' },
    { time: '8:00', caption: 'support inbox to zero before anything else', glyph: 'mail' },
    { time: '11:00', caption: 'two customer calls back to back', glyph: 'call' },
    { time: '14:30', caption: 'shipping the feature they both asked for', glyph: 'code' },
    { time: '18:00', caption: 'MRR check. up 4% this week', glyph: 'chart' },
    { time: '23:15', caption: 'laptop closed. mostly.', glyph: 'moon' },
  ],
}) {
  const c = config.colors;
  const hl = Math.abs(lum(c.primary) - lum(c.background)) > 0.25 ? c.primary : c.foreground;
  const hlFg = hl === c.primary ? c['primary-foreground'] : c.background;
  const capShadow = lum(c.foreground) > 0.5 ? '0 5px 0 rgba(0,0,0,0.55), 0 0 22px rgba(0,0,0,0.45)' : 'none';
  const ms = (frame / 30) * 1000;
  const list = moments.slice(0, 6);
  const n = list.length;
  const endAt = HOOK + n * BEAT;
  const endFade = in2((ms - endAt) / 400);

  const k = ms < HOOK ? -1 : Math.min(n - 1, Math.floor((ms - HOOK) / BEAT));
  const local = k < 0 ? ms : ms - HOOK - k * BEAT;

  // Clock time: spins forward to each moment at the start of its beat
  const first = mins(list[0].time);
  const prevM = k <= 0 ? first - 60 : mins(list[k - 1].time);
  const curM = k < 0 ? first - 60 : mins(list[k].time);
  const spin = k < 0 ? 0 : inOut(local / SPIN);
  const shown = prevM + (curM - prevM) * spin;
  const hourA = ((shown / 60) % 12) * 30;
  const minA = (shown % 60) * 6;

  const R = 190;
  const CX = X0 + R;
  const CY = 470;
  const ticks = Array.from({ length: 12 }, (_, i) => {
    const a = (i / 12) * Math.PI * 2;
    const r1 = R - 26;
    const r2 = R - (i % 3 === 0 ? 58 : 42);
    return <line key={i} x1={R + Math.sin(a) * r1} y1={R - Math.cos(a) * r1} x2={R + Math.sin(a) * r2} y2={R - Math.cos(a) * r2} stroke={i % 3 === 0 ? c['card-foreground'] : c['muted-foreground']} strokeWidth={i % 3 === 0 ? 8 : 5} strokeLinecap="round" />;
  });
  const hand = (a, len, w, col) => <line x1={R} y1={R} x2={R + Math.sin((a * Math.PI) / 180) * len} y2={R - Math.cos((a * Math.PI) / 180) * len} stroke={col} strokeWidth={w} strokeLinecap="round" />;
  const clockIn = back(ms / 450);

  // Day bar: 6:00 to 24:00
  const dayPos = clamp((shown - 360) / (24 * 60 - 360));
  const hookOut = in2((ms - (HOOK - 200)) / 200);

  // Caption for the current moment (or the hook)
  const text = k < 0 ? hook : list[k].caption;
  const words = text.split(' ');
  const st = fit(text, { width: SAFE_W, lines: 3, max: k < 0 ? 112 : 92, min: 44, className: 'font-bold tracking-tight leading-[1.08]' });
  const capStart = k < 0 ? 450 : 180;
  const capLeave = k < 0 ? hookOut : k < n - 1 ? in2((local - (BEAT - 140)) / 140) : 0;
  const punch = k < 0 ? 1 : 1 + 0.06 * (1 - out3(local / 260));

  const tileIn = k < 0 ? 0 : back((local - 60) / 380);

  return (
    <div style={tw('flex w-full h-full bg-background relative overflow-hidden')}>
      <div style={{ ...tw('flex absolute inset-0'), opacity: 1 - endFade }}>
        {/* Clock */}
        <div style={{ ...tw('flex absolute rounded-full bg-card'), left: CX - R, top: CY - R, width: R * 2, height: R * 2, transform: `scale(${clockIn})`, boxShadow: '0 30px 60px rgba(0,0,0,0.3)' }}>
          <svg width={R * 2} height={R * 2} viewBox={`0 0 ${R * 2} ${R * 2}`}>
            {ticks}
            {hand(hourA, R * 0.48, 14, c['card-foreground'])}
            {hand(minA, R * 0.72, 9, hl)}
            <circle cx={R} cy={R} r="14" fill={hl} />
          </svg>
        </div>
        {/* Digital time */}
        <div style={{ ...tw('flex flex-col absolute'), left: CX + R + 50, top: CY - 120, opacity: out3((ms - 150) / 300) }}>
          <span style={{ ...tw('font-bold tracking-tighter leading-none'), fontSize: 150, color: c.foreground, textShadow: capShadow }}>{fmt(shown)}</span>
          <span style={{ ...tw('text-5xl font-bold mt-3'), color: hl }}>{Math.floor(shown / 60) % 24 < 12 ? 'am' : 'pm'}</span>
        </div>

        {/* Activity tile + caption */}
        <div style={{ ...tw('flex flex-col absolute'), left: X0, top: 790, width: SAFE_W, transform: `scale(${punch})`, transformOrigin: '0% 0%' }}>
          {k >= 0 && (
            <div style={{ ...tw('flex items-center justify-center rounded-[44px]'), width: 200, height: 200, backgroundColor: hl, transform: `scale(${tileIn}) rotate(${(1 - tileIn) * -15}deg)`, marginBottom: 48 }}>
              <Glyph kind={list[k].glyph} size={120} fg={hlFg} />
            </div>
          )}
          <div style={{ ...tw('flex flex-wrap'), width: SAFE_W, columnGap: st.fontSize * 0.26, opacity: 1 - capLeave, marginTop: k < 0 ? 120 : 0 }}>
            {words.map((w, i) => {
              const at = capStart + i * 110;
              const t = (local - at) / 180;
              const on = local >= at && local < at + 110 + (i === words.length - 1 ? 350 : 0);
              return (
                <span key={i} style={{ ...st, display: 'flex', color: on ? hl : c.foreground, opacity: t < 0 ? 0 : 1, transform: `scale(${t < 0 ? 0.4 : 0.55 + 0.45 * back(t)})`, textShadow: capShadow }}>
                  {w}
                </span>
              );
            })}
          </div>
        </div>

        {/* Day bar */}
        <div style={{ ...tw('flex flex-col absolute'), left: X0, top: 1420, width: SAFE_W, opacity: out3((ms - 300) / 400) }}>
          <div style={tw('flex h-3 rounded-full bg-muted')}>
            <div style={{ ...tw('flex h-3 rounded-full'), width: `${dayPos * 100}%`, backgroundColor: hl }} />
          </div>
          <div style={tw('flex justify-between mt-4')}>
            {['6am', '12pm', '6pm', '12am'].map((l, i) => (
              <span key={i} style={tw('text-2xl text-muted-foreground')}>{l}</span>
            ))}
          </div>
          <div style={{ ...tw('flex absolute rounded-full'), left: dayPos * SAFE_W - 14, top: -8, width: 28, height: 28, backgroundColor: hl, boxShadow: '0 4px 12px rgba(0,0,0,0.35)' }} />
        </div>
      </div>
    </div>
  );
}
