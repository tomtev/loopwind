export const meta = {
  name: 'demo-enter',
  description: 'Feature showcase: enter-* animation classes',
  type: 'video',
  size: { width: 1920, height: 1080 },
  video: { fps: 120, duration: 4.2 },
  props: {},
};

// ── Showcase frame (same in every demo-* template) ──────────────────────
// Feature name top-left, the one line of code that makes it at the bottom, the feature in between.
// Nothing in the frame moves, so every video loops cleanly.
const tokenColor = (t: string) =>
  /^['"`]/.test(t) ? '#a5d6ff' : /^\d/.test(t) ? '#f9a8d4' : /^[\w$]+\($/.test(t) ? '#fcd34d' : /^[{}()[\],:]$/.test(t) ? '#737373' : '#ededed';
function Code({ code }: { code: string }) {
  const tokens = code.match(/'[^']*'|"[^"]*"|\d[\d.]*|[\w$]+\(|[\w$-]+|\s+|./g) ?? [];
  return (
    <div style={{ display: 'flex', alignSelf: 'center', padding: '22px 36px', borderRadius: 18, backgroundColor: '#111111', border: '1px solid #262626', fontSize: 34, letterSpacing: -0.3 }}>
      {tokens.map((t, i) => (/^\s+$/.test(t) ? <span key={i} style={{ width: t.length * 9 }} /> : <span key={i} style={{ color: tokenColor(t) }}>{t}</span>))}
    </div>
  );
}
function Frame({ name, label, code, full, children }: { name: string; label: string; code: string; full?: boolean; children: any }) {
  // full: children (e.g. scenes()) fill the whole canvas, with the title and code drawn on top
  return (
    <div style={{ display: 'flex', flexDirection: 'column', position: 'relative', width: '100%', height: '100%', padding: '72px 96px 80px', backgroundColor: '#0a0a0a', color: '#ededed' }}>
      {full ? <div style={{ display: 'flex', position: 'absolute', left: 0, top: 0, width: '100%', height: '100%' }}>{children}</div> : null}
      <div style={{ display: 'flex', alignItems: 'baseline', gap: 20 }}>
        <span style={{ fontSize: 44, fontWeight: 700, letterSpacing: -1 }}>{name}</span>
        <span style={{ fontSize: 30, color: 'rgba(255,255,255,0.5)' }}>{label}</span>
      </div>
      <div style={{ display: 'flex', flex: 1, position: 'relative', alignItems: 'center', justifyContent: 'center' }}>{full ? null : children}</div>
      <Code code={code} />
    </div>
  );
}
// ─────────────────────────────────────────────────────────────────────────────

function Tile({ tw, cls, label }) {
  return (
    <div style={{ ...tw(`flex items-center justify-center ${cls}`), width: 440, height: 200, borderRadius: 24, backgroundColor: '#161616', border: '1px solid #2a2a2a' }}>
      <span style={{ fontSize: 34, color: '#ededed' }}>{label}</span>
    </div>
  );
}

const names = ['fade-in-up', 'slide-left', 'scale-in', 'bounce-in', 'rotate-in', 'flip-in-x'];
export default function DemoEnter({ tw }) {
  return (
    <Frame name="enter-*" label="Animate in with a class: start and length in ms" code="tw('enter-bounce-in/600/700')">
      <div style={{ display: 'flex', flexWrap: 'wrap', width: 1400, gap: 40, justifyContent: 'center' }}>
        {names.map((n, i) => <Tile key={n} tw={tw} cls={`enter-${n}/${200 + i * 200}/700 enter-fade-in/${200 + i * 200}/400 exit-fade-out/3700/400`} label={`enter-${n}`} />)}
      </div>
    </Frame>
  );
}
