export const meta = {
  name: 'demo-qr',
  description: 'Feature showcase: qr() turns any text or link into a QR code',
  type: 'video',
  size: { width: 1920, height: 1080 },
  video: { fps: 120, duration: 4.2 },
  props: { url: 'string' },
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

export default function DemoQr({ tw, qr, url }) {
  return (
    <Frame name="qr()" label="A QR code from any link or text" code="<img src={qr('https://loopwind.dev')} />">
      <div style={tw('flex flex-col items-center ease-out enter-scale-in/200/700 enter-fade-in/200/500 exit-fade-out/3700/400')}>
        <div style={{ display: 'flex', padding: 28, borderRadius: 32, backgroundColor: '#ffffff' }}>
          <img src={qr(url)} width={440} height={440} />
        </div>
        <span style={{ fontSize: 34, color: '#a1a1a1', marginTop: 32 }}>{url.replace(/^https?:\/\//, '')}</span>
      </div>
    </Frame>
  );
}
