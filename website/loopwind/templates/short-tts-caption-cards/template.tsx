export const meta = {
  name: 'short-tts-caption-cards',
  description: 'A 9:16 text-to-speech style short: the narration appears one short phrase at a time on a caption card that pops and swaps in time with a speaker and a bouncing voice waveform, over a slow, soft-focus scroll of app screens, with the key phrase landing on the brand colour. Text stays clear of the bottom fifth and right edge where the app buttons sit',
  type: 'video',
  size: { width: 1080, height: 1920 },
  video: { fps: 30, duration: 10 },
  props: {
    phrases: 'string[]?',
    keyPhrase: 'number?',
  },
};

const X0 = 64;
const SAFE_W = 930 - X0;

function rgb(c) {
  const h = String(c || '').replace('#', '');
  const f = h.length === 3 ? h.split('').map((x) => x + x).join('') : h.slice(0, 6);
  return [0, 2, 4].map((i) => parseInt(f.slice(i, i + 2), 16) || 0);
}
function mix(a, b, t) {
  const [x, y] = [rgb(a), rgb(b)];
  return '#' + x.map((v, i) => Math.round(v + (y[i] - v) * t).toString(16).padStart(2, '0')).join('');
}
const lum = (c) => {
  const [r, g, b] = rgb(c);
  return (0.299 * r + 0.587 * g + 0.114 * b) / 255;
};
const clamp = (v) => Math.max(0, Math.min(1, v));
const out3 = (t) => 1 - Math.pow(1 - clamp(t), 3);
const in2 = (t) => Math.pow(clamp(t), 2.2);
const back = (t) => {
  t = clamp(t);
  return 1 + 2.4 * Math.pow(t - 1, 3) + 1.4 * Math.pow(t - 1, 2);
};

const LEAD = 300;

export default function ShortTtsCaptionCards({
  tw,
  fit,
  config,
  frame,
  phrases = [
    'nobody tells you this',
    'about hitting',
    '$10k a month',
    'it feels exactly',
    'like $9k',
    'except now',
    'you can afford',
    'to say no to',
    'bad customers',
    'so say no.',
  ],
  keyPhrase = 9,
}) {
  const c = config.colors;
  const hl = Math.abs(lum(c.primary) - lum(c.background)) > 0.25 ? c.primary : c.foreground;
  const hlFg = hl === c.primary ? c['primary-foreground'] : c.background;
  const ms = (frame / 30) * 1000;
  const list = phrases.slice(0, 12);
  const n = list.length;
  // Phrase length decides how long it stays, like a voice reading it
  const weights = list.map((p) => 420 + p.length * 34);
  const total = weights.reduce((a, b) => a + b, 0);
  const scale = (10000 - LEAD - 700) / total;
  const starts = [];
  let acc = LEAD;
  weights.forEach((w) => {
    starts.push(acc);
    acc += w * scale;
  });
  const endAt = acc;
  let k = -1;
  for (let i = 0; i < n; i++) if (ms >= starts[i]) k = i;
  const local = k >= 0 ? ms - starts[k] : 0;
  const dur = k >= 0 ? weights[k] * scale : 0;
  const done = ms >= endAt;
  const endFade = in2((ms - (endAt + 200)) / 400);

  // One size for every phrase card
  const size = Math.min(...list.map((p) => fit(p, { width: SAFE_W - 120, lines: 2, max: 112, min: 48, className: 'font-bold tracking-tight leading-[1.1]' }).fontSize));

  // Voice: waveform bars bounce while a phrase is being read
  const speaking = k >= 0 && !done && local < dur - 80;
  const bars = Array.from({ length: 9 }, (_, i) => {
    const v = speaking ? 0.35 + 0.65 * Math.abs(Math.sin(ms / (70 + i * 9) + i * 1.7)) : 0.2;
    return v;
  });

  // Soft-focus app screens scrolling behind
  const tileBg = lum(c.background) < 0.5 ? mix(c.background, c.foreground, 0.08) : c.card;
  const drift = (ms / 1000) * 60;
  const tiles = [];
  for (let col = 0; col < 3; col++) {
    for (let row = 0; row < 6; row++) {
      const h = [300, 380, 260, 340, 300, 360][(row + col * 2) % 6];
      tiles.push({ col, row, h });
    }
  }
  const colY = [0, 0, 0];

  // Card width hugs the phrase: its width at the shared size, from the size that would fill one line
  const TW = SAFE_W - 120;
  const textW = (p) => {
    const one = fit(p, { width: TW, lines: 1, max: 1000, min: 4, className: 'font-bold tracking-tight' }).fontSize;
    return Math.min(TW, (TW * size) / one + 6);
  };
  const isKey = k === Number(keyPhrase);
  const pop = back(local / 260);

  return (
    <div style={tw('flex w-full h-full bg-background relative overflow-hidden')}>
      {/* B-roll stand-in */}
      <div style={{ ...tw('flex absolute inset-0'), opacity: 0.55 * out3(ms / 400) * (1 - endFade), filter: 'blur(6px)' }}>
        {tiles.map((t, i) => {
          const y = colY[t.col];
          colY[t.col] += t.h + 28;
          const dir = t.col === 1 ? 1 : -1;
          return (
            <div key={i} style={{ ...tw('flex flex-col absolute rounded-[36px] p-8 gap-4'), left: 20 + t.col * 360, top: y - 400 + dir * drift, width: 330, height: t.h, backgroundColor: tileBg }}>
              <div style={{ ...tw('flex h-6 w-32 rounded-full'), backgroundColor: c['muted-foreground'], opacity: 0.5 }} />
              <div style={{ ...tw('flex h-4 rounded-full'), width: '80%', backgroundColor: c['muted-foreground'], opacity: 0.3 }} />
              <div style={{ ...tw('flex h-4 rounded-full'), width: '60%', backgroundColor: c['muted-foreground'], opacity: 0.3 }} />
              {i % 4 === 1 && <div style={{ ...tw('flex flex-1 rounded-2xl mt-2'), backgroundColor: hl, opacity: 0.35 }} />}
            </div>
          );
        })}
      </div>
      <div style={{ ...tw('flex absolute inset-0'), backgroundColor: c.background, opacity: 0.35 }} />

      <div style={{ ...tw('flex absolute inset-0'), opacity: 1 - endFade }}>
        {/* Speaker + waveform */}
        <div style={{ ...tw('flex items-center gap-5 absolute px-7 rounded-full bg-foreground'), left: X0, top: 560, height: 96, opacity: out3(ms / 300) }}>
          <svg width="44" height="44" viewBox="0 0 24 24">
            <path d="M4 9.5 H7.5 L12 5.5 V18.5 L7.5 14.5 H4 Z" fill={c.background} />
            <path d="M15.5 9 C16.8 10.4 16.8 13.6 15.5 15 M18 6.5 C20.6 9.2 20.6 14.8 18 17.5" stroke={c.background} strokeWidth="2" fill="none" strokeLinecap="round" />
          </svg>
          <div style={tw('flex items-center gap-2')}>
            {bars.map((v, i) => (
              <div key={i} style={{ ...tw('flex w-2 rounded-full'), height: 56 * v, backgroundColor: c.background }} />
            ))}
          </div>
        </div>

        {/* Phrase card */}
        {k >= 0 && (
          <div style={{ ...tw('flex items-center justify-center absolute'), left: X0, top: 720, width: SAFE_W, height: 560 }}>
            <div style={{ ...tw('flex px-12 py-9 rounded-[44px]'), backgroundColor: isKey ? hl : c.foreground, transform: `scale(${0.8 + 0.2 * pop}) rotate(${isKey ? -2 : (k % 2 ? 1 : -1) * 0.8}deg)`, boxShadow: '0 30px 60px rgba(0,0,0,0.35)' }}>
              <span style={{ ...tw('font-bold tracking-tight leading-[1.1] text-center'), fontSize: size, width: textW(list[k]), color: isKey ? hlFg : c.background }}>{list[k]}</span>
            </div>
          </div>
        )}

        {/* Progress through the narration */}
        <div style={{ ...tw('flex gap-2 absolute'), left: X0, top: 1380, width: SAFE_W }}>
          {list.map((_, i) => (
            <div key={i} style={{ ...tw('flex flex-1 h-2 rounded-full'), backgroundColor: i <= k ? hl : c.muted }} />
          ))}
        </div>
      </div>
    </div>
  );
}
