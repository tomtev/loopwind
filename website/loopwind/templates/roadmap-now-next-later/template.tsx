export const meta = {
  name: 'roadmap-now-next-later',
  description: 'A public Now / Next / Later roadmap board: the top Now item ships and checks off, then a pointer drags cards forward from Next to Now and from Later to Next while the columns close up',
  type: 'video',
  size: { width: 1920, height: 1080 },
  video: { fps: 30, duration: 10 },
  props: {
    product: 'string?',
    title: 'string?',
    updated: 'string?',
    columns: 'string[]?',
    shippedLabel: 'string?',
    cards: { type: 'list', optional: true, min: 8, max: 8, item: { title: 'string', area: 'string' } },
  },
};

const clamp = (v: number) => Math.max(0, Math.min(1, v));
const inOut = (t: number) => (t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2);
const outCubic = (t: number) => 1 - Math.pow(1 - t, 3);
const outBack = (t: number) => 1 + 2.4 * Math.pow(t - 1, 3) + 1.4 * Math.pow(t - 1, 2);
const lerp = (a: number, b: number, t: number) => a + (b - a) * t;

const defaultCards = [
  { title: 'Bulk edit for invoices', area: 'Billing' },
  { title: 'Faster search on large workspaces', area: 'Performance' },
  { title: 'Custom roles and permissions', area: 'Admin' },
  { title: 'Audit log export to S3', area: 'Security' },
  { title: 'Slack approvals', area: 'Integrations' },
  { title: 'Offline mode for mobile', area: 'Mobile' },
  { title: 'Public API v2', area: 'Platform' },
  { title: 'Multi-currency reports', area: 'Billing' },
];

// Where each card sits (column, row) in each state; null = gone
const STATES = [
  [[0, 0], [0, 1], [1, 0], [1, 1], [1, 2], [2, 0], [2, 1], [2, 2]],
  [null, [0, 0], [1, 0], [1, 1], [1, 2], [2, 0], [2, 1], [2, 2]],
  [null, [0, 0], [0, 1], [1, 0], [1, 1], [2, 0], [2, 1], [2, 2]],
  [null, [0, 0], [0, 1], [1, 0], [1, 1], [1, 2], [2, 0], [2, 1]],
];
const MOVES = [
  { a: 1500, b: 2500, card: 0 },
  { a: 3600, b: 4900, card: 2 },
  { a: 6000, b: 7300, card: 5 },
];

export default function RoadmapNowNextLater({
  tw,
  fit,
  pointer,
  frame,
  config,
  product = 'Quill',
  title = 'Public roadmap',
  updated = 'Updated every Monday',
  columns = ['Now', 'Next', 'Later'],
  shippedLabel = 'Shipped',
  cards = defaultCards,
}) {
  const c = config?.colors || {};
  const ms = (frame / 30) * 1000;
  const out = 1 - inOut(clamp((ms - 9450) / 500));
  const intro = (d: number) => outCubic(clamp((ms - d) / 600));

  const X0 = 110;
  const COLW = 540;
  const CGAP = 45;
  const Y0 = 372;
  const CARD_H = 206;
  const RGAP = 22;
  const colX = (col: number) => X0 + col * (COLW + CGAP);
  const rowY = (row: number) => Y0 + row * (CARD_H + RGAP);

  // State index and blend
  let si = 0;
  let t = 0;
  for (let m = 0; m < MOVES.length; m++) {
    if (ms >= MOVES[m].a) {
      si = m;
      t = inOut(clamp((ms - MOVES[m].a) / (MOVES[m].b - MOVES[m].a)));
    }
  }
  const from = STATES[si];
  const to = STATES[si + 1];
  const moving = MOVES[si];
  const shipK = clamp((ms - 900) / 500); // check appears before the ship move
  const countIn = (st, col) => st.filter((p) => p && p[0] === col).length;
  const colCount = (col: number) => (t > 0.5 ? countIn(to, col) : countIn(from, col));

  const order = [...cards.map((_, i) => i).filter((i) => i !== moving.card || si === 0), ...(si === 0 ? [] : [moving.card])];

  return (
    <div style={tw('flex w-full h-full bg-background relative')}>
      <div style={{ display: 'flex', position: 'absolute', inset: 0, opacity: out }}>
        {/* Header */}
        <div style={{ ...tw('flex absolute left-[110px] right-[110px] top-[64px] items-end justify-between'), opacity: intro(0) }}>
          <div style={tw('flex flex-col')}>
            <span style={fit(product, { width: 600, height: 40, max: 30, min: 16, className: 'font-semibold text-muted-foreground' })}>{product}</span>
            <span style={fit(title, { width: 1100, height: 100, max: 84, min: 40, className: 'font-bold text-foreground tracking-tighter leading-none mt-3' })}>{title}</span>
          </div>
          <span style={fit(updated, { width: 500, height: 40, max: 28, min: 15, className: 'text-muted-foreground text-right' })}>{updated}</span>
        </div>

        {/* Column headers and lanes */}
        {columns.slice(0, 3).map((name, col) => (
          <div key={col} style={{ ...tw('flex flex-col absolute'), left: colX(col), top: 270, width: COLW, opacity: intro(150 + col * 100) }}>
            <div style={tw('flex items-center gap-4 h-[50px]')}>
              <div style={{ display: 'flex', width: 14, height: 14, borderRadius: 7, backgroundColor: col === 0 ? c.primary : c['muted-foreground'], opacity: col === 2 ? 0.5 : 1 }} />
              <span style={fit(name, { width: 360, height: 50, max: 38, min: 18, className: 'font-semibold text-foreground' })}>{name}</span>
              <span style={{ fontSize: 32, color: c['muted-foreground'] }}>{String(colCount(col))}</span>
            </div>
            <div style={{ display: 'flex', height: 3 * (CARD_H + RGAP) + 26, marginTop: 22, borderRadius: 28, backgroundColor: c.card, opacity: 0.5 }} />
          </div>
        ))}

        {/* Cards */}
        {order.map((i) => {
          const card = cards[i];
          const a = from[i];
          const b = to[i];
          const isMoving = i === moving.card && si > 0 && t > 0 && t < 1;
          const shipped = i === 0;
          if (!a && !b) return null;
          let x;
          let y;
          let op = 1;
          let sc = 1;
          let rot = 0;
          if (shipped && si === 0) {
            // Ships: lifts, fades and slides off up-left
            x = colX(a[0]) + 20 - t * 30;
            y = rowY(a[1]) + 20 - t * 60;
            op = 1 - t;
            sc = 1 + 0.04 * Math.sin(t * Math.PI);
          } else if (!a) {
            return null;
          } else {
            const pb = b || a;
            x = lerp(colX(a[0]), colX(pb[0]), t) + 20;
            y = lerp(rowY(a[1]), rowY(pb[1]), t) + 20;
            if (isMoving) {
              sc = 1 + 0.04 * Math.sin(t * Math.PI);
              rot = 2.5 * Math.sin(t * Math.PI);
            }
          }
          const enter = intro(400 + i * 70);
          const inNow = (b || a)[0] === 0 && (t > 0.5 || !b ? true : a[0] === 0);
          return (
            <div
              key={i}
              style={{
                ...tw('flex flex-col absolute bg-card rounded-[22px] px-7 py-6'),
                left: x,
                top: y + (1 - enter) * 30,
                width: COLW - 40,
                height: CARD_H - 20,
                border: `2px solid ${isMoving ? c.primary : c.border}`,
                opacity: op * enter,
                transform: `scale(${sc}) rotate(${rot}deg)`,
                boxShadow: isMoving ? '0 24px 50px rgba(0,0,0,0.35)' : 'none',
              }}
            >
              <div style={tw('flex items-center justify-between')}>
                <span style={fit(card.area, { width: 300, height: 34, max: 24, min: 12, className: 'font-medium text-muted-foreground' })}>{card.area}</span>
                {shipped && (
                  <div style={{ ...tw('flex items-center gap-2'), opacity: shipK }}>
                    <div style={{ ...tw('flex w-8 h-8 rounded-full bg-primary items-center justify-center'), transform: `scale(${outBack(shipK)})` }}>
                      <svg width="16" height="16" viewBox="0 0 16 16">
                        <path d="M3.5 8.5 L6.5 11.5 L12.5 5" stroke={c['primary-foreground']} strokeWidth="2.4" fill="none" strokeLinecap="round" strokeLinejoin="round" />
                      </svg>
                    </div>
                    <span style={fit(shippedLabel, { width: 140, height: 34, max: 24, min: 12, className: 'font-semibold text-primary' })}>{shippedLabel}</span>
                  </div>
                )}
              </div>
              <span style={fit(card.title, { width: COLW - 96, height: 84, lines: 2, max: 34, min: 18, lineHeight: 1.2, className: 'font-semibold text-card-foreground tracking-tight mt-3' })}>{card.title}</span>
              {inNow && !shipped && (
                <div style={{ display: 'flex', height: 6, borderRadius: 3, backgroundColor: c.muted, marginTop: 'auto' }}>
                  <div style={{ display: 'flex', width: `${(i === 1 ? 70 : 20) * (b && a[0] !== 0 ? t : 1)}%`, height: 6, borderRadius: 3, backgroundColor: c.primary }} />
                </div>
              )}
            </div>
          );
        })}
      </div>

      {pointer(
        [
          { x: 1980, y: 1140 },
          { x: 1980, y: 1140, at: 2300 },
          { x: colX(1) + 260, y: rowY(0) + 110, at: 3550, click: true },
          { x: colX(0) + 260, y: rowY(1) + 110, at: 4900 },
          { x: colX(2) + 260, y: rowY(0) + 110, at: 5950, click: true },
          { x: colX(1) + 260, y: rowY(2) + 110, at: 7300 },
          { x: 1980, y: 1140, at: 8800 },
        ],
        { size: 36, color: c.foreground, outline: c.background, rippleColor: c.primary, ease: 'in-out-cubic', move: 1300, fade: true }
      )}
    </div>
  );
}
