export const meta = {
  name: 'short-stop-doing-hook',
  description: 'A 9:16 creator short with a "Stop doing X" hook: the word Stop slams in with a shake, the habit pops in word by word and gets struck through, then three hard-cut tips follow, each with a huge ghost numeral, a caption that pops word by word and a tick, before a save-this outro. Text stays clear of the bottom fifth and right edge where the app buttons sit',
  type: 'video',
  size: { width: 1080, height: 1920 },
  // 2600 hook + 3 x 2000 tips + 1400 outro = 10000ms
  video: { fps: 30, duration: 10 },
  props: {
    handle: 'string?',
    stopWord: 'string?',
    habit: 'string?',
    instead: 'string?',
    tips: 'string[]?',
    outro: 'string?',
  },
};

// Safe area for 9:16 shorts: app buttons cover the right ~150px and the bottom fifth
const X0 = 64;
const SAFE_W = 930 - X0;

function rgb(c) {
  const h = String(c || '').replace('#', '');
  const f = h.length === 3 ? h.split('').map((x) => x + x).join('') : h.slice(0, 6);
  return [0, 2, 4].map((i) => parseInt(f.slice(i, i + 2), 16) || 0);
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
  return 1 + 2.2 * Math.pow(t - 1, 3) + 1.2 * Math.pow(t - 1, 2);
};

const HOOK = 2600;
const TIP = 2000;
const OUTRO = 1400;

export default function ShortStopDoingHook({
  tw,
  fit,
  config,
  frame,
  handle = '@shipwithmaya',
  stopWord = 'Stop',
  habit = 'writing release notes by hand',
  instead = 'Do this instead',
  tips = ['Tag every PR with what changed for users', 'Let a bot draft the notes from those tags', 'Edit for five minutes, then ship it'],
  outro = 'Save this for your next release',
}) {
  const c = config.colors;
  const hl = Math.abs(lum(c.primary) - lum(c.background)) > 0.25 ? 'primary' : 'foreground';
  const hlC = c[hl];
  // Burned-in caption look: a hard drop shadow when the caption text is light
  const capShadow = lum(c.foreground) > 0.5 ? '0 5px 0 rgba(0,0,0,0.55), 0 0 24px rgba(0,0,0,0.45)' : 'none';
  const ms = (frame / 30) * 1000;
  const list = tips.slice(0, 3);
  const tipEnd = HOOK + list.length * TIP;

  // Captions that pop in one word at a time; the newest word is highlighted
  const Pop = ({ text, start, per = 170, width = SAFE_W, max = 116, min = 54, lines = 3, align = 'flex-start', hold = false, strike = 0 }) => {
    const words = String(text).split(' ');
    const st = fit(text, { width, lines, max, min, className: 'font-bold tracking-tight leading-[1.08]' });
    const fs = st.fontSize;
    const lastAt = start + (words.length - 1) * per;
    return (
      <div style={{ display: 'flex', flexWrap: 'wrap', width, justifyContent: align, columnGap: fs * 0.26 }}>
        {words.map((w, i) => {
          const at = start + i * per;
          const t = (ms - at) / 200;
          const on = ms >= at && (ms < at + per || (i === words.length - 1 && ms < lastAt + per * 2 && !hold));
          return (
            <span
              key={i}
              style={{
                ...st,
                display: 'flex',
                color: on ? hlC : c.foreground,
                opacity: t < 0 ? 0 : 1,
                transform: `scale(${t < 0 ? 0.4 : 0.55 + 0.45 * back(t)})`,
                textShadow: capShadow,
                position: 'relative',
              }}
            >
              {w}
              {strike > 0 && (
                <div style={{ position: 'absolute', display: 'flex', left: -6, top: '50%', height: Math.max(12, fs * 0.14), borderRadius: 99, backgroundColor: hlC, width: `calc(${clamp(strike * words.length - i) * 100}% + ${i < words.length - 1 ? fs * 0.26 + 12 : 12}px)`, transform: 'translateY(-40%)', boxShadow: '0 4px 14px rgba(0,0,0,0.3)' }} />
              )}
            </span>
          );
        })}
      </div>
    );
  };

  // Which beat are we in
  let beat = 'hook';
  let local = ms;
  let idx = 0;
  if (ms >= HOOK && ms < tipEnd) {
    beat = 'tip';
    idx = Math.floor((ms - HOOK) / TIP);
    local = ms - HOOK - idx * TIP;
  } else if (ms >= tipEnd) {
    beat = 'outro';
    local = ms - tipEnd;
  }
  // Jump-cut punch: each new beat starts slightly zoomed and snaps back
  const punch = 1 + 0.07 * (1 - out3(local / 220));

  const Handle = () => (
    <div style={{ ...tw('flex items-center gap-4 absolute'), left: X0, top: 210 }}>
      <div style={tw('flex w-14 h-14 rounded-full bg-primary items-center justify-center')}>
        <span style={tw('text-2xl font-bold text-primary-foreground')}>{handle.replace('@', '').slice(0, 1).toUpperCase()}</span>
      </div>
      <span style={tw('text-3xl font-bold text-foreground')}>{handle}</span>
    </div>
  );

  let body = null;
  if (beat === 'hook') {
    // "Stop" slams in with a shake, the habit pops in, then gets struck through
    const slam = clamp(local / 260);
    const shake = local > 200 && local < 520 ? Math.sin(local / 18) * 14 * (1 - (local - 200) / 320) : 0;
    const habitStart = 520;
    const words = habit.split(' ').length;
    const strikeAt = habitStart + words * 150 + 250;
    const strike = out3((local - strikeAt) / 380);
    const exit = in2((local - (HOOK - 180)) / 180);
    body = (
      <div style={{ ...tw('flex flex-col absolute'), left: X0, top: 600, width: SAFE_W, transform: `translateX(${shake}px)`, opacity: 1 - exit }}>
        <span
          style={{
            ...fit(stopWord, { width: SAFE_W, lines: 1, max: 300, min: 120, className: 'font-bold tracking-tighter leading-none' }),
            display: 'flex',
            color: hlC,
            opacity: slam > 0 ? 1 : 0,
            transform: `scale(${2.2 - 1.2 * out3(slam)})`,
            transformOrigin: '0% 60%',
            textShadow: capShadow,
          }}
        >
          {stopWord}
        </span>
        <div style={{ ...tw('flex relative mt-10'), opacity: 1 - 0.35 * strike }}>
          {/* Strike-through: a thick primary bar sweeps across the habit, word by word so it follows the line breaks */}
          <Pop text={habit} start={habitStart} per={150} hold strike={strike} />
        </div>
        <div style={{ ...tw('flex mt-16'), opacity: out3((local - strikeAt - 300) / 250), transform: `translateY(${(1 - out3((local - strikeAt - 300) / 250)) * 30}px)` }}>
          <div style={tw('flex px-8 py-4 rounded-2xl bg-foreground')}>
            <span style={fit(instead, { width: SAFE_W - 64, lines: 1, max: 58, min: 30, className: 'font-bold text-background' })}>{instead}</span>
          </div>
        </div>
      </div>
    );
  } else if (beat === 'tip') {
    const tip = list[idx];
    const tick = back((local - (300 + tip.split(' ').length * 150 + 150)) / 300);
    body = (
      <div style={{ ...tw('flex flex-col absolute'), left: 0, top: 0, width: 1080, height: 1920 }}>
        {/* Huge ghost numeral behind the caption */}
        <span style={{ ...tw('absolute font-bold tracking-tighter leading-none text-muted-foreground'), left: X0 - 30, top: 420, fontSize: 900, opacity: 0.12 }}>{idx + 1}</span>
        {/* Segmented progress for the three tips */}
        <div style={{ ...tw('flex gap-3 absolute'), left: X0, top: 330, width: SAFE_W }}>
          {list.map((_, k) => (
            <div key={k} style={tw('flex flex-1 h-3 rounded-full bg-muted overflow-hidden')}>
              <div style={{ ...tw('flex h-3 rounded-full'), backgroundColor: hlC, width: `${(k < idx ? 1 : k === idx ? clamp(local / TIP) : 0) * 100}%` }} />
            </div>
          ))}
        </div>
        <div style={{ ...tw('flex items-baseline gap-4 absolute'), left: X0, top: 520 }}>
          <span style={{ ...tw('text-[150px] font-bold tracking-tighter leading-none'), color: hlC }}>{`${idx + 1}`}</span>
          <span style={tw('text-6xl font-bold text-muted-foreground')}>{`/ ${list.length}`}</span>
        </div>
        <div style={{ ...tw('flex flex-col absolute'), left: X0, top: 760, width: SAFE_W }}>
          <Pop text={tip} start={250} per={150} hold max={132} lines={4} />
        </div>
        <div style={{ ...tw('flex items-center justify-center absolute rounded-full'), left: 930 - 130, top: 520, width: 130, height: 130, backgroundColor: hlC, opacity: tick > 0 ? 1 : 0, transform: `scale(${tick})` }}>
          <svg width="64" height="64" viewBox="0 0 24 24">
            <path d="M5 12.5 L10 17.5 L19 7" stroke={c[hl === 'primary' ? 'primary-foreground' : 'background']} strokeWidth="3" fill="none" strokeLinecap="round" strokeLinejoin="round" />
          </svg>
        </div>
      </div>
    );
  } else {
    const fade = in2((local - (OUTRO - 300)) / 300);
    const bm = back((local - 150) / 380);
    body = (
      <div style={{ ...tw('flex flex-col items-center absolute'), left: X0, top: 640, width: SAFE_W, opacity: 1 - fade }}>
        <div style={{ ...tw('flex items-center justify-center rounded-[40px]'), width: 200, height: 200, backgroundColor: hlC, transform: `scale(${bm}) rotate(${(1 - bm) * -20}deg)` }}>
          <svg width="96" height="96" viewBox="0 0 24 24">
            <path d="M6 3.5 H18 V21 L12 16.5 L6 21 Z" fill={c[hl === 'primary' ? 'primary-foreground' : 'background']} />
          </svg>
        </div>
        <div style={tw('flex mt-14')}>
          <Pop text={outro} start={250} per={110} align="center" max={96} />
        </div>
      </div>
    );
  }

  const handleOn = beat === 'outro' ? 1 - in2((local - (OUTRO - 300)) / 300) : out3(ms / 300);
  return (
    <div style={tw('flex w-full h-full bg-background relative overflow-hidden')}>
      <div style={{ ...tw('flex absolute inset-0'), transform: `scale(${punch})`, transformOrigin: '50% 40%' }}>{body}</div>
      <div style={{ ...tw('flex absolute inset-0'), opacity: handleOn }}>
        <Handle />
      </div>
    </div>
  );
}
