export const meta = {
  name: 'empty-state-populate',
  description: 'An empty projects page with a single call to action: the cursor clicks it, the empty state folds away and six project cards stagger in as the count ticks up, then the page empties again for the loop',
  type: 'video',
  size: { width: 1200, height: 630 },
  video: { fps: 30, duration: 9 },
  props: {
    product: 'string?',
    page: 'string?',
    emptyTitle: 'string?',
    emptyText: 'string?',
    button: 'string?',
    projects: { type: 'list', label: 'Projects', min: 1, max: 6, optional: true, item: { name: 'string', client: 'string', progress: 'number' } },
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
const inCubic = (t: number) => t * t * t;
const outBack = (t: number) => { const c1 = 1.4, c3 = c1 + 1; return 1 + c3 * Math.pow(t - 1, 3) + c1 * Math.pow(t - 1, 2); };

const defaultProjects = [
  { name: 'Spring campaign', client: 'Kestrel Foods', progress: 72 },
  { name: 'Website refresh', client: 'Oakfield Studio', progress: 45 },
  { name: 'Onboarding emails', client: 'Brightline Health', progress: 90 },
  { name: 'Q3 brand review', client: 'Acme Logistics', progress: 20 },
  { name: 'Pricing page tests', client: 'Northwind', progress: 58 },
  { name: 'Podcast launch', client: 'Harbor Radio', progress: 34 },
];

const CLICK = 1300;
const IN = 1500; // first card lands
const OUT = 6900; // cards leave
const BACK = 7700; // empty state returns

export default function EmptyStatePopulate({
  tw, fit, pointer, counter, frame, config,
  product = 'Plotline',
  page = 'Projects',
  emptyTitle = 'No projects yet',
  emptyText = 'Projects keep tasks, files and people for one piece of work together.',
  button = 'New project',
  projects = defaultProjects,
}) {
  const c = config.colors;
  const t = (frame / meta.video.fps) * 1000;
  const A = hl(c, c.card);
  const onA = A === c.primary ? c['primary-foreground'] : c.background;
  const raised = mix(c.card, c.foreground, 0.05);
  const line = mix(c.card, c.foreground, 0.1);
  const list = projects.slice(0, 6);

  // Empty state: out after the click, back in at the end
  const emptyOut = inCubic(clamp((t - CLICK - 120) / 380));
  const emptyBack = outCubic(clamp((t - BACK) / 600));
  const emptyK = t < BACK ? 1 - emptyOut : emptyBack;
  const pressed = t >= CLICK && t < CLICK + 140;

  const cardIn = (i: number) => clamp((t - IN - i * 140) / 520);
  const cardOut = (i: number) => clamp((t - OUT - (list.length - 1 - i) * 90) / 380);
  const shownCount = list.reduce((s, _, i) => s + (cardIn(i) > 0.3 && cardOut(i) < 0.5 ? 1 : 0), 0);
  const prevT = t - 33;
  const prevCount = list.reduce((s, _, i) => s + (clamp((prevT - IN - i * 140) / 520) > 0.3 && clamp((prevT - OUT - (list.length - 1 - i) * 90) / 380) < 0.5 ? 1 : 0), 0);

  // Window geometry
  const WX = 28, WY = 28, WW = 1144, WH = 574, SB = 196;
  const MX = WX + SB, MW = WW - SB;
  const btn = { x: MX + MW / 2 + 20, y: WY + 455 };

  return (
    <div style={tw('flex w-full h-full relative bg-background')}>
      <div style={{ ...tw('flex absolute bg-card border border-border overflow-hidden'), left: WX, top: WY, width: WW, height: WH, borderRadius: 22 }}>
        {/* Sidebar */}
        <div style={{ display: 'flex', flexDirection: 'column', width: SB, height: WH, padding: '22px 16px', gap: 4, borderRight: `1px solid ${c.border}` }}>
          <div style={tw('flex items-center gap-2 mb-6 px-2')}>
            <div style={{ display: 'flex', width: 24, height: 24, borderRadius: 7, backgroundColor: A }} />
            <span style={tw('text-[18px] font-bold text-foreground tracking-tight')}>{product}</span>
          </div>
          {['Home', page, 'Tasks', 'Files', 'People'].map((n, i) => (
            <div key={i} style={{ display: 'flex', alignItems: 'center', gap: 10, padding: '9px 10px', borderRadius: 9, backgroundColor: i === 1 ? raised : 'transparent' }}>
              <div style={{ display: 'flex', width: 13, height: 13, borderRadius: 4, backgroundColor: i === 1 ? A : line }} />
              <span style={{ fontSize: 15, fontWeight: i === 1 ? 600 : 400, color: i === 1 ? c.foreground : c['muted-foreground'] }}>{n}</span>
            </div>
          ))}
        </div>

        {/* Main */}
        <div style={{ display: 'flex', flexDirection: 'column', position: 'relative', width: MW, height: WH }}>
          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', height: 72, padding: '0 30px', borderBottom: `1px solid ${c.border}` }}>
            <div style={tw('flex items-baseline gap-3')}>
              <span style={tw('text-[24px] font-bold text-foreground tracking-tight')}>{page}</span>
              <div style={{ display: 'flex', fontSize: 18, color: c['muted-foreground'] }}>{counter(shownCount, { previous: prevCount })}</div>
            </div>
            <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
              <div style={{ display: 'flex', alignItems: 'center', width: 200, height: 36, padding: '0 14px', borderRadius: 9, backgroundColor: raised }}>
                <span style={tw('text-[14px] text-muted-foreground')}>Search</span>
              </div>
              <div style={{ display: 'flex', alignItems: 'center', height: 36, padding: '0 14px', borderRadius: 9, backgroundColor: mix(raised, A, 1 - emptyK) }}>
                <span style={{ fontSize: 14, fontWeight: 600, color: mix(c['muted-foreground'], onA, 1 - emptyK) }}>{button}</span>
              </div>
            </div>
          </div>

          {/* Cards */}
          <div style={{ display: 'flex', flexWrap: 'wrap', position: 'absolute', left: 30, top: 100, width: MW - 60, gap: 18 }}>
            {list.map((p, i) => {
              const k = cardIn(i);
              const o = cardOut(i);
              const vis = clamp(k * 1.6) * (1 - o);
              const s = k > 0 ? 0.9 + 0.1 * outBack(k) : 0.9;
              const pf = outCubic(clamp((t - IN - i * 140 - 250) / 700)) * (1 - o);
              const w = (MW - 60 - 36) / 3;
              return (
                <div key={i} style={{ display: 'flex', flexDirection: 'column', width: w, height: 202, padding: 20, borderRadius: 16, backgroundColor: raised, border: `1px solid ${c.border}`, opacity: vis, transform: `translateY(${(1 - outCubic(k)) * 26 + o * 12}px) scale(${s - o * 0.04})` }}>
                  <div style={tw('flex items-center justify-between')}>
                    <div style={{ display: 'flex', width: 34, height: 34, borderRadius: 10, backgroundColor: i === 0 ? A : line, alignItems: 'center', justifyContent: 'center' }}>
                      <span style={{ fontSize: 15, fontWeight: 700, color: i === 0 ? onA : c.foreground }}>{(p.name || '?').slice(0, 1)}</span>
                    </div>
                    <span style={tw('text-[13px] text-muted-foreground')}>{`Due ${['May 12', 'Jun 3', 'Apr 28', 'Jul 9', 'Jun 20', 'Aug 1'][i]}`}</span>
                  </div>
                  <span style={{ ...fit(p.name, { width: w - 40, max: 19, min: 13, className: 'font-semibold' }), color: c.foreground, marginTop: 16 }}>{p.name}</span>
                  <span style={{ ...fit(p.client, { width: w - 40, max: 14, min: 11 }), color: c['muted-foreground'], marginTop: 4 }}>{p.client}</span>
                  <div style={tw('flex flex-1')} />
                  <div style={tw('flex items-center justify-between mb-2')}>
                    <div style={tw('flex')}>
                      {[0, 1, 2].slice(0, 1 + (i % 3)).map((a) => (
                        <div key={a} style={{ display: 'flex', width: 22, height: 22, borderRadius: 11, marginLeft: a ? -6 : 0, border: `2px solid ${raised}`, backgroundColor: mix(c.card, c.foreground, 0.2 + a * 0.15) }} />
                      ))}
                    </div>
                    <span style={tw('text-[13px] text-muted-foreground')}>{`${Math.round(p.progress * pf)}%`}</span>
                  </div>
                  <div style={{ display: 'flex', height: 6, borderRadius: 3, backgroundColor: line }}>
                    <div style={{ display: 'flex', width: `${p.progress * pf}%`, height: 6, borderRadius: 3, backgroundColor: A }} />
                  </div>
                </div>
              );
            })}
          </div>

          {/* Empty state */}
          <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', position: 'absolute', left: 0, top: 72, width: MW, height: WH - 72, justifyContent: 'center', opacity: emptyK, transform: `scale(${0.94 + 0.06 * emptyK})` }}>
            {/* Illustration: three stacked blank cards */}
            <div style={{ display: 'flex', position: 'relative', width: 180, height: 120 }}>
              {[2, 1, 0].map((d) => (
                <div key={d} style={{ display: 'flex', flexDirection: 'column', position: 'absolute', left: 20 + d * 14 - 14, top: 34 - d * 16, width: 140 - d * 0, height: 86, padding: 14, gap: 8, borderRadius: 14, backgroundColor: mix(c.card, c.foreground, 0.04 + (2 - d) * 0.03), border: `1px solid ${c.border}`, opacity: 1 - d * 0.25, transform: `rotate(${(d - 1) * 4}deg)` }}>
                  <div style={{ display: 'flex', width: 22, height: 22, borderRadius: 7, backgroundColor: d === 0 ? A : line }} />
                  <div style={{ display: 'flex', width: 80, height: 8, borderRadius: 4, backgroundColor: line }} />
                  <div style={{ display: 'flex', width: 56, height: 8, borderRadius: 4, backgroundColor: line }} />
                </div>
              ))}
            </div>
            <div style={{ display: 'flex', width: 520, justifyContent: 'center', marginTop: 26 }}>
              <span style={fit(emptyTitle, { max: 28, min: 18, className: 'font-bold tracking-tight text-foreground' })}>{emptyTitle}</span>
            </div>
            <div style={{ display: 'flex', width: 440, justifyContent: 'center', marginTop: 8 }}>
              <span style={fit(emptyText, { lines: 2, max: 17, min: 12, className: 'text-muted-foreground text-center leading-snug text-balance' })}>{emptyText}</span>
            </div>
            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 8, height: 46, padding: '0 22px', marginTop: 24, borderRadius: 12, backgroundColor: A, transform: `scale(${pressed ? 0.94 : 1})` }}>
              <span style={{ fontSize: 22, fontWeight: 500, color: onA, marginTop: -2 }}>+</span>
              <span style={fit(button, { width: 220, max: 17, min: 12, className: 'font-semibold' })}>
                <span style={{ color: onA }}>{button}</span>
              </span>
            </div>
          </div>
        </div>
      </div>

      {pointer(
        [
          { x: 1010, y: 560 },
          { x: btn.x, y: btn.y, at: CLICK, click: true },
          { x: 1010, y: 560, at: 2900 },
          { x: 1010, y: 560, at: 7800 },
        ],
        { size: 28 }
      )}
    </div>
  );
}
