export const meta = {
  name: 'demo-easing',
  description: 'Feature showcase: the default motion curves (from stageshow) against linear',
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

// loopwind's defaults: enter-* arrive, morphs and pointer() travel, scene cuts settle
const rows = [
  { cls: 'ease-linear', name: 'linear', note: 'for comparison', color: '#525252' },
  { cls: 'ease-arrive', name: 'arrive', note: 'enter-*, ease-out', color: '#6366f1' },
  { cls: 'ease-travel', name: 'travel', note: 'morphs, pointer(), ease-in-out', color: '#ec4899' },
  { cls: 'ease-settle', name: 'settle', note: 'after a scene cut', color: '#10b981' },
];
export default function DemoEasing({ tw }) {
  return (
    <Frame name="Easing" label="Default curves with a long, soft settle" code="tw('enter-fade-in-up/0/800')   // ease-arrive by default">
      <div style={{ display: 'flex', flexDirection: 'column', gap: 70 }}>
        {rows.map((r) => (
          <div key={r.name} style={{ display: 'flex', alignItems: 'center' }}>
            <div style={{ display: 'flex', flexDirection: 'column', width: 420 }}>
              <span style={{ fontSize: 40, fontWeight: 700, color: '#ededed' }}>{r.name}</span>
              <span style={{ fontSize: 26, color: '#737373' }}>{r.note}</span>
            </div>
            <div style={{ display: 'flex', position: 'relative', width: 1100, height: 64, alignItems: 'center' }}>
              <div style={{ display: 'flex', position: 'absolute', left: 0, right: 0, height: 4, borderRadius: 2, backgroundColor: '#1f1f1f' }} />
              <div style={{ display: 'flex', position: 'absolute', right: 0, width: 64, height: 64, borderRadius: 32, backgroundColor: r.color, ...tw(`${r.cls} enter--translate-x-259/400/1400 exit-fade-out/3700/400`) }} />
            </div>
          </div>
        ))}
      </div>
    </Frame>
  );
}
