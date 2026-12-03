export const meta = {
  name: 'short-before-after-slider',
  description: 'A 9:16 before/after short: two versions of a signup screen sit on top of each other and a finger drags the slider handle back and forth to wipe between the crowded old form and the clean new one, while the caption above switches from the setup to the result, with the lift counting up. The handle ends where it started, so it loops. Text stays clear of the bottom fifth and right edge where the app buttons sit',
  type: 'video',
  size: { width: 1080, height: 1920 },
  video: { fps: 30, duration: 9 },
  props: {
    setup: 'string?',
    resultLabel: 'string?',
    lift: 'number?',
    beforeLabel: 'string?',
    afterLabel: 'string?',
    beforeFields: 'string[]?',
    afterFields: 'string[]?',
    cta: 'string?',
  },
};

const X0 = 64;
const SAFE_W = 930 - X0;

function rgb(c) {
  const h = String(c || '').replace('#', '');
  const f = h.length === 3 ? h.split('').map((x) => x + x).join('') : h.slice(0, 6);
  return [0, 2, 4].map((i) => parseInt(f.slice(i, i + 2), 16) || 0);
}
function mix(a, b, t) {
  const [x, y] = [rgb(a), rgb(b)];
  return '#' + x.map((v, i) => Math.round(v + (y[i] - v) * t).toString(16).padStart(2, '0')).join('');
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

// Screen
const SX = 100;
const SY = 650;
const SW = 800;
const SH = 870;

// Slider keyframes: [ms, position 0..1]; ends where it starts so the video loops
const KEYS = [
  [0, 0.5],
  [900, 0.5],
  [1900, 0.12],
  [2700, 0.12],
  [3900, 0.88],
  [4700, 0.88],
  [5900, 0.3],
  [6500, 0.3],
  [7500, 0.5],
  [9000, 0.5],
];

export default function ShortBeforeAfterSlider({
  tw,
  fit,
  config,
  frame,
  count,
  setup = 'our signup form. before vs after',
  resultLabel = 'more people finished signing up',
  lift = 38,
  beforeLabel = 'Before',
  afterLabel = 'After',
  beforeFields = ['First name', 'Last name', 'Work email', 'Phone', 'Company', 'Company size', 'Role', 'Country', 'Password', 'Confirm password'],
  afterFields = ['Work email', 'Password'],
  cta = 'Create account',
}) {
  const c = config.colors;
  const hl = Math.abs(lum(c.primary) - lum(c.background)) > 0.25 ? c.primary : c.foreground;
  const hlCard = Math.abs(lum(c.primary) - lum(c.card)) > 0.25 ? c.primary : c['card-foreground'];
  const capShadow = lum(c.foreground) > 0.5 ? '0 5px 0 rgba(0,0,0,0.55), 0 0 22px rgba(0,0,0,0.45)' : 'none';
  const ms = (frame / 30) * 1000;

  // Form fields: a step off the card colour so they read in dark brands too
  const field = lum(c.card) < 0.5 ? mix(c.card, c.foreground, 0.1) : c.muted;
  // Slider position
  let pos = 0.5;
  let moving = false;
  for (let i = 0; i < KEYS.length - 1; i++) {
    const [a, pa] = KEYS[i];
    const [b, pb] = KEYS[i + 1];
    if (ms >= a && ms <= b) {
      pos = pa + (pb - pa) * inOut((ms - a) / (b - a));
      moving = pa !== pb;
      break;
    }
  }
  const hx = SW * pos;

  // Old form: everything at once
  const before = (
    <div style={{ ...tw('flex flex-col absolute bg-card'), left: 0, top: 0, width: SW, height: SH, padding: '56px 44px' }}>
      <span style={tw('text-[34px] font-bold text-card-foreground')}>Create your account</span>
      <span style={tw('text-[20px] text-muted-foreground mt-2')}>All fields are required. Please read the terms below.</span>
      <div style={{ ...tw('flex flex-wrap mt-7'), columnGap: 20, rowGap: 16 }}>
        {beforeFields.slice(0, 10).map((f, i) => (
          <div key={i} style={{ ...tw('flex flex-col'), width: (SW - 88 - 20) / 2 }}>
            <span style={tw('text-[19px] text-muted-foreground')}>{f}</span>
            <div style={{ ...tw('flex h-[52px] mt-1 rounded-lg'), backgroundColor: field }} />
          </div>
        ))}
      </div>
      {[0, 1, 2].map((i) => (
        <div key={i} style={tw('flex items-center gap-3 mt-5')}>
          <div style={{ ...tw('flex w-6 h-6 rounded'), backgroundColor: field }} />
          <div style={{ ...tw('flex h-3 rounded-full'), backgroundColor: field, width: [520, 440, 580][i] }} />
        </div>
      ))}
      <div style={{ ...tw('flex mt-8 h-[60px] w-[220px] rounded-lg items-center justify-center'), backgroundColor: field }}>
        <span style={tw('text-[20px] font-bold text-muted-foreground')}>Submit</span>
      </div>
    </div>
  );

  // New form: two fields and one big button
  const after = (
    <div style={{ ...tw('flex flex-col absolute bg-card'), left: 0, top: 0, width: SW, height: SH, padding: '60px 60px' }}>
      <span style={tw('text-[60px] font-bold tracking-tight text-card-foreground leading-none')}>Start free</span>
      <span style={tw('text-[30px] text-muted-foreground mt-4')}>No card. Takes 20 seconds.</span>
      <div style={tw('flex flex-col gap-7 mt-12')}>
        {afterFields.slice(0, 3).map((f, i) => (
          <div key={i} style={tw('flex flex-col')}>
            <span style={tw('text-[28px] font-bold text-card-foreground')}>{f}</span>
            <div style={{ ...tw('flex h-[96px] mt-3 rounded-2xl'), backgroundColor: field }} />
          </div>
        ))}
      </div>
      <div style={{ ...tw('flex mt-10 h-[110px] rounded-2xl items-center justify-center'), backgroundColor: hlCard }}>
        <span style={{ ...fit(cta, { width: SW - 200, lines: 1, max: 40, min: 24, className: 'font-bold' }), color: hlCard === c.primary ? c['primary-foreground'] : c.card }}>{cta}</span>
      </div>
      <span style={tw('text-[26px] text-muted-foreground mt-8 self-center')}>Continue with SSO</span>
    </div>
  );

  // Caption: setup first, then the result with the lift counting up
  const RES = 4500;
  const showRes = ms >= RES;
  const capText = showRes ? resultLabel : setup;
  const words = capText.split(' ');
  const st = fit(capText, { width: SAFE_W, lines: 2, max: 66, min: 36, className: 'font-bold tracking-tight leading-[1.1]' });
  const capLocal = showRes ? ms - RES : ms;
  const capLeave = showRes ? in2((ms - 8650) / 300) : in2((ms - (RES - 180)) / 180);

  return (
    <div style={tw('flex w-full h-full bg-background relative overflow-hidden')}>
      {/* Caption */}
      <div style={{ ...tw('flex flex-col absolute'), left: X0, top: 220, width: SAFE_W, opacity: 1 - capLeave }}>
        {showRes && (
          <div style={{ ...tw('flex font-bold tracking-tighter leading-none'), fontSize: 130, color: hl, transform: `scale(${0.6 + 0.4 * back(capLocal / 300)})`, transformOrigin: '0% 100%', marginBottom: 10 }}>
            {count(Number(lift), { start: RES + 50, duration: 900, prefix: '+', suffix: '%' })}
          </div>
        )}
        <div style={{ ...tw('flex flex-wrap'), width: SAFE_W, columnGap: st.fontSize * 0.26 }}>
          {words.map((w, i) => {
            const at = (showRes ? 250 : 60) + i * 110;
            const t = (capLocal - at) / 180;
            return (
              <span key={i} style={{ ...st, display: 'flex', color: c.foreground, opacity: t < 0 ? 0 : 1, transform: `scale(${t < 0 ? 0.4 : 0.55 + 0.45 * back(t)})`, textShadow: capShadow }}>
                {w}
              </span>
            );
          })}
        </div>
      </div>

      {/* The two screens and the wipe */}
      <div style={{ ...tw('flex absolute rounded-[48px] overflow-hidden'), left: SX, top: SY, width: SW, height: SH, boxShadow: '0 40px 80px rgba(0,0,0,0.3)' }}>
        {before}
        <div style={{ ...tw('flex absolute overflow-hidden'), left: 0, top: 0, width: hx, height: SH }}>{after}</div>
        {/* Corner labels */}
        <div style={{ ...tw('flex absolute px-5 py-2 rounded-xl bg-foreground'), left: 24, top: SH - 80, opacity: clamp((hx - 200) / 60) }}>
          <span style={{ ...fit(afterLabel, { width: 200, lines: 1, max: 28, min: 18, className: 'font-bold' }), color: c.background }}>{afterLabel}</span>
        </div>
        <div style={{ ...tw('flex absolute px-5 py-2 rounded-xl bg-muted-foreground'), right: 24, top: SH - 80, opacity: clamp((SW - hx - 200) / 60) }}>
          <span style={{ ...fit(beforeLabel, { width: 200, lines: 1, max: 28, min: 18, className: 'font-bold' }), color: c.card }}>{beforeLabel}</span>
        </div>
      </div>

      {/* Handle */}
      <div style={{ ...tw('flex absolute bg-foreground'), left: SX + hx - 3, top: SY - 20, width: 6, height: SH + 40, boxShadow: '0 0 20px rgba(0,0,0,0.4)' }} />
      <div style={{ ...tw('flex absolute items-center justify-center rounded-full bg-foreground'), left: SX + hx - 52, top: SY + SH / 2 - 52, width: 104, height: 104, transform: `scale(${moving ? 0.92 : 1})`, boxShadow: '0 12px 30px rgba(0,0,0,0.4)' }}>
        <svg width="60" height="60" viewBox="0 0 24 24">
          <path d="M9 7 L4 12 L9 17 M15 7 L20 12 L15 17" stroke={c.background} strokeWidth="2.6" fill="none" strokeLinecap="round" strokeLinejoin="round" />
        </svg>
      </div>
      {/* Fingertip on the handle while it drags */}
      <div style={{ ...tw('flex absolute rounded-full'), left: SX + hx - 34 + 30, top: SY + SH / 2 - 34 + 40, width: 68, height: 68, backgroundColor: 'rgba(0,0,0,0.35)', border: '4px solid rgba(255,255,255,0.85)', opacity: clamp((ms - 650) / 200) * (1 - clamp((ms - 7600) / 250)) }} />
    </div>
  );
}
