export const meta = {
  name: 'word-rotator',
  description: 'A headline where the last word rolls through a list like a slot machine and wraps seamlessly back to the start',
  type: 'video',
  size: { width: 1200, height: 630 },
  video: { fps: 30, duration: 4 },
  props: {
    prefix: 'string?',
    words: 'string[]?',
    subtitle: 'string?',
  },
};

const FPS = 30;
const DURATION = 4;
const LINE = 120; // px height of one word row

const easeInOut = (t) => (t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2);

export default function WordRotator({
  tw,
  config,
  frame = 0,
  prefix = 'Build',
  words = ['faster.', 'smarter.', 'together.', 'anywhere.'],
  subtitle = 'One workflow for every idea you ship.',
}) {
  const total = FPS * DURATION;
  const t = (frame % total) / total;
  const count = Math.max(1, words.length);
  const slot = t * count;
  const index = Math.floor(slot);
  const local = slot - index;

  // Hold for 70% of the slot, then roll to the next word
  const roll = easeInOut(Math.max(0, (local - 0.7) / 0.3));
  const position = index + roll; // 0..count, where count === first word again
  const offset = -position * LINE;

  // Repeat the first word at the end so the roll wraps seamlessly
  const reel = [...words, words[0]];

  return (
    <div style={tw('flex flex-col justify-center w-full h-full bg-background px-[120px]')}>
      <div style={tw('flex items-center mb-8')}>
        <div style={tw('flex w-2 h-2 rounded-full bg-primary mr-3')} />
        <div style={tw('flex text-lg font-medium text-muted-foreground tracking-widest uppercase')}>
          {`${String((Math.round(position) % count) + 1).padStart(2, '0')} — ${String(count).padStart(2, '0')}`}
        </div>
      </div>

      <div style={tw('flex items-center')}>
        <div style={{ ...tw('flex text-[104px] font-black text-foreground tracking-tight mr-8'), height: LINE, lineHeight: `${LINE}px` }}>
          {prefix}
        </div>
        <div style={{ ...tw('flex flex-col overflow-hidden'), height: LINE }}>
          <div style={{ ...tw('flex flex-col'), transform: `translateY(${offset}px)` }}>
            {reel.map((w, i) => {
              const dist = Math.abs(i - position);
              const opacity = Math.max(0.15, 1 - dist * 0.85);
              return (
                <div
                  key={i}
                  style={{
                    ...tw('flex text-[104px] font-black text-muted-foreground tracking-tight'),
                    height: LINE,
                    lineHeight: `${LINE}px`,
                    color: dist < 0.5 ? config.colors.foreground : config.colors['muted-foreground'],
                    opacity,
                  }}
                >
                  {w}
                </div>
              );
            })}
          </div>
        </div>
      </div>

      <div style={tw('flex w-[160px] h-[3px] bg-border mt-6 rounded-full overflow-hidden')}>
        <div style={{ ...tw('flex h-full bg-primary rounded-full'), width: `${Math.min(1, local / 0.7) * 100}%` }} />
      </div>

      <div style={tw('flex text-2xl text-muted-foreground mt-8')}>{subtitle}</div>
    </div>
  );
}
