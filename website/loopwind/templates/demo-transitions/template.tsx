export const meta = {
  name: 'demo-transitions',
  description: 'Feature showcase: scene transitions: fade, slide, push, zoom and blur',
  type: 'video',
  size: { width: 1920, height: 1080 },
  video: { fps: 120, duration: 5.1 },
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

// Each scene's transition is how it comes in; with loop: true the last scene comes back into the first
const list = [
  { name: 'fade', color: '#4f46e5' },
  { name: 'slide-left', color: '#db2777' },
  { name: 'push-up', color: '#d97706' },
  { name: 'zoom', color: '#059669' },
  { name: 'blur', color: '#0284c7' },
];
export default function DemoTransitions({ scenes }) {
  return (
    <Frame full name="Scene transitions" label="How each scene comes in" code="transition: 'fade' | 'slide-left' | 'push-up' | 'zoom' | 'blur'">
      {scenes(list.map((s) => ({
        duration: 1500,
        transition: s.name,
        transitionDuration: 600,
        render: () => (
          <div style={{ display: 'flex', width: '100%', height: '100%', alignItems: 'center', justifyContent: 'center', backgroundColor: s.color }}>
            <span style={{ fontSize: 220, fontWeight: 700, color: '#ffffff', letterSpacing: -6 }}>{s.name}</span>
          </div>
        ),
      })), { loop: true })}
    </Frame>
  );
}
