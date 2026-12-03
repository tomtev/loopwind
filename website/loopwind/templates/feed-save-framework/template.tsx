export const meta = {
  name: 'feed-save-framework',
  description: 'A "save this" framework post in 4:5: the axes of a 2×2 matrix draw in, the four quadrants appear, ideas drop onto the grid one by one, the winning quadrant fills in and a save prompt with a bookmark slides up. It clears at the end so it loops.',
  type: 'video',
  size: { width: 1080, height: 1350 },
  video: { fps: 30, duration: 9 },
  props: {
    author: 'string?',
    handle: 'string?',
    title: 'string?',
    xAxis: 'string?',
    yAxis: 'string?',
    quadrants: 'string[]?',
    winner: 'number?',
    items: '{label: string, x: number, y: number}[]?',
    save: 'string?',
  },
};

const clamp = (v) => Math.max(0, Math.min(1, v));
const out = (t) => 1 - Math.pow(1 - clamp(t), 3);
const back = (t) => {
  t = clamp(t);
  const c1 = 1.70158;
  return 1 + (c1 + 1) * Math.pow(t - 1, 3) + c1 * Math.pow(t - 1, 2);
};
const easeIn = (t) => Math.pow(clamp(t), 2.2);
function brightness(c) {
  const h = String(c || '').replace('#', '');
  if (!/^[0-9a-f]{6}/i.test(h)) return 1;
  const [r, g, b] = [0, 2, 4].map((i) => parseInt(h.slice(i, i + 2), 16) / 255);
  return 0.299 * r + 0.587 * g + 0.114 * b;
}

const defaultItems = [
  { label: 'Fix onboarding copy', x: 0.1, y: 0.8 },
  { label: 'Usage-based pricing', x: 0.9, y: 0.84 },
  { label: 'Dark mode', x: 0.88, y: 0.3 },
  { label: 'Faster search', x: 0.16, y: 0.62 },
  { label: 'New icon set', x: 0.12, y: 0.24 },
  { label: 'Rewrite the API', x: 0.9, y: 0.12 },
];

export default function FeedSaveFramework({
  tw,
  fit,
  frame,
  config,
  author = 'Jonas Reyes',
  handle = '@jonas.ships',
  title = 'Stop arguing about the roadmap. Plot it.',
  xAxis = 'Effort',
  yAxis = 'Impact',
  quadrants = ['Quick wins', 'Big bets', 'Fill-ins', 'Skip for now'],
  winner = 0,
  items = defaultItems,
  save = 'Save this for your next planning session',
}) {
  const c = config.colors;
  const hl = Math.abs(brightness(c.primary) - brightness(c.card)) > 0.25 ? 'primary' : 'foreground';
  const hlFg = hl === 'primary' ? 'primary-foreground' : 'background';
  const ms = (frame / 30) * 1000;
  const fade = 1 - easeIn((ms - 8350) / 550);

  const S = 820;
  const L = 150;
  const T = 330;
  const half = S / 2;
  const GAP = 10;
  const qw = half - GAP / 2;
  const axis = out((ms - 350) / 900);
  const fill = out((ms - 5500) / 700);
  const list = items.slice(0, 8);
  const saveIn = out((ms - 6300) / 650);
  const mark = out((ms - 6800) / 400);

  // Quadrant order: top-left, top-right, bottom-left, bottom-right
  const qpos = [
    [0, 0],
    [half + GAP / 2, 0],
    [0, half + GAP / 2],
    [half + GAP / 2, half + GAP / 2],
  ];
  const inWinner = (it) => {
    const col = it.x < 0.5 ? 0 : 1;
    const row = it.y >= 0.5 ? 0 : 1;
    return row * 2 + col === winner;
  };

  return (
    <div style={tw('flex w-full h-full bg-background relative overflow-hidden')}>
      <div style={{ ...tw('flex w-full h-full relative'), opacity: fade }}>
        {/* Header */}
        <div style={{ ...tw('flex flex-col absolute'), left: 80, top: 72, width: 920 }}>
          <div style={{ ...tw('flex items-center gap-3'), opacity: out(ms / 500) }}>
            <span style={tw('text-2xl font-semibold text-foreground')}>{author}</span>
            <span style={tw('text-2xl text-muted-foreground')}>{handle}</span>
          </div>
          <div style={{ ...tw('flex mt-4'), opacity: out((ms - 100) / 600), transform: `translateY(${(1 - out((ms - 100) / 600)) * 30}px)` }}>
            <span style={fit(title, { width: 920, height: 150, lines: 2, max: 68, min: 36, className: 'font-bold tracking-tight text-foreground text-balance', lineHeight: 1.05 })}>{title}</span>
          </div>
        </div>

        {/* Quadrants */}
        {qpos.map(([x, y], q) => {
          const a = out((ms - 900 - q * 120) / 500);
          const win = q === winner;
          return (
            <div
              key={q}
              style={{
                ...tw('flex absolute rounded-3xl'),
                left: L + x,
                top: T + y,
                width: qw,
                height: qw,
                opacity: a,
                transform: `scale(${0.94 + 0.06 * a})`,
                backgroundColor: c.card,
                border: `1px solid ${c.border}`,
              }}
            >
              {win && <div style={{ ...tw(`flex absolute inset-0 rounded-3xl bg-${hl}`), opacity: fill }} />}
              <div style={{ ...tw('flex absolute'), left: 26, top: q < 2 ? 22 : undefined, bottom: q < 2 ? undefined : 22, width: qw - 52 }}>
                <span style={{ ...fit(quadrants[q] || '', { width: qw - 52, max: 30, min: 18, className: 'font-semibold' }), color: win && fill > 0.5 ? c[hlFg] : c['muted-foreground'] }}>{quadrants[q]}</span>
              </div>
            </div>
          );
        })}

        {/* Axes */}
        <div style={{ ...tw('flex absolute bg-foreground rounded-full'), left: L - 28, top: T + S + 22 - 3, width: (S + 28) * axis, height: 5 }} />
        <div style={{ ...tw('flex absolute bg-foreground rounded-full'), left: L - 28 - 1, top: T + S + 22 - (S + 22) * axis, width: 5, height: (S + 22) * axis }} />
        <svg width="30" height="30" viewBox="0 0 30 30" style={{ position: 'absolute', left: L + S - 14, top: T + S + 5, opacity: clamp(axis * 3 - 2) }}>
          <path d="M8 5 L22 15 L8 25" stroke={c.foreground} strokeWidth="5" fill="none" strokeLinecap="round" strokeLinejoin="round" />
        </svg>
        <svg width="30" height="30" viewBox="0 0 30 30" style={{ position: 'absolute', left: L - 41, top: T - 14, opacity: clamp(axis * 3 - 2) }}>
          <path d="M5 22 L15 8 L25 22" stroke={c.foreground} strokeWidth="5" fill="none" strokeLinecap="round" strokeLinejoin="round" />
        </svg>
        <div style={{ ...tw('flex absolute justify-end'), left: L + S - 400, top: T + S + 36, width: 400, opacity: out((ms - 1000) / 500) }}>
          <span style={tw('text-3xl font-semibold text-foreground')}>{xAxis}</span>
        </div>
        <div style={{ ...tw('flex absolute items-center justify-end'), left: L - 60 - 200, top: T + 200, width: 400, height: 40, transform: 'rotate(-90deg)', opacity: out((ms - 1000) / 500) }}>
          <span style={tw('text-3xl font-semibold text-foreground')}>{yAxis}</span>
        </div>

        {/* Items */}
        {list.map((it, i) => {
          const at = 1800 + i * 480;
          const a = back((ms - at) / 520);
          const o = out((ms - at) / 300);
          const px = L + clamp(it.x) * S;
          const py = T + (1 - clamp(it.y)) * S;
          const win = inWinner(it);
          const dim = win ? 1 : 1 - 0.45 * fill;
          const onFill = win && fill > 0.5;
          const right = it.x < 0.5;
          return (
            <div key={i} style={{ ...tw('flex absolute items-center'), left: right ? px - 16 : px - 316, top: py - 16, width: 332, height: 32, flexDirection: right ? 'row' : 'row-reverse', opacity: o * dim, transform: `translateY(${(1 - a) * -40}px)` }}>
              <div style={{ ...tw('flex rounded-full'), width: 32, height: 32, backgroundColor: onFill ? c[hlFg] : c.foreground, boxShadow: '0 4px 10px rgba(0,0,0,0.25)' }} />
              <span style={{ ...fit(it.label, { width: 280, max: 24, min: 16, className: 'font-semibold' }), color: onFill ? c[hlFg] : c.foreground, marginLeft: right ? 14 : 0, marginRight: right ? 0 : 14 }}>{it.label}</span>
            </div>
          );
        })}

        {/* Save prompt */}
        <div style={{ ...tw('flex absolute items-center gap-5'), left: 80, top: 1250, width: 760, opacity: saveIn, transform: `translateY(${(1 - saveIn) * 40}px)` }}>
          <svg width="44" height="52" viewBox="0 0 24 28">
            <path d="M4 2.5 H20 V25.5 L12 19.5 L4 25.5 Z" fill={c.foreground} />
            <path d="M4 2.5 H20 V25.5 L12 19.5 L4 25.5 Z" fill={c[hl]} opacity={mark} />
          </svg>
          <span style={fit(save, { width: 690, max: 34, min: 20, className: 'font-semibold text-foreground' })}>{save}</span>
        </div>
      </div>
    </div>
  );
}
