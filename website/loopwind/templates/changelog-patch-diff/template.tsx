export const meta = {
  name: 'changelog-patch-diff',
  description: 'Patch notes as a diff: the changelog file opens in a review view, old known-issue lines are struck out and new lines slide open and type themselves in, while the +/− counter in the header keeps score. The change ends merged, then resets so it loops.',
  type: 'video',
  size: { width: 1200, height: 630 },
  video: { fps: 30, duration: 9 },
  props: {
    file: 'string?',
    merged: 'string?',
    lines: {
      type: 'list',
      label: 'Diff lines',
      optional: true,
      min: 2,
      max: 10,
      item: { op: { type: 'select', options: ['context', 'add', 'remove'] }, text: 'string' },
    },
  },
};

const clamp = (v) => Math.max(0, Math.min(1, v));
const easeOut = (t) => 1 - Math.pow(1 - clamp(t), 3);
const inOut = (t) => {
  t = clamp(t);
  return t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2;
};
function rgb(c) {
  const h = String(c || '').replace('#', '');
  const f = h.length === 3 ? h.split('').map((x) => x + x).join('') : h.slice(0, 6);
  return [0, 2, 4].map((i) => parseInt(f.slice(i, i + 2), 16) || 0);
}
function mix(a, b, t) {
  const [x, y] = [rgb(a), rgb(b)];
  return '#' + x.map((v, i) => Math.round(v + (y[i] - v) * t).toString(16).padStart(2, '0')).join('');
}
const brightness = (c) => {
  const [r, g, b] = rgb(c);
  return (0.299 * r + 0.587 * g + 0.114 * b) / 255;
};

const defaultLines = [
  { op: 'context', text: '## 2.8.1 · December 3' },
  { op: 'remove', text: 'Known issue: exports time out over 10k rows' },
  { op: 'add', text: 'Exports over 10k rows now stream in the background' },
  { op: 'add', text: 'CSV dates use your workspace time zone' },
  { op: 'context', text: 'Webhooks retry with exponential backoff' },
  { op: 'remove', text: 'Known issue: SSO sign-out loops on Safari' },
  { op: 'add', text: 'Fixed SSO sign-out on Safari 18' },
  { op: 'add', text: 'First load on mobile is 2× faster' },
];

export default function ChangelogPatchDiff({ tw, fit, frame, config, file = 'CHANGELOG.md', merged = 'Merged', lines = defaultLines }) {
  const c = config.colors;
  const hl = Math.abs(brightness(c.primary) - brightness(c.card)) > 0.2 ? c.primary : c.foreground;
  const ms = (frame / 30) * 1000;
  const list = lines.slice(0, 10);
  const LH = 50;
  const muted = c['muted-foreground'];
  const rule = mix(c.card, c.foreground, 0.09);
  const addBg = mix(c.card, c.primary, 0.14);
  const remBg = mix(c.card, c.foreground, 0.06);

  // Each change gets a slot in time
  const changes = list.map((l, i) => ({ l, i })).filter((x) => x.l.op !== 'context');
  const START = 900;
  const STEP = Math.min(850, 5600 / Math.max(1, changes.length));
  const when = {};
  changes.forEach((x, k) => (when[x.i] = START + k * STEP));
  const doneAt = START + changes.length * STEP + 200;
  const OUT = 8400;
  const reset = inOut((ms - OUT) / 500);

  let adds = 0;
  let rems = 0;
  changes.forEach((x) => {
    if (ms >= when[x.i] + 250 && ms < OUT + 250) x.l.op === 'add' ? adds++ : rems++;
  });

  // Line numbers: old and new
  let oldN = 41;
  let newN = 41;

  const mergedP = easeOut((ms - doneAt) / 500) * (1 - reset);

  return (
    <div style={tw('flex w-full h-full bg-background p-[44px]')}>
      <div style={{ ...tw('flex flex-col flex-1 rounded-2xl bg-card border border-border overflow-hidden'), boxShadow: '0 30px 60px rgba(0,0,0,0.25)' }}>
        <div style={{ ...tw('flex items-center justify-between px-7'), height: 70, borderBottom: `1px solid ${rule}` }}>
          <div style={tw('flex items-center gap-4')}>
            <svg width="24" height="24" viewBox="0 0 24 24"><path d="M6 3 H14 L19 8 V21 H6 Z M14 3 V8 H19" stroke={muted} strokeWidth="1.8" fill="none" strokeLinejoin="round" /></svg>
            <span style={fit(file, { width: 420, max: 24, min: 14, className: 'font-bold text-card-foreground' })}>{file}</span>
            <span style={{ fontSize: 22, fontWeight: 700, color: hl, marginLeft: 8 }}>{`+${adds}`}</span>
            <span style={{ fontSize: 22, fontWeight: 700, color: muted }}>{`−${rems}`}</span>
          </div>
          <div style={{ display: 'flex', alignItems: 'center', gap: 10, padding: '8px 16px', borderRadius: 8, backgroundColor: hl, opacity: mergedP, transform: `scale(${0.85 + 0.15 * mergedP})` }}>
            <svg width="20" height="20" viewBox="0 0 24 24"><path d="M5 12.5 L10 17 L19 7.5" stroke={c['primary-foreground']} strokeWidth="3" fill="none" strokeLinecap="round" strokeLinejoin="round" /></svg>
            <span style={fit(merged, { width: 200, max: 20, min: 13, className: 'font-bold text-primary-foreground' })}>{merged}</span>
          </div>
        </div>
        <div style={tw('flex flex-col flex-1 py-4 overflow-hidden')}>
          {list.map((l, i) => {
            const at = when[i];
            let h = LH;
            let bg = 'transparent';
            let strike = 0;
            let typed = l.text.length;
            let sign = ' ';
            let signColor = muted;
            let textColor = c['card-foreground'];
            let o = 1;
            let on = 0;
            if (l.op === 'remove') {
              on = easeOut((ms - at) / 400) * (1 - reset);
              strike = inOut((ms - at - 100) / 450) * (1 - reset);
              bg = mix(c.card, remBg, on);
              sign = '−';
              signColor = mix(c.card, muted, on);
              textColor = mix(c['card-foreground'], muted, on);
            } else if (l.op === 'add') {
              const open = inOut((ms - at) / 350) * (1 - reset);
              on = open;
              h = LH * open;
              o = open;
              bg = addBg;
              sign = '+';
              signColor = hl;
              typed = Math.floor(clamp((ms - at - 250) / 500) * l.text.length);
            }
            const oNum = l.op === 'add' ? '' : String(oldN++);
            const nNum = (l.op === 'remove' && on >= 0.5) || (l.op === 'add' && on < 0.5) ? '' : String(newN++);
            const heading = l.text.startsWith('#');
            return (
              <div key={i} style={{ display: 'flex', alignItems: 'center', height: h, overflow: 'hidden', backgroundColor: bg, opacity: o }}>
                <span style={{ display: 'flex', width: 56, justifyContent: 'flex-end', fontSize: 20, color: mix(c.card, muted, 0.7) }}>{oNum}</span>
                <span style={{ display: 'flex', width: 56, justifyContent: 'flex-end', fontSize: 20, color: mix(c.card, muted, 0.7) }}>{nNum}</span>
                <span style={{ display: 'flex', width: 50, justifyContent: 'center', fontSize: 24, fontWeight: 700, color: signColor }}>{sign}</span>
                <div style={{ display: 'flex', position: 'relative', alignItems: 'center' }}>
                  <span style={{ ...fit(l.text, { width: 860, max: heading ? 29 : 26, min: 14, className: heading ? 'font-bold' : '' }), color: heading ? c['card-foreground'] : textColor }}>{l.text.slice(0, typed)}</span>
                  {l.op === 'remove' && (
                    <div style={{ display: 'flex', position: 'absolute', left: 0, top: '52%', height: 2, width: `${strike * 100}%`, backgroundColor: muted }} />
                  )}
                </div>
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
}
