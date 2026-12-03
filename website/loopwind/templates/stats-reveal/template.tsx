export const meta = {
  name: 'stats-reveal',
  description: 'Big count-up stats push in one by one, then morph into a row of summary cards',
  type: 'video',
  size: { width: 1200, height: 630 },
  // 2200 + 2200 + 2200 + 2800 - 600 - 600 - 600 (transition overlaps) = 7600ms
  video: { fps: 30, duration: 7.6 },
  props: {
    title: 'string?',
    stats: '{value: number, decimals?: number, suffix?: string, label: string, color?: string}[]?',
  },
};

// Stats without a color take one from loopwind.json (primary, accent, a primary/foreground mix)
const defaultStats = [
  { value: 12400, suffix: '+', label: 'teams' },
  { value: 99.9, decimals: 1, suffix: '%', label: 'uptime' },
  { value: 4.8, decimals: 1, suffix: '/5', label: 'rating' },
];

// Colour helpers for the loopwind.json tokens (hex)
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

function brandPalette(c) {
  const accentOk = c.accent && Math.abs(brightness(c.accent) - brightness(c.card)) > 0.25;
  return [c.primary, accentOk ? c.accent : mix(c.primary, c.foreground, 0.6), mix(c.primary, c.foreground, 0.4)];
}

function format(n, decimals = 0) {
  const [int, dec] = n.toFixed(decimals).split('.');
  const withCommas = int.replace(/\B(?=(\d{3})+(?!\d))/g, ',');
  return dec ? `${withCommas}.${dec}` : withCommas;
}

const easeOutCubic = (t) => 1 - Math.pow(1 - t, 3);

// One stat card, designed at 320 x 170 and drawn at any scale `s`.
// The same shape is used big (no card chrome), as a chip in the tray and in the final row,
// so morphs between them are a clean scale.
function StatCard({ tw, stat, s, value, plain = false, morph, className = '' }) {
  const c = stat.theme;
  return (
    <div
      style={{
        ...tw(`flex flex-col items-center justify-center ${morph ? `morph-[${morph}]` : ''} ${className}`),
        width: 320 * s,
        height: 170 * s,
        borderRadius: 24 * s,
        border: `${plain ? 0 : Math.max(1, 1.5 * s)}px solid ${c.border}`,
        backgroundColor: plain ? 'transparent' : c.card,
      }}
    >
      <div style={{ display: 'flex', fontSize: 64 * s, fontWeight: 900, color: c.foreground, letterSpacing: -1.5 * s, lineHeight: 1 }}>
        {value ?? `${format(stat.value, stat.decimals || 0)}${stat.suffix || ''}`}
      </div>
      <div style={{ display: 'flex', alignItems: 'center', gap: 10 * s, marginTop: 14 * s }}>
        <div style={{ display: 'flex', width: 12 * s, height: 12 * s, borderRadius: 6 * s, backgroundColor: stat.color }} />
        <span style={{ fontSize: 24 * s, color: c['muted-foreground'] }}>{stat.label}</span>
      </div>
    </div>
  );
}

const CHIP = 0.6;

function StatScene({ tw, count, stats, index }) {
  const stat = stats[index];
  const isLast = index === stats.length - 1;
  // Built-in smooth counter: odometer roll, crossfade and motion blur, no width jitter
  const value = count(stat.value, { start: 150, duration: 1300, decimals: stat.decimals || 0, suffix: stat.suffix || '' });
  return (
    <div style={tw('flex flex-col w-full h-full items-center justify-between pt-6 pb-10')}>
      {/* The big stat morphs into its chip in the next scene (or its card, from the last stat) */}
      <StatCard tw={tw} stat={stat} s={2.3} value={value} plain className="ease-out enter-fade-in/200/450" morph={isLast ? `card-${index}` : `stat-${index}`} />
      <div style={{ ...tw('flex gap-4'), height: 170 * CHIP }}>
        {stats.slice(0, index).map((s, i) =>
          isLast ? (
            // Chips carry two morph names in the last stat scene: one from the previous
            // scene's chip, one to the final card. This also keeps the loop back to scene 1 morph-free.
            <div key={i} style={tw(`flex morph-[stat-${i}]`)}>
              <StatCard tw={tw} stat={s} s={CHIP} morph={`card-${i}`} />
            </div>
          ) : (
            <StatCard key={i} tw={tw} stat={s} s={CHIP} morph={`stat-${i}`} />
          )
        )}
      </div>
    </div>
  );
}

export default function StatsReveal({ scenes, title = 'Trusted by teams everywhere', stats: statsProp = defaultStats, config }) {
  const theme = config?.colors || {};
  const palette = brandPalette(theme);
  const stats = statsProp.map((st, i) => ({ ...st, color: st.color || palette[i % palette.length], theme }));
  const statScenes = stats.map((_, index) => ({
    duration: 2200,
    transition: 'push-up',
    render: ({ tw, count }) => <StatScene tw={tw} count={count} stats={stats} index={index} />,
  }));

  return scenes(
    [
      ...statScenes,
      {
        // Final scene: every stat lands in its card
        duration: 2800,
        transition: 'push-up',
        morphDuration: 800,
        render: ({ tw }) => (
          <div style={tw('flex flex-col w-full h-full items-center justify-center')}>
            <span style={tw('text-5xl font-bold text-foreground tracking-tight mb-14 ease-out enter-fade-in/500/500 enter-slide-up/500/500')}>
              {title}
            </span>
            <div style={tw('flex gap-6')}>
              {stats.map((stat, i) => (
                <StatCard key={i} tw={tw} stat={stat} s={1} morph={`card-${i}`} />
              ))}
            </div>
          </div>
        ),
      },
    ],
    { background: 'bg-background', loop: true, transitionDuration: 600 }
  );
}
