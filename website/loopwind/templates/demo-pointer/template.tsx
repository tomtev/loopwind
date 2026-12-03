export const meta = {
  name: 'demo-pointer',
  description: 'Feature showcase: pointer() glides a cursor between points and clicks, on the travel curve',
  type: 'video',
  size: { width: 1920, height: 1080 },
  video: { fps: 120, duration: 4.6 },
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

// Clicks at 1000ms (button) and 2200ms (toggle); the pointer uses the 'travel' curve by default
export default function DemoPointer({ pointer, frame }) {
  const t = (frame / meta.video.fps) * 1000;
  const ramp = (from: number, ms = 220) => Math.min(1, Math.max(0, (t - from) / ms));
  const pressed = t >= 1000 && t < 1160;
  const on = ramp(2200) * (1 - ramp(4250));
  return (
    <Frame name="pointer()" label="An animated cursor that moves and clicks" code="pointer([{ x: 410, y: 300 }, { x: 770, y: 300, at: 2200, click: true }], { type: 'hand' })">
      <div style={{ display: 'flex', position: 'relative', width: 1100, height: 600, borderRadius: 28, backgroundColor: '#111111', border: '1px solid #262626' }}>
        <div style={{ display: 'flex', position: 'absolute', left: 250, top: 252, width: 320, height: 96, borderRadius: 20, alignItems: 'center', justifyContent: 'center', backgroundColor: '#fafafa', color: '#0a0a0a', fontSize: 38, fontWeight: 700, transform: `scale(${pressed ? 0.95 : 1})` }}>Render</div>
        <div style={{ display: 'flex', position: 'absolute', left: 700, top: 265, width: 140, height: 70, borderRadius: 35, backgroundColor: on > 0.5 ? '#22c55e' : '#333333', opacity: 1 }}>
          <div style={{ display: 'flex', position: 'absolute', top: 7, left: 7 + on * 70, width: 56, height: 56, borderRadius: 28, backgroundColor: '#fafafa' }} />
        </div>
        <span style={{ position: 'absolute', left: 700, top: 360, width: 140, textAlign: 'center', fontSize: 28, color: '#737373' }}>Loop</span>
        {pointer([
          { x: 980, y: 500 },
          { x: 410, y: 300, at: 1000, click: true },
          { x: 770, y: 300, at: 2200, click: true },
          { x: 980, y: 500, at: 3700 },
        ], { type: 'hand', size: 56 })}
      </div>
    </Frame>
  );
}
