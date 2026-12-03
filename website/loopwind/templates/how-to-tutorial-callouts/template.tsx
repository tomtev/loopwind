export const meta = {
  name: 'how-to-tutorial-callouts',
  description: 'A numbered how-to: a step list on the left, and on the right an app window where numbered markers and callout cards point at each control as the schedule panel opens, fills in and saves',
  type: 'video',
  size: { width: 1920, height: 1080 },
  video: { fps: 30, duration: 11 },
  props: {
    kicker: 'string?',
    title: 'string?',
    steps: { type: 'list', label: 'Steps', min: 4, max: 4, optional: true, item: { title: 'string', text: 'string' } },
    recipients: 'string?',
    toast: 'string?',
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

// ── Motion helpers ──────────────────────────────────────────────────────────
const clamp = (v: number) => Math.max(0, Math.min(1, v));
const outCubic = (t: number) => 1 - Math.pow(1 - t, 3);
const inOut = (t: number) => (t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2);
const outBack = (t: number) => { const c1 = 1.7, c3 = c1 + 1; return 1 + c3 * Math.pow(t - 1, 3) + c1 * Math.pow(t - 1, 2); };

const defaultSteps = [
  { title: 'Open the schedule panel', text: 'Click Schedule in the report toolbar.' },
  { title: 'Pick when it goes out', text: 'Choose Weekly, then the day and the time.' },
  { title: 'Add the recipients', text: 'Type an address and press Enter for each person.' },
  { title: 'Save the schedule', text: 'Everyone gets the report every Monday at 9:00.' },
];

// Window geometry (frame pixels)
const WX = 700, WY = 110, WW = 1140, WH = 860;
const PX = 740; // panel x inside the window

export default function HowToTutorialCallouts({
  tw, fit, frame, config,
  kicker = 'How to',
  title = 'Schedule a weekly report',
  steps = defaultSteps,
  recipients = 'maya@harbor.co, leo@harbor.co',
  toast = 'Scheduled every Monday at 9:00',
}) {
  const c = config.colors;
  const t = (frame / meta.video.fps) * 1000;
  const A = hl(c, c.card);
  const onA = A === c.primary ? c['primary-foreground'] : c.background;
  const raised = mix(c.card, c.foreground, 0.05);
  const line = mix(c.card, c.foreground, 0.1);
  const S = [1000, 3200, 5400, 7600]; // step starts
  const RESET = 10200;
  const r = 1 - inOut(clamp((t - RESET) / 600)); // 1 until the loop reset
  const k = (at: number, ms = 400) => clamp((t - at) / ms) * r;
  const active = t < S[0] ? -1 : t >= RESET ? -1 : S.filter((s) => t >= s).length - 1;

  // UI state
  const scheduleOn = k(S[0] + 1250, 200);
  const panel = outCubic(k(S[0] + 1550, 600));
  const weekly = k(S[1] + 500, 200);
  const monday = k(S[1] + 900, 200);
  const time = k(S[1] + 1300, 250);
  const typed = Math.round(recipients.length * clamp((t - S[2] - 500) / 1300) * (r > 0.999 ? 1 : 0));
  const saved = k(S[3] + 600, 200);
  const toastK = k(S[3] + 900, 450);

  // Markers + callouts, in frame pixels (marker = the control's top-left corner)
  const marks = [
    { x: WX + 972, cy: WY + 56, card: WY + 230 },
    { x: WX + PX + 4, cy: WY + 248, card: WY + 248 },
    { x: WX + PX + 4, cy: WY + 570, card: WY + 570 },
    { x: WX + PX + 4, cy: WY + 674, card: WY + 674 },
  ];
  const segs = ['Daily', 'Weekly', 'Monthly'];
  const days = ['M', 'T', 'W', 'T', 'F', 'S', 'S'];
  const shown = recipients.slice(0, typed).split(',').map((s) => s.trim()).filter(Boolean);
  const chipDone = recipients.slice(0, typed).split(',').length - 1;

  return (
    <div style={tw('flex w-full h-full relative overflow-hidden bg-background')}>
      {/* Left: title + numbered steps */}
      <div style={{ display: 'flex', flexDirection: 'column', position: 'absolute', left: 90, top: 140, width: 520, height: 800 }}>
        <span style={{ fontSize: 28, fontWeight: 600, color: A }}>{kicker}</span>
        <div style={tw('flex mt-3 h-[220px] items-start')}>
          <span style={fit(title, { lines: 3, max: 76, min: 40, className: 'font-bold tracking-tight text-foreground leading-tight text-balance' })}>{title}</span>
        </div>
        <div style={tw('flex flex-col mt-10 gap-3')}>
          {steps.slice(0, 4).map((s, i) => {
            const done = k(S[i] + 1900, 250) * (i < 3 ? 1 : clamp((t - S[3] - 1000) / 250));
            const on = i === active;
            return (
              <div key={i} style={{ display: 'flex', alignItems: 'center', gap: 22, padding: '18px 22px', borderRadius: 18, backgroundColor: on ? c.card : 'transparent', border: `1px solid ${on ? c.border : 'transparent'}` }}>
                <div style={{ display: 'flex', width: 46, height: 46, borderRadius: 12, alignItems: 'center', justifyContent: 'center', backgroundColor: on || done > 0.5 ? A : line, flexShrink: 0 }}>
                  {done > 0.5 && !on ? (
                    <svg width="24" height="24" viewBox="0 0 20 20"><path d="M4.5 10.5 L8.5 14.5 L15.5 6" stroke={onA} strokeWidth="2.6" fill="none" strokeLinecap="round" strokeLinejoin="round" /></svg>
                  ) : (
                    <span style={{ fontSize: 22, fontWeight: 700, color: on ? onA : c['muted-foreground'] }}>{i + 1}</span>
                  )}
                </div>
                <span style={{ ...fit(s.title, { width: 400, max: 26, min: 16, className: 'font-semibold' }), color: on ? c.foreground : c['muted-foreground'] }}>{s.title}</span>
              </div>
            );
          })}
        </div>
      </div>

      {/* App window */}
      <div style={{ ...tw('flex flex-col absolute bg-card border border-border overflow-hidden'), left: WX, top: WY, width: WW, height: WH, borderRadius: 26, boxShadow: '0 40px 90px rgba(0,0,0,0.35)' }}>
        {/* Toolbar */}
        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', height: 112, padding: '0 40px', borderBottom: `1px solid ${c.border}` }}>
          <div style={tw('flex flex-col gap-1')}>
            <span style={tw('text-[16px] text-muted-foreground')}>Reports</span>
            <span style={tw('text-[28px] font-bold text-foreground tracking-tight')}>Weekly pipeline</span>
          </div>
          <div style={tw('flex items-center gap-3')}>
            <div style={{ display: 'flex', alignItems: 'center', height: 44, padding: '0 22px', borderRadius: 12, backgroundColor: raised }}>
              <span style={tw('text-[18px] font-medium text-foreground')}>Share</span>
            </div>
            <div style={{ display: 'flex', alignItems: 'center', height: 44, padding: '0 22px', borderRadius: 12, backgroundColor: mix(raised, A, scheduleOn) }}>
              <span style={{ fontSize: 18, fontWeight: 600, color: mix(c.foreground, onA, scheduleOn) }}>Schedule</span>
            </div>
          </div>
        </div>
        {/* Report body: a bar chart and summary rows */}
        <div style={{ display: 'flex', flexDirection: 'column', position: 'absolute', left: 40, top: 150, width: 1060 - 420 * panel, gap: 26 }}>
          <div style={tw('flex gap-4')}>
            {[['Open deals', '148'], ['Pipeline', '$2.4M'], ['Win rate', '31%']].map(([l, v]) => (
              <div key={l} style={{ display: 'flex', flexDirection: 'column', flex: 1, padding: 20, gap: 6, borderRadius: 14, border: `1px solid ${c.border}` }}>
                <span style={tw('text-[15px] text-muted-foreground')}>{l}</span>
                <span style={tw('text-[30px] font-bold text-foreground')}>{v}</span>
              </div>
            ))}
          </div>
          <div style={{ display: 'flex', alignItems: 'flex-end', height: 360, gap: 14, padding: 22, borderRadius: 14, border: `1px solid ${c.border}` }}>
            {[46, 62, 54, 78, 70, 88, 64, 92, 74, 84].map((h, i) => (
              <div key={i} style={{ display: 'flex', flex: 1, height: `${h}%`, borderRadius: 6, backgroundColor: i === 7 ? A : line }} />
            ))}
          </div>
          {['Northwind renewal', 'Kestrel expansion', 'Harbor pilot'].map((n, i) => (
            <div key={n} style={{ display: 'flex', justifyContent: 'space-between', paddingBottom: 14, borderBottom: `1px solid ${c.border}` }}>
              <span style={tw('text-[18px] text-foreground')}>{n}</span>
              <span style={tw('text-[18px] text-muted-foreground')}>{['$84,000', '$52,500', '$19,900', '$12,400'][i]}</span>
            </div>
          ))}
        </div>
        {/* Schedule panel */}
        <div style={{ display: 'flex', flexDirection: 'column', position: 'absolute', left: PX + 420 * (1 - panel), top: 112, width: 400, height: WH - 112, padding: '30px 28px', gap: 0, borderLeft: `1px solid ${c.border}`, backgroundColor: c.card, opacity: panel }}>
          <span style={tw('text-[24px] font-bold text-foreground')}>Schedule delivery</span>
          <span style={tw('text-[16px] text-muted-foreground mt-6')}>Frequency</span>
          <div style={{ display: 'flex', marginTop: 10, padding: 4, borderRadius: 12, backgroundColor: raised, gap: 4 }}>
            {segs.map((s, i) => {
              const on = i === 1 ? weekly : 0;
              return (
                <div key={s} style={{ display: 'flex', flex: 1, height: 40, alignItems: 'center', justifyContent: 'center', borderRadius: 9, backgroundColor: on ? mix(raised, A, on) : 'transparent' }}>
                  <span style={{ fontSize: 16, fontWeight: 600, color: on ? mix(c['muted-foreground'], onA, on) : c['muted-foreground'] }}>{s}</span>
                </div>
              );
            })}
          </div>
          <span style={tw('text-[16px] text-muted-foreground mt-6')}>Day</span>
          <div style={{ display: 'flex', marginTop: 10, gap: 8 }}>
            {days.map((d, i) => {
              const on = i === 0 ? monday : 0;
              return (
                <div key={i} style={{ display: 'flex', width: 42, height: 42, borderRadius: 10, alignItems: 'center', justifyContent: 'center', backgroundColor: mix(raised, A, on), transform: `scale(${i === 0 && on > 0 && on < 1 ? 1 + 0.08 * Math.sin(on * Math.PI) : 1})` }}>
                  <span style={{ fontSize: 16, fontWeight: 600, color: mix(c.foreground, onA, on) }}>{d}</span>
                </div>
              );
            })}
          </div>
          <span style={tw('text-[16px] text-muted-foreground mt-6')}>Time</span>
          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginTop: 10, height: 48, padding: '0 16px', borderRadius: 12, border: `1px solid ${time > 0 ? mix(c.border, A, time) : c.border}` }}>
            <span style={{ fontSize: 18, color: time > 0.5 ? c.foreground : c['muted-foreground'] }}>{time > 0.5 ? '09:00' : 'Select a time'}</span>
            <span style={tw('text-[16px] text-muted-foreground')}>CET</span>
          </div>
          <span style={tw('text-[16px] text-muted-foreground mt-6')}>Recipients</span>
          <div style={{ display: 'flex', flexWrap: 'wrap', alignContent: 'flex-start', marginTop: 10, height: 96, padding: 10, gap: 8, borderRadius: 12, border: `1px solid ${typed > 0 && typed < recipients.length ? A : c.border}` }}>
            {shown.map((m, i) => (
              i < chipDone ? (
                <div key={i} style={{ display: 'flex', alignItems: 'center', height: 32, padding: '0 12px', borderRadius: 8, backgroundColor: raised }}>
                  <span style={tw('text-[15px] text-foreground')}>{m}</span>
                </div>
              ) : (
                <div key={i} style={{ display: 'flex', alignItems: 'center', height: 32, gap: 2 }}>
                  <span style={tw('text-[15px] text-foreground')}>{m}</span>
                  <div style={{ display: 'flex', width: 2, height: 20, backgroundColor: A, opacity: Math.floor(t / 400) % 2 ? 1 : 0.2 }} />
                </div>
              )
            ))}
            {shown.length === 0 ? <span style={tw('text-[15px] text-muted-foreground px-1 pt-1')}>Add people or emails</span> : null}
          </div>
          <div style={{ display: 'flex', marginTop: 28, height: 56, borderRadius: 14, alignItems: 'center', justifyContent: 'center', backgroundColor: A, transform: `scale(${saved > 0 && saved < 1 ? 0.96 : 1})` }}>
            <span style={{ fontSize: 19, fontWeight: 600, color: onA }}>{saved >= 1 ? 'Saved' : 'Save schedule'}</span>
          </div>
          {/* Confirmation */}
          <div style={{ display: 'flex', alignItems: 'center', marginTop: 18, height: 56, padding: '0 18px', gap: 14, borderRadius: 16, backgroundColor: c.foreground, opacity: toastK, transform: `translateY(${(1 - outCubic(toastK)) * 16}px)`, boxShadow: '0 20px 40px rgba(0,0,0,0.3)' }}>
            <svg width="22" height="22" viewBox="0 0 20 20"><path d="M4.5 10.5 L8.5 14.5 L15.5 6" stroke={c.background} strokeWidth="2.6" fill="none" strokeLinecap="round" strokeLinejoin="round" /></svg>
            <span style={{ ...fit(toast, { width: 262, max: 17, min: 12, className: 'font-medium' }), color: c.background }}>{toast}</span>
          </div>
        </div>
      </div>

      {/* Numbered markers + callouts */}
      {marks.map((m, i) => {
        const inK = clamp((t - S[i]) / 450);
        const outK = i === 0 ? clamp((t - S[0] - 1350) / 250) : i < 3 ? clamp((t - S[i + 1] + 250) / 250) : clamp((t - RESET) / 300);
        const vis = inK * (1 - outK);
        if (vis <= 0) return null;
        const pop = outBack(inK);
        const lineK = outCubic(clamp((t - S[i] - 200) / 450));
        const cardK = outCubic(clamp((t - S[i] - 350) / 500));
        const CARD_R = WX + 600; // callout cards end here (over the report body)
        const cardW = 440;
        const cardTop = m.card - 60;
        const lineFrom = CARD_R, lineTo = m.x;
        const rise = Math.abs(m.card - m.cy);
        const hK = rise ? clamp(lineK * 2) : lineK;
        const vK = rise ? clamp(lineK * 2 - 1) : 0;
        return (
          <div key={i} style={{ display: 'flex', position: 'absolute', left: 0, top: 0, width: 1920, height: 1080, opacity: vis }}>
            {/* Connector */}
            <div style={{ display: 'flex', position: 'absolute', left: lineFrom, top: m.card - 1, width: (lineTo - lineFrom + 1.5) * hK, height: 3, borderRadius: 2, backgroundColor: A }} />
            {rise ? (
              <div style={{ display: 'flex', position: 'absolute', left: lineTo - 1.5, top: m.card - rise * vK, width: 3, height: rise * vK, borderRadius: 2, backgroundColor: A }} />
            ) : null}
            {/* Callout card */}
            <div style={{ display: 'flex', flexDirection: 'column', position: 'absolute', left: CARD_R - cardW, top: cardTop, width: cardW, padding: '22px 26px', gap: 6, borderRadius: 18, backgroundColor: raised, border: `1px solid ${c.border}`, boxShadow: '0 24px 50px rgba(0,0,0,0.3)', opacity: cardK, transform: `translateX(${(1 - cardK) * -24}px)` }}>
              <span style={{ fontSize: 17, fontWeight: 600, color: A }}>{`Step ${i + 1}`}</span>
              <span style={fit(steps[i]?.text || '', { width: cardW - 52, lines: 2, max: 24, min: 15, className: 'font-medium text-foreground leading-snug' })}>{steps[i]?.text}</span>
            </div>
            {/* Marker */}
            <div style={{ display: 'flex', position: 'absolute', left: m.x - 22, top: m.cy - 22, width: 44, height: 44, borderRadius: 12, alignItems: 'center', justifyContent: 'center', backgroundColor: A, transform: `scale(${pop})`, boxShadow: '0 8px 20px rgba(0,0,0,0.3)' }}>
              <span style={{ fontSize: 21, fontWeight: 700, color: onA }}>{i + 1}</span>
            </div>
          </div>
        );
      })}
    </div>
  );
}
