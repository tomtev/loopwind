export const meta = {
  name: 'short-tier-list-ranking',
  description: 'A 9:16 tier list short: an empty S/A/B/C board waits above a pool of tool tiles, and one by one each tile lifts out of the pool, its name pops up as a caption with the verdict, and it flies into its row and lands with a bounce until every row has filled. Text stays clear of the bottom fifth and right edge where the app buttons sit',
  type: 'video',
  size: { width: 1080, height: 1920 },
  video: { fps: 30, duration: 10.5 },
  props: {
    title: 'string?',
    tiers: 'string[]?',
    items: { type: 'list', label: 'Items', optional: true, min: 4, max: 8, item: { name: 'string', tier: { type: 'select', options: ['0', '1', '2', '3'] } } },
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

const START = 900;
const STEP = 1000;
const TILE = 150;
const ROW_H = 180;
const BOARD_Y = 490;
const LETTER_W = 150;
const POOL_Y = 1290;

export default function ShortTierListRanking({
  tw,
  fit,
  config,
  frame,
  title = 'Ranking every tool in my startup stack',
  tiers = ['S', 'A', 'B', 'C'],
  items = [
    { name: 'Tasklane', tier: '0' },
    { name: 'Chatterly', tier: '2' },
    { name: 'Pagewise', tier: '1' },
    { name: 'Ticketry', tier: '3' },
    { name: 'Framekit', tier: '0' },
    { name: 'Hookflow', tier: '2' },
    { name: 'Ledgerly', tier: '0' },
    { name: 'Boardly', tier: '3' },
  ],
}) {
  const c = config.colors;
  const hl = Math.abs(lum(c.primary) - lum(c.background)) > 0.25 ? c.primary : c.foreground;
  const hlFg = hl === c.primary ? c['primary-foreground'] : c.background;
  const capShadow = lum(c.foreground) > 0.5 ? '0 5px 0 rgba(0,0,0,0.55), 0 0 22px rgba(0,0,0,0.45)' : 'none';
  const ms = (frame / 30) * 1000;
  const list = items.slice(0, 8);
  const n = list.length;
  const endFade = in2((ms - 10100) / 400);

  // Row colours: S is the brand colour, the rest step down from foreground to the card colour
  const rowFill = [hl, mix(c.card, c.foreground, 0.7), mix(c.card, c.foreground, 0.45), mix(c.card, c.foreground, 0.22)];
  const rowText = rowFill.map((f, i) => (i === 0 ? hlFg : lum(f) > 0.5 ? c.background : c.foreground));

  // Slot of each item in its row
  const slot = [];
  const perRow = [0, 0, 0, 0];
  list.forEach((it) => {
    const r = Math.max(0, Math.min(3, Number(it.tier) || 0));
    slot.push({ row: r, col: perRow[r]++ });
  });

  // Tiles sit a step lighter than the card so they read on the row tracks in any brand
  const tileBg = lum(c.card) < 0.5 ? mix(c.card, c.foreground, 0.12) : c.card;
  const boardX = X0;
  const trackX = boardX + LETTER_W + 12;
  const poolGap = (SAFE_W - 4 * TILE) / 3;

  const titleSt = fit(title, { width: SAFE_W, lines: 2, max: 60, min: 36, className: 'font-bold tracking-tight leading-[1.08]' });

  // Current caption: the item being placed
  const cur = Math.floor((ms - START) / STEP);
  const curLocal = ms - START - cur * STEP;

  const Tile = ({ it, style }) => (
    <div style={{ ...tw('flex flex-col items-center justify-center absolute rounded-[28px]'), width: TILE, height: TILE, backgroundColor: tileBg, boxShadow: '0 14px 30px rgba(0,0,0,0.3)', ...style }}>
      <span style={{ ...tw('text-5xl font-bold tracking-tight leading-none'), color: c['card-foreground'] }}>{it.name.slice(0, 2)}</span>
      <span style={{ ...fit(it.name, { width: TILE - 24, lines: 1, max: 24, min: 14, className: 'font-bold' }), color: c['muted-foreground'], marginTop: 8 }}>{it.name}</span>
    </div>
  );

  return (
    <div style={tw('flex w-full h-full bg-background relative overflow-hidden')}>
      <div style={{ ...tw('flex absolute inset-0'), opacity: 1 - endFade }}>
        <div style={{ ...tw('flex absolute'), left: X0, top: 220, width: SAFE_W, opacity: out3(ms / 400) }}>
          <span style={{ ...titleSt, color: c.foreground, textShadow: capShadow }}>{title}</span>
        </div>

        {/* The board */}
        {[0, 1, 2, 3].map((r) => {
          const t = out3((ms - 80 - r * 70) / 400);
          return (
            <div key={r} style={{ ...tw('flex absolute gap-3'), left: boardX, top: BOARD_Y + r * (ROW_H + 12), opacity: t, transform: `translateX(${(1 - t) * -60}px)` }}>
              <div style={{ ...tw('flex items-center justify-center rounded-[24px]'), width: LETTER_W, height: ROW_H, backgroundColor: rowFill[r] }}>
                <span style={{ ...tw('text-[88px] font-bold tracking-tight leading-none'), color: rowText[r] }}>{tiers[r] || ''}</span>
              </div>
              <div style={{ ...tw('flex rounded-[24px] bg-card'), width: SAFE_W - LETTER_W - 12, height: ROW_H, opacity: 0.55 }} />
            </div>
          );
        })}

        {/* Tiles: waiting in the pool, then flying to their row */}
        {list.map((it, i) => {
          const at = START + i * STEP;
          const poolI = i % 4;
          const poolRow = Math.floor(i / 4);
          const px = X0 + poolI * (TILE + poolGap) - TILE * 0.1 + (SAFE_W - 4 * TILE - 3 * poolGap) / 2;
          const py = POOL_Y + poolRow * (TILE * 0.75 + 14) - TILE * 0.125;
          const s = slot[i];
          const tx = trackX + 18 + s.col * (TILE + 14);
          const ty = BOARD_Y + s.row * (ROW_H + 12) + (ROW_H - TILE) / 2;
          const lift = out3((ms - at) / 220);
          const fly = inOut((ms - at - 380) / 420);
          const land = ms - at - 800;
          const squash = land > 0 && land < 260 ? Math.sin((land / 260) * Math.PI) * 0.12 : 0;
          const appear = out3((ms - 200 - i * 50) / 350);
          const x = px + (tx - px) * fly;
          const y = py + (ty - py) * fly - lift * 40 * (1 - fly) - Math.sin(fly * Math.PI) * 120;
          const sc = (0.75 + 0.25 * fly + 0.15 * lift * (1 - fly)) * appear;
          return <Tile key={i} it={it} style={{ left: x, top: y, transform: `scale(${sc * (1 + squash)}, ${sc * (1 - squash)})`, opacity: appear, zIndex: ms > at ? 5 : 1 }} />;
        })}

        {/* Verdict caption for the tile in the air */}
        {cur >= 0 && cur < n && (
          <div style={{ ...tw('flex items-center gap-6 absolute'), left: X0, top: 376, opacity: 1 - in2((curLocal - 820) / 180) }}>
            <span style={{ ...fit(list[cur].name, { width: 560, lines: 1, max: 72, min: 32, className: 'font-bold tracking-tight' }), color: c.foreground, transform: `scale(${0.6 + 0.4 * back(curLocal / 220)})`, textShadow: capShadow }}>{list[cur].name}</span>
            <div style={{ ...tw('flex items-center justify-center rounded-2xl px-5 py-1'), backgroundColor: rowFill[slot[cur].row], opacity: curLocal > 300 ? 1 : 0, transform: `scale(${back((curLocal - 300) / 250)})` }}>
              <span style={{ ...tw('text-5xl font-bold'), color: rowText[slot[cur].row] }}>{`${tiers[slot[cur].row] || ''} tier`}</span>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
