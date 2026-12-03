export const meta = {
  name: 'launch-multiplayer-cursors',
  description: 'Collaboration launch: three named cursors work in one document at once. One selects a phrase and leaves a comment, one types a new checklist item, one ticks a box and edits the title, while the avatar stack counts who is editing',
  type: 'video',
  size: { width: 1080, height: 1080 },
  video: { fps: 30, duration: 9 },
  props: {
    kicker: 'string?',
    headline: 'string?',
    docTitle: 'string?',
    titleEdit: 'string?',
    lines: 'string[]?',
    selectPhrase: 'string?',
    comment: 'string?',
    tasks: 'string[]?',
    newTask: 'string?',
    names: 'string[]?',
    footer: 'string?',
  },
};

function rgb(c) {
  const h = String(c || '').replace('#', '');
  if (!/^[0-9a-f]{3}([0-9a-f]{3})?$/i.test(h)) return [128, 128, 128];
  const f = h.length === 3 ? h.split('').map((x) => x + x).join('') : h;
  return [0, 2, 4].map((i) => parseInt(f.slice(i, i + 2), 16));
}
const brightness = (c) => { const [r, g, b] = rgb(c); return (0.299 * r + 0.587 * g + 0.114 * b) / 255; };
const alpha = (c, a) => { const [r, g, b] = rgb(c); return `rgba(${r},${g},${b},${a})`; };
const clamp = (v) => Math.max(0, Math.min(1, v));
const ease = (t) => 1 - Math.pow(1 - clamp(t), 3);
const inOut = (t) => { t = clamp(t); return t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2; };
function kf(ms, keys) {
  if (ms <= keys[0][0]) return [keys[0][1], keys[0][2]];
  for (let i = 0; i < keys.length - 1; i++) {
    const [t0, x0, y0] = keys[i], [t1, x1, y1] = keys[i + 1];
    if (ms <= t1) { const k = inOut((ms - t0) / (t1 - t0)); return [x0 + (x1 - x0) * k, y0 + (y1 - y0) * k]; }
  }
  const l = keys[keys.length - 1];
  return [l[1], l[2]];
}
const typed = (text, ms, start, per) => text.slice(0, Math.max(0, Math.min(text.length, Math.floor((ms - start) / per))));

const X = 140;
const TITLE_Y = 330, META_Y = 392, L1 = 452, LH = 40, TASK_Y = 580, TASK_H = 58;

export default function LaunchMultiplayerCursors({
  tw, fit, frame, config,
  kicker = 'New in Notebook',
  headline = 'Edit together, live',
  docTitle = 'Q3 launch plan',
  titleEdit = ' (final)',
  lines = ['We ship Boards on 14 October with a public beta', 'for every workspace and a short press briefing.'],
  selectPhrase = 'public beta',
  comment = 'Can we call it an open beta?',
  tasks = ['Record the demo video', 'Update pricing page'],
  newTask = 'Draft the launch email',
  names = ['Maya', 'Theo', 'Ines'],
  footer = 'Live cursors, comments and presence on every plan',
}) {
  const c = config?.colors || {};
  const ms = (frame / 30) * 1000;
  const hl = Math.abs(brightness(c.primary) - brightness(c.card)) > 0.2 ? c.primary : c.foreground;
  const fade = Math.min(ease(ms / 400), 1 - inOut((ms - 8400) / 550));

  // Text measurement through fit(): the size at which a text fills a 4000px line gives its width at any size
  const measure = (text, size, cls) => {
    if (!text) return 0;
    const f = fit(text, { width: 4000, max: 4000, min: 1, className: cls }).fontSize;
    return (4000 * size) / f;
  };
  const BODY = 'font-normal';

  // Selection (Maya)
  const idx = Math.max(0, lines[0].indexOf(selectPhrase));
  const selX = X + measure(lines[0].slice(0, idx), 26, BODY);
  const selW = measure(selectPhrase, 26, BODY);
  const SEL0 = 1300, SEL1 = 2100;
  const selT = clamp((ms - SEL0) / (SEL1 - SEL0));
  const commentT = ease((ms - 2400) / 450);

  // New task (Theo)
  const T0 = 2000, TPER = 60;
  const newTyped = typed(newTask, ms, T0, TPER);
  const newY = TASK_Y + tasks.length * TASK_H;
  const taskX = X + 46;
  const newEndX = taskX + measure(newTyped, 26, BODY);
  const taskVisible = ms >= T0 - 300;

  // Checkbox + title (Ines)
  const CHECK = 2900;
  const checkT = ease((ms - CHECK) / 250);
  const TE0 = 4500, TEPER = 90;
  const titleTyped = typed(titleEdit, ms, TE0, TEPER);
  const titleW = measure(docTitle + titleTyped, 46, 'font-bold tracking-tight');

  const A = kf(ms, [[0, 860, 980], [1100, selX, L1 + 30], [SEL0, selX, L1 + 30], [SEL1, selX + selW, L1 + 30], [3600, selX + selW + 10, L1 + 34], [5200, 900, 560], [8000, 860, 980]]);
  const B = kf(ms, [[0, 200, 1040], [T0 - 200, taskX, newY + 32], [T0, taskX, newY + 32], [T0 + newTask.length * TPER, taskX + measure(newTask, 26, BODY), newY + 32], [6600, 520, 800], [8000, 200, 1040]]);
  const Bx = ms > T0 && ms < T0 + newTask.length * TPER ? newEndX : B[0];
  const C = kf(ms, [[0, 1060, 320], [CHECK - 50, X + 14, TASK_Y + 26], [3700, X + 14, TASK_Y + 26], [TE0 - 100, X + measure(docTitle, 46, 'font-bold tracking-tight') + 6, TITLE_Y + 40], [TE0, X + measure(docTitle, 46, 'font-bold tracking-tight') + 6, TITLE_Y + 40], [TE0 + titleEdit.length * TEPER, X + titleW + 6, TITLE_Y + 40], [7200, 960, 520], [8000, 1060, 320]]);
  const Cx = ms > TE0 && ms < TE0 + titleEdit.length * TEPER ? X + titleW + 6 : C[0];

  const people = [
    { name: names[0] || 'Maya', col: hl, ink: c['primary-foreground'], pos: A },
    { name: names[1] || 'Theo', col: c.foreground, ink: c.background, pos: [Bx, B[1]] },
    { name: names[2] || 'Ines', col: c['muted-foreground'], ink: c.background, pos: [Cx, C[1]] },
  ];
  const joined = [0, 1, 2].filter((i) => ms > 200 + i * 250).length;

  const Cursor = ({ p }) => (
    <div style={{ display: 'flex', position: 'absolute', left: p.pos[0], top: p.pos[1] }}>
      <svg width="26" height="30" viewBox="0 0 26 30" style={{ position: 'absolute', left: -3, top: -2 }}>
        <path d="M3 2 L3 24 L9 18.5 L13 27 L17 25 L13 16.5 L21 16 Z" fill={p.col} stroke={c.background} strokeWidth="2" strokeLinejoin="round" />
      </svg>
      <div style={{ display: 'flex', position: 'absolute', left: 16, top: 24, padding: '4px 10px', borderRadius: 8, backgroundColor: p.col }}>
        <span style={{ fontSize: 17, fontWeight: 600, color: p.ink, whiteSpace: 'nowrap' }}>{p.name}</span>
      </div>
    </div>
  );

  return (
    <div style={tw('flex w-full h-full bg-background')}>
      <div style={{ display: 'flex', position: 'relative', width: 1080, height: 1080, opacity: fade }}>
        {/* Header */}
        <div style={{ display: 'flex', flexDirection: 'column', position: 'absolute', left: 80, top: 70, width: 640 }}>
          <span style={{ ...tw('text-2xl font-medium'), color: hl }}>{kicker}</span>
          <span style={{ ...fit(headline, { width: 640, lines: 2, max: 76, min: 36, className: 'font-bold text-foreground tracking-tighter leading-none' }), marginTop: 10 }}>{headline}</span>
        </div>
        {/* Avatars */}
        <div style={{ display: 'flex', alignItems: 'center', position: 'absolute', right: 80, top: 96 }}>
          {people.map((p, i) => (
            <div key={i} style={{ display: 'flex', width: 52, height: 52, borderRadius: 26, marginLeft: i ? -12 : 0, alignItems: 'center', justifyContent: 'center', backgroundColor: p.col, border: `3px solid ${c.background}`, opacity: i < joined ? 1 : 0, transform: `scale(${i < joined ? 1 : 0.6})` }}>
              <span style={{ fontSize: 20, fontWeight: 700, color: p.ink }}>{p.name[0]}</span>
            </div>
          ))}
          <span style={tw('text-xl text-muted-foreground ml-4')}>{`${joined} editing`}</span>
        </div>

        {/* Document */}
        <div style={{ ...tw('flex bg-card border border-border rounded-3xl'), position: 'absolute', left: 80, top: 260, width: 920, height: 600 }} />
        <div style={{ display: 'flex', position: 'absolute', left: 80, top: 905, width: 920 }}>
          <span style={fit(footer, { width: 920, max: 30, min: 16, className: 'text-muted-foreground' })}>{footer}</span>
        </div>
        <span style={{ position: 'absolute', left: X, top: TITLE_Y, fontSize: 46, lineHeight: 1.1, whiteSpace: 'nowrap', ...tw('font-bold tracking-tight text-foreground') }}>{docTitle + titleTyped}</span>
        <span style={{ position: 'absolute', left: X, top: META_Y, fontSize: 20, color: c['muted-foreground'] }}>{`Edited just now by ${joined} people`}</span>
        {/* Selection highlight */}
        <div style={{ display: 'flex', position: 'absolute', left: selX - 2, top: L1 - 2, width: (selW + 4) * selT, height: 36, borderRadius: 4, backgroundColor: alpha(hl, 0.3), opacity: ms > SEL0 ? 1 : 0 }} />
        {lines.slice(0, 2).map((l, i) => (
          <span key={i} style={{ position: 'absolute', left: X, top: L1 + i * LH, fontSize: 26, lineHeight: 1.25, whiteSpace: 'nowrap', color: c.foreground }}>{l}</span>
        ))}
        {/* Tasks */}
        {[...tasks, newTask].map((t, i) => {
          const isNew = i === tasks.length;
          if (isNew && !taskVisible) return null;
          const checked = i === 0 ? checkT : 0;
          return (
            <div key={i} style={{ display: 'flex', alignItems: 'center', position: 'absolute', left: X, top: TASK_Y + i * TASK_H, height: 48, opacity: isNew ? ease((ms - T0 + 300) / 300) : 1 }}>
              <div style={{ display: 'flex', width: 28, height: 28, borderRadius: 7, alignItems: 'center', justifyContent: 'center', backgroundColor: checked > 0.5 ? c['muted-foreground'] : 'transparent', border: `2px solid ${c['muted-foreground']}` }}>
                <svg width="16" height="16" viewBox="0 0 20 20" style={{ opacity: checked }}><path d="M4 10.5 L8.5 15 L16 6" stroke={c.card} strokeWidth="3" fill="none" strokeLinecap="round" strokeLinejoin="round" /></svg>
              </div>
              <div style={{ display: 'flex', position: 'relative', marginLeft: 18 }}>
                <span style={{ fontSize: 26, whiteSpace: 'nowrap', color: checked > 0.5 ? c['muted-foreground'] : c.foreground }}>{isNew ? newTyped : t}</span>
                {i === 0 && <div style={{ display: 'flex', position: 'absolute', left: 0, top: 17, height: 2, width: measure(t, 26, BODY) * checked, backgroundColor: c['muted-foreground'] }} />}
              </div>
            </div>
          );
        })}
        {/* Comment */}
        <div style={{ ...tw('flex flex-col bg-background border border-border rounded-2xl p-5'), position: 'absolute', left: 620, top: 690, width: 340, opacity: commentT, transform: `translateY(${(1 - commentT) * 16}px)`, boxShadow: '0 16px 40px rgba(0,0,0,0.3)' }}>
          <div style={tw('flex items-center gap-3')}>
            <div style={{ display: 'flex', width: 32, height: 32, borderRadius: 16, alignItems: 'center', justifyContent: 'center', backgroundColor: hl }}>
              <span style={{ fontSize: 15, fontWeight: 700, color: c['primary-foreground'] }}>{people[0].name[0]}</span>
            </div>
            <span style={tw('text-lg font-semibold text-foreground')}>{people[0].name}</span>
            <span style={tw('text-base text-muted-foreground')}>now</span>
          </div>
          <span style={{ ...fit(comment, { width: 300, lines: 2, max: 22, min: 14, className: 'text-foreground leading-snug' }), marginTop: 10 }}>{comment}</span>
        </div>
        {/* Typing carets */}
        {ms > T0 && ms < T0 + newTask.length * TPER + 300 && <div style={{ display: 'flex', position: 'absolute', left: newEndX + 2, top: newY + 8, width: 3, height: 32, backgroundColor: c.foreground }} />}
        {ms > TE0 && ms < TE0 + titleEdit.length * TEPER + 300 && <div style={{ display: 'flex', position: 'absolute', left: X + titleW + 2, top: TITLE_Y + 4, width: 3, height: 46, backgroundColor: c['muted-foreground'] }} />}

        {people.map((p, i) => <Cursor key={i} p={p} />)}
      </div>
    </div>
  );
}
