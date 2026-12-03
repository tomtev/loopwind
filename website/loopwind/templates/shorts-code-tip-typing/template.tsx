export const meta = {
  name: 'shorts-code-tip-typing',
  description: 'A 9:16 code tip for Shorts and Reels: an editor shows the long way to write something, backspaces it away, then types the better version character by character with syntax highlighting and a blinking cursor. A line count shrinks from before to after and a one-line explanation lands under the editor. The code, title and explanation are props.',
  type: 'video',
  size: { width: 1080, height: 1920 },
  video: { fps: 30, duration: 10 },
  props: {
    tip: 'string?',
    title: 'string?',
    fileName: 'string?',
    before: 'text?',
    after: 'text?',
    explain: 'string?',
    beforeLabel: 'string?',
    afterLabel: 'string?',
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

const KEYWORDS = new Set(['const', 'let', 'var', 'for', 'of', 'in', 'if', 'else', 'return', 'function', 'await', 'async', 'new', 'import', 'from', 'export', 'true', 'false', 'null']);

// A tiny tokenizer: enough for short JS/TS snippets
function tokenize(line) {
  const out = [];
  const re = /(\/\/.*$)|('[^']*'?|"[^"]*"?|`[^`]*`?)|(\b\d+\b)|([A-Za-z_$][\w$]*)|(=>|[{}()[\].,;:=<>+\-*/!?&|]+)|(\s+)/g;
  let m;
  let last = 0;
  while ((m = re.exec(line))) {
    if (m.index > last) out.push({ t: line.slice(last, m.index), k: 'p' });
    const [all, com, str, num, id, punc] = m;
    let k = 'p';
    if (com) k = 'c';
    else if (str) k = 's';
    else if (num) k = 'n';
    else if (id) {
      const next = line.slice(m.index + all.length);
      k = KEYWORDS.has(id) ? 'k' : /^\s*\(/.test(next) ? 'f' : 'i';
    } else if (punc) k = 'p';
    else k = 'w';
    out.push({ t: all, k });
    last = m.index + all.length;
  }
  if (last < line.length) out.push({ t: line.slice(last), k: 'p' });
  return out;
}

const codeLines = (ls) => ls.filter((l) => l.trim() && !/^\s*\/\//.test(l)).length;

export default function ShortsCodeTipTyping({
  tw,
  fit,
  config,
  frame,
  tip = 'Tip 23',
  title = 'Skip the loop. Chain it.',
  fileName = 'users.ts',
  before = 'const ids = [];\nfor (const user of users) {\n  if (user.active) {\n    ids.push(user.id);\n  }\n}',
  after = "// same result, no mutation\nconst ids = users\n  .filter((u) => u.active)\n  .map((u) => u.id);",
  explain = 'filter keeps what you want, map shapes it. No empty array to babysit.',
  beforeLabel = 'Before',
  afterLabel = 'After',
}) {
  const c = config.colors;
  const f = frame % FRAMES;
  const hl = Math.abs(brightness(c.primary) - brightness(c.card)) > 0.22 ? c.primary : c['card-foreground'];
  const hlBg = Math.abs(brightness(c.primary) - brightness(c.background)) > 0.22 ? c.primary : c.foreground;
  const colors = { k: hl, f: c['card-foreground'], i: c['card-foreground'], s: c['muted-foreground'], n: hl, c: c['muted-foreground'], p: c['muted-foreground'], w: c['card-foreground'] };

  const B = String(before);
  const A = String(after);
  const DEL0 = 78;
  const DEL1 = 100;
  const TYPE0 = 110;
  const TYPE1 = 214;
  const intro = easeOut(f / 10);
  const outro = easeIn((f - (FRAMES - 14)) / 14);

  let text = B;
  let phase = 'before';
  if (f >= DEL0 && f < TYPE0) {
    const left = Math.round(B.length * (1 - clamp((f - DEL0) / (DEL1 - DEL0))));
    text = B.slice(0, left);
    phase = 'delete';
  } else if (f >= TYPE0) {
    // Type at a human-ish pace: pauses after line breaks
    const n = Math.round(A.length * clamp((f - TYPE0) / (TYPE1 - TYPE0)));
    text = A.slice(0, n);
    phase = 'after';
  }
  const lines = text.split('\n');
  const typing = (phase === 'after' && f < TYPE1) || phase === 'delete';
  const cursorOn = typing || Math.floor(f / 15) % 2 === 0;
  const isAfter = phase === 'after';
  const done = f >= TYPE1;
  const res = easeOut((f - TYPE1 - 4) / 14);

  const FS = 46;
  const LH = 78;
  const maxLines = Math.max(B.split('\n').length, A.split('\n').length);

  return (
    <div style={tw('flex w-full h-full bg-background relative overflow-hidden')}>
      <div style={{ ...tw('flex absolute w-full h-full'), opacity: intro * (1 - outro) }}>
        <div style={{ ...tw('flex flex-col absolute'), left: X, top: 200, width: W }}>
          <span style={fit(tip, { width: W, max: 36, min: 20, className: 'text-muted-foreground' })}>{tip}</span>
          <div style={{ ...tw('flex mt-2'), height: 210 }}>
            <span style={fit(title, { width: W, height: 210, lines: 2, max: 96, min: 44, className: 'font-bold tracking-tighter leading-tight text-foreground' })}>{title}</span>
          </div>
        </div>

        {/* Editor */}
        <div style={{ ...tw('flex flex-col absolute rounded-[36px] bg-card overflow-hidden'), left: X, top: 520, width: W, boxShadow: '0 30px 60px rgba(0,0,0,0.3)', opacity: easeOut((f - 3) / 12), transform: `translateY(${(1 - easeOut((f - 3) / 14)) * 50}px)` }}>
          <div style={tw('flex items-center justify-between px-10 h-[96px] bg-secondary')}>
            <div style={tw('flex items-center gap-4')}>
              <div style={{ ...tw('flex w-[16px] h-[16px] rounded-[4px]'), backgroundColor: hl }} />
              <span style={{ fontSize: 28, fontFamily: 'monospace', color: c['secondary-foreground'] }}>{fileName}</span>
            </div>
            <div style={tw('flex items-center gap-3')}>
              <span style={tw('text-[28px] font-bold text-secondary-foreground')}>{isAfter ? afterLabel : beforeLabel}</span>
              <span style={tw('text-[28px] text-muted-foreground')}>{`· ${codeLines(lines)} lines`}</span>
            </div>
          </div>
          <div style={{ ...tw('flex flex-col px-8 py-8'), height: maxLines * LH + 64 }}>
            {lines.map((ln, k) => {
              const toks = tokenize(ln);
              const last = k === lines.length - 1;
              return (
                <div key={k} style={{ ...tw('flex items-center'), height: LH }}>
                  <span style={{ width: 64, fontSize: FS * 0.7, fontFamily: 'monospace', color: c['muted-foreground'], opacity: 0.6 }}>{k + 1}</span>
                  {toks.map((t, j) => (
                    <span key={j} style={{ fontSize: FS, fontFamily: 'monospace', whiteSpace: 'pre', fontFeatureSettings: '"calt" 0, "liga" 0', color: colors[t.k], fontWeight: t.k === 'k' || t.k === 'f' ? 700 : 400, fontStyle: t.k === 'c' ? 'italic' : 'normal', opacity: phase === 'before' ? 0.85 : 1 }}>
                      {t.t}
                    </span>
                  ))}
                  {last && <div style={{ ...tw('flex'), width: 4, height: FS * 1.15, marginLeft: 2, backgroundColor: hl, opacity: cursorOn ? 1 : 0 }} />}
                </div>
              );
            })}
          </div>
        </div>

        {/* Result */}
        <div style={{ ...tw('flex flex-col absolute'), left: X, top: 520 + maxLines * LH + 64 + 96 + 60, width: W, opacity: res, transform: `translateY(${(1 - res) * 40}px)` }}>
          <div style={tw('flex items-center gap-6')}>
            <span style={{ fontSize: 88, fontWeight: 700, letterSpacing: -3, color: c['muted-foreground'] }}>{codeLines(B.split('\n'))}</span>
            <svg width="56" height="56" viewBox="0 0 24 24">
              <path d="M4 12h15M13 6l6 6-6 6" stroke={c['muted-foreground']} strokeWidth="2.4" fill="none" strokeLinecap="round" strokeLinejoin="round" />
            </svg>
            <span style={{ fontSize: 88, fontWeight: 700, letterSpacing: -3, color: hlBg }}>{codeLines(A.split('\n'))}</span>
            <span style={tw('text-[36px] text-muted-foreground ml-2')}>lines</span>
          </div>
          <div style={{ ...tw('flex mt-4'), height: 150 }}>
            <span style={fit(explain, { width: W, height: 150, lines: 3, max: 44, min: 24, className: 'leading-snug text-foreground' })}>{explain}</span>
          </div>
        </div>
      </div>
    </div>
  );
}
