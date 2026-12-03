export const meta = {
  name: 'short-screen-recording-zoom',
  description: 'A 9:16 screen-recording short: a desktop app window sits in the middle of the vertical frame with a recording timer above it, and the camera punches in to follow the cursor as it opens a segment, sorts a table and sends a message, snapping back out between steps, with numbered captions popping in word by word. Text stays clear of the bottom fifth and right edge where the app buttons sit',
  type: 'video',
  size: { width: 1080, height: 1920 },
  video: { fps: 30, duration: 10.4 },
  props: {
    hook: 'string?',
    steps: 'string[]?',
    app: 'string?',
    accounts: { type: 'list', label: 'Accounts', optional: true, min: 5, max: 5, item: { name: 'string', mrr: 'string', login: 'string' } },
    button: 'string?',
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
const back = (t) => {
  t = clamp(t);
  return 1 + 2.4 * Math.pow(t - 1, 3) + 1.4 * Math.pow(t - 1, 2);
};
// Punch-in curve: quick start, firm stop
const punch = (t) => 1 - Math.pow(1 - clamp(t), 4);

// App window (window-local px)
const WW = 1000;
const WH = 660;
const CX = 540;
const CY = 930;

// Clicks (ms)
const CLICK_TAB = 1900;
const CLICK_SORT = 4700;
const CLICK_SEND = 7300;

// Camera keyframes: [ms, focusX, focusY, zoom] in window px
const CAM = [
  [0, 500, 330, 1],
  [1500, 500, 330, 1],
  [1750, 420, 150, 2.1],
  [3300, 420, 150, 2.1],
  [3600, 500, 330, 1],
  [4200, 500, 330, 1],
  [4450, 640, 220, 2],
  [6300, 640, 220, 2],
  [6600, 500, 330, 1],
  [6850, 860, 130, 2],
  [7550, 860, 130, 2],
  [7900, 780, 570, 1.9],
  [9200, 780, 570, 1.9],
  [9500, 500, 330, 1],
  [10400, 500, 330, 1],
];

export default function ShortScreenRecordingZoom({
  tw,
  fit,
  config,
  frame,
  pointer,
  hook = 'find churn risk before it finds you',
  steps = ['open the At risk segment', 'sort by last login', 'send them all a check-in'],
  app = 'Northbeam CRM',
  accounts = [
    { name: 'Larkspur Dental', mrr: '$420', login: '23 days' },
    { name: 'Odell & Finch', mrr: '$1,180', login: '19 days' },
    { name: 'Tidewater Labs', mrr: '$890', login: '31 days' },
    { name: 'Quill Studio', mrr: '$260', login: '16 days' },
    { name: 'Bramble Foods', mrr: '$640', login: '27 days' },
  ],
  button = 'Send check-in',
  toast = 'Check-in sent to 5 accounts',
}) {
  const c = config.colors;
  const hl = Math.abs(lum(c.primary) - lum(c.card)) > 0.25 ? c.primary : c['card-foreground'];
  const hlFg = hl === c.primary ? c['primary-foreground'] : c.card;
  const hlBg = Math.abs(lum(c.primary) - lum(c.background)) > 0.25 ? c.primary : c.foreground;
  const capShadow = lum(c.foreground) > 0.5 ? '0 5px 0 rgba(0,0,0,0.55), 0 0 22px rgba(0,0,0,0.45)' : 'none';
  const ms = (frame / 30) * 1000;
  const endFade = in2((ms - 10000) / 400);
  const side = lum(c.card) < 0.5 ? mix(c.card, c.foreground, 0.04) : c.muted;

  // Camera
  let cam = { x: 500, y: 330, z: 1 };
  for (let i = 0; i < CAM.length - 1; i++) {
    const [a, ax, ay, az] = CAM[i];
    const [b, bx, by, bz] = CAM[i + 1];
    if (ms >= a && ms <= b) {
      const t = punch((ms - a) / (b - a));
      cam = { x: ax + (bx - ax) * t, y: ay + (by - ay) * t, z: az + (bz - az) * t };
      break;
    }
  }
  // Keep the zoomed window filling the stage: no empty edges beside it
  const fitAxis = (v, half, size) => {
    const lo = half / cam.z;
    const hi = size - half / cam.z;
    return lo > hi ? size / 2 : Math.max(lo, Math.min(hi, v));
  };
  cam.x = fitAxis(cam.x, 540, WW);
  cam.y = fitAxis(cam.y, 370, WH);
  const camT = `translate(${CX - cam.x * cam.z}px, ${CY - cam.y * cam.z}px) scale(${cam.z})`;

  // App state
  const atRisk = ms >= CLICK_TAB;
  const sorted = ms >= CLICK_SORT;
  const sent = ms >= CLICK_SEND;
  const days = (s) => parseInt(String(s), 10) || 0;
  const rows = atRisk ? (sorted ? accounts.slice().sort((p, q) => days(q.login) - days(p.login)) : accounts) : [
    { name: 'Harbor & Pine', mrr: '$2,100', login: 'Today' },
    { name: 'Copperline', mrr: '$760', login: 'Yesterday' },
    { name: 'Westfield Vets', mrr: '$310', login: 'Today' },
    { name: 'Moss Analytics', mrr: '$1,450', login: '2 days' },
    { name: 'Juniper Hotels', mrr: '$980', login: 'Today' },
  ];
  const rowFlash = (t0) => (ms >= t0 && ms < t0 + 400 ? 1 - (ms - t0) / 400 : 0);
  const flash = Math.max(rowFlash(CLICK_TAB), rowFlash(CLICK_SORT));

  const tabs = ['All', 'Healthy', 'At risk'];
  const win = (
    <div style={{ ...tw('flex flex-col absolute rounded-[20px] bg-card overflow-hidden'), left: 0, top: 0, width: WW, height: WH, transform: camT, transformOrigin: '0px 0px', boxShadow: '0 30px 60px rgba(0,0,0,0.35)' }}>
      <div style={{ ...tw('flex items-center gap-2 px-5'), height: 40, backgroundColor: side }}>
        {[0, 1, 2].map((i) => (
          <div key={i} style={tw('flex w-3 h-3 rounded-full bg-border')} />
        ))}
        <span style={tw('ml-4 text-[15px] text-muted-foreground')}>{app}</span>
      </div>
      <div style={tw('flex flex-1')}>
        <div style={{ ...tw('flex flex-col gap-1 p-4'), width: 200, backgroundColor: side }}>
          {['Overview', 'Accounts', 'Segments', 'Reports', 'Settings'].map((l, i) => (
            <div key={i} style={{ ...tw('flex items-center px-3 rounded-lg'), height: 40, backgroundColor: i === 1 ? c.muted : 'transparent' }}>
              <span style={{ ...tw('text-[17px]'), color: i === 1 ? c['card-foreground'] : c['muted-foreground'], fontWeight: i === 1 ? 700 : 400 }}>{l}</span>
            </div>
          ))}
        </div>
        <div style={tw('flex flex-col flex-1 p-6 relative')}>
          <div style={tw('flex items-center justify-between')}>
            <span style={tw('text-[28px] font-bold text-card-foreground')}>Accounts</span>
            <div style={{ ...tw('flex items-center px-5 rounded-lg'), height: 40, backgroundColor: hl, transform: `scale(${ms > CLICK_SEND - 80 && ms < CLICK_SEND + 80 ? 0.94 : 1})` }}>
              <span style={{ ...tw('text-[16px] font-bold'), color: hlFg }}>{button}</span>
            </div>
          </div>
          <div style={tw('flex gap-2 mt-5')}>
            {tabs.map((t, i) => {
              const on = (i === 2 && atRisk) || (i === 0 && !atRisk);
              return (
                <div key={i} style={{ ...tw('flex items-center px-4 rounded-lg'), height: 36, backgroundColor: on ? c['card-foreground'] : c.muted }}>
                  <span style={{ ...tw('text-[15px] font-bold'), color: on ? c.card : c['muted-foreground'] }}>{t}</span>
                </div>
              );
            })}
          </div>
          <div style={tw('flex items-center mt-5 pb-2 border-b border-border')}>
            <span style={{ ...tw('text-[14px] text-muted-foreground'), width: 300 }}>Account</span>
            <span style={{ ...tw('text-[14px] text-muted-foreground'), width: 140 }}>MRR</span>
            <span style={{ ...tw('text-[14px] font-bold'), width: 160, color: sorted ? hl : c['muted-foreground'] }}>{sorted ? 'Last login ↓' : 'Last login'}</span>
            <span style={tw('text-[14px] text-muted-foreground')}>Health</span>
          </div>
          {rows.slice(0, 5).map((r, i) => (
            <div key={i} style={{ ...tw('flex items-center border-b border-border'), height: 56, opacity: 1 - flash * 0.7 }}>
              <span style={{ ...tw('text-[17px] font-bold text-card-foreground'), width: 300 }}>{r.name}</span>
              <span style={{ ...tw('text-[17px] text-card-foreground'), width: 140 }}>{r.mrr}</span>
              <span style={{ ...tw('text-[17px]'), width: 160, color: atRisk ? hl : c['muted-foreground'] }}>{r.login}</span>
              <div style={tw('flex h-2 w-24 rounded-full bg-muted')}>
                <div style={{ ...tw('flex h-2 rounded-full'), width: `${atRisk ? 22 + i * 4 : 78 - i * 5}%`, backgroundColor: atRisk ? hl : c['muted-foreground'] }} />
              </div>
            </div>
          ))}
          {/* Toast after sending */}
          {sent && (
            <div style={{ ...tw('flex items-center gap-3 absolute px-5 rounded-xl bg-foreground'), right: 24, bottom: 24, height: 60, transform: `translateY(${(1 - back((ms - CLICK_SEND - 150) / 350)) * 40}px)`, opacity: clamp((ms - CLICK_SEND - 150) / 120), boxShadow: '0 12px 24px rgba(0,0,0,0.3)' }}>
              <div style={{ ...tw('flex w-7 h-7 rounded-full items-center justify-center'), backgroundColor: hlBg }}>
                <svg width="18" height="18" viewBox="0 0 24 24"><path d="M5 12.5 L10 17.5 L19 7" stroke={hlBg === c.primary ? c['primary-foreground'] : c.background} strokeWidth="3" fill="none" strokeLinecap="round" strokeLinejoin="round" /></svg>
              </div>
              <span style={{ ...fit(toast, { width: 340, lines: 1, max: 17, min: 12, className: 'font-bold' }), color: c.background }}>{toast}</span>
            </div>
          )}
        </div>
      </div>
      {/* Cursor, in window coordinates so it zooms with the recording */}
      <div style={tw('flex absolute inset-0')}>
        {pointer(
          [
            { x: 620, y: 480 },
            { x: 620, y: 480, at: 900 },
            { x: 420 + 20, y: 150 - 2, at: CLICK_TAB, click: true },
            { x: 520, y: 300, at: 3800 },
            { x: 700, y: 196, at: CLICK_SORT, click: true },
            { x: 760, y: 300, at: 6500 },
            { x: 900, y: 84, at: CLICK_SEND, click: true },
            { x: 760, y: 420, at: 8600 },
          ],
          { size: 22 }
        )}
      </div>
    </div>
  );

  // Captions: hook, then numbered steps
  const caps = [
    [0, 1500, hook],
    [1500, 4200, steps[0]],
    [4200, 7000, steps[1]],
    [7000, 10000, steps[2]],
  ];
  const ci = caps.findIndex(([a, b]) => ms >= a && ms < b);
  const [ca, cb, ctext] = caps[Math.max(0, ci)];
  const capLocal = ms - ca;
  const words = String(ctext || '').split(' ');
  const st = fit(ctext || '', { width: SAFE_W - (ci > 0 ? 110 : 0) - 40, lines: 2, max: 74, min: 38, className: 'font-bold tracking-tight leading-[1.08]' });
  const capLeave = in2((ms - (cb - 160)) / 160);

  const secs = Math.floor(ms / 1000);
  return (
    <div style={tw('flex w-full h-full bg-background relative overflow-hidden')}>
      <div style={{ ...tw('flex absolute inset-0'), opacity: 1 - endFade }}>
        {/* Recording frame: everything outside the window is clipped to the stage */}
        <div style={{ ...tw('flex absolute overflow-hidden'), left: 0, top: 560, width: 1080, height: 740 }}>
          <div style={{ ...tw('flex absolute'), left: 0, top: -560, width: 1080, height: 1920 }}>{win}</div>
        </div>
        {/* Recording timer */}
        <div style={{ ...tw('flex items-center gap-3 absolute'), left: X0, top: 480 }}>
          <div style={{ ...tw('flex w-5 h-5 rounded-full'), backgroundColor: hlBg, opacity: Math.floor(ms / 500) % 2 ? 0.35 : 1 }} />
          <span style={tw('text-3xl font-bold text-muted-foreground')}>{`0:${String(secs).padStart(2, '0')}`}</span>
          <span style={tw('text-3xl text-muted-foreground ml-4')}>{`${cam.z.toFixed(1)}×`}</span>
        </div>
        {/* Caption */}
        <div style={{ ...tw('flex items-start gap-5 absolute'), left: X0, top: 240, width: SAFE_W, opacity: 1 - capLeave }}>
          {ci > 0 && (
            <div style={{ ...tw('flex items-center justify-center rounded-2xl'), width: 88, height: 88, backgroundColor: hlBg, transform: `scale(${back(capLocal / 280)})` }}>
              <span style={{ ...tw('text-5xl font-bold'), color: hlBg === c.primary ? c['primary-foreground'] : c.background }}>{`${ci}`}</span>
            </div>
          )}
          <div style={{ ...tw('flex flex-wrap flex-1'), columnGap: st.fontSize * 0.26 }}>
            {words.map((w, i) => {
              const at = 60 + i * 100;
              const t = (capLocal - at) / 180;
              return (
                <span key={i} style={{ ...st, display: 'flex', color: c.foreground, opacity: t < 0 ? 0 : 1, transform: `scale(${t < 0 ? 0.4 : 0.55 + 0.45 * back(t)})`, textShadow: capShadow }}>
                  {w}
                </span>
              );
            })}
          </div>
        </div>
      </div>
    </div>
  );
}
