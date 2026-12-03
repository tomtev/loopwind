export const meta = {
  name: 'shorts-stat-shock-buildup',
  description: 'A 9:16 stat reveal for Shorts and Reels: a setup line asks the question, then a 100-square grid fills one square at a time while a huge percentage counts up beside it. When it lands the number punches, a wave runs through the filled squares and the setup line turns into the punchline, with the source underneath.',
  type: 'video',
  size: { width: 1080, height: 1920 },
  video: { fps: 30, duration: 10 },
  props: {
    setup: 'string?',
    value: 'number?',
    punchline: 'string?',
    unitLabel: 'string?',
    source: 'string?',
  },
};

const FRAMES = 300;
const X = 72;
const W = 936;

function rgb(c) {
  const h = String(c || '').replace('#', '');
  const f = h.length === 3 ? h.split('').map((x) => x + x).join('') : h.slice(0, 6);
  return [0, 2, 4].map((i) => parseInt(f.slice(i, i + 2), 16) || 0);
}
const brightness = (c) => {
  const [r, g, b] = rgb(c);
  return (0.299 * r + 0.587 * g + 0.114 * b) / 255;
};
const clamp = (x) => Math.max(0, Math.min(1, x));
const easeOut = (t) => 1 - Math.pow(1 - clamp(t), 3);
const easeIn = (t) => Math.pow(clamp(t), 2.4);
// Slow start, fast finish: the count builds tension
const build = (t) => {
  t = clamp(t);
  return t < 0.7 ? 0.55 * Math.pow(t / 0.7, 1.6) : 0.55 + 0.45 * (1 - Math.pow(1 - (t - 0.7) / 0.3, 2));
};

export default function ShortsStatShockBuildup({
  tw,
  fit,
  config,
  frame,
  counter,
  setup = 'We asked 1,204 SaaS teams how they ship releases.',
  value = 87,
  punchline = 'still sign off releases in a spreadsheet.',
  unitLabel = 'out of every 100 teams',
  source = 'Ledgerline State of Releases 2026 · n = 1,204',
}) {
  const c = config.colors;
  const f = frame % FRAMES;
  const hl = Math.abs(brightness(c.primary) - brightness(c.background)) > 0.22 ? 'primary' : 'foreground';
  const v = Math.max(0, Math.min(100, Math.round(Number(value) || 0)));

  const C0 = 40; // count starts
  const C1 = 150; // count lands
  const t = build((f - C0) / (C1 - C0));
  const shown = v * t;
  const prev = v * build((f - 1 - C0) / (C1 - C0));
  const filled = Math.floor(shown + 0.0001);
  const punch = f >= C1 ? Math.sin(clamp((f - C1) / 10) * Math.PI) : 0;
  const swap = easeOut((f - C1 - 10) / 16);
  const intro = easeOut(f / 10);
  const outro = easeIn((f - (FRAMES - 14)) / 14);

  const CELL = 58;
  const GAP = 8;
  const GW = CELL * 10 + GAP * 9;
  const GX = X;

  return (
    <div style={tw('flex w-full h-full bg-background relative overflow-hidden')}>
      <div style={{ ...tw('flex absolute w-full h-full'), opacity: intro * (1 - outro) }}>
        {/* Setup, then punchline in the same place */}
        <div style={{ ...tw('flex absolute'), left: X, top: 210, width: W, height: 250, opacity: 1 - swap, transform: `translateY(${-swap * 30}px)` }}>
          <span style={fit(setup, { width: W, height: 250, lines: 3, max: 76, min: 36, className: 'font-bold tracking-tight leading-tight text-foreground' })}>{setup}</span>
        </div>

        {/* The number */}
        <div style={{ ...tw('flex flex-col absolute'), left: X, top: 470 - 190 * swap, width: W }}>
          <div style={{ ...tw(`flex items-end text-${hl}`), transform: `scale(${1 + 0.08 * punch})`, transformOrigin: '0 100%' }}>
            <span style={tw('flex text-[300px] font-bold tracking-tighter leading-none')}>{counter(shown, { previous: prev, decimals: 0, separator: '' })}</span>
            <span style={tw('text-[150px] font-bold tracking-tighter leading-none mb-[24px]')}>%</span>
          </div>
          <span style={{ ...fit(unitLabel, { width: W, max: 40, min: 22, className: 'text-muted-foreground' }), opacity: 1 - swap }}>{unitLabel}</span>
        </div>
        <div style={{ ...tw('flex absolute'), left: X, top: 790 - 190 * swap, width: W, height: 150, opacity: swap, transform: `translateY(${(1 - swap) * 30}px)` }}>
          <span style={fit(punchline, { width: W, height: 150, lines: 2, max: 64, min: 30, className: 'font-bold tracking-tight leading-tight text-foreground' })}>{punchline}</span>
        </div>

        {/* 100 squares */}
        <div style={{ ...tw('flex flex-wrap absolute'), left: GX, top: 960 - 150 * swap, width: GW, gap: GAP }}>
          {Array.from({ length: 100 }, (_, k) => {
            const on = k < filled;
            const pop = on ? easeOut((shown - k) * 1.5) : 0;
            const wave = f >= C1 && k < v ? Math.max(0, Math.sin(clamp((f - C1 - k * 0.35) / 14) * Math.PI)) : 0;
            return (
              <div
                key={k}
                style={{
                  ...tw(`flex rounded-[12px] ${on ? `bg-${hl}` : 'bg-muted'}`),
                  width: CELL,
                  height: CELL,
                  opacity: easeOut((f - 6 - (k % 10) - Math.floor(k / 10)) / 10),
                  transform: `scale(${(on ? 0.82 + 0.18 * pop : 1) * (1 - 0.18 * wave)})`,
                }}
              />
            );
          })}
        </div>

        <span style={{ ...tw('absolute'), left: X, top: 1606 - 150 * swap + 40, ...fit(source, { width: W, max: 26, min: 16, className: 'text-muted-foreground' }), opacity: easeOut((f - C1) / 14) }}>{source}</span>
      </div>
    </div>
  );
}
