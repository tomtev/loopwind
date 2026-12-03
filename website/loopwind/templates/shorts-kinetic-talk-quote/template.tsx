export const meta = {
  name: 'shorts-kinetic-talk-quote',
  description: 'A 9:16 kinetic quote from a conference talk for Shorts and Reels: the quote hits the screen one phrase at a time, each phrase filling the frame with its own move, then the phrases stack into the full quote with the speaker, talk and event underneath. Words wrapped in asterisks are highlighted. The phrases are a list prop.',
  type: 'video',
  size: { width: 1080, height: 1920 },
  video: { fps: 30, duration: 10 },
  props: {
    beats: 'string[]?',
    speaker: 'string?',
    talk: 'string?',
    event: 'string?',
  },
};

const FRAMES = 300;
const X = 80;
const W = 920;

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
const easeOut = (t) => 1 - Math.pow(1 - clamp(t), 4);
const easeIn = (t) => Math.pow(clamp(t), 2.4);
const back = (t) => {
  t = clamp(t);
  return 1 + 2.4 * Math.pow(t - 1, 3) + 1.4 * Math.pow(t - 1, 2);
};

export default function ShortsKineticTalkQuote({
  tw,
  fit,
  config,
  frame,
  beats = ['Your roadmap', 'is a list of', '*guesses.*', 'Ship the', 'smallest one', '*first.*'],
  speaker = 'Priya Raman',
  talk = 'Roadmaps are hypotheses',
  event = 'Northside Product Summit',
}) {
  const c = config.colors;
  const f = frame % FRAMES;
  const hl = Math.abs(brightness(c.primary) - brightness(c.background)) > 0.22 ? c.primary : c.foreground;
  const list = beats.slice(0, 8);
  const n = list.length;
  const clean = (s) => String(s).replace(/\*/g, '');
  const isHot = (s) => /^\*.*\*$/.test(String(s).trim());

  const B0 = 4;
  const PER = Math.floor(170 / n);
  const ASM = B0 + n * PER + 2; // the stack starts
  const outro = easeIn((f - (FRAMES - 12)) / 12);
  const cur = Math.min(n - 1, Math.floor((f - B0) / PER));
  const lf = f - B0 - cur * PER; // frame within the beat

  // Each beat enters with a different move
  const moves = [
    (t) => ({ transform: `scale(${1.35 - 0.35 * easeOut(t)})`, opacity: clamp(t * 3) }),
    (t) => ({ transform: `translateY(${(1 - easeOut(t)) * 260}px)`, opacity: clamp(t * 3) }),
    (t) => ({ transform: `scale(${back(t * 1.2)})`, opacity: clamp(t * 4) }),
    (t) => ({ transform: `translateX(${(1 - easeOut(t)) * -420}px)`, opacity: clamp(t * 3) }),
    (t) => ({ transform: `translateY(${(1 - easeOut(t)) * -260}px)`, opacity: clamp(t * 3) }),
    (t) => ({ transform: `scale(${0.6 + 0.4 * back(t * 1.2)}) rotate(${(1 - easeOut(t)) * -6}deg)`, opacity: clamp(t * 4) }),
  ];

  const beat = cur >= 0 && f < ASM ? list[cur] : null;
  const beatStyle = beat ? fit(clean(beat), { width: W, height: 900, lines: 3, max: 260, min: 80, className: 'font-bold tracking-tighter leading-none text-balance' }) : null;
  const flash = isHot(beat || '') ? 1 - easeOut(lf / 10) : 0;

  // Final stack: every beat on its own line, sized to fit
  const lineStyles = list.map((b) => fit(clean(b), { width: W, lines: 1, max: 132, min: 40, className: 'font-bold tracking-tighter leading-none' }));
  const totalH = lineStyles.reduce((s, st) => s + st.fontSize * 1.02, 0);
  const scale = Math.min(1, 980 / totalH);

  return (
    <div style={tw('flex w-full h-full bg-background relative overflow-hidden')}>
      {/* Beat-by-beat */}
      {beat && (
        <div style={{ ...tw('flex absolute items-center justify-center'), left: X, top: 200, width: W, height: 1160 }}>
          <span style={{ ...beatStyle, color: isHot(beat) ? hl : c.foreground, textAlign: 'center', ...moves[cur % moves.length](lf / 12) }}>{clean(beat)}</span>
        </div>
      )}
      {/* A brief flash band behind highlighted beats */}
      {flash > 0 && <div style={{ ...tw('flex absolute bg-foreground'), left: 0, top: 0, width: 1080, height: 1920, opacity: flash * 0.08 }} />}

      {/* The full quote */}
      {f >= ASM && (
        <div style={{ ...tw('flex flex-col absolute'), left: X, top: 300, width: W, opacity: 1 - outro }}>
          <svg width="110" height="90" viewBox="0 0 44 36" style={{ opacity: easeOut((f - ASM) / 10), transform: `translateY(${(1 - easeOut((f - ASM) / 12)) * -40}px)` }}>
            <path d="M0 36V22C0 10 6 3 17 0l2 5c-6 2-9 6-9 12h8v19H0zm25 0V22c0-12 6-19 17-22l2 5c-6 2-9 6-9 12h8v19H25z" fill={hl} />
          </svg>
          <div style={{ ...tw('flex flex-col mt-10'), transform: `scale(${scale * (1 + 0.04 * clamp((f - ASM) / (FRAMES - ASM)))})`, transformOrigin: '0 0' }}>
            {list.map((b, k) => {
              const t = easeOut((f - ASM - k * 3) / 14);
              return (
                <span key={k} style={{ ...lineStyles[k], lineHeight: 1.02, color: isHot(b) ? hl : c.foreground, opacity: t, transform: `translateY(${(1 - t) * 50}px)` }}>
                  {clean(b)}
                </span>
              );
            })}
          </div>
        </div>
      )}

      {/* Attribution: always present, so the clip reads as a talk */}
      <div style={{ ...tw('flex items-center gap-6 absolute'), left: X, top: 1400, width: W, opacity: easeOut((f - 2) / 10) * (1 - outro) }}>
        <div style={{ ...tw('flex rounded-full'), width: 6, height: 110, backgroundColor: hl }} />
        <div style={tw('flex flex-col flex-1')}>
          <span style={fit(speaker, { width: 820, max: 44, min: 24, className: 'font-bold text-foreground' })}>{speaker}</span>
          <span style={fit(`${talk} · ${event}`, { width: 820, max: 30, min: 18, className: 'text-muted-foreground' })}>{`${talk} · ${event}`}</span>
        </div>
      </div>
      {/* Beat ticks */}
      <div style={{ ...tw('flex gap-2 absolute'), left: X, top: 1560, width: W, opacity: 1 - outro }}>
        {list.map((_, k) => (
          <div key={k} style={{ ...tw('flex flex-1 h-[6px] rounded-full'), backgroundColor: k <= cur || f >= ASM ? hl : c.muted }} />
        ))}
      </div>
    </div>
  );
}
