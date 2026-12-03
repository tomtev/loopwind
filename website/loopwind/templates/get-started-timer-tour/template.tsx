export const meta = {
  name: 'get-started-timer-tour',
  description: 'A “get started in 60 seconds” tour: a dial timer races toward a minute while five setup steps tick off at their timestamps, then it stops on the finish time with seconds to spare',
  type: 'video',
  size: { width: 1080, height: 1350 },
  video: { fps: 30, duration: 10 },
  props: {
    product: 'string?',
    headline: 'string?',
    steps: { type: 'list', label: 'Steps', min: 3, max: 5, optional: true, item: { title: 'string', seconds: 'number' } },
    doneLabel: 'string?',
    spareLabel: 'string?',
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
const outBack = (t: number) => { const c1 = 1.6, c3 = c1 + 1; return 1 + c3 * Math.pow(t - 1, 3) + c1 * Math.pow(t - 1, 2); };

const defaultSteps = [
  { title: 'Create your account', seconds: 6 },
  { title: 'Name your workspace', seconds: 15 },
  { title: 'Connect your store', seconds: 27 },
  { title: 'Pick an email template', seconds: 39 },
  { title: 'Send your first campaign', seconds: 52 },
];

const fmt = (s: number) => `${Math.floor(s / 60)}:${String(Math.floor(s % 60)).padStart(2, '0')}`;

export default function GetStartedTimerTour({
  tw, fit, frame, config,
  product = 'Postal',
  headline = 'Get started in 60 seconds',
  steps = defaultSteps,
  doneLabel = 'Done in',
  spareLabel = 'seconds to spare',
}) {
  const c = config.colors;
  const t = (frame / meta.video.fps) * 1000;
  const A = hl(c, c.background);
  const onA = onHl(c, c.card);
  const Ac = hl(c, c.card);
  const track = mix(c.background, c.foreground, 0.08);

  const list = steps.slice(0, 5);
  const finish = Math.min(60, Math.max(...list.map((s) => s.seconds)));

  // The clock runs fast: 0 → finish over RUN ms, eased at both ends
  const T0 = 500, RUN = 6600;
  const RESET = 9150, RESET_MS = 750;
  const runP = clamp((t - T0) / RUN);
  const eased = runP < 0.08 ? (runP / 0.08) * (runP / 0.08) * 0.04 : runP > 0.92 ? 1 - Math.pow((1 - runP) / 0.08, 2) * 0.04 : 0.04 + (runP - 0.08) / 0.84 * 0.92;
  const unwind = inOut(clamp((t - RESET) / RESET_MS));
  const sec = finish * eased * (1 - unwind);
  const stopped = clamp((t - (T0 + RUN)) / 400) * (1 - clamp((t - RESET) / 250));

  // Dial
  const R = 210, SWD = 26, CX = 540, CY = 500, C = 2 * Math.PI * R;
  const frac = sec / 60;
  const pulse = stopped > 0 ? 1 + 0.06 * Math.sin(clamp((t - (T0 + RUN)) / 600) * Math.PI) : 1;

  const digits = fmt(sec).split('');
  const spare = Math.max(0, 60 - finish);

  return (
    <div style={tw('flex w-full h-full relative bg-background')}>
      {/* Header */}
      <div style={{ display: 'flex', flexDirection: 'column', position: 'absolute', left: 90, top: 72, width: 900, alignItems: 'center' }}>
        <div style={tw('flex items-center gap-3')}>
          <div style={{ display: 'flex', width: 28, height: 28, borderRadius: 14, backgroundColor: A, alignItems: 'center', justifyContent: 'center' }}>
            <div style={{ display: 'flex', width: 10, height: 10, borderRadius: 2, backgroundColor: onHl(c, c.background) }} />
          </div>
          <span style={{ fontSize: 26, fontWeight: 700, color: c.foreground, letterSpacing: -0.5 }}>{product}</span>
        </div>
        <div style={{ display: 'flex', width: 900, height: 84, marginTop: 14, justifyContent: 'center' }}>
          <span style={{ ...fit(headline, { width: 900, height: 84, max: 68, min: 32, className: 'font-bold tracking-tight' }), color: c.foreground }}>{headline}</span>
        </div>
      </div>

      {/* Dial */}
      <div style={{ display: 'flex', position: 'absolute', left: CX - R - 40, top: CY - R - 40, width: (R + 40) * 2, height: (R + 40) * 2, alignItems: 'center', justifyContent: 'center' }}>
        <svg width={(R + 40) * 2} height={(R + 40) * 2} viewBox={`0 0 ${(R + 40) * 2} ${(R + 40) * 2}`} style={{ position: 'absolute', left: 0, top: 0 }}>
          {/* minute ticks */}
          {Array.from({ length: 60 }).map((_, k) => {
            const a = (k / 60) * Math.PI * 2 - Math.PI / 2;
            const big = k % 5 === 0;
            const r1 = R + 24, r2 = R + (big ? 36 : 30);
            const m = R + 40;
            return <line key={k} x1={m + Math.cos(a) * r1} y1={m + Math.sin(a) * r1} x2={m + Math.cos(a) * r2} y2={m + Math.sin(a) * r2} stroke={k / 60 <= frac && frac > 0 ? A : mix(c.background, c.foreground, big ? 0.3 : 0.15)} strokeWidth={big ? 3 : 2} strokeLinecap="round" />;
          })}
          <circle cx={R + 40} cy={R + 40} r={R} stroke={track} strokeWidth={SWD} fill="none" />
          {frac > 0.002 ? (
            <circle cx={R + 40} cy={R + 40} r={R} stroke={A} strokeWidth={SWD} fill="none" strokeLinecap="round" strokeDasharray={`${C * frac} ${C}`} transform={`rotate(-90 ${R + 40} ${R + 40})`} />
          ) : null}
        </svg>
        {/* Step markers on the ring */}
        {list.map((s, k) => {
          const a = (s.seconds / 60) * Math.PI * 2 - Math.PI / 2;
          const hit = sec >= s.seconds;
          const pop = hit ? outBack(clamp((sec - s.seconds) / 3)) : 0;
          const m = R + 40;
          return (
            <div key={k} style={{ display: 'flex', position: 'absolute', left: m + Math.cos(a) * R - 9, top: m + Math.sin(a) * R - 9, width: 18, height: 18, borderRadius: 9, backgroundColor: hit ? onHl(c, c.background) : mix(c.background, c.foreground, 0.35), transform: `scale(${hit ? 0.8 + 0.2 * pop : 0.7})` }} />
          );
        })}
        {/* Readout */}
        <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', transform: `scale(${pulse})` }}>
          <div style={{ display: "flex", position: "relative", width: 360, height: 34 }}>
            <div style={{ display: "flex", position: "absolute", left: 0, top: 0, width: 360, justifyContent: "center", opacity: 1 - stopped }}><span style={{ fontSize: 26, color: c["muted-foreground"] }}>of 60 seconds</span></div>
            <div style={{ display: "flex", position: "absolute", left: 0, top: 0, width: 360, justifyContent: "center", opacity: stopped }}><span style={{ fontSize: 26, fontWeight: 600, color: A }}>{doneLabel}</span></div>
          </div>
          <div style={{ display: 'flex', marginTop: 4 }}>
            {digits.map((d, k) => (
              <span key={k} style={{ display: 'flex', justifyContent: 'center', width: d === ':' ? 40 : 84, fontSize: 140, fontWeight: 700, letterSpacing: -4, lineHeight: 1, color: c.foreground }}>{d}</span>
            ))}
          </div>
          <div style={{ display: 'flex', height: 34, marginTop: 8, opacity: stopped, transform: `translateY(${(1 - outCubic(stopped)) * 10}px)` }}>
            <span style={{ fontSize: 24, color: c['muted-foreground'] }}>{`${spare} ${spareLabel}`}</span>
          </div>
        </div>
      </div>

      {/* Steps */}
      <div style={{ ...tw('flex flex-col absolute bg-card border border-border'), left: 90, top: 800, width: 900, height: 490, borderRadius: 28, padding: '14px 14px' }}>
        {list.map((s, k) => {
          const prevSec = k === 0 ? 0 : list[k - 1].seconds;
          const hit = sec >= s.seconds;
          const k01 = hit ? Math.max(clamp((sec - s.seconds) / 2.5), s.seconds >= finish ? stopped : 0) : 0;
          const running = !hit && sec >= prevSec && sec > 0 && t < RESET;
          const prog = running ? clamp((sec - prevSec) / (s.seconds - prevSec)) : 0;
          return (
            <div key={k} style={{ display: 'flex', flexDirection: 'column', flex: 1, justifyContent: 'center', padding: '0 24px', borderRadius: 18, backgroundColor: running ? mix(c.card, c.foreground, 0.05) : c.card, position: 'relative', overflow: 'hidden' }}>
              <div style={tw('flex items-center gap-5')}>
                <div style={{ display: 'flex', position: 'relative', width: 38, height: 38 }}>
                  <div style={{ display: 'flex', position: 'absolute', inset: 0, borderRadius: 19, border: `2px solid ${running ? Ac : c.border}` }} />
                  <div style={{ display: 'flex', position: 'absolute', inset: 0, borderRadius: 19, backgroundColor: Ac, alignItems: 'center', justifyContent: 'center', transform: `scale(${hit ? outBack(k01) : 0})` }}>
                    <svg width="20" height="20" viewBox="0 0 20 20"><path d="M4.5 10.5 L8.5 14.5 L15.5 6" stroke={onA} strokeWidth="2.8" fill="none" strokeLinecap="round" strokeLinejoin="round" /></svg>
                  </div>
                </div>
                <div style={{ display: 'flex', flex: 1 }}>
                  <span style={{ ...fit(s.title, { width: 600, max: 30, min: 18, className: 'font-semibold tracking-tight' }), color: hit || running ? c.foreground : c['muted-foreground'] }}>{s.title}</span>
                </div>
                <span style={{ fontSize: 26, fontWeight: 600, color: hit ? Ac : c['muted-foreground'] }}>{fmt(s.seconds)}</span>
              </div>
              {running ? (
                <div style={{ display: 'flex', position: 'absolute', left: 24, right: 24, bottom: 10, height: 4, borderRadius: 2, backgroundColor: mix(c.card, c.foreground, 0.08) }}>
                  <div style={{ display: 'flex', width: `${prog * 100}%`, height: 4, borderRadius: 2, backgroundColor: Ac }} />
                </div>
              ) : null}
            </div>
          );
        })}
      </div>
    </div>
  );
}
