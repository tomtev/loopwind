export const meta = {
  name: 'demo-fit',
  description: 'Feature showcase: fit() picks the largest font size at which a text fits its box',
  type: 'video',
  size: { width: 1920, height: 1080 },
  video: { fps: 120, duration: 6 },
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

// Four titles take turns in the same box; fit() picks the largest size each one fits at
const titles = ['Launch', 'Designing for Motion', 'How small animations make interfaces feel alive', 'Supercalifragilisticexpialidocious'];
const EACH = 1500;
// fit() fits the dashed box: its size minus the padding and border
const BOX = { width: 1100, height: 400 };

export default function DemoFit({ fit, tw, frame }) {
  const t = (frame / meta.video.fps) * 1000;
  const i = Math.min(titles.length - 1, Math.floor(t / EACH));
  const local = t - i * EACH;
  const title = titles[i];
  const s = fit(title, { lines: 2, max: 200, min: 24, className: 'font-bold tracking-tight text-balance', lineHeight: 1.05 });
  const fade = Math.min(1, local / 250) * Math.min(1, (EACH - local) / 250);
  return (
    <Frame name="fit()" label="The largest font size that fits the box" code="fit(title, { lines: 2, max: 200, className: 'font-bold text-balance' })">
      <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 28 }}>
        <div style={{ display: 'flex', width: BOX.width, height: BOX.height, padding: 40, alignItems: 'center', borderRadius: 24, border: '3px dashed #f59e0b', backgroundColor: '#111111' }}>
          <span style={{ ...s, color: '#ededed', opacity: fade }}>{title}</span>
        </div>
        <div style={{ display: 'flex', gap: 18, fontSize: 32, color: '#a1a1a1', opacity: fade }}>
          <span>fontSize:</span>
          <span style={{ color: '#f9a8d4', fontWeight: 700 }}>{`${s.fontSize}px`}</span>
          <span style={{ color: '#525252' }}>·</span>
          <span>{`${title.length} characters`}</span>
        </div>
      </div>
    </Frame>
  );
}
