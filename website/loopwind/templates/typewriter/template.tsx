export const meta = {
  name: 'typewriter',
  description: 'A line of text types out character by character in a minimal editor window, with a blinking cursor, then deletes and loops',
  type: 'video',
  size: { width: 1200, height: 630 },
  video: { fps: 30, duration: 4 },
  props: {
    text: 'string?',
    prompt: 'string?',
    title: 'string?',
  },
};

const FPS = 30;
const DURATION = 4;

export default function Typewriter({
  tw,
  frame = 0,
  text = 'Ship your ideas faster.',
  prompt = '>',
  title = 'hello.txt',
}) {
  const total = FPS * DURATION;
  const t = (frame % total) / total;
  const chars = text.split('');
  const n = chars.length;

  // Timeline: type 5%-55%, hold 55%-82%, delete 82%-95%, empty 95%-100%
  let visible = 0;
  let typing = false;
  if (t < 0.05) {
    visible = 0;
  } else if (t < 0.55) {
    visible = Math.floor(((t - 0.05) / 0.5) * (n + 1));
    typing = true;
  } else if (t < 0.82) {
    visible = n;
  } else if (t < 0.95) {
    visible = Math.ceil((1 - (t - 0.82) / 0.13) * n);
    typing = true;
  } else {
    visible = 0;
  }
  visible = Math.max(0, Math.min(n, visible));

  // Cursor: solid while typing, blinks (500ms period) while idle
  const ms = (frame % total) * (1000 / FPS);
  const cursorOn = typing || ms % 1000 < 500;

  const shown = chars.slice(0, visible).join('');

  return (
    <div style={tw('flex items-center justify-center w-full h-full bg-background')}>
      <div style={tw('flex flex-col w-[980px] rounded-2xl border border-border bg-card overflow-hidden')}>
        {/* Window chrome */}
        <div style={tw('flex items-center px-6 h-14 border-b border-border')}>
          <div style={tw('flex w-3 h-3 rounded-full bg-accent mr-2')} />
          <div style={tw('flex w-3 h-3 rounded-full bg-accent mr-2')} />
          <div style={tw('flex w-3 h-3 rounded-full bg-accent')} />
          <div style={tw('flex flex-1 justify-center text-base text-muted-foreground mr-12')}>{title}</div>
        </div>

        {/* Text area */}
        <div style={tw('flex items-center px-14 h-[300px]')}>
          <div style={tw('flex text-6xl font-bold text-muted-foreground mr-6')}>{prompt}</div>
          <div style={tw('flex items-center')}>
            <div style={{ ...tw('flex text-6xl font-bold text-foreground tracking-tight'), whiteSpace: 'pre' }}>
              {shown}
            </div>
            <div
              style={{
                ...tw('flex w-[6px] h-[72px] bg-primary ml-2 rounded-sm'),
                opacity: cursorOn ? 1 : 0,
              }}
            />
          </div>
        </div>

        {/* Status bar */}
        <div style={tw('flex items-center justify-between px-6 h-12 border-t border-border text-sm text-muted-foreground')}>
          <div style={tw('flex')}>{typing ? 'typing…' : 'idle'}</div>
          <div style={tw('flex')}>{`${visible}/${n} chars`}</div>
        </div>
      </div>
    </div>
  );
}
