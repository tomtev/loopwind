export const meta = {
  name: 'showcase-video',
  description: 'Title card, then a product screenshot with camera zooms into details, callout labels and a results summary',
  type: 'video',
  size: { width: 1200, height: 630 },
  // 2600 + (2600 − 700 push) + 3 × 2600 + 4200 = 16500ms
  video: { fps: 30, duration: 16.5 },
  props: {
    studio: 'string?',
    number: 'string?',
    customer: 'string?',
    summary: 'string?',
    screenshot: 'string?',
    url: 'string?',
    headline: 'string?',
    details: '{x: number, y: number, w: number, h: number, title: string, text?: string}[]?',
    results: { type: 'list', label: 'Results', optional: true, min: 1, max: 6, item: { value: 'string', label: 'string' } },
  },
};

// Colour helpers for the loopwind.json tokens (hex)
function rgb(c) {
  const h = String(c || '').replace('#', '');
  const f = h.length === 3 ? h.split('').map((x) => x + x).join('') : h.slice(0, 6);
  return [0, 2, 4].map((i) => parseInt(f.slice(i, i + 2), 16) || 0);
}
function mix(a, b, t) {
  const [x, y] = [rgb(a), rgb(b)];
  return '#' + x.map((v, i) => Math.round(v + (y[i] - v) * t).toString(16).padStart(2, '0')).join('');
}
const brightness = (c) => {
  const [r, g, b] = rgb(c);
  return (0.299 * r + 0.587 * g + 0.114 * b) / 255;
};

// Palette from loopwind.json. Designed dark: the darker of background/foreground is the canvas, primary the accent.
// The mock app below stands in for a customer screenshot, so it keeps its own neutral light palette.
let INK, PAPER, MUTED, RULE, ACCENT;
function setBrand(c) {
  const [canvas, ink] = brightness(c.background) <= brightness(c.foreground) ? [c.background, c.foreground] : [c.foreground, c.background];
  // primary unless it is too close to the canvas, then the text color
  const hl = Math.abs(brightness(c.primary) - brightness(canvas)) > 0.25 ? c.primary : ink;
  INK = canvas;
  PAPER = ink;
  MUTED = mix(canvas, ink, 0.55);
  RULE = mix(canvas, ink, 0.14);
  ACCENT = hl;
}

// The screenshot lives in a browser window: 960 × 540, of which 32px is chrome
const WIN_W = 960;
const WIN_H = 540;
const CHROME = 32;
const SHOT_H = WIN_H - CHROME;
const WIN_X = 120;
const WIN_Y = 66;

// Detail boxes are fractions of the screenshot (0–1), so they work for any image
const defaultDetails = [
  { x: 0.208, y: 0.154, w: 0.182, h: 0.154, title: 'On-time rate, live', text: 'Updated every 30 seconds from 1,284 trucks' },
  { x: 0.415, y: 0.36, w: 0.23, h: 0.55, title: 'Volume against last week', text: 'Dispatch sees a busy Friday coming on Monday' },
  { x: 0.661, y: 0.44, w: 0.315, h: 0.2, title: 'Exceptions, before the phone rings', text: 'Delays and cold-chain alerts, sorted by impact' },
];

const defaultResults = [
  { value: '−38%', label: 'calls to customer support' },
  { value: '±6 min', label: 'ETA accuracy, down from ±41' },
  { value: '11 wks', label: 'from first sketch to launch' },
];

// ---------- easing / camera ----------

const clamp = (v: number) => Math.max(0, Math.min(1, v));
const inOut = (t: number) => (t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2);
const outCubic = (t: number) => 1 - Math.pow(1 - t, 3);
const lerp = (a: number, b: number, t: number) => a + (b - a) * t;

type Cam = { s: number; fx: number; fy: number; sx: number; sy: number };

// Camera at rest: whole window, its centre at its natural spot
const BASE: Cam = { s: 1, fx: WIN_W / 2, fy: WIN_H / 2, sx: WIN_X + WIN_W / 2, sy: WIN_Y + WIN_H / 2 };

// Wide details sit centred with the label below; tall ones sit left with the label beside
const isTall = (d) => (d.w * WIN_W) / (d.h * SHOT_H) < 1.6;

// Camera that frames a detail box
function detailCam(d) {
  const bw = d.w * WIN_W;
  const bh = d.h * SHOT_H;
  const tall = isTall(d);
  const s = tall ? Math.min(2.6, 440 / bw, 420 / bh) : Math.min(2.6, 600 / bw, 300 / bh);
  return { s, fx: (d.x + d.w / 2) * WIN_W, fy: CHROME + (d.y + d.h / 2) * SHOT_H, sx: tall ? 400 : 600, sy: tall ? 315 : 265 };
}

const mixCam = (a: Cam, b: Cam, t: number): Cam => ({
  s: lerp(a.s, b.s, t),
  fx: lerp(a.fx, b.fx, t),
  fy: lerp(a.fy, b.fy, t),
  sx: lerp(a.sx, b.sx, t),
  sy: lerp(a.sy, b.sy, t),
});

// transform for the window so that window point (fx, fy) lands on screen (sx, sy) at scale s
function camTransform(c: Cam) {
  const tx = c.sx - WIN_X - WIN_W / 2 - c.s * (c.fx - WIN_W / 2);
  const ty = c.sy - WIN_Y - WIN_H / 2 - c.s * (c.fy - WIN_H / 2);
  return `translate(${tx}px, ${ty}px) scale(${c.s})`;
}

// ---------- the mock app (all divs, so it survives being scaled) ----------

const A = {
  bg: '#ffffff',
  side: '#f7f7f5',
  line: '#ebeae6',
  text: '#18181a',
  muted: '#7a7975',
  faint: '#b9b8b3',
  bar: '#d9d8d3',
};

function Box({ size = 12, active = false }) {
  return (
    <div
      style={{
        display: 'flex',
        width: size,
        height: size,
        borderRadius: 3,
        border: `1.5px solid ${active ? A.text : A.faint}`,
      }}
    />
  );
}

function NavItem({ label, active = false }) {
  return (
    <div
      style={{
        display: 'flex',
        alignItems: 'center',
        gap: 10,
        padding: '7px 10px',
        borderRadius: 6,
        backgroundColor: active ? '#ffffff' : 'transparent',
        border: `1px solid ${active ? A.line : 'transparent'}`,
      }}
    >
      <Box active={active} />
      <span style={{ fontSize: 13, color: active ? A.text : A.muted, fontWeight: active ? 700 : 400 }}>{label}</span>
    </div>
  );
}

function Kpi({ label, value, delta, up = true }) {
  return (
    <div
      style={{
        display: 'flex',
        flexDirection: 'column',
        flex: 1,
        height: 78,
        padding: '11px 13px',
        borderRadius: 8,
        border: `1px solid ${A.line}`,
        backgroundColor: '#fff',
      }}
    >
      <span style={{ fontSize: 11, color: A.muted }}>{label}</span>
      <span style={{ fontSize: 24, fontWeight: 700, color: A.text, letterSpacing: -0.6, marginTop: 3 }}>{value}</span>
      <span style={{ fontSize: 10.5, color: up ? A.text : A.muted, marginTop: 2 }}>{delta}</span>
    </div>
  );
}

const BARS = [52, 61, 58, 70, 66, 38, 30, 57, 64, 63, 74, 81, 44, 35];
const LAST = [48, 55, 57, 62, 60, 36, 31, 50, 58, 60, 66, 70, 40, 33];
const DAYS = ['M', 'T', 'W', 'T', 'F', 'S', 'S', 'M', 'T', 'W', 'T', 'F', 'S', 'S'];

function Chart() {
  return (
    <div
      style={{
        display: 'flex',
        flexDirection: 'column',
        flex: 1.4,
        padding: '13px 15px',
        borderRadius: 8,
        border: `1px solid ${A.line}`,
      }}
    >
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
        <span style={{ fontSize: 13, fontWeight: 700, color: A.text }}>Deliveries per day</span>
        <div style={{ display: 'flex', gap: 12, alignItems: 'center' }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: 5 }}>
            <div style={{ display: 'flex', width: 8, height: 8, borderRadius: 2, backgroundColor: A.text }} />
            <span style={{ fontSize: 10.5, color: A.muted }}>This period</span>
          </div>
          <div style={{ display: 'flex', alignItems: 'center', gap: 5 }}>
            <div style={{ display: 'flex', width: 8, height: 8, borderRadius: 2, backgroundColor: A.bar }} />
            <span style={{ fontSize: 10.5, color: A.muted }}>Last period</span>
          </div>
        </div>
      </div>
      <span style={{ fontSize: 22, fontWeight: 700, color: A.text, letterSpacing: -0.5, marginTop: 6 }}>3,912</span>
      <span style={{ fontSize: 10.5, color: A.muted }}>today, across 9 depots</span>
      <div style={{ display: 'flex', flex: 1, position: 'relative', marginTop: 10 }}>
        {[0, 1, 2].map((i) => (
          <div
            key={i}
            style={{ display: 'flex', position: 'absolute', left: 0, right: 0, top: `${i * 45}%`, height: 1, backgroundColor: A.line }}
          />
        ))}
        <div style={{ display: 'flex', flex: 1, alignItems: 'flex-end', gap: 7, paddingTop: 4 }}>
          {BARS.map((h, i) => (
            <div key={i} style={{ display: 'flex', flex: 1, flexDirection: 'column', alignItems: 'center', height: '100%', justifyContent: 'flex-end' }}>
              <div style={{ display: 'flex', alignItems: 'flex-end', gap: 2, height: '86%', width: '100%' }}>
                <div style={{ display: 'flex', flex: 1, height: `${LAST[i]}%`, borderRadius: 2, backgroundColor: A.bar }} />
                <div
                  style={{
                    display: 'flex',
                    flex: 1,
                    height: `${h}%`,
                    borderRadius: 2,
                    backgroundColor: i === 11 ? ACCENT : A.text,
                  }}
                />
              </div>
              <span style={{ fontSize: 9.5, color: A.muted, marginTop: 5 }}>{DAYS[i]}</span>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}

const EXCEPTIONS = [
  { id: 'HF-2207', route: 'Oslo – Göteborg', tag: 'Delayed 14 min', hot: true },
  { id: 'HF-1180', route: 'Drammen – Bergen', tag: 'Reefer 7.9 °C', hot: true },
  { id: 'HF-0954', route: 'Moss – Trondheim', tag: 'Rerouted', hot: false },
  { id: 'HF-3312', route: 'Oslo – Stavanger', tag: 'Driver break', hot: false },
  { id: 'HF-2741', route: 'Hamar – Oslo', tag: 'Waiting at dock', hot: false },
];

function Exceptions() {
  return (
    <div
      style={{
        display: 'flex',
        flexDirection: 'column',
        flex: 1,
        padding: '13px 15px',
        borderRadius: 8,
        border: `1px solid ${A.line}`,
      }}
    >
      <div style={{ display: 'flex', alignItems: 'center', gap: 8, marginBottom: 6 }}>
        <span style={{ fontSize: 13, fontWeight: 700, color: A.text }}>Live exceptions</span>
        <div style={{ display: 'flex', padding: '1px 6px', borderRadius: 4, backgroundColor: A.side, border: `1px solid ${A.line}` }}>
          <span style={{ fontSize: 10, color: A.muted }}>23</span>
        </div>
      </div>
      {EXCEPTIONS.map((e, i) => (
        <div key={i} style={{ display: 'flex', flexDirection: 'column' }}>
          {i > 0 && <div style={{ display: 'flex', height: 1, backgroundColor: A.line }} />}
          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', padding: '8px 0' }}>
            <div style={{ display: 'flex', flexDirection: 'column' }}>
              <span style={{ fontSize: 12, fontWeight: 700, color: A.text }}>{e.id}</span>
              <span style={{ fontSize: 10.5, color: A.muted, marginTop: 1 }}>{e.route}</span>
            </div>
            <div
              style={{
                display: 'flex',
                padding: '3px 7px',
                borderRadius: 4,
                backgroundColor: e.hot ? mix('#ffffff', ACCENT, 0.1) : A.side,
                border: `1px solid ${e.hot ? mix('#ffffff', ACCENT, 0.3) : A.line}`,
              }}
            >
              <span style={{ fontSize: 10, fontWeight: e.hot ? 700 : 400, color: e.hot ? mix(ACCENT, '#000000', 0.25) : A.muted }}>{e.tag}</span>
            </div>
          </div>
        </div>
      ))}
    </div>
  );
}

function MockApp() {
  return (
    <div style={{ display: 'flex', width: WIN_W, height: SHOT_H, backgroundColor: A.bg }}>
      {/* Sidebar */}
      <div style={{ display: 'flex', flexDirection: 'column', width: 176, height: '100%', backgroundColor: A.side, padding: '16px 12px' }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: 8, padding: '0 6px', marginBottom: 20 }}>
          <div style={{ display: 'flex', width: 18, height: 18, borderRadius: 4, backgroundColor: A.text, alignItems: 'flex-end', padding: 3 }}>
            <div style={{ display: 'flex', width: 12, height: 4, backgroundColor: ACCENT }} />
          </div>
          <span style={{ fontSize: 15, fontWeight: 700, color: A.text, letterSpacing: -0.3 }}>Halden</span>
        </div>
        <div style={{ display: 'flex', flexDirection: 'column', gap: 3 }}>
          <NavItem label="Overview" active />
          <NavItem label="Shipments" />
          <NavItem label="Fleet" />
          <NavItem label="Drivers" />
          <NavItem label="Depots" />
          <NavItem label="Reports" />
        </div>
        <div style={{ display: 'flex', flex: 1 }} />
        <div style={{ display: 'flex', alignItems: 'center', gap: 9, padding: '0 6px' }}>
          <div style={{ display: 'flex', width: 26, height: 26, borderRadius: 13, backgroundColor: '#e4e3de', alignItems: 'center', justifyContent: 'center' }}>
            <span style={{ fontSize: 10, fontWeight: 700, color: A.text }}>MK</span>
          </div>
          <div style={{ display: 'flex', flexDirection: 'column' }}>
            <span style={{ fontSize: 11.5, fontWeight: 700, color: A.text }}>Maren Kolstad</span>
            <span style={{ fontSize: 10, color: A.muted }}>Dispatch lead</span>
          </div>
        </div>
      </div>
      <div style={{ display: 'flex', width: 1, height: '100%', backgroundColor: A.line }} />
      {/* Main */}
      <div style={{ display: 'flex', flexDirection: 'column', flex: 1, padding: '20px 24px', gap: 14 }}>
        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', height: 44 }}>
          <div style={{ display: 'flex', flexDirection: 'column' }}>
            <span style={{ fontSize: 20, fontWeight: 700, color: A.text, letterSpacing: -0.4 }}>Overview</span>
            <span style={{ fontSize: 11.5, color: A.muted, marginTop: 2 }}>Tuesday 1 December · 06:42</span>
          </div>
          <div style={{ display: 'flex', gap: 8 }}>
            <div style={{ display: 'flex', padding: '6px 11px', borderRadius: 6, border: `1px solid ${A.line}` }}>
              <span style={{ fontSize: 11.5, color: A.text }}>Last 14 days</span>
            </div>
            <div style={{ display: 'flex', padding: '6px 12px', borderRadius: 6, backgroundColor: A.text }}>
              <span style={{ fontSize: 11.5, fontWeight: 700, color: '#fff' }}>Export</span>
            </div>
          </div>
        </div>
        <div style={{ display: 'flex', gap: 12 }}>
          <Kpi label="On-time delivery" value="96.4%" delta="+2.1 pts vs last period" />
          <Kpi label="Active trucks" value="1,284" delta="31 in maintenance" up={false} />
          <Kpi label="ETA accuracy" value="±6 min" delta="was ±41 min in March" />
          <Kpi label="Open exceptions" value="23" delta="4 need action" up={false} />
        </div>
        <div style={{ display: 'flex', flex: 1, gap: 14 }}>
          <Chart />
          <Exceptions />
        </div>
      </div>
    </div>
  );
}

// ---------- window + overlays ----------

function Window({ cam, shot }) {
  return (
    <div
      style={{
        display: 'flex',
        flexDirection: 'column',
        position: 'absolute',
        left: WIN_X,
        top: WIN_Y,
        width: WIN_W,
        height: WIN_H,
        borderRadius: 12,
        overflow: 'hidden',
        backgroundColor: '#fff',
        transform: camTransform(cam),
      }}
    >
      <div style={{ display: 'flex', alignItems: 'center', height: CHROME, padding: '0 14px', backgroundColor: '#ecebe7' }}>
        <div style={{ display: 'flex', gap: 6 }}>
          {[0, 1, 2].map((i) => (
            <div key={i} style={{ display: 'flex', width: 10, height: 10, borderRadius: 5, backgroundColor: '#d3d2cd' }} />
          ))}
        </div>
        <div style={{ display: 'flex', flex: 1, justifyContent: 'center' }}>
          <div style={{ display: 'flex', padding: '3px 40px', borderRadius: 5, backgroundColor: '#f7f7f5' }}>
            <span style={{ fontSize: 11, color: A.muted }}>app.haldenfreight.no/overview</span>
          </div>
        </div>
        <div style={{ display: 'flex', width: 42 }} />
      </div>
      {shot ? (
        <img src={shot} style={{ width: WIN_W, height: SHOT_H, objectFit: 'cover' }} />
      ) : (
        <MockApp />
      )}
    </div>
  );
}

// Top caption bar: "Halden Freight — Fleet overview    02 / 05"
function Caption({ tw, customer, step, total, label }) {
  return (
    <div style={tw('flex absolute left-0 top-0 w-full h-[66px] items-center justify-between px-[120px]')}>
      <div style={tw('flex items-center gap-3')}>
        <div style={{ display: 'flex', width: 8, height: 8, backgroundColor: ACCENT }} />
        <span style={{ fontSize: 16, fontWeight: 700, color: PAPER }}>{customer}</span>
        <span style={{ fontSize: 16, color: MUTED }}>{label}</span>
      </div>
      <span style={{ fontSize: 16, color: MUTED, letterSpacing: 1 }}>
        {String(step).padStart(2, '0')} / {String(total).padStart(2, '0')}
      </span>
    </div>
  );
}

// Corner brackets around the framed detail, plus a label card below it
function Callout({ tw, box, index, title, text, outAt, side = false }) {
  const L = 22; // bracket arm
  const corner = (pos) => {
    const s = { display: 'flex', position: 'absolute', width: L, height: L } as any;
    const b = `2px solid ${ACCENT}`;
    if (pos.includes('t')) { s.top = -6; s.borderTop = b; } else { s.bottom = -6; s.borderBottom = b; }
    if (pos.includes('l')) { s.left = -6; s.borderLeft = b; } else { s.right = -6; s.borderRight = b; }
    return <div key={pos} style={s} />;
  };
  return (
    <div style={{ display: 'flex', position: 'absolute', left: 0, top: 0, width: 1200, height: 630 }}>
      <div
        style={{
          ...tw(`flex absolute ease-out-cubic enter-fade-in/850/350 exit-fade-out/${outAt}/300`),
          left: box.x,
          top: box.y,
          width: box.w,
          height: box.h,
        }}
      >
        {['tl', 'tr', 'bl', 'br'].map(corner)}
      </div>
      <div
        style={{
          ...tw(`flex absolute items-start gap-4 ease-out-cubic enter-fade-in/1000/400 enter-translate-y-[14px]/1000/500 exit-fade-out/${outAt}/300`),
          ...(side
            ? { left: box.x + box.w + 34, top: box.y + box.h / 2 - 44, maxWidth: 1200 - (box.x + box.w + 34) - 50 }
            : { left: box.x - 6, top: box.y + box.h + 22, maxWidth: 640 }),
          padding: '14px 20px 15px 16px',
          backgroundColor: INK,
          borderRadius: 10,
        }}
      >
        <span style={{ fontSize: 15, fontWeight: 700, color: ACCENT, marginTop: 3 }}>{String(index).padStart(2, '0')}</span>
        <div style={{ display: 'flex', flexDirection: 'column' }}>
          <span style={{ fontSize: 22, fontWeight: 700, color: PAPER, letterSpacing: -0.3 }}>{title}</span>
          {text && <span style={{ fontSize: 16, color: MUTED, marginTop: 3 }}>{text}</span>}
        </div>
      </div>
    </div>
  );
}

export default function ShowcaseVideo({
  scenes,
  image,
  studio = 'Northbeam Studio',
  number = 'No. 14',
  customer = 'Halden Freight',
  summary = 'A fleet dashboard for 1,284 trucks, rebuilt from the ground up.',
  screenshot,
  url = 'northbeam.studio/work/halden',
  headline = 'Fewer calls.\nFaster fixes.',
  details = defaultDetails,
  results = defaultResults,
  config,
}) {
  setBrand(config?.colors || {});
  const shot = screenshot ? image('screenshot') : null;
  const cams = details.map(detailCam);
  const total = details.length + 2;
  const MOVE = 1000; // camera move at the start of each detail scene

  const shotScene = {
    duration: 2600,
    transition: 'push-left',
    transitionDuration: 700,
    render: ({ tw, progress }) => {
      // Slow settle from 0.94 – 1 while the scene pushes in; ends exactly on BASE
      const s = lerp(0.94, 1, outCubic(clamp(progress * 1.4)));
      return (
        <div style={tw('flex w-full h-full relative')}>
          <Window cam={{ ...BASE, s }} shot={shot} />
          <Caption tw={tw} customer={customer} step={1} total={total} label="Overview" />
        </div>
      );
    },
  };

  const detailScenes = details.map((d, i) => ({
    duration: 2600,
    transition: 'none',
    render: ({ tw, progress, durationMs }) => {
      const ms = progress * durationMs;
      const from = i === 0 ? BASE : cams[i - 1];
      const cam = mixCam(from, cams[i], inOut(clamp(ms / MOVE)));
      const c = cams[i];
      const bw = d.w * WIN_W * c.s;
      const bh = d.h * SHOT_H * c.s;
      const box = { x: c.sx - bw / 2, y: c.sy - bh / 2, w: bw, h: bh };
      return (
        <div style={tw('flex w-full h-full relative')}>
          <Window cam={cam} shot={shot} />
          <Callout tw={tw} box={box} index={i + 1} title={d.title} text={d.text} outAt={durationMs - 320} side={isTall(d)} />
          {i === 0 && (
            <div style={tw('flex absolute inset-0 ease-out exit-fade-out/0/350')}>
              <Caption tw={tw} customer={customer} step={1} total={total} label="Overview" />
            </div>
          )}
        </div>
      );
    },
  }));

  const outroScene = {
    duration: 4200,
    transition: 'none',
    render: ({ tw, progress, durationMs }) => {
      const ms = progress * durationMs;
      const from = cams[cams.length - 1] || BASE;
      // 1. pull back to the whole window, 2. tuck it to the right
      const back = mixCam(from, BASE, inOut(clamp(ms / 1000)));
      const t2 = inOut(clamp((ms - 1000) / 900));
      const SMALL: Cam = { s: 0.54, fx: WIN_W / 2, fy: WIN_H / 2, sx: 880, sy: 330 };
      const cam = mixCam(back, SMALL, t2);
      return (
        // Fades itself out for the loop back to the title card
        <div style={tw(`flex w-full h-full relative ease-in-out exit-fade-out/${durationMs - 700}/700`)}>
          <Window cam={cam} shot={shot} />
          <div style={{ ...tw('flex flex-col absolute top-0 h-full justify-center'), left: 80, width: 540 }}>
            <span style={{ ...tw('ease-out-cubic enter-fade-in/1500/500'), fontSize: 15, fontWeight: 700, color: ACCENT, letterSpacing: 2.4 }}>
              {`${customer} × ${studio}`.toUpperCase()}
            </span>
            <div style={{ ...tw('flex flex-col ease-out-cubic enter-fade-in-up/1600/600'), fontSize: 54, fontWeight: 700, color: PAPER, letterSpacing: -1.8, lineHeight: 1.04, marginTop: 16 }}>
              {headline.split('\n').map((line, i) => (
                <span key={i}>{line}</span>
              ))}
            </div>
            <div style={tw('flex flex-col mt-8')}>
              {results.map((r, i) => (
                <div key={i} style={tw(`flex flex-col ease-out-cubic enter-fade-in/${1900 + i * 140}/500`)}>
                  <div style={{ display: 'flex', height: 1, backgroundColor: RULE }} />
                  <div style={tw('flex items-baseline py-3')}>
                    <span style={{ fontSize: 24, fontWeight: 700, color: PAPER, width: 130, letterSpacing: -0.5 }}>{r.value}</span>
                    <span style={{ fontSize: 17, color: MUTED }}>{r.label}</span>
                  </div>
                </div>
              ))}
              <div style={{ ...tw('flex ease-out-cubic enter-fade-in/2320/500'), height: 1, backgroundColor: RULE }} />
            </div>
            <div style={tw('flex items-center gap-3 mt-7 ease-out-cubic enter-fade-in-up/2500/600')}>
              <span style={{ fontSize: 18, fontWeight: 700, color: PAPER }}>Read the case study</span>
              <div style={{ display: 'flex', width: 22, height: 2, backgroundColor: ACCENT }} />
              <span style={{ fontSize: 18, color: MUTED }}>{url}</span>
            </div>
          </div>
        </div>
      );
    },
  };

  return scenes(
    [
      {
        // Title card
        duration: 2600,
        transition: 'fade',
        transitionDuration: 700,
        render: ({ tw }) => (
          <div style={tw('flex flex-col w-full h-full px-[80px] py-[56px]')}>
            <div style={tw('flex justify-between items-center ease-out enter-fade-in/0/600')}>
              <span style={{ fontSize: 18, fontWeight: 700, color: PAPER, letterSpacing: -0.2 }}>{studio}</span>
              <span style={{ fontSize: 16, color: MUTED, letterSpacing: 1.5 }}>{`SHOWCASE ${number}`.toUpperCase()}</span>
            </div>
            <div style={tw('flex flex-col flex-1 justify-center')}>
              <div style={tw('flex items-center gap-3 ease-out-cubic enter-fade-in/150/500')}>
                <div style={{ display: 'flex', width: 10, height: 10, backgroundColor: ACCENT }} />
                <span style={{ fontSize: 18, fontWeight: 700, color: ACCENT, letterSpacing: 3 }}>NEW SHOWCASE</span>
              </div>
              <span style={{ ...tw('ease-out-cubic enter-fade-in-up/280/700'), fontSize: 120, fontWeight: 700, color: PAPER, letterSpacing: -5, lineHeight: 1, marginTop: 22 }}>
                {customer}
              </span>
              <span style={{ ...tw('ease-out-cubic enter-fade-in/650/600'), fontSize: 26, color: MUTED, marginTop: 22, letterSpacing: -0.3 }}>
                {summary}
              </span>
            </div>
            <div style={{ ...tw('flex ease-out enter-fade-in/850/600'), height: 1, backgroundColor: RULE }} />
            <div style={tw('flex gap-16 pt-5 ease-out enter-fade-in/950/600')}>
              {[
                ['Client', customer],
                ['Scope', 'Product design, Frontend'],
                ['Year', '2026'],
              ].map(([k, v]) => (
                <div key={k} style={tw('flex gap-3')}>
                  <span style={{ fontSize: 16, color: MUTED }}>{k}</span>
                  <span style={{ fontSize: 16, color: PAPER }}>{v}</span>
                </div>
              ))}
            </div>
          </div>
        ),
      },
      shotScene,
      ...detailScenes,
      outroScene,
    ],
    { loop: true, background: () => <div style={{ display: "flex", width: "100%", height: "100%", backgroundColor: INK }} /> }
  );
}
