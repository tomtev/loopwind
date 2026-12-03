export const meta = {
  name: 'launch-template-marketplace',
  description: 'Template marketplace launch: under the headline and search bar, a grid of template cards (kanban, charts, docs, forms, calendars, tables) fills in diagonally while the count climbs, a pointer picks one and clicks Use template, then the grid clears for the loop',
  type: 'video',
  size: { width: 1080, height: 1350 },
  video: { fps: 30, duration: 10 },
  props: {
    kicker: 'string?',
    headline: 'string?',
    total: 'number?',
    categories: 'string[]?',
    templates: '{name: string, author: string}[]?',
    cta: 'string?',
  },
};

function rgb(c) {
  const h = String(c || '').replace('#', '');
  if (!/^[0-9a-f]{3}([0-9a-f]{3})?$/i.test(h)) return [128, 128, 128];
  const f = h.length === 3 ? h.split('').map((x) => x + x).join('') : h;
  return [0, 2, 4].map((i) => parseInt(f.slice(i, i + 2), 16));
}
const brightness = (c) => { const [r, g, b] = rgb(c); return (0.299 * r + 0.587 * g + 0.114 * b) / 255; };
const alpha = (c, a) => { const [r, g, b] = rgb(c); return `rgba(${r},${g},${b},${a})`; };
const clamp = (v) => Math.max(0, Math.min(1, v));
const ease = (t) => 1 - Math.pow(1 - clamp(t), 3);
const inOut = (t) => { t = clamp(t); return t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2; };
const back = (t) => { t = clamp(t); const c1 = 1.4, c3 = c1 + 1; return 1 + c3 * Math.pow(t - 1, 3) + c1 * Math.pow(t - 1, 2); };

const DEFAULT_TEMPLATES = [
  { name: 'Sprint board', author: 'Team Fable' },
  { name: 'Revenue dashboard', author: 'Northbeam' },
  { name: 'Product brief', author: 'Ines Duarte' },
  { name: 'Customer intake', author: 'Formwell' },
  { name: 'Content calendar', author: 'Studio Pell' },
  { name: 'Hiring tracker', author: 'Theo Marsh' },
  { name: 'Bug triage', author: 'Team Fable' },
  { name: 'OKR check-in', author: 'Lea Novak' },
  { name: 'Meeting notes', author: 'Halden & Co.' },
  { name: 'NPS survey', author: 'Formwell' },
  { name: 'Launch plan', author: 'Studio Pell' },
  { name: 'Vendor list', author: 'Priya Raman' },
];

const PAD = 64, GAP = 20, COLS = 3;
const CW = (1080 - PAD * 2 - GAP * (COLS - 1)) / COLS;
const CH = 196;
const GRID_Y = 446;

function Thumb({ kind, c, hl, w, h }) {
  const line = c['muted-foreground'];
  const soft = c.border;
  const box = { display: 'flex', width: w, height: h, borderRadius: 12, backgroundColor: c.secondary || c.muted, overflow: 'hidden', position: 'relative' };
  if (kind === 0) {
    return (
      <div style={{ ...box, padding: 12, gap: 8 }}>
        {[3, 2, 2].map((n, col) => (
          <div key={col} style={{ display: 'flex', flexDirection: 'column', flex: 1, gap: 6 }}>
            <div style={{ display: 'flex', width: '60%', height: 6, borderRadius: 3, backgroundColor: line }} />
            {Array.from({ length: n }).map((_, i) => (
              <div key={i} style={{ display: 'flex', height: 22, borderRadius: 5, backgroundColor: col === 1 && i === 0 ? hl : c.card }} />
            ))}
          </div>
        ))}
      </div>
    );
  }
  if (kind === 1) {
    const pts = [0.7, 0.55, 0.62, 0.4, 0.48, 0.25, 0.3, 0.12];
    const d = pts.map((p, i) => `${i ? 'L' : 'M'}${(i / (pts.length - 1)) * (w - 24) + 12} ${p * (h - 30) + 18}`).join(' ');
    return (
      <div style={box}>
        <svg width={w} height={h}>
          <path d={`${d} L${w - 12} ${h - 8} L12 ${h - 8} Z`} fill={alpha(hl, 0.18)} />
          <path d={d} stroke={hl} strokeWidth="3" fill="none" strokeLinejoin="round" />
        </svg>
      </div>
    );
  }
  if (kind === 2) {
    return (
      <div style={{ ...box, flexDirection: 'column', padding: 14, gap: 7 }}>
        <div style={{ display: 'flex', width: '55%', height: 10, borderRadius: 4, backgroundColor: c.foreground }} />
        {[90, 100, 82, 95, 60].map((p, i) => <div key={i} style={{ display: 'flex', width: `${p}%`, height: 6, borderRadius: 3, backgroundColor: soft }} />)}
      </div>
    );
  }
  if (kind === 3) {
    return (
      <div style={{ ...box, flexDirection: 'column', padding: 14, gap: 8 }}>
        {[0, 1].map((i) => (
          <div key={i} style={{ display: 'flex', flexDirection: 'column', gap: 4 }}>
            <div style={{ display: 'flex', width: 50, height: 5, borderRadius: 3, backgroundColor: line }} />
            <div style={{ display: 'flex', height: 20, borderRadius: 5, backgroundColor: c.card, border: `1px solid ${soft}` }} />
          </div>
        ))}
        <div style={{ display: 'flex', width: 70, height: 20, borderRadius: 5, backgroundColor: hl }} />
      </div>
    );
  }
  if (kind === 4) {
    return (
      <div style={{ ...box, flexDirection: 'column', padding: 12, gap: 5 }}>
        {Array.from({ length: 4 }).map((_, r) => (
          <div key={r} style={{ display: 'flex', gap: 5, flex: 1 }}>
            {Array.from({ length: 7 }).map((_, d) => (
              <div key={d} style={{ display: 'flex', flex: 1, borderRadius: 4, backgroundColor: r === 1 && d === 3 ? hl : r === 2 && d === 5 ? line : c.card }} />
            ))}
          </div>
        ))}
      </div>
    );
  }
  return (
    <div style={{ ...box, flexDirection: 'column', padding: 12 }}>
      {Array.from({ length: 5 }).map((_, r) => (
        <div key={r} style={{ display: 'flex', alignItems: 'center', gap: 8, height: 21, borderBottom: r < 4 ? `1px solid ${soft}` : 'none' }}>
          <div style={{ display: 'flex', width: 10, height: 10, borderRadius: 5, backgroundColor: r === 0 ? hl : line }} />
          <div style={{ display: 'flex', width: 70 + ((r * 23) % 40), height: 5, borderRadius: 3, backgroundColor: r === 0 ? c.foreground : soft }} />
        </div>
      ))}
    </div>
  );
}

export default function LaunchTemplateMarketplace({
  tw, fit, frame, config, count, pointer,
  kicker = 'Now open',
  headline = 'The Fable template marketplace',
  total = 1200,
  categories = ['All', 'Engineering', 'Marketing', 'Operations', 'Hiring'],
  templates = DEFAULT_TEMPLATES,
  cta = 'Use template',
}) {
  const c = config?.colors || {};
  const ms = (frame / 30) * 1000;
  const hl = Math.abs(brightness(c.primary) - brightness(c.secondary || c.muted)) > 0.2 ? c.primary : c.foreground;
  const hlBg = Math.abs(brightness(c.primary) - brightness(c.background)) > 0.2 ? c.primary : c.foreground;
  const PICK = 4;
  const pickCol = PICK % COLS, pickRow = Math.floor(PICK / COLS);
  const px = PAD + pickCol * (CW + GAP), py = GRID_Y + pickRow * (CH + GAP);
  const HOVER = 4300, CLICK = 5400;
  const hoverT = ease((ms - HOVER) / 300) * (1 - ease((ms - 7600) / 300));
  const clicked = ms >= CLICK && ms < 7600;

  return (
    <div style={tw('flex w-full h-full bg-background')}>
      <div style={{ display: 'flex', position: 'relative', width: 1080, height: 1350 }}>
        {/* Header */}
        <div style={{ display: 'flex', flexDirection: 'column', position: 'absolute', left: PAD, top: 64, width: 1080 - PAD * 2 }}>
          <div style={tw('flex items-baseline justify-between')}>
            <span style={{ ...tw('text-2xl font-medium'), color: hlBg }}>{kicker}</span>
            <div style={{ display: 'flex', alignItems: 'baseline', gap: 8, opacity: Math.min(ease(ms / 500), 1 - inOut((ms - 8900) / 500)) }}>
              <div style={{ display: 'flex', fontSize: 24, fontWeight: 700, color: c.foreground }}>{count(total, { start: 600, duration: 3800, suffix: '+' })}</div>
              <span style={tw('text-2xl text-muted-foreground')}>templates</span>
            </div>
          </div>
          <span style={{ ...fit(headline, { width: 1080 - PAD * 2, lines: 2, max: 84, min: 40, className: 'font-bold text-foreground tracking-tighter leading-none text-balance' }), marginTop: 12 }}>{headline}</span>
        </div>
        {/* Search */}
        <div style={{ ...tw('flex items-center gap-4 px-6 bg-card border border-border rounded-2xl'), position: 'absolute', left: PAD, top: 300, width: 1080 - PAD * 2, height: 64 }}>
          <svg width="22" height="22" viewBox="0 0 20 20"><circle cx="8.5" cy="8.5" r="5.5" stroke={c['muted-foreground']} strokeWidth="2" fill="none" /><path d="M13 13 L17 17" stroke={c['muted-foreground']} strokeWidth="2" strokeLinecap="round" /></svg>
          <span style={tw('text-xl text-muted-foreground')}>Search templates</span>
        </div>
        {/* Tabs */}
        <div style={{ display: 'flex', gap: 32, position: 'absolute', left: PAD, top: 390 }}>
          {categories.map((cat, i) => (
            <div key={i} style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
              <span style={{ fontSize: 21, fontWeight: i === 0 ? 600 : 400, color: i === 0 ? c.foreground : c['muted-foreground'] }}>{cat}</span>
              <div style={{ display: 'flex', height: 3, borderRadius: 2, backgroundColor: i === 0 ? c.foreground : 'transparent' }} />
            </div>
          ))}
        </div>

        {/* Grid */}
        {templates.slice(0, 12).map((t, i) => {
          const col = i % COLS, row = Math.floor(i / COLS);
          const order = row + col;
          const inT = back((ms - 700 - order * 170 - col * 40) / 650);
          const inO = ease((ms - 700 - order * 170 - col * 40) / 300);
          const outT = inOut((ms - 8500 - order * 70) / 450);
          const isPick = i === PICK;
          const lift = isPick ? hoverT : 0;
          return (
            <div key={i} style={{ ...tw('flex flex-col bg-card border border-border rounded-2xl p-3'), position: 'absolute', left: PAD + col * (CW + GAP), top: GRID_Y + row * (CH + GAP), width: CW, height: CH, opacity: inO * (1 - outT), transform: `translateY(${(1 - inT) * 50 - outT * 20 - lift * 6}px) scale(${0.94 + 0.06 * clamp(inT)})`, boxShadow: lift > 0 ? `0 ${18 * lift}px ${40 * lift}px rgba(0,0,0,${0.35 * lift})` : 'none' }}>
              <div style={{ display: 'flex', position: 'relative' }}>
                <Thumb kind={[0, 1, 2, 3, 4, 5, 2, 5, 0, 4, 3, 1][i % 12]} c={c} hl={hl} w={CW - 24} h={118} />
                {isPick && (
                  <div style={{ display: 'flex', position: 'absolute', left: 0, top: 0, width: CW - 24, height: 118, borderRadius: 12, alignItems: 'center', justifyContent: 'center', backgroundColor: `rgba(0,0,0,${0.35 * hoverT})` }}>
                    <div style={{ display: 'flex', alignItems: 'center', gap: 8, padding: '10px 18px', borderRadius: 10, backgroundColor: hl, opacity: hoverT, transform: `scale(${clicked && ms < CLICK + 150 ? 0.94 : 1})` }}>
                      {clicked && <svg width="16" height="16" viewBox="0 0 20 20"><path d="M4 10.5 L8.5 15 L16 6" stroke={c['primary-foreground']} strokeWidth="2.8" fill="none" strokeLinecap="round" strokeLinejoin="round" /></svg>}
                      <span style={{ ...fit(clicked ? 'Added' : cta, { width: CW - 110, max: 18, min: 12, className: 'font-semibold' }), color: c['primary-foreground'] }}>{clicked ? 'Added' : cta}</span>
                    </div>
                  </div>
                )}
              </div>
              <span style={{ ...fit(t.name, { width: CW - 24, max: 20, min: 13, className: 'font-semibold text-foreground' }), marginTop: 12 }}>{t.name}</span>
              <span style={fit(t.author, { width: CW - 24, max: 16, min: 11, className: 'text-muted-foreground mt-1' })}>{`by ${t.author}`}</span>
            </div>
          );
        })}

        {pointer([
          { x: 980, y: 1330 },
          { x: 980, y: 1330, at: 3200 },
          { x: px + CW / 2 + 20, y: py + 66, at: HOVER },
          { x: px + CW / 2 + 10, y: py + 64, at: CLICK, click: true },
          { x: 980, y: 1330, at: 7400 },
        ], { color: c.foreground, outline: c.background, size: 34 })}
      </div>
    </div>
  );
}
