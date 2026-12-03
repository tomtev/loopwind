export const meta = {
  name: 'og-repo-stars',
  description: 'An animated link preview for an open-source repository: the owner and repo name, description, a year of commit activity rising week by week, the language split filling in, and the star and fork counts rolling up while the star pops. At the end the counts roll back down and the bars settle, so it loops.',
  type: 'video',
  size: { width: 1200, height: 630 },
  video: { fps: 30, duration: 8 },
  props: {
    owner: 'string?',
    repo: 'string?',
    description: 'string?',
    stars: 'number?',
    forks: 'number?',
    contributors: 'number?',
    languages: '{name: string, share: number}[]?',
    people: 'string[]?',
  },
};

const clamp = (v) => Math.max(0, Math.min(1, v));
const out = (t) => 1 - Math.pow(1 - clamp(t), 3);
const inOut = (t) => {
  t = clamp(t);
  return t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2;
};
const back = (t) => {
  t = clamp(t);
  const c1 = 2.2;
  return 1 + (c1 + 1) * Math.pow(t - 1, 3) + c1 * Math.pow(t - 1, 2);
};
function rgb(c) {
  const h = String(c || '').replace('#', '');
  const f = h.length === 3 ? h.split('').map((x) => x + x).join('') : h.slice(0, 6);
  return [0, 2, 4].map((i) => parseInt(f.slice(i, i + 2), 16) || 0);
}
function mix(a, b, t) {
  const [x, y] = [rgb(a), rgb(b)];
  return '#' + x.map((v, i) => Math.round(v + (y[i] - v) * t).toString(16).padStart(2, '0')).join('');
}
const brightness = (c) => {
  const [r, g, b] = rgb(c);
  return (0.299 * r + 0.587 * g + 0.114 * b) / 255;
};

export default function OgRepoStars({
  tw,
  fit,
  frame,
  config,
  counter,
  owner = 'kiln-labs',
  repo = 'tinyqueue',
  description = 'A durable job queue for Postgres in 900 lines. Retries, cron and priorities with no extra infrastructure.',
  stars = 12483,
  forks = 418,
  contributors = 86,
  languages = [
    { name: 'TypeScript', share: 71 },
    { name: 'Rust', share: 22 },
    { name: 'Other', share: 7 },
  ],
  people = ['AK', 'MS', 'JL', 'TO', 'RV'],
}) {
  const c = config.colors;
  const hl = Math.abs(brightness(c.primary) - brightness(c.background)) > 0.25 ? c.primary : c.foreground;
  const ms = (frame / 30) * 1000;
  const up = (d, len = 1600) => inOut((ms - d) / len);
  const down = (d, len = 700) => 1 - inOut((ms - d) / len);
  const k = (d, len) => up(d, len) * down(7100, 700);
  const kp = (d, len) => inOut((ms - 33 - d) / len) * (1 - inOut((ms - 33 - 7100) / 700));

  const starPop = back((ms - 2000) / 500) * down(7100, 500);
  const langColors = [hl, mix(c.background, c.foreground, 0.6), mix(c.background, c.foreground, 0.28)];
  const sum = languages.reduce((a, l) => a + l.share, 0) || 1;
  const weeks = 52;
  const act = (i) => {
    const v = 0.25 + 0.35 * Math.abs(Math.sin(i * 0.9)) + 0.4 * (i / weeks) * Math.abs(Math.sin(i * 0.37 + 1));
    return Math.min(1, v);
  };
  const W = 1056;
  const bw = (W - (weeks - 1) * 5) / weeks;

  const Icon = ({ d, size = 26, color = c['muted-foreground'] }) => (
    <svg width={size} height={size} viewBox="0 0 24 24">
      <path d={d} stroke={color} strokeWidth="2" fill="none" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  );

  return (
    <div style={tw('flex flex-col w-full h-full bg-background px-[72px] pt-[60px] pb-[56px]')}>
      {/* Repo name */}
      <div style={tw('flex items-center gap-4')}>
        <Icon size={34} d="M5 4.5 A1.5 1.5 0 0 1 6.5 3 H19 V18 H6.5 A1.5 1.5 0 0 0 5 19.5 Z M5 19.5 A1.5 1.5 0 0 0 6.5 21 H19 V18" />
        <div style={{ ...tw('flex items-baseline'), width: 820 }}>
          {(() => {
            const f = fit(`${owner} / ${repo}`, { width: 820, max: 52, min: 28, className: 'tracking-tight' });
            return (
              <div style={{ ...tw('flex items-baseline'), fontSize: f.fontSize, letterSpacing: f.letterSpacing }}>
                <span style={{ color: c['muted-foreground'] }}>{owner}</span>
                <span style={{ color: c['muted-foreground'], marginLeft: f.fontSize * 0.25, marginRight: f.fontSize * 0.25 }}>/</span>
                <span style={{ color: c.foreground, fontWeight: 700 }}>{repo}</span>
              </div>
            );
          })()}
        </div>
        <span style={tw('text-xl text-muted-foreground ml-auto')}>Public</span>
      </div>
      <div style={{ ...tw('flex mt-4'), width: 940 }}>
        <span style={fit(description, { width: 940, lines: 2, max: 28, min: 18, className: 'text-muted-foreground', lineHeight: 1.35 })}>{description}</span>
      </div>

      {/* Activity */}
      <div style={{ ...tw('flex items-end flex-1 mt-6'), gap: 5 }}>
        {Array.from({ length: weeks }).map((_, i) => {
          const g = inOut((ms - 300 - i * 22) / 500) * down(6900 + (weeks - i) * 6, 500);
          return <div key={i} style={{ ...tw('flex rounded-sm'), width: bw, height: Math.max(3, 110 * act(i) * g), backgroundColor: i >= weeks - 8 ? hl : mix(c.background, c.foreground, 0.2) }} />;
        })}
      </div>

      {/* Languages */}
      <div style={{ ...tw('flex mt-7 rounded-full overflow-hidden'), width: W, height: 10, gap: 4, backgroundColor: c.muted }}>
        {languages.slice(0, 3).map((l, i) => (
          <div key={i} style={{ ...tw('flex rounded-full'), height: 10, width: ((W - 8) * l.share) / sum * k(600 + i * 250, 900), backgroundColor: langColors[i] }} />
        ))}
      </div>
      <div style={tw('flex items-center mt-4 gap-8')}>
        {languages.slice(0, 3).map((l, i) => (
          <div key={i} style={tw('flex items-center gap-2')}>
            <div style={{ ...tw('flex w-3 h-3 rounded-full'), backgroundColor: langColors[i] }} />
            <span style={tw('text-lg font-semibold text-foreground')}>{l.name}</span>
            <span style={tw('text-lg text-muted-foreground')}>{`${l.share}%`}</span>
          </div>
        ))}
      </div>

      {/* Stats */}
      <div style={{ ...tw('flex items-center mt-7 pt-7'), borderTop: `1px solid ${c.border}`, gap: 56 }}>
        <div style={tw('flex items-center gap-3')}>
          <svg width="34" height="34" viewBox="0 0 24 24" style={{ transform: `scale(${0.8 + 0.2 * starPop}) rotate(${(1 - starPop) * -30}deg)` }}>
            <path d="M12 2.8 L14.8 8.6 L21.1 9.4 L16.5 13.8 L17.7 20.1 L12 17 L6.3 20.1 L7.5 13.8 L2.9 9.4 L9.2 8.6 Z" fill={mix(c.background, hl, clamp(starPop))} stroke={hl} strokeWidth="1.6" strokeLinejoin="round" />
          </svg>
          <div style={tw('flex text-3xl font-bold text-foreground')}>{counter(Math.round(stars * k(200, 1800)), { previous: Math.round(stars * kp(200, 1800)) })}</div>
          <span style={tw('text-2xl text-muted-foreground')}>stars</span>
        </div>
        <div style={tw('flex items-center gap-3')}>
          <Icon size={28} d="M6 3.5 V9 A3 3 0 0 0 9 12 H15 A3 3 0 0 0 18 9 V3.5 M12 12 V20.5" />
          <div style={tw('flex text-3xl font-bold text-foreground')}>{counter(Math.round(forks * k(400, 1600)), { previous: Math.round(forks * kp(400, 1600)) })}</div>
          <span style={tw('text-2xl text-muted-foreground')}>forks</span>
        </div>
        <div style={tw('flex items-center gap-4 ml-auto')}>
          <div style={tw('flex')}>
            {people.slice(0, 5).map((p, i) => {
              const a = out((ms - 900 - i * 110) / 400) * down(6900 + i * 60, 400);
              return (
                <div key={i} style={{ ...tw('flex w-11 h-11 rounded-full items-center justify-center bg-card'), marginLeft: i ? -12 : 0, border: `3px solid ${c.background}`, opacity: a, transform: `translateY(${(1 - a) * 14}px)` }}>
                  <span style={tw('text-sm font-bold text-card-foreground')}>{p}</span>
                </div>
              );
            })}
          </div>
          <span style={tw('text-2xl text-muted-foreground')}>{`${contributors} contributors`}</span>
        </div>
      </div>
    </div>
  );
}
