export const meta = {
  name: 'short-three-tools-listicle',
  description: 'A 9:16 "3 tools I use every day" listicle: a home screen of app icons where three light up, then whip-pan cuts give each tool its own numbered beat with a big icon, its name and a word-by-word caption, and an outro lines the three up with a question for the comments. Text stays clear of the bottom fifth and right edge where the app buttons sit',
  type: 'video',
  size: { width: 1080, height: 1920 },
  // 2000 + 3 x 2100 + 1800 - 4 x 300 (whip transitions) = 8900ms
  video: { fps: 30, duration: 8.9 },
  props: {
    hook: 'string?',
    tools: {
      type: 'list',
      label: 'Tools',
      optional: true,
      min: 3,
      max: 3,
      item: { name: 'string', use: 'string', glyph: { type: 'select', options: ['notes', 'calendar', 'terminal', 'chart', 'chat', 'mail'] } },
    },
    question: 'string?',
  },
};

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
const back = (t) => {
  t = clamp(t);
  return 1 + 2.4 * Math.pow(t - 1, 3) + 1.4 * Math.pow(t - 1, 2);
};

function Glyph({ kind, size, fg }) {
  const s = { stroke: fg, strokeWidth: 2, fill: 'none', strokeLinecap: 'round', strokeLinejoin: 'round' };
  const paths = {
    notes: <g {...s}><path d="M7 4 H17 a2 2 0 0 1 2 2 V20 H7 a2 2 0 0 1 -2 -2 V6 a2 2 0 0 1 2 -2 Z" /><path d="M9 9 H15 M9 12.5 H15 M9 16 H12.5" /></g>,
    calendar: <g {...s}><rect x="4" y="5.5" width="16" height="14.5" rx="2.5" /><path d="M4 10 H20 M8.5 3.5 V7 M15.5 3.5 V7" /><path d="M8 14 H10 M14 14 H16 M8 17 H10" /></g>,
    terminal: <g {...s}><rect x="3.5" y="5" width="17" height="14" rx="2.5" /><path d="M7.5 10 L10.5 12.5 L7.5 15 M12.5 15.5 H16.5" /></g>,
    chart: <g {...s}><path d="M4 19.5 H20" /><path d="M7 16 V12 M11 16 V8 M15 16 V10.5 M19 16 V5.5" strokeWidth="2.6" /></g>,
    chat: <g {...s}><path d="M5 6.5 a2 2 0 0 1 2 -2 H17 a2 2 0 0 1 2 2 V14 a2 2 0 0 1 -2 2 H11 L7 19.5 V16 a2 2 0 0 1 -2 -2 Z" /><path d="M9 9.5 H15 M9 12.5 H13" /></g>,
    mail: <g {...s}><rect x="3.5" y="5.5" width="17" height="13" rx="2.5" /><path d="M4.5 7 L12 12.5 L19.5 7" /></g>,
  };
  return (
    <svg width={size} height={size} viewBox="0 0 24 24">
      {paths[kind] || paths.notes}
    </svg>
  );
}

export default function ShortThreeToolsListicle({
  scenes,
  fit,
  config,
  hook = '3 tools I use every single day',
  tools = [
    { name: 'Inkwell', use: 'Every idea goes here before it goes anywhere else', glyph: 'notes' },
    { name: 'Tallyboard', use: 'MRR, churn and signups on one screen at 9am', glyph: 'chart' },
    { name: 'Shellcraft', use: 'Deploys, logs and rollbacks without leaving the keyboard', glyph: 'terminal' },
  ],
  question = 'Which one are you trying first?',
}) {
  const c = config.colors;
  const hl = Math.abs(lum(c.primary) - lum(c.background)) > 0.25 ? c.primary : c.foreground;
  const hlFg = hl === c.primary ? c['primary-foreground'] : c.background;
  const capShadow = lum(c.foreground) > 0.5 ? '0 5px 0 rgba(0,0,0,0.5), 0 0 22px rgba(0,0,0,0.4)' : 'none';
  const list = tools.slice(0, 3);

  // Word-by-word caption, newest word in the highlight colour
  const Pop = ({ ms, text, start, per = 140, width = SAFE_W, max = 92, min = 44, lines = 3, align = 'flex-start' }) => {
    const words = String(text).split(' ');
    const st = fit(text, { width, lines, max, min, className: 'font-bold tracking-tight leading-[1.1]' });
    return (
      <div style={{ display: 'flex', flexWrap: 'wrap', width, justifyContent: align, columnGap: st.fontSize * 0.26 }}>
        {words.map((w, i) => {
          const at = start + i * per;
          const t = (ms - at) / 200;
          const on = ms >= at && ms < at + per + (i === words.length - 1 ? 400 : 0);
          return (
            <span key={i} style={{ ...st, display: 'flex', color: on ? hl : c.foreground, opacity: t < 0 ? 0 : 1, transform: `scale(${t < 0 ? 0.4 : 0.55 + 0.45 * back(t)})`, textShadow: capShadow }}>
              {w}
            </span>
          );
        })}
      </div>
    );
  };

  const Icon = ({ glyph, size, lit = 1 }) => (
    <div style={{ display: 'flex', width: size, height: size, borderRadius: size * 0.26, alignItems: 'center', justifyContent: 'center', backgroundColor: lit > 0.5 ? hl : c.card, boxShadow: '0 20px 40px rgba(0,0,0,0.25)' }}>
      <Glyph kind={glyph} size={size * 0.56} fg={lit > 0.5 ? hlFg : c['muted-foreground']} />
    </div>
  );

  const decoys = ['mail', 'calendar', 'chat', 'notes', 'chart', 'terminal', 'mail', 'calendar', 'chat'];

  return scenes(
    [
      {
        // Hook: a home screen, three icons light up
        duration: 2000,
        render: ({ tw, frame }) => {
          const ms = (frame / 30) * 1000;
          const picks = [1, 6, 8];
          return (
            <div style={tw('flex flex-col w-full h-full relative')}>
              <div style={{ ...tw('flex absolute'), left: X0, top: 300 }}>
                <Pop ms={ms} text={hook} start={60} per={130} max={150} />
              </div>
              <div style={{ ...tw('flex flex-wrap absolute'), left: X0 + (SAFE_W - (3 * 220 + 2 * 60)) / 2, top: 930, width: 3 * 220 + 2 * 60, columnGap: 60, rowGap: 56 }}>
                {Array.from({ length: 9 }, (_, i) => {
                  const p = picks.indexOf(i);
                  const t = (ms - 120 - i * 40) / 300;
                  const lit = p >= 0 ? clamp((ms - 1000 - p * 220) / 60) : 0;
                  const pop = p >= 0 ? back((ms - 1000 - p * 220) / 320) : 1;
                  const g = p >= 0 ? list[p].glyph : decoys[i];
                  return (
                    <div key={i} style={{ display: 'flex', opacity: (t < 0 ? 0 : 1) * (p < 0 && ms > 1000 ? 0.35 : 1), transform: `scale(${(t < 0 ? 0.5 : 0.5 + 0.5 * back(t)) * (p >= 0 && lit > 0 ? 0.9 + 0.1 * pop + 0.06 : 1)})` }}>
                      <Icon glyph={g} size={220} lit={lit} />
                    </div>
                  );
                })}
              </div>
            </div>
          );
        },
      },
      // One numbered beat per tool
      ...list.map((tool, k) => ({
        duration: 2100,
        render: ({ tw, frame }) => {
          const ms = (frame / 30) * 1000;
          const ic = back((ms - 120) / 420);
          return (
            <div style={tw('flex flex-col w-full h-full relative')}>
              <div style={{ ...tw('flex items-center justify-center absolute rounded-[36px]'), left: X0, top: 360, width: 170, height: 170, backgroundColor: hl }}>
                <span style={{ ...tw('text-[110px] font-bold tracking-tighter leading-none'), color: hlFg }}>{`${k + 1}`}</span>
              </div>
              <div style={{ ...tw('flex absolute'), left: 930 - 380, top: 340, transform: `scale(${ic}) rotate(${(1 - ic) * 18}deg)` }}>
                <Icon glyph={tool.glyph} size={380} />
              </div>
              <div style={{ ...tw('flex absolute'), left: X0, top: 820, width: SAFE_W, opacity: out3((ms - 200) / 300), transform: `translateX(${(1 - out3((ms - 200) / 300)) * 60}px)` }}>
                <span style={{ ...fit(tool.name, { width: SAFE_W, lines: 1, max: 170, min: 70, className: 'font-bold tracking-tighter leading-none' }), color: c.foreground }}>{tool.name}</span>
              </div>
              <div style={{ ...tw('flex absolute h-2 rounded-full'), left: X0, top: 1030, width: 140 * out3((ms - 350) / 300), backgroundColor: hl }} />
              <div style={{ ...tw('flex absolute'), left: X0, top: 1090 }}>
                <Pop ms={ms} text={tool.use} start={500} per={120} max={84} />
              </div>
            </div>
          );
        },
      })),
      {
        // Outro: all three in a row, then the question
        duration: 1800,
        render: ({ tw, frame }) => {
          const ms = (frame / 30) * 1000;
          return (
            <div style={tw('flex flex-col w-full h-full relative items-center')}>
              <div style={{ ...tw('flex absolute gap-10'), left: X0 + (SAFE_W - (3 * 260 + 2 * 40)) / 2, top: 520 }}>
                {list.map((t, i) => {
                  const p = back((ms - 80 - i * 110) / 380);
                  return (
                    <div key={i} style={{ ...tw('flex flex-col items-center gap-5'), width: 260, transform: `translateY(${(1 - p) * 120}px)`, opacity: p > 0 ? 1 : 0 }}>
                      <Icon glyph={t.glyph} size={240} />
                      <span style={{ ...fit(t.name, { width: 260, lines: 1, max: 44, min: 22, className: 'font-bold' }), color: c.foreground }}>{t.name}</span>
                    </div>
                  );
                })}
              </div>
              <div style={{ ...tw('flex absolute'), left: X0, top: 980 }}>
                <Pop ms={ms} text={question} start={450} per={110} max={110} align="center" />
              </div>
            </div>
          );
        },
      },
    ],
    { transition: 'push-left', transitionDuration: 300, transitionEase: 'house', loop: true, background: 'bg-background' }
  );
}
