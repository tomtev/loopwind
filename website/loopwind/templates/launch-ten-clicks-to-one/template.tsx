export const meta = {
  name: 'launch-ten-clicks-to-one',
  description: 'Before and after a workflow launch: a pointer races through ten small steps while a click counter and timer run up, then the same job takes one click on the new button, and two bars compare clicks and time',
  type: 'video',
  size: { width: 1080, height: 1350 },
  video: { fps: 30, duration: 10 },
  props: {
    headline: 'string?',
    steps: 'string[]?',
    button: 'string?',
    doneLabel: 'string?',
    beforeLabel: 'string?',
    afterLabel: 'string?',
    beforeSeconds: 'number?',
    afterSeconds: 'number?',
  },
};

function rgb(c) {
  const h = String(c || '').replace('#', '');
  if (!/^[0-9a-f]{3}([0-9a-f]{3})?$/i.test(h)) return [128, 128, 128];
  const f = h.length === 3 ? h.split('').map((x) => x + x).join('') : h;
  return [0, 2, 4].map((i) => parseInt(f.slice(i, i + 2), 16));
}
const brightness = (c) => { const [r, g, b] = rgb(c); return (0.299 * r + 0.587 * g + 0.114 * b) / 255; };
const clamp = (v) => Math.max(0, Math.min(1, v));
const ease = (t) => 1 - Math.pow(1 - clamp(t), 3);
const inOut = (t) => { t = clamp(t); return t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2; };

const DEFAULT_STEPS = ['Open Reports', 'Pick a report', 'Click Export', 'Choose format', 'Set date range', 'Pick columns', 'Confirm filters', 'Queue export', 'Wait for email', 'Download file'];

const PAD = 70;
const BEFORE_Y = 300, TILE_W = 159, TILE_H = 118, GAP = 16;
const AFTER_Y = 760;
const SUM_Y = 1120;

export default function LaunchTenClicksToOne({
  tw, fit, frame, config, pointer,
  headline = 'Exports now take one click',
  steps = DEFAULT_STEPS,
  button = 'Export report',
  doneLabel = 'Sent to your inbox',
  beforeLabel = 'Before',
  afterLabel = 'Now',
  beforeSeconds = 42,
  afterSeconds = 2,
}) {
  const c = config?.colors || {};
  const ms = (frame / 30) * 1000;
  const hlCard = Math.abs(brightness(c.primary) - brightness(c.card)) > 0.2 ? c.primary : c.foreground;
  const fade = Math.min(ease(ms / 400), 1 - inOut((ms - 9400) / 500));
  const n = steps.length;

  const S0 = 900, STEP = 330;
  const clickAt = (i) => S0 + i * STEP;
  const clicks = steps.filter((_, i) => ms >= clickAt(i)).length;
  const beforeEnd = clickAt(n - 1);
  const timeBefore = Math.round(beforeSeconds * clamp((ms - S0) / (beforeEnd - S0)));
  const BTN = beforeEnd + 1200;
  const btnClicked = ms >= BTN;
  const doneT = ease((ms - BTN - 200) / 400);
  const afterDim = ms < beforeEnd + 400 ? 0.45 : 0.45 + 0.55 * ease((ms - beforeEnd - 400) / 400);
  const beforeDim = ms < beforeEnd + 400 ? 1 : 1 - 0.45 * ease((ms - beforeEnd - 400) / 400);
  const sumT = ease((ms - BTN - 600) / 600);
  const bar = (t0) => inOut((ms - t0) / 800);

  const tilePos = (i) => {
    const col = i % 5, row = Math.floor(i / 5);
    return { x: PAD + 40 + col * (TILE_W + GAP), y: BEFORE_Y + 104 + row * (TILE_H + GAP) };
  };
  const stops = [{ x: 900, y: 1300 }];
  steps.forEach((_, i) => { const p = tilePos(i); stops.push({ x: p.x + TILE_W - 40, y: p.y + TILE_H - 34, at: clickAt(i), click: true }); });
  stops.push({ x: 540, y: AFTER_Y + 200, at: BTN, click: true });
  stops.push({ x: 900, y: 1300, at: BTN + 1300 });

  const fmt = (s) => `0:${String(s).padStart(2, '0')}`;
  const timeAfter = btnClicked ? afterSeconds : 0;

  return (
    <div style={tw('flex w-full h-full bg-background')}>
      <div style={{ display: 'flex', position: 'relative', width: 1080, height: 1350, opacity: fade }}>
        {/* Headline */}
        <div style={{ display: 'flex', position: 'absolute', left: PAD, top: 80, width: 1080 - PAD * 2, height: 170, alignItems: 'center' }}>
          <span style={fit(headline, { width: 1080 - PAD * 2, lines: 2, max: 92, min: 40, className: 'font-bold text-foreground tracking-tighter leading-none text-balance' })}>{headline}</span>
        </div>

        {/* Before */}
        <div style={{ ...tw('flex flex-col bg-card border border-border rounded-3xl'), position: 'absolute', left: PAD, top: BEFORE_Y, width: 1080 - PAD * 2, height: 420, opacity: beforeDim }}>
          <div style={tw('flex items-center justify-between px-10 pt-8')}>
            <span style={tw('text-3xl font-semibold text-foreground')}>{beforeLabel}</span>
            <div style={tw('flex items-baseline gap-6')}>
              <span style={tw('text-2xl text-muted-foreground')}>{`${clicks} ${clicks === 1 ? 'click' : 'clicks'}`}</span>
              <span style={tw('text-2xl font-semibold text-foreground w-[64px] text-right')}>{fmt(timeBefore)}</span>
            </div>
          </div>
        </div>
        {steps.map((label, i) => {
          const p = tilePos(i);
          const t = ease((ms - clickAt(i)) / 220);
          return (
            <div key={i} style={{ ...tw('flex flex-col justify-between rounded-2xl p-4'), position: 'absolute', left: p.x, top: p.y, width: TILE_W, height: TILE_H, backgroundColor: t > 0.5 ? c.muted : c.background, border: `1px solid ${c.border}`, opacity: beforeDim, transform: `scale(${1 - 0.05 * Math.sin(Math.PI * t)})` }}>
              <div style={tw('flex items-center justify-between')}>
                <span style={{ fontSize: 17, fontWeight: 600, color: c['muted-foreground'] }}>{i + 1}</span>
                <svg width="18" height="18" viewBox="0 0 20 20" style={{ opacity: t }}>
                  <path d="M4 10.5 L8.5 15 L16 6" stroke={c['muted-foreground']} strokeWidth="2.6" fill="none" strokeLinecap="round" strokeLinejoin="round" />
                </svg>
              </div>
              <span style={fit(label, { width: TILE_W - 32, lines: 2, max: 18, min: 12, className: 'text-foreground leading-tight' })}>{label}</span>
            </div>
          );
        })}

        {/* After */}
        <div style={{ ...tw('flex flex-col bg-card border border-border rounded-3xl'), position: 'absolute', left: PAD, top: AFTER_Y, width: 1080 - PAD * 2, height: 320, opacity: afterDim }}>
          <div style={tw('flex items-center justify-between px-10 pt-8')}>
            <span style={tw('text-3xl font-semibold text-foreground')}>{afterLabel}</span>
            <div style={tw('flex items-baseline gap-6')}>
              <span style={tw('text-2xl text-muted-foreground')}>{`${btnClicked ? 1 : 0} ${btnClicked ? 'click' : 'clicks'}`}</span>
              <span style={tw('text-2xl font-semibold text-foreground w-[64px] text-right')}>{fmt(timeAfter)}</span>
            </div>
          </div>
          <div style={tw('flex flex-1 items-center justify-center')}>
            <div style={{ ...tw('flex items-center justify-center gap-4 rounded-2xl'), width: 560, height: 104, backgroundColor: hlCard, transform: `scale(${btnClicked && ms < BTN + 160 ? 0.95 : 1})` }}>
              <div style={{ display: 'flex', position: 'relative', width: 480, height: 50, justifyContent: 'center' }}>
                <span style={{ ...fit(button, { width: 440, max: 34, min: 18, className: 'font-semibold text-center' }), color: c['primary-foreground'], position: 'absolute', opacity: 1 - doneT }}>{button}</span>
                <div style={{ display: 'flex', alignItems: 'center', gap: 14, position: 'absolute', opacity: doneT, transform: `translateY(${(1 - doneT) * 10}px)` }}>
                  <svg width="30" height="30" viewBox="0 0 20 20"><path d="M4 10.5 L8.5 15 L16 6" stroke={c['primary-foreground']} strokeWidth="2.6" fill="none" strokeLinecap="round" strokeLinejoin="round" /></svg>
                  <span style={{ ...fit(doneLabel, { width: 380, max: 34, min: 18, className: 'font-semibold' }), color: c['primary-foreground'] }}>{doneLabel}</span>
                </div>
              </div>
            </div>
          </div>
        </div>

        {/* Summary bars */}
        <div style={{ display: 'flex', flexDirection: 'column', gap: 26, position: 'absolute', left: PAD, top: SUM_Y, width: 1080 - PAD * 2, opacity: sumT }}>
          {[
            ['Clicks', n, 1, `${n}`, '1'],
            ['Seconds', beforeSeconds, afterSeconds, `${beforeSeconds}`, `${afterSeconds}`],
          ].map(([label, a, b, la, lb], r) => (
            <div key={r} style={tw('flex items-center gap-6')}>
              <span style={tw('text-2xl text-muted-foreground w-[130px]')}>{label}</span>
              <div style={tw('flex flex-col flex-1 gap-2')}>
                <div style={tw('flex items-center gap-4')}>
                  <div style={{ display: 'flex', height: 14, borderRadius: 7, width: 620 * bar(BTN + 700 + r * 200), backgroundColor: c.border }} />
                  <span style={tw('text-xl text-muted-foreground')}>{la}</span>
                </div>
                <div style={tw('flex items-center gap-4')}>
                  <div style={{ display: 'flex', height: 14, borderRadius: 7, width: Math.max(14, 620 * (Number(b) / Number(a))) * bar(BTN + 900 + r * 200), backgroundColor: hlCard }} />
                  <span style={tw('text-xl font-semibold text-foreground')}>{lb}</span>
                </div>
              </div>
            </div>
          ))}
        </div>

        {pointer(stops, { color: c.foreground, outline: c.background, size: 34 })}
      </div>
    </div>
  );
}
