export const meta = {
  name: 'og-podcast-episode',
  description: 'An animated link preview for a podcast episode: cover art with a live equalizer, the episode number, title and guest, and a waveform that scrolls past a fixed playhead, with the played part in the brand colour. Every motion completes whole cycles, so it loops without a seam.',
  type: 'video',
  size: { width: 1200, height: 630 },
  video: { fps: 30, duration: 8 },
  props: {
    show: 'string?',
    episode: 'string?',
    title: 'string?',
    guest: 'string?',
    length: 'string?',
    tagline: 'string?',
  },
};

function brightness(c) {
  const h = String(c || '').replace('#', '');
  if (!/^[0-9a-f]{6}/i.test(h)) return 1;
  const [r, g, b] = [0, 2, 4].map((i) => parseInt(h.slice(i, i + 2), 16) / 255);
  return 0.299 * r + 0.587 * g + 0.114 * b;
}
// Repeating pseudo-random bar height for bar index i (period 64)
function wave(i) {
  const k = ((i % 64) + 64) % 64;
  const a = Math.sin(k * 1.7) * 0.5 + Math.sin(k * 0.43 + 1) * 0.35 + Math.sin(k * 3.1) * 0.15;
  const env = 0.55 + 0.45 * Math.sin((k / 64) * Math.PI * 4);
  return Math.max(0.12, Math.min(1, Math.abs(a) * env + 0.1));
}

export default function OgPodcastEpisode({
  tw,
  fit,
  progress,
  config,
  show = 'Small Batch',
  episode = 'Episode 42',
  title = 'Pricing a product nobody has bought yet',
  guest = 'with Dana Okafor, founder of Kiln Studio',
  length = '48 min',
  tagline = 'A podcast about building small',
}) {
  const c = config.colors;
  const hlCard = Math.abs(brightness(c.primary) - brightness(c.card)) > 0.25 ? c.primary : c.foreground;
  const hl = Math.abs(brightness(c.primary) - brightness(c.background)) > 0.25 ? 'primary' : 'foreground';
  const hlFg = hl === 'primary' ? 'primary-foreground' : 'background';
  const TAU = Math.PI * 2;

  // Equalizer bars on the cover: integer cycles per loop
  const eq = [
    { k: 3, ph: 0.1 },
    { k: 5, ph: 0.7 },
    { k: 4, ph: 1.9 },
    { k: 6, ph: 2.6 },
    { k: 3, ph: 3.8 },
  ];

  // Waveform: scrolls 64 bars per loop past a fixed playhead
  const BARS = 52;
  const BW = 7;
  const GAP = 5;
  const shift = progress * 64;
  const base = Math.floor(shift);
  const frac = shift - base;
  const WW = BARS * (BW + GAP);
  const HEAD = 0.42;

  return (
    <div style={tw('flex w-full h-full bg-background items-center px-16 gap-14')}>
      {/* Cover art */}
      <div style={{ ...tw('flex flex-col justify-between rounded-[36px] bg-card p-9'), width: 420, height: 470, border: `1px solid ${c.border}`, boxShadow: '0 24px 60px rgba(0,0,0,0.25)' }}>
        <div style={tw('flex items-end gap-4')} >
          <div style={{ ...tw('flex items-end'), height: 230, gap: 14 }}>
            {eq.map((b, i) => {
              const h = 0.3 + 0.7 * Math.abs(Math.sin(TAU * b.k * progress * 0.5 + b.ph));
              return <div key={i} style={{ ...tw('flex rounded-xl'), width: 44, height: 230 * h, backgroundColor: i === 2 ? hlCard : c['card-foreground'] }} />;
            })}
          </div>
        </div>
        <div style={tw('flex flex-col')}>
          <span style={fit(show, { width: 350, height: 130, lines: 2, max: 64, min: 30, className: 'font-bold tracking-tighter text-card-foreground', lineHeight: 1 })}>{show}</span>
          <span style={{ ...fit(tagline, { width: 350, max: 20, min: 14, className: 'text-muted-foreground' }), marginTop: 12 }}>{tagline}</span>
        </div>
      </div>

      {/* Episode */}
      <div style={{ ...tw('flex flex-col flex-1'), height: 470 }}>
        <span style={fit(`${episode} · ${length}`, { width: 580, max: 24, min: 16, className: 'font-semibold text-muted-foreground' })}>{`${episode} · ${length}`}</span>
        <div style={{ ...tw('flex flex-1 items-center'), width: 590 }}>
          <span style={fit(title, { width: 590, height: 210, lines: 3, max: 62, min: 32, className: 'font-bold tracking-tight text-foreground text-balance', lineHeight: 1.06 })}>{title}</span>
        </div>
        <span style={fit(guest, { width: 590, lines: 1, max: 24, min: 16, className: 'text-muted-foreground' })}>{guest}</span>

        <div style={tw('flex items-center gap-6 mt-9')}>
          <div style={tw(`flex w-16 h-16 rounded-full bg-${hl} items-center justify-center`)}>
            <svg width="26" height="26" viewBox="0 0 24 24">
              <path d="M8 5.5 L19 12 L8 18.5 Z" fill={c[hlFg]} />
            </svg>
          </div>
          <div style={{ ...tw('flex items-center relative overflow-hidden'), width: 510, height: 64 }}>
            <div style={{ ...tw('flex items-center absolute'), left: -frac * (BW + GAP), top: 0, height: 64, gap: GAP }}>
              {Array.from({ length: BARS + 1 }).map((_, j) => {
                const i = base + j;
                const x = j * (BW + GAP) - frac * (BW + GAP);
                const played = x < 510 * HEAD;
                return <div key={j} style={{ ...tw('flex rounded-full'), width: BW, height: 64 * wave(i), backgroundColor: played ? c[hl] : c['muted-foreground'], opacity: played ? 1 : 0.45 }} />;
              })}
            </div>
            <div style={{ ...tw('flex absolute rounded-full'), left: 510 * HEAD - 1, top: 0, width: 3, height: 64, backgroundColor: c.foreground }} />
          </div>
        </div>
      </div>
    </div>
  );
}
