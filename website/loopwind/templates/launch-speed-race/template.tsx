export const meta = {
  name: 'launch-speed-race',
  description: 'A speed launch staged as a race: the old and new engines start together on two lanes, the new one crosses the finish line while the old one is still crawling, and the speed-up lands as a big number',
  type: 'video',
  size: { width: 1920, height: 1080 },
  video: { fps: 30, duration: 9 },
  props: {
    product: 'string?',
    headline: 'string?',
    oldLabel: 'string?',
    newLabel: 'string?',
    oldSeconds: 'number?',
    newSeconds: 'number?',
    statLabel: 'string?',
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

const TRACK = { x: 520, w: 1180, h: 96 };

export default function LaunchSpeedRace({
  tw, fit, frame, config, count,
  product = 'Fennec 4',
  headline = 'Cold builds, rebuilt from scratch',
  oldLabel = 'Fennec 3',
  newLabel = 'Fennec 4',
  oldSeconds = 11.2,
  newSeconds = 1.4,
  statLabel = 'faster cold builds on the same machine',
}) {
  const c = config?.colors || {};
  const ms = (frame / 30) * 1000;
  const hl = Math.abs(brightness(c.primary) - brightness(c.background)) > 0.2 ? c.primary : c.foreground;
  const hlCard = Math.abs(brightness(c.primary) - brightness(c.card)) > 0.2 ? c.primary : c.foreground;
  const fade = Math.min(ease(ms / 400), 1 - inOut((ms - 8400) / 550));

  const GO = 1100;
  const run = Math.max(0, ms - GO);
  const newMs = newSeconds * 1000;
  const newP = clamp(run / newMs);
  const oldP = clamp(run / (oldSeconds * 1000));
  const newDone = run >= newMs;
  const finishT = ease((run - newMs) / 400);
  const statT = ease((run - newMs - 700) / 700);
  const mult = Math.round(oldSeconds / newSeconds);
  const lights = [0, 1, 2].map((i) => ms >= 300 + i * 260 && ms < GO + 250);
  const goFlash = ms >= GO && ms < GO + 500;

  const Lane = ({ y, label, p, seconds, isNew }) => {
    const elapsed = Math.min(run, seconds * 1000) / 1000;
    const done = run >= seconds * 1000;
    const fill = isNew ? hlCard : c['muted-foreground'];
    return (
      <div style={{ display: 'flex', position: 'absolute', left: 140, top: y, width: 1640, height: TRACK.h, alignItems: 'center' }}>
        <div style={tw('flex flex-col w-[340px]')}>
          <span style={fit(label, { width: 320, max: 40, min: 20, className: 'font-semibold text-foreground tracking-tight' })}>{label}</span>
          <span style={{ ...tw('text-3xl mt-1'), color: isNew && done ? hl : c['muted-foreground'], fontWeight: isNew && done ? 700 : 400 }}>{`${elapsed.toFixed(1)} s`}</span>
        </div>
        <div style={{ ...tw('flex bg-card border border-border rounded-2xl'), position: 'absolute', left: TRACK.x - 140, top: 0, width: TRACK.w, height: TRACK.h, overflow: 'hidden' }}>
          {/* lane ticks */}
          {Array.from({ length: 11 }).map((_, i) => (
            <div key={i} style={{ display: 'flex', position: 'absolute', left: 12 + i * ((TRACK.w - 60) / 10), top: TRACK.h / 2 - 1, width: 18, height: 2, backgroundColor: c.border }} />
          ))}
          <div style={{ display: 'flex', position: 'absolute', left: 8, top: 8, height: TRACK.h - 18, width: Math.max(0, (TRACK.w - 56) * p), borderRadius: 12, backgroundColor: alpha(fill, 0.22) }} />
          <div style={{ display: 'flex', position: 'absolute', left: 8 + Math.max(0, (TRACK.w - 56) * p) - 14, top: 8, height: TRACK.h - 18, width: 14, borderRadius: 7, backgroundColor: fill, opacity: run > 0 ? 1 : 0 }} />
          {/* Finish line */}
          <div style={{ display: 'flex', flexDirection: 'column', position: 'absolute', right: 0, top: 0, width: 32, height: TRACK.h }}>
            {Array.from({ length: 6 }).map((_, r) => (
              <div key={r} style={{ display: 'flex', height: TRACK.h / 6 }}>
                <div style={{ display: 'flex', width: 16, backgroundColor: r % 2 ? c.foreground : c.border }} />
                <div style={{ display: 'flex', width: 16, backgroundColor: r % 2 ? c.border : c.foreground }} />
              </div>
            ))}
          </div>
        </div>
        {isNew && (
          <div style={{ display: 'flex', position: 'absolute', left: TRACK.x - 140 + TRACK.w + 24, top: TRACK.h / 2 - 22, opacity: finishT, transform: `scale(${0.7 + 0.3 * finishT})` }}>
            <div style={{ ...tw('flex w-11 h-11 rounded-full items-center justify-center'), backgroundColor: hl }}>
              <svg width="22" height="22" viewBox="0 0 20 20"><path d="M4 10.5 L8.5 15 L16 6" stroke={c['primary-foreground']} strokeWidth="2.8" fill="none" strokeLinecap="round" strokeLinejoin="round" /></svg>
            </div>
          </div>
        )}
      </div>
    );
  };

  return (
    <div style={tw('flex w-full h-full bg-background')}>
      <div style={{ display: 'flex', position: 'relative', width: 1920, height: 1080, opacity: fade }}>
        {/* Header */}
        <div style={{ display: 'flex', flexDirection: 'column', position: 'absolute', left: 140, top: 110, width: 1300 }}>
          <span style={{ ...tw('text-3xl font-semibold'), color: hl }}>{`Introducing ${product}`}</span>
          <span style={{ ...fit(headline, { width: 1300, max: 96, min: 44, className: 'font-bold text-foreground tracking-tighter leading-none' }), marginTop: 16 }}>{headline}</span>
        </div>
        {/* Start lights */}
        <div style={{ display: 'flex', gap: 14, position: 'absolute', right: 140, top: 150, alignItems: 'center' }}>
          {lights.map((on, i) => (
            <div key={i} style={{ display: 'flex', width: 30, height: 30, borderRadius: 15, backgroundColor: goFlash ? hl : on ? c.foreground : c.border }} />
          ))}
          <span style={{ ...tw('text-2xl font-semibold ml-3 w-[90px]'), color: goFlash ? hl : c['muted-foreground'] }}>{ms < GO ? 'Ready' : 'Go'}</span>
        </div>

        <Lane y={430} label={oldLabel} p={oldP} seconds={oldSeconds} isNew={false} />
        <Lane y={570} label={newLabel} p={newP} seconds={newSeconds} isNew />

        {/* Stat */}
        <div style={{ display: 'flex', alignItems: 'flex-end', gap: 36, position: 'absolute', left: 140, top: 760, width: 1640, opacity: statT, transform: `translateY(${(1 - statT) * 30}px)` }}>
          <div style={{ display: 'flex', fontSize: 200, fontWeight: 700, letterSpacing: -10, lineHeight: 0.9, color: c.foreground }}>
            {count(mult, { start: Math.round(GO + newMs + 700), duration: 900, suffix: '×' })}
          </div>
          <div style={{ display: 'flex', flexDirection: 'column', paddingBottom: 14 }}>
            <span style={fit(statLabel, { width: 900, lines: 2, max: 44, min: 22, className: 'font-semibold text-foreground tracking-tight leading-tight' })}>{statLabel}</span>
            <span style={{ ...tw('text-2xl text-muted-foreground mt-2') }}>{`${newSeconds.toFixed(1)} s instead of ${oldSeconds.toFixed(1)} s`}</span>
          </div>
        </div>
      </div>
    </div>
  );
}
