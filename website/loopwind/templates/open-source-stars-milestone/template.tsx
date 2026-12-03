export const meta = {
  name: 'open-source-stars-milestone',
  description: 'An open-source star milestone: the repository card sits above a star counter that ticks up to the milestone while small stars float up, then the number pops, the star fills and the star-history curve draws underneath',
  type: 'video',
  size: { width: 1080, height: 1080 },
  video: { fps: 30, duration: 8 },
  props: {
    owner: 'string?',
    repo: 'string?',
    about: 'string?',
    language: 'string?',
    license: 'string?',
    stars: 'number?',
    from: 'number?',
    unit: 'string?',
    thanks: 'string?',
    history: 'number[]?',
    historyLabel: 'string?',
  },
};

const clamp = (v: number) => Math.max(0, Math.min(1, v));
const inOut = (t: number) => (t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2);
const outCubic = (t: number) => 1 - Math.pow(1 - t, 3);
const outBack = (t: number) => 1 + 2.6 * Math.pow(t - 1, 3) + 1.6 * Math.pow(t - 1, 2);
const rand = (i: number, s: number) => {
  const x = Math.sin(i * 78.233 + s * 12.9898) * 43758.5453;
  return x - Math.floor(x);
};
const starPath = (cx: number, cy: number, R: number, r: number) => {
  const pts = [];
  for (let i = 0; i < 10; i++) {
    const a = -Math.PI / 2 + (i * Math.PI) / 5;
    const rr = i % 2 ? r : R;
    pts.push(`${(cx + Math.cos(a) * rr).toFixed(2)},${(cy + Math.sin(a) * rr).toFixed(2)}`);
  }
  return `M${pts.join(' L')} Z`;
};

const defaultHistory = [0, 120, 300, 420, 900, 1300, 1500, 2600, 3100, 3500, 4200, 5600, 6100, 6900, 7800, 8600, 9300, 10000];

export default function OpenSourceStarsMilestone({
  tw,
  fit,
  counter,
  frame,
  config,
  owner = 'driftlabs',
  repo = 'tern',
  about = 'A tiny, typed job queue for Postgres. No Redis, no extra servers.',
  language = 'TypeScript',
  license = 'MIT license',
  stars = 10000,
  from = 9930,
  unit = 'stars',
  thanks = 'Thank you to every stargazer and the 212 people who sent a pull request.',
  history = defaultHistory,
  historyLabel = 'Star history',
}) {
  const c = config?.colors || {};
  const ms = (frame / 30) * 1000;
  const k = (d: number, dur = 600) => outCubic(clamp((ms - d) / dur));
  const out = 1 - inOut(clamp((ms - 7520) / 450));

  const C0 = 700;
  const C1 = 3900;
  // Accelerating tick-up: slow at first, rushing into the milestone
  const curve = (t: number) => Math.pow(clamp(t), 2.2);
  const valAt = (m: number) => Math.round(from + (stars - from) * curve((m - C0) / (C1 - C0)));
  const value = valAt(ms);
  const landed = ms >= C1;
  const pop = landed ? 1 + 0.12 * Math.sin(clamp((ms - C1) / 450) * Math.PI) : 1;
  const fillK = clamp((ms - C1) / 300);

  // Floating stars while counting
  const floaters = Array.from({ length: 26 }, (_, i) => {
    const t0 = C0 + rand(i, 1) * (C1 - C0 + 300);
    const life = (ms - t0) / 1600;
    if (life < 0 || life > 1) return null;
    const x = 540 + (rand(i, 2) - 0.5) * 760 + Math.sin(life * 6 + i) * 18;
    const y = 760 - life * 480;
    const s = 14 + rand(i, 3) * 16;
    return (
      <svg key={i} width={s * 2} height={s * 2} viewBox={`0 0 ${s * 2} ${s * 2}`} style={{ position: 'absolute', left: x - s, top: y - s, opacity: Math.sin(life * Math.PI) * 0.9 }}>
        <path d={starPath(s, s, s, s * 0.45)} fill={i % 3 ? c.primary : c['muted-foreground']} />
      </svg>
    );
  });

  // Star history curve
  const HW = 936;
  const HH = 150;
  const hmax = Math.max(...history);
  const draw = inOut(clamp((ms - 4300) / 1600));
  const n = history.length;
  const upto = draw * (n - 1);
  const pts = [];
  for (let i = 0; i <= Math.floor(upto); i++) pts.push([(i / (n - 1)) * HW, HH - (history[i] / hmax) * (HH - 8)]);
  if (upto % 1 > 0 && Math.floor(upto) < n - 1) {
    const i = Math.floor(upto);
    const r = upto - i;
    const v = history[i] + (history[i + 1] - history[i]) * r;
    pts.push([(upto / (n - 1)) * HW, HH - (v / hmax) * (HH - 8)]);
  }
  const line = pts.length > 1 ? 'M' + pts.map(([x, y]) => `${x.toFixed(1)},${y.toFixed(1)}`).join(' L') : '';
  const area = line ? `${line} L${pts[pts.length - 1][0].toFixed(1)},${HH} L0,${HH} Z` : '';

  return (
    <div style={tw('flex w-full h-full bg-background relative')}>
      <div style={{ ...tw('flex flex-col w-full h-full px-[72px] pt-[64px]'), opacity: out }}>
        {/* Repo card */}
        <div style={{ ...tw('flex flex-col bg-card border border-border rounded-3xl px-8 py-7'), opacity: k(0, 500), transform: `translateY(${(1 - k(0, 500)) * 20}px)` }}>
          <div style={tw('flex items-center gap-4')}>
            <svg width="30" height="30" viewBox="0 0 30 30">
              <rect x="4" y="3" width="22" height="24" rx="4" fill="none" stroke={c['muted-foreground']} strokeWidth="2.5" />
              <line x1="10" y1="3" x2="10" y2="27" stroke={c['muted-foreground']} strokeWidth="2.5" />
            </svg>
            <div style={tw('flex items-baseline')}>
              <span style={fit(`${owner} / `, { width: 300, height: 44, max: 32, min: 16, className: 'text-muted-foreground' })}>{`${owner} / `}</span>
              <span style={fit(repo, { width: 400, height: 44, max: 32, min: 16, className: 'font-bold text-card-foreground' })}>{repo}</span>
            </div>
          </div>
          <div style={tw('flex mt-4')}>
            <span style={fit(about, { width: 870, lines: 2, max: 26, min: 15, className: 'text-muted-foreground leading-snug' })}>{about}</span>
          </div>
          <div style={tw('flex items-center gap-6 mt-5')}>
            <div style={tw('flex items-center gap-2')}>
              <div style={tw('flex w-4 h-4 rounded-full bg-primary')} />
              <span style={fit(language, { width: 260, height: 32, max: 22, min: 13, className: 'text-card-foreground' })}>{language}</span>
            </div>
            <span style={fit(license, { width: 260, height: 32, max: 22, min: 13, className: 'text-muted-foreground' })}>{license}</span>
          </div>
        </div>

        {/* Counter */}
        <div style={{ ...tw('flex flex-col items-center mt-16'), opacity: k(300, 500) }}>
          <div style={{ ...tw('flex items-center gap-7'), transform: `scale(${pop})` }}>
            <svg width="110" height="110" viewBox="0 0 110 110" style={{ transform: `rotate(${landed ? (1 - outBack(clamp((ms - C1) / 600))) * -40 : 0}deg)` }}>
              <path d={starPath(55, 58, 52, 23)} fill={c.primary} fillOpacity={0.15 + 0.85 * fillK} stroke={c.primary} strokeWidth="5" strokeLinejoin="round" />
            </svg>
            <div style={tw('flex text-[150px] font-bold text-foreground tracking-tighter leading-none')}>
              {counter(value, { previous: valAt(ms - 33.3) })}
            </div>
          </div>
          <div style={{ ...tw('flex mt-4'), opacity: k(C1 - 100, 500) }}>
            <span style={fit(unit, { width: 600, height: 60, max: 48, min: 24, className: 'font-semibold text-primary text-center' })}>{unit}</span>
          </div>
          <div style={{ ...tw('flex w-full justify-center mt-6'), opacity: k(C1 + 300, 700) }}>
            <span style={fit(thanks, { width: 800, lines: 2, max: 28, min: 16, className: 'text-muted-foreground text-center leading-snug text-balance' })}>{thanks}</span>
          </div>
        </div>

        {/* History */}
        <div style={tw('flex flex-1')} />
        <div style={{ ...tw('flex flex-col mb-[64px]'), opacity: k(4200, 400) }}>
          <span style={fit(historyLabel, { width: 600, height: 30, max: 20, min: 12, className: 'text-muted-foreground font-medium mb-3' })}>{historyLabel}</span>
          <svg width={HW} height={HH} viewBox={`0 0 ${HW} ${HH}`}>
            <line x1="0" x2={HW} y1={HH - 1} y2={HH - 1} stroke={c.border} strokeWidth="2" />
            {area && <path d={area} fill={c.primary} opacity="0.14" />}
            {line && <path d={line} stroke={c.primary} strokeWidth="4" fill="none" strokeLinejoin="round" strokeLinecap="round" />}
          </svg>
        </div>
      </div>
      {floaters}
    </div>
  );
}
