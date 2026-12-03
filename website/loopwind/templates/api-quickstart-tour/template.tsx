export const meta = {
  name: 'api-quickstart-tour',
  description: 'An API quickstart in three numbered steps: the install command types into a terminal, the client is set up in an editor, the request runs and a JSON response streams into the panel below',
  type: 'video',
  size: { width: 1920, height: 1080 },
  video: { fps: 30, duration: 11 },
  props: {
    product: 'string?',
    headline: 'string?',
    steps: { type: 'list', label: 'Steps', min: 3, max: 3, optional: true, item: { title: 'string', detail: 'string' } },
    install: 'string?',
    fileName: 'string?',
    status: 'string?',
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

const defaultSteps = [
  { title: 'Install the SDK', detail: 'One package, no native dependencies.' },
  { title: 'Add your API key', detail: 'Create a key in the dashboard and keep it in an env var.' },
  { title: 'Send your first message', detail: 'One call. The response tells you where it went.' },
];

// Code lines: [text, kind] pieces per line. Kinds: k keyword, s string, f function, p plain, c comment
const SETUP = [
  [['import', 'k'], [' { Relay } ', 'p'], ['from', 'k'], [" '@relay/sdk'", 's']],
  [],
  [['const', 'k'], [' relay = ', 'p'], ['new', 'k'], [' Relay', 'f'], ['({ apiKey: process.env.', 'p'], ['RELAY_KEY', 'f'], [' })', 'p']],
];
const REQUEST = [
  [],
  [['const', 'k'], [' msg = ', 'p'], ['await', 'k'], [' relay.messages.', 'p'], ['send', 'f'], ['({', 'p']],
  [['  to: ', 'p'], ["'+1 415 555 0182'", 's'], [',', 'p']],
  [['  body: ', 'p'], ["'Your table for two is ready.'", 's'], [',', 'p']],
  [['})', 'p']],
];
const RESPONSE = [
  ['{', ''],
  ['  "id"', '"msg_8fK2a9QpL"'],
  ['  "status"', '"delivered"'],
  ['  "to"', '"+1 415 555 0182"'],
  ['  "segments"', '1'],
  ['  "latency_ms"', '142'],
  ['}', ''],
];

export default function ApiQuickstartTour({
  tw, fit, pointer, frame, config,
  product = 'Relay',
  headline = 'Send your first message in three steps',
  steps = defaultSteps,
  install = 'npm install @relay/sdk',
  fileName = 'send.ts',
  status = '200 OK',
}) {
  const c = config.colors;
  const t = (frame / meta.video.fps) * 1000;
  const A = hl(c, c.card);
  const onA = onHl(c, c.card);
  const editor = c.card;
  const chrome = mix(c.card, c.background, 0.5);
  const term = mix(c.card, c.background, 0.7);
  const kindColor: Record<string, string> = {
    k: A,
    s: mix(c.foreground, A, 0.45),
    f: c.foreground,
    p: mix(c['muted-foreground'], c.foreground, 0.45),
    c: c['muted-foreground'],
  };

  // Timeline
  const STEP_AT = [400, 2700, 5100];
  const DONE_AT = [2500, 4900, 8400];
  const TYPE_INSTALL = 700, CHAR = 34;
  const SETUP_AT = 2900, REQ_AT = 5200, LINE_CHAR = 14;
  const RUN = 7600, RESP_AT = 7950;
  const RESET = 10000;
  const reset = inOut(clamp((t - RESET) / 700));
  const fade = 1 - reset;

  const active = t < STEP_AT[1] ? 0 : t < STEP_AT[2] ? 1 : 2;

  // Type one line list starting at a time; returns per-line visible char counts
  const typed = (lines: any[], at: number) => {
    let clock = at;
    return lines.map((pieces) => {
      const len = pieces.reduce((s: number, p: any) => s + p[0].length, 0);
      const start = clock;
      clock += Math.max(120, len * LINE_CHAR) + 80;
      return { n: Math.max(0, Math.min(len, Math.floor((t - start) / LINE_CHAR))), len, start };
    });
  };
  const setupT = typed(SETUP, SETUP_AT);
  const reqT = typed(REQUEST, REQ_AT);

  const Line = ({ pieces, n, num, caret }: any) => {
    let left = n;
    return (
      <div style={{ display: 'flex', height: 42, alignItems: "center" }}>
        <span style={{ width: 54, fontSize: 20, color: mix(c['muted-foreground'], c.card, 0.35), fontFamily: 'monospace' }}>{num}</span>
        {pieces.map((p: any, k: number) => {
          const s = p[0].slice(0, Math.max(0, left));
          left -= p[0].length;
          return s ? <span key={k} style={{ fontSize: 25, fontFamily: "monospace", whiteSpace: "pre", color: kindColor[p[1]] }}>{s}</span> : null;
        })}
        {caret ? <div style={{ display: 'flex', width: 3, height: 26, marginLeft: 2, backgroundColor: A }} /> : null}
      </div>
    );
  };

  const allLines = [
    ...SETUP.map((p, i) => ({ pieces: p, ...setupT[i] })),
    ...REQUEST.map((p, i) => ({ pieces: p, ...reqT[i] })),
  ];
  // Caret on the line being typed
  const typingIdx = allLines.findIndex((l) => t >= l.start && l.n < l.len);
  const blink = Math.floor(t / 450) % 2 === 0;

  const installN = Math.max(0, Math.min(install.length, Math.floor((t - TYPE_INSTALL) / CHAR)));
  const installed = clamp((t - (TYPE_INSTALL + install.length * CHAR + 400)) / 300);

  const runOn = t >= REQ_AT && t < RESET + 350;
  const runPress = t >= RUN && t < RUN + 150;
  const running = t >= RUN && t < RESP_AT;
  const respShown = clamp((t - RESP_AT) / 250);

  // Layout (canvas px)
  const LX = 120, RX = 760, RW = 1040;
  const ED_Y = 110, ED_H = 580, RS_Y = 716, RS_H = 334;
  const runBtn = { x: RX + RW - 92, y: ED_Y + 32 };

  return (
    <div style={tw('flex w-full h-full relative bg-background')}>
      {/* Left: steps */}
      <div style={{ display: 'flex', flexDirection: 'column', position: 'absolute', left: LX, top: 110, width: 560, height: 900 }}>
        <div style={tw('flex items-center gap-3')}>
          <div style={{ display: 'flex', width: 30, height: 30, borderRadius: 9, backgroundColor: A, alignItems: 'center', justifyContent: 'center' }}>
            <div style={{ display: 'flex', width: 14, height: 4, borderRadius: 2, backgroundColor: onA }} />
          </div>
          <span style={tw('text-[26px] font-bold text-foreground tracking-tight')}>{product}</span>
          <span style={tw('text-[26px] text-muted-foreground')}>Quickstart</span>
        </div>
        <div style={{ display: 'flex', width: 560, height: 260, marginTop: 40, alignItems: 'flex-start' }}>
          <span style={fit(headline, { width: 560, height: 260, lines: 3, max: 80, min: 34, className: 'font-bold tracking-tight leading-tight text-foreground text-balance' })}>{headline}</span>
        </div>
        <div style={{ display: 'flex', flexDirection: 'column', marginTop: 40, gap: 14, position: 'relative' }}>
          {steps.slice(0, 3).map((s, i) => {
            const on = i === active && fade > 0.5;
            const done = clamp((t - DONE_AT[i]) / 300) * fade;
            const lit = clamp((t - STEP_AT[i]) / 300) * (i === active ? 1 : 0) * fade;
            return (
              <div key={i} style={{ display: 'flex', gap: 22, padding: '22px 24px', borderRadius: 20, backgroundColor: mix(c.background, mix(c.card, c.foreground, 0.04), lit), border: `1px solid ${mix(c.background, c.border, lit)}` }}>
                <div style={{ display: 'flex', position: 'relative', width: 44, height: 44, flexShrink: 0 }}>
                  <div style={{ display: 'flex', position: 'absolute', inset: 0, borderRadius: 22, backgroundColor: mix(mix(c.card, c.foreground, 0.1), A, lit), alignItems: 'center', justifyContent: 'center' }}>
                    <span style={{ fontSize: 20, fontWeight: 700, color: lit > 0.5 ? onA : c['muted-foreground'] }}>{i + 1}</span>
                  </div>
                  <div style={{ display: 'flex', position: 'absolute', inset: 0, borderRadius: 22, backgroundColor: A, alignItems: 'center', justifyContent: 'center', transform: `scale(${done > 0 ? outBack(done) : 0})` }}>
                    <svg width="22" height="22" viewBox="0 0 20 20"><path d="M4.5 10.5 L8.5 14.5 L15.5 6" stroke={onA} strokeWidth="2.6" fill="none" strokeLinecap="round" strokeLinejoin="round" /></svg>
                  </div>
                </div>
                <div style={{ display: 'flex', flexDirection: 'column', flex: 1, gap: 6 }}>
                  <span style={{ ...fit(s.title, { width: 440, max: 30, min: 18, className: "font-semibold tracking-tight" }), color: on || done > 0.5 ? c.foreground : c['muted-foreground'] }}>{s.title}</span>
                  <span style={{ ...fit(s.detail, { width: 440, lines: 2, max: 20, min: 14, className: 'leading-snug' }), color: c['muted-foreground'] }}>{s.detail}</span>
                </div>
              </div>
            );
          })}
        </div>
      </div>

      {/* Editor */}
      <div style={{ display: 'flex', flexDirection: 'column', position: 'absolute', left: RX, top: ED_Y, width: RW, height: ED_H, borderRadius: 22, backgroundColor: editor, border: `1px solid ${c.border}`, overflow: 'hidden', boxShadow: '0 30px 60px rgba(0,0,0,0.25)' }}>
        <div style={{ display: 'flex', alignItems: 'center', height: 64, padding: '0 22px', gap: 10, backgroundColor: chrome, borderBottom: `1px solid ${c.border}` }}>
          {[0, 1, 2].map((k) => <div key={k} style={{ display: 'flex', width: 13, height: 13, borderRadius: 7, backgroundColor: mix(c.card, c.foreground, 0.2) }} />)}
          <div style={{ display: 'flex', alignItems: 'center', height: 64, marginLeft: 20, padding: '0 20px', backgroundColor: editor, borderLeft: `1px solid ${c.border}`, borderRight: `1px solid ${c.border}` }}>
            <span style={{ fontSize: 19, color: c.foreground, fontFamily: 'monospace' }}>{fileName}</span>
          </div>
          <div style={tw('flex flex-1')} />
          <div style={{ display: 'flex', alignItems: 'center', gap: 10, height: 42, padding: '0 20px', borderRadius: 11, backgroundColor: runOn ? A : mix(c.card, c.foreground, 0.08), transform: `scale(${runPress ? 0.93 : 1})` }}>
            <svg width="14" height="16" viewBox="0 0 14 16"><path d="M1 1 L13 8 L1 15 Z" fill={runOn ? onA : c['muted-foreground']} /></svg>
            <span style={{ fontSize: 18, fontWeight: 600, color: runOn ? onA : c['muted-foreground'] }}>Run</span>
          </div>
        </div>
        <div style={{ display: 'flex', flexDirection: 'column', flex: 1, padding: '22px 28px', opacity: fade }}>
          {allLines.map((l, i) => (
            <Line key={i} pieces={l.pieces} n={l.n} num={t >= l.start ? i + 1 : ''} caret={i === typingIdx && blink} />
          ))}
        </div>
        {/* Terminal strip */}
        <div style={{ display: 'flex', flexDirection: 'column', height: 120, padding: '18px 28px', gap: 10, backgroundColor: term, borderTop: `1px solid ${c.border}` }}>
          <div style={{ display: 'flex', alignItems: 'center', opacity: fade }}>
            <span style={{ fontSize: 22, fontFamily: 'monospace', color: A, whiteSpace: 'pre' }}>{'$ '}</span>
            <span style={{ fontSize: 22, fontFamily: 'monospace', color: c.foreground, whiteSpace: 'pre' }}>{install.slice(0, installN)}</span>
            {t > 300 && installN < install.length && blink ? <div style={{ display: 'flex', width: 12, height: 24, marginLeft: 2, backgroundColor: c.foreground }} /> : null}
          </div>
          <div style={{ display: 'flex', alignItems: 'center', gap: 12, opacity: installed * fade, transform: `translateY(${(1 - outCubic(installed)) * 8}px)` }}>
            <svg width="18" height="18" viewBox="0 0 20 20"><path d="M4.5 10.5 L8.5 14.5 L15.5 6" stroke={A} strokeWidth="3" fill="none" strokeLinecap="round" strokeLinejoin="round" /></svg>
            <span style={{ fontSize: 20, fontFamily: 'monospace', color: c['muted-foreground'] }}>added 1 package in 1.2s</span>
          </div>
        </div>
      </div>

      {/* Response panel */}
      <div style={{ display: 'flex', flexDirection: 'column', position: 'absolute', left: RX, top: RS_Y, width: RW, height: RS_H, borderRadius: 22, backgroundColor: mix(c.card, c.background, 0.35), border: `1px solid ${c.border}`, overflow: 'hidden' }}>
        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', height: 56, padding: '0 26px', borderBottom: `1px solid ${c.border}` }}>
          <span style={{ fontSize: 19, fontWeight: 600, color: c.foreground }}>Response</span>
          <div style={{ display: 'flex', alignItems: 'center', gap: 12, opacity: respShown * fade }}>
            <div style={{ display: 'flex', alignItems: 'center', height: 30, padding: '0 12px', borderRadius: 8, backgroundColor: A }}>
              <span style={{ fontSize: 16, fontWeight: 700, color: onA, fontFamily: 'monospace' }}>{status}</span>
            </div>
            <span style={{ fontSize: 17, color: c['muted-foreground'], fontFamily: 'monospace' }}>142 ms</span>
          </div>
        </div>
        <div style={{ display: 'flex', flex: 1, position: 'relative', padding: '14px 28px' }}>
          {/* Placeholder, then a spinner while running */}
          <div style={{ display: 'flex', position: 'absolute', left: 0, top: 0, right: 0, bottom: 0, alignItems: 'center', justifyContent: 'center', gap: 14, opacity: t < RESET ? 1 - respShown : reset }}>
            {running ? (
              <div style={{ display: 'flex', width: 26, height: 26, borderRadius: 13, border: `3px solid ${mix(c.card, c.foreground, 0.15)}`, borderTopColor: A, transform: `rotate(${(t / 2.2) % 360}deg)` }} />
            ) : null}
            <span style={{ fontSize: 20, color: c['muted-foreground'] }}>{running ? 'Sending request…' : 'Run the request to see the response'}</span>
          </div>
          <div style={{ display: 'flex', flexDirection: 'column', opacity: fade }}>
            {RESPONSE.map(([k, v], i) => {
              const a = clamp((t - RESP_AT - i * 110) / 260);
              if (a <= 0) return null;
              return (
                <div key={i} style={{ display: 'flex', height: 34, alignItems: "center", opacity: a, transform: `translateX(${(1 - outCubic(a)) * -12}px)` }}>
                  <span style={{ fontSize: 22, fontFamily: "monospace", whiteSpace: "pre", color: v ? kindColor.f : kindColor.p }}>{k}</span>
                  {v ? <span style={{ fontSize: 22, fontFamily: "monospace", whiteSpace: "pre", color: kindColor.p }}>{': '}</span> : null}
                  {v ? <span style={{ fontSize: 22, fontFamily: "monospace", whiteSpace: "pre", color: v.startsWith('"') ? kindColor.s : A }}>{v}</span> : null}
                  {v && i < RESPONSE.length - 2 ? <span style={{ fontSize: 20, fontFamily: 'monospace', color: kindColor.p }}>,</span> : null}
                </div>
              );
            })}
          </div>
        </div>
      </div>

      {pointer([
        { x: 1780, y: 980 },
        { x: runBtn.x, y: runBtn.y, at: RUN, click: true },
        { x: 1780, y: 980, at: 9000 },
      ], { size: 34 })}
    </div>
  );
}
