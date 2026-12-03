export const meta = {
  name: 'demo-loop',
  description: 'Feature showcase: loop-* animation classes that repeat seamlessly',
  type: 'video',
  size: { width: 1920, height: 1080 },
  video: { fps: 120, duration: 4 },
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

// Every loop length divides the 4s video, so it repeats without a jump
const items = [
  { cls: 'loop-spin/2000', shape: { width: 110, height: 110, borderRadius: 22, backgroundColor: '#6366f1' } },
  { cls: 'loop-bounce/1000', shape: { width: 110, height: 110, borderRadius: 55, backgroundColor: '#ec4899' } },
  { cls: 'loop-ping/1000', shape: { width: 110, height: 110, borderRadius: 55, backgroundColor: '#10b981' } },
  { cls: 'loop-fade/1000', shape: { width: 110, height: 110, borderRadius: 55, backgroundColor: '#f59e0b' } },
  { cls: 'loop-wiggle/1000', shape: { width: 110, height: 110, borderRadius: 22, backgroundColor: '#0ea5e9' } },
];
export default function DemoLoop({ tw }) {
  return (
    <Frame name="loop-*" label="Repeat forever, and loop cleanly" code="tw('loop-bounce/1000')">
      <div style={{ display: 'flex', gap: 110, alignItems: 'flex-end' }}>
        {items.map((it) => (
          <div key={it.cls} style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 56 }}>
            <div style={{ display: 'flex', width: 180, height: 180, alignItems: 'center', justifyContent: 'center' }}>
              <div style={{ ...tw(`flex ${it.cls}`), ...it.shape }} />
            </div>
            <span style={{ fontSize: 30, color: '#a1a1a1' }}>{it.cls}</span>
          </div>
        ))}
      </div>
    </Frame>
  );
}
