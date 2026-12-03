export const meta = {
  name: 'shorts-podcast-clip-captions',
  description: 'A 9:16 podcast clip for Shorts and Reels: two speaker tiles light up in turn while a live waveform reacts to whoever is talking, and big captions highlight each word as it is spoken. A scrubber counts the clip time along the bottom. The conversation is a list prop.',
  type: 'video',
  size: { width: 1080, height: 1920 },
  video: { fps: 30, duration: 10 },
  props: {
    show: 'string?',
    episode: 'string?',
    hosts: { type: 'list', label: 'Speakers', optional: true, min: 2, max: 2, item: { name: 'string', role: 'string?' } },
    lines: { type: 'list', label: 'Captions', optional: true, min: 1, max: 6, item: { speaker: { type: 'select', options: ['0', '1'] }, text: 'text' } },
    clipStart: 'string?',
  },
};

const FRAMES = 300;
const X = 72;
const W = 936;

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
const easeOut = (t) => 1 - Math.pow(1 - clamp(t), 3);
const easeIn = (t) => Math.pow(clamp(t), 2.4);
const back = (t) => {
  t = clamp(t);
  return 1 + 2.2 * Math.pow(t - 1, 3) + 1.2 * Math.pow(t - 1, 2);
};

export default function ShortsPodcastClipCaptions({
  tw,
  fit,
  config,
  frame,
  show = 'The Build Log',
  episode = 'Ep. 142 · Shipping without meetings',
  hosts = [
    { name: 'Maya Ortiz', role: 'Host' },
    { name: 'Dev Patel', role: 'Head of Product, Fernway' },
  ],
  lines = [
    { speaker: '1', text: 'We shipped the whole redesign in six weeks.' },
    { speaker: '0', text: 'Six weeks? What did you cut?' },
    { speaker: '1', text: "Every meeting that didn't end in a decision." },
    { speaker: '0', text: "That's the episode right there." },
  ],
  clipStart = '24:18',
}) {
  const c = config.colors;
  const f = frame % FRAMES;
  const hl = Math.abs(brightness(c.primary) - brightness(c.card)) > 0.22 ? 'primary' : 'foreground';
  const hlFg = hl === 'primary' ? 'primary-foreground' : 'background';

  // Timing: each line gets time in proportion to its words, with a short pause between lines
  const T0 = 12;
  const T1 = FRAMES - 26;
  const words = lines.map((l) => String(l.text).split(/\s+/).filter(Boolean));
  const weights = words.map((w) => w.length + 2);
  const total = weights.reduce((a, b) => a + b, 0);
  let acc = T0;
  const spans = words.map((w, i) => {
    const len = ((T1 - T0) * weights[i]) / total;
    const s = { start: acc, end: acc + len, talk: acc + len - 6 };
    acc += len;
    return s;
  });
  const li = Math.max(0, spans.findIndex((s) => f < s.end));
  const cur = f >= T1 ? lines.length - 1 : li;
  const span = spans[cur];
  const ws = words[cur];
  const per = (span.talk - span.start) / ws.length;
  const spoken = (f - span.start) / per; // words spoken so far in this line
  const speaker = Number(lines[cur].speaker) === 1 ? 1 : 0;
  const talking = f > span.start && f < span.talk;
  const lineIn = back((f - span.start) / 8);
  const outro = easeIn((f - (FRAMES - 14)) / 14);
  const intro = easeOut(f / 8);

  // Waveform: 46 bars, a mix of sines, louder while someone talks
  const BARS = 46;
  const level = talking ? 1 : 0.18;
  const bar = (k) => {
    const n = 0.5 + 0.5 * Math.sin(f * 0.55 + k * 0.9) * Math.sin(f * 0.21 + k * 0.37 + speaker * 2);
    const env = Math.sin((Math.PI * (k + 1)) / (BARS + 1));
    return 10 + level * env * n * 180 + env * 8;
  };

  const capStyle = fit(lines[cur].text, { width: W - 40, height: 360, lines: 3, max: 104, min: 52, className: 'font-bold tracking-tight leading-tight' });
  const size = capStyle.fontSize;

  const fmt = (s) => {
    const [m, sec] = String(clipStart).split(':').map(Number);
    const t = (m || 0) * 60 + (sec || 0) + s;
    return `${Math.floor(t / 60)}:${String(Math.floor(t % 60)).padStart(2, '0')}`;
  };
  const initials = (n) => String(n).split(' ').map((p) => p[0]).slice(0, 2).join('').toUpperCase();

  return (
    <div style={tw('flex w-full h-full bg-background relative overflow-hidden')}>
      <div style={{ ...tw('flex flex-col absolute'), left: X, top: 0, width: W, height: 1920, opacity: intro * (1 - outro) }}>
        {/* Show */}
        <div style={{ ...tw('flex items-center gap-6'), marginTop: 210 }}>
          <div style={tw(`flex items-center justify-center w-[96px] h-[96px] rounded-[24px] bg-${hl}`)}>
            <svg width="48" height="48" viewBox="0 0 24 24">
              <rect x="9" y="3" width="6" height="11" rx="3" fill={c[hlFg]} />
              <path d="M5.5 11a6.5 6.5 0 0 0 13 0M12 17.5V21" stroke={c[hlFg]} strokeWidth="2" fill="none" strokeLinecap="round" />
            </svg>
          </div>
          <div style={tw('flex flex-col flex-1')}>
            <span style={fit(show, { width: 760, max: 46, min: 26, className: 'font-bold tracking-tight text-foreground' })}>{show}</span>
            <span style={fit(episode, { width: 760, max: 32, min: 20, className: 'text-muted-foreground' })}>{episode}</span>
          </div>
        </div>

        {/* Speakers */}
        <div style={{ ...tw('flex gap-6'), marginTop: 56 }}>
          {hosts.slice(0, 2).map((h, k) => {
            const on = k === speaker;
            return (
              <div key={k} style={{ ...tw('flex flex-col flex-1 rounded-[40px] bg-card p-8 relative'), height: 470, opacity: on ? 1 : 0.5, boxShadow: on ? '0 30px 60px rgba(0,0,0,0.25)' : 'none' }}>
                <div style={tw('flex items-center justify-center w-[180px] h-[180px] rounded-[44px] bg-secondary')}>
                  <span style={tw('text-[72px] font-bold text-secondary-foreground')}>{initials(h.name)}</span>
                </div>
                <div style={tw('flex flex-col mt-auto')}>
                  <div style={tw('flex items-center gap-4')}>
                    <span style={fit(h.name, { width: 300, height: 60, max: 46, min: 24, className: 'font-bold text-card-foreground' })}>{h.name}</span>
                    <div style={{ ...tw('flex items-end gap-[5px] h-[30px]'), opacity: on && talking ? 1 : 0 }}>
                      {[0, 1, 2].map((b) => (
                        <div key={b} style={{ ...tw(`flex w-[7px] rounded-sm bg-${hl}`), height: 8 + 22 * (0.5 + 0.5 * Math.sin(f * 0.9 + b * 2)) }} />
                      ))}
                    </div>
                  </div>
                  <span style={fit(h.role || '', { width: 360, lines: 2, max: 30, min: 18, className: 'text-muted-foreground' })}>{h.role || ''}</span>
                </div>
              </div>
            );
          })}
        </div>

        {/* Waveform */}
        <div style={{ ...tw('flex items-center justify-between'), marginTop: 80, height: 220 }}>
          {Array.from({ length: BARS }, (_, k) => {
            const played = k / BARS < (f - T0) / (T1 - T0);
            return <div key={k} style={{ ...tw(`flex rounded-full ${played ? `bg-${hl}` : 'bg-muted-foreground'}`), width: 10, height: bar(k), opacity: played ? 1 : 0.35 }} />;
          })}
        </div>

        {/* Captions */}
        <div style={{ ...tw('flex flex-wrap justify-center content-start'), marginTop: 70, height: 440, columnGap: size * 0.28, opacity: lineIn, transform: `translateY(${(1 - lineIn) * 30}px) scale(${0.96 + 0.04 * lineIn})` }}>
          {ws.map((w, k) => {
            const state = k < Math.floor(spoken) ? 'done' : k === Math.floor(spoken) ? 'now' : 'next';
            const pop = state === 'now' ? back((spoken - k) * 2.2) : 1;
            return (
              <span
                key={`${cur}-${k}`}
                style={{
                  ...capStyle,
                  color: state === 'now' ? c[hl] : c.foreground,
                  opacity: state === 'next' ? 0.32 : 1,
                  transform: state === 'now' ? `scale(${1 + 0.08 * pop})` : 'none',
                }}
              >
                {w}
              </span>
            );
          })}
        </div>

        {/* Scrubber */}
        <div style={{ ...tw('flex flex-col'), marginTop: 'auto', marginBottom: 250 }}>
          <div style={tw('flex w-full h-[8px] rounded-full bg-muted relative')}>
            <div style={{ ...tw(`flex h-[8px] rounded-full bg-${hl}`), width: `${clamp(f / FRAMES) * 100}%` }} />
          </div>
          <div style={tw('flex justify-between mt-4')}>
            <span style={tw('text-[28px] text-muted-foreground')}>{fmt(f / 30)}</span>
            <span style={tw('text-[28px] text-muted-foreground')}>{fmt(FRAMES / 30)}</span>
          </div>
        </div>
      </div>
    </div>
  );
}
