export const meta = {
  name: 'christmas-delivery-guide',
  description: 'A square Christmas delivery-dates guide: under a brand-colour header with falling snow, a small van drives along a route past each shipping cutoff and stops at today\'s option, while the shipping methods (Standard, Express, Next day) appear as rows with their order-by dates: passed ones dimmed, the current one highlighted. Ends on Order in time. Colours come from loopwind.json: primary, primary-foreground, background, foreground, muted-foreground and border',
  type: 'video',
  size: { width: 1080, height: 1080 },
  video: { fps: 30, duration: 7 },
  props: {
    brand: 'string?',
    headline: 'string?',
    sub: 'string?',
    methods: { type: 'list', label: 'Shipping methods', optional: true, min: 2, max: 4, item: { name: 'string', detail: 'string', date: 'string' } },
    current: 'number?',
    status: 'string?',
    passed: 'string?',
    cta: 'string?',
  },
};

const W = 1080;
const H = 1080;
const FPS = 30;
const FRAMES = 7 * FPS;
const HEAD = 330;
const X = 72;

// ── Snow ─────────────────────────────────────────────────────────────────────
// Three layers of flakes (small, slow and faint at the back; bigger, faster in front). Each flake lives a
// few seconds: it fades in, falls with a gentle sideways sway and fades out, then reappears somewhere new.
// Its lives repeat exactly once per loop, so the snow loops seamlessly at any frame size.
const SNOW_LAYERS = [
  { n: 46, r: [1.6, 3], speed: 46, op: 0.45, drift: 8 },
  { n: 30, r: [3, 5], speed: 80, op: 0.7, drift: 14 },
  { n: 14, r: [5.5, 8.5], speed: 128, op: 0.92, drift: 22 },
];
function hash(a, b, c) {
  let h = Math.imul(a + 1, 374761393) ^ Math.imul(b + 7, 668265263) ^ Math.imul(c + 13, 2246822519);
  h = Math.imul(h ^ (h >>> 13), 1274126177);
  h ^= h >>> 16;
  return (h >>> 0) / 4294967296;
}
function Snow({ width, height, ms, loopMs, color, layers = [0, 1, 2], density = 1 }) {
  const lives = Math.max(1, Math.round(loopMs / 2600));
  const life = loopMs / lives;
  const area = (width * height) / (1080 * 1080);
  const flakes = [];
  layers.forEach((li) => {
    const L = SNOW_LAYERS[li];
    const n = Math.max(4, Math.round(L.n * area * density));
    const travel = (L.speed * life) / 1000;
    for (let i = 0; i < n; i++) {
      const t = ms / life + hash(li, i, 1) * lives;
      const j = ((Math.floor(t) % lives) + lives) % lives;
      const f = t - Math.floor(t);
      const x = hash(li, i, 10 + j) * width + L.drift * Math.sin(2 * Math.PI * (f * 1.2 + hash(li, i, 90)));
      const y = hash(li, i, 50 + j) * (height + travel * 0.5) - travel * 0.5 + travel * f;
      const r = L.r[0] + (L.r[1] - L.r[0]) * hash(li, i, 70);
      flakes.push(<circle key={`${li}-${i}`} cx={x} cy={y} r={r} fill={color} opacity={L.op * Math.pow(Math.sin(Math.PI * f), 0.6)} />);
    }
  });
  return (
    <svg width={width} height={height} viewBox={`0 0 ${width} ${height}`} style={{ position: 'absolute', left: 0, top: 0 }}>
      {flakes}
    </svg>
  );
}

// Perceived brightness 0-1 of a hex colour (non-hex colours count as light)
function brightness(color) {
  const h = String(color || '').replace('#', '');
  if (!/^[0-9a-f]{3}([0-9a-f]{3})?$/i.test(h)) return 1;
  const f = h.length === 3 ? h.split('').map((x) => x + x).join('') : h;
  const [r, g, b] = [0, 2, 4].map((i) => parseInt(f.slice(i, i + 2), 16) / 255);
  return 0.299 * r + 0.587 * g + 0.114 * b;
}
const contrast = (a, b) => Math.abs(brightness(a) - brightness(b));

const clamp = (x) => Math.max(0, Math.min(1, x));
const easeOut = (t) => 1 - Math.pow(1 - t, 3);
const easeInOut = (t) => (t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2);

function Van({ size, body, window }) {
  return (
    <svg width={size} height={size * 0.62} viewBox="0 0 64 40">
      <path d="M4 8 a4 4 0 0 1 4 -4 H38 a3 3 0 0 1 3 3 V30 H4 Z" fill={body} />
      <path d="M41 12 H51 a3 3 0 0 1 2.6 1.5 L60 24 V30 H41 Z" fill={body} />
      <path d="M44 15 H50.5 L55 23 H44 Z" fill={window} />
      <circle cx="16" cy="31" r="5.5" fill={body} stroke={window} strokeWidth="2.5" />
      <circle cx="48" cy="31" r="5.5" fill={body} stroke={window} strokeWidth="2.5" />
    </svg>
  );
}

export default function ChristmasDeliveryGuide({
  tw,
  fit,
  config,
  frame,
  brand = 'Northwind',
  headline = 'Christmas delivery dates',
  sub = 'Order by these dates and it arrives before Dec 24.',
  methods = [
    { name: 'Standard', detail: 'Free over $50 · 3–5 days', date: 'Dec 16' },
    { name: 'Express', detail: '$9.95 · 1–2 days', date: 'Dec 19' },
    { name: 'Next day', detail: '$14.95 · order before 2 pm', date: 'Dec 22' },
  ],
  current = 1,
  status = 'Order today',
  passed = 'Missed it',
  cta = 'Order in time',
}) {
  const c = config.colors;
  const fs = (text, width, max, min, className, lines = 1) => fit(text, { width, lines, max, min, className }).fontSize;
  const ink = contrast(c['primary-foreground'], c.primary) >= contrast(c.background, c.primary) ? 'primary-foreground' : 'background';
  const hl = contrast(c.primary, c.background) > 0.25 ? 'primary' : 'foreground';
  const hlFg = hl === 'primary' ? 'primary-foreground' : 'background';
  const ms = ((frame % FRAMES) * 1000) / FPS;
  const loopMs = (FRAMES * 1000) / FPS;
  const list = methods.slice(0, 4);
  const cur = Math.max(0, Math.min(list.length - 1, current));

  // Route: one stop per method; the van drives from the left to the current stop
  const ROUTE_Y = HEAD + 92;
  const x0 = X + 40;
  const x1 = W - X - 40;
  const stopX = (i) => x0 + ((x1 - x0) * (i + 0.5)) / list.length;
  const drive = easeInOut(clamp((ms - 900) / 1800));
  const vanX = x0 - 40 + (stopX(cur) - (x0 - 40)) * drive;
  const bump = drive < 1 ? Math.abs(Math.sin(ms / 70)) * 2 : 0;

  const ROW_TOP = ROUTE_Y + 90;
  const ROW_H = 132;
  const nameSize = Math.min(...list.map((m) => fs(m.name, 340, 40, 22, 'font-bold')));
  const dateSize = Math.min(...list.map((m) => fs(m.date, 230, 44, 24, 'font-bold')));

  return (
    <div style={tw('flex w-full h-full relative overflow-hidden bg-background')}>
      <div style={tw('flex flex-col w-full h-full relative exit-fade-out/6400/550')}>
        {/* Header with snow */}
        <div style={{ ...tw('flex flex-col absolute overflow-hidden bg-primary enter-fade-in/0/500'), left: 0, top: 0, width: W, height: HEAD }}>
          <Snow width={W} height={HEAD} ms={ms} loopMs={loopMs} color={c[ink]} density={1.6} />
          <div style={{ ...tw('flex flex-col absolute'), left: X, top: 56, width: W - 2 * X }}>
            <span style={{ ...tw(`font-bold tracking-tight text-${ink} enter-fade-in/100/600`), fontSize: fs(brand, 600, 28, 16, 'font-bold tracking-tight'), opacity: 0.85 }}>{brand}</span>
            <div style={{ ...tw('flex mt-4 enter-fade-in-up/200/700'), width: W - 2 * X }}>
              <span style={fit(headline, { width: W - 2 * X, lines: 1, max: 84, min: 40, className: `font-bold tracking-tighter leading-none text-${ink}` })}>{headline}</span>
            </div>
            <div style={{ ...tw('flex mt-5 enter-fade-in-up/400/700'), width: W - 2 * X }}>
              <span style={fit(sub, { width: W - 2 * X, lines: 1, max: 32, min: 18, className: `text-${ink}/80` })}>{sub}</span>
            </div>
          </div>
        </div>

        {/* Route */}
        <svg width={W} height={120} viewBox={`0 0 ${W} 120`} style={{ ...tw('enter-fade-in/500/600'), position: 'absolute', left: 0, top: ROUTE_Y - 60 }}>
          <line x1={x0} y1={60} x2={x1} y2={60} stroke={c.border} strokeWidth="4" strokeLinecap="round" strokeDasharray="2 14" />
          <line x1={x0} y1={60} x2={Math.max(x0, vanX + 20)} y2={60} stroke={c[hl]} strokeWidth="4" strokeLinecap="round" />
          {list.map((_, i) => {
            const reached = vanX + 20 >= stopX(i);
            const isCur = i === cur;
            const pop = isCur ? easeOut(clamp((ms - 2700) / 400)) : 0;
            return <circle key={i} cx={stopX(i)} cy={60} r={8 + pop * 5} fill={reached ? c[hl] : c.border} />;
          })}
        </svg>
        {list.map((m, i) => (
          <div key={i} style={{ ...tw(`flex absolute justify-center enter-fade-in/${600 + i * 120}/500`), left: stopX(i) - 110, width: 220, top: ROUTE_Y + 22 }}>
            <span style={{ ...tw(`font-bold ${i === cur ? `text-${hl}` : i < cur ? 'text-muted-foreground' : 'text-foreground'}`), fontSize: 24 }}>{m.date}</span>
          </div>
        ))}
        <div style={{ ...tw('enter-fade-in/500/600'), display: 'flex', position: 'absolute', left: vanX - 32, top: ROUTE_Y - 52 - bump }}>
          <Van size={64} body={c[hl]} window={c.background} />
        </div>

        {/* Rows */}
        {list.map((m, i) => {
          const isCur = i === cur;
          const done = i < cur;
          return (
            <div key={i} style={{ ...tw(`flex items-center absolute ease-out enter-fade-in-up/${1100 + i * 180}/600`), borderTop: `2px solid ${c.border}`, left: X, top: ROW_TOP + 24 + i * ROW_H, width: W - 2 * X, height: ROW_H }}>
              {isCur && <div style={{ ...tw(`flex absolute rounded-full bg-${hl}`), left: -X + 36, top: 28, width: 6, height: ROW_H - 56 }} />}
              <div style={tw('flex flex-col flex-1')}>
                <span style={{ ...tw(`font-bold ${done ? 'text-muted-foreground' : 'text-foreground'}`), fontSize: nameSize }}>{m.name}</span>
                <span style={{ ...tw('text-muted-foreground mt-1'), fontSize: fs(m.detail, 460, 26, 16, '') }}>{m.detail}</span>
              </div>
              <div style={tw('flex flex-col items-end')}>
                <span style={{ ...tw(`font-bold ${isCur ? `text-${hl}` : done ? 'text-muted-foreground' : 'text-foreground'}`), fontSize: dateSize, textDecoration: done ? 'line-through' : 'none' }}>{m.date}</span>
                {(isCur || done) && <span style={{ ...tw(`${isCur ? `font-bold text-${hl}` : 'text-muted-foreground'} mt-1`), fontSize: fs(isCur ? status : passed, 220, 24, 14, isCur ? 'font-bold' : '') }}>{isCur ? status : passed}</span>}
              </div>
            </div>
          );
        })}

        {/* CTA */}
        <div style={{ ...tw(`flex absolute items-center gap-3 px-10 py-5 rounded-full bg-${hl} ease-out enter-fade-in-up/2900/700`), right: X, bottom: 56 }}>
          <span style={{ ...tw(`font-bold text-${hlFg}`), whiteSpace: 'nowrap', fontSize: fs(cta, 360, 32, 18, 'font-bold') }}>{cta}</span>
          <svg width="26" height="26" viewBox="0 0 24 24">
            <path d="M5 12 H18 M13 6 L19 12 L13 18" stroke={c[hlFg]} strokeWidth="2.8" fill="none" strokeLinecap="round" strokeLinejoin="round" />
          </svg>
        </div>
      </div>
    </div>
  );
}
