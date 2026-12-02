export const meta = {
  name: 'kinetic-type',
  description: 'Big bold words rise in from a blur and drift out one after another, with a segmented progress indicator',
  type: 'video',
  size: { width: 1200, height: 630 },
  video: { fps: 30, duration: 4 },
  props: {
    words: 'string[]?',
    caption: 'string?',
  },
};

const FPS = 30;
const DURATION = 4;

const clamp = (v) => Math.max(0, Math.min(1, v));
const easeOut = (t) => 1 - Math.pow(1 - t, 3);
const easeIn = (t) => t * t * t;

export default function KineticType({
  tw,
  frame = 0,
  words = ['Design', 'Animate', 'Render', 'Loop'],
  caption = 'Made with code',
}) {
  const total = FPS * DURATION;
  // Phase 0..1 that wraps exactly at the loop point
  const t = (frame % total) / total;
  const count = Math.max(1, words.length);
  const slot = t * count;
  const index = Math.floor(slot) % count;
  const local = slot - Math.floor(slot); // 0..1 within the word's slot

  const enter = easeOut(clamp(local / 0.28));
  const exit = easeIn(clamp((local - 0.8) / 0.2));

  const opacity = enter * (1 - exit);
  const y = (1 - enter) * 70 - exit * 70;
  const scale = 0.88 + enter * 0.12 + exit * 0.06;
  const blur = (1 - enter) * 12 + exit * 12;

  return (
    <div style={tw('flex flex-col items-center justify-center w-full h-full bg-background relative')}>
      <div style={tw('flex text-base font-medium text-muted-foreground tracking-widest uppercase mb-6')}>
        {`${String(index + 1).padStart(2, '0')} / ${String(count).padStart(2, '0')}`}
      </div>

      <div style={tw('flex items-center justify-center h-[200px]')}>
        <div
          style={{
            ...tw('flex text-[168px] font-black text-foreground leading-none'),
            opacity,
            transform: `translateY(${y}px) scale(${scale})`,
            filter: `blur(${blur}px)`,
            // Fixed tracking: animating letter-spacing re-lays out the text every frame and makes it jitter
            letterSpacing: '-0.04em',
          }}
        >
          {words[index]}
        </div>
      </div>

      {/* Segment indicator */}
      <div style={tw('flex items-center mt-10')}>
        {words.map((_, i) => {
          const fill = i < index ? 1 : i === index ? clamp(local / 0.95) : 0;
          return (
            <div key={i} style={tw(`flex w-16 h-1 rounded-full bg-border overflow-hidden ${i > 0 ? 'ml-2' : ''}`)}>
              <div style={{ ...tw('flex h-full bg-primary rounded-full'), width: `${fill * 100}%` }} />
            </div>
          );
        })}
      </div>

      <div style={tw('flex text-xl text-muted-foreground mt-6')}>{caption}</div>
    </div>
  );
}
