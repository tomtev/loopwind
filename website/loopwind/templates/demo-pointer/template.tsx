export const meta = {
  name: 'demo-pointer',
  description: 'Feature showcase: pointer() glides a cursor between points and clicks, on the travel curve',
  type: 'video',
  size: { width: 1920, height: 1080 },
  video: { fps: 60, duration: 4.6 },
  props: {},
};

// ── Showcase frame (same in every demo-* template) ──────────────────────
// Feature name top-left, the one line of code that makes it at the bottom, the feature in between.
// Nothing in the frame moves, so every video loops cleanly.
// Colours come from loopwind.json. The frame is dark: the darker of background/foreground is the canvas.
function brightness(color: string) {
  const h = String(color || '').replace('#', '');
  if (!/^[0-9a-f]{3}([0-9a-f]{3})?$/i.test(h)) return 1;
  const f = h.length === 3 ? h.split('').map((x) => x + x).join('') : h;
  const [r, g, b] = [0, 2, 4].map((i) => parseInt(f.slice(i, i + 2), 16) / 255);
  return 0.299 * r + 0.587 * g + 0.114 * b;
}
// Mix two hex colours: t = 0 is a, t = 1 is b
function mix(a: string, b: string, t: number) {
  const rgb = (c: string) => { const h = c.replace('#', ''); const f = h.length === 3 ? h.split('').map((x) => x + x).join('') : h.slice(0, 6); return [0, 2, 4].map((i) => parseInt(f.slice(i, i + 2), 16)); };
  const [x, y] = [rgb(a), rgb(b)];
  return '#' + x.map((v, i) => Math.round(v + (y[i] - v) * t).toString(16).padStart(2, '0')).join('');
}
function palette(c: Record<string, string>) {
  const dark = brightness(c.background) <= brightness(c.foreground);
  const canvas = dark ? c.background : c.foreground;
  const ink = dark ? c.foreground : c.background;
  // A brand colour if it stands out on the canvas, else a tint of the ink
  const pick = (col: string, t: number) => (Math.abs(brightness(col) - brightness(canvas)) > 0.25 ? col : mix(col, ink, t));
  const primary = pick(c.primary, 0.6);
  const accent = pick(c.accent, 0.6);
  return {
    canvas, ink, primary, accent,
    card: dark ? c.card : mix(canvas, ink, 0.05),
    raised: dark ? mix(c.card, ink, 0.03) : mix(canvas, ink, 0.08),
    border: dark ? c.border : mix(canvas, ink, 0.15),
    line: mix(canvas, ink, 0.12),
    faint: mix(canvas, ink, 0.4),
    dim: dark ? c['muted-foreground'] : mix(canvas, ink, 0.6),
    // Text on a filled colour: whichever of canvas/ink stands out more
    on: (bg: string) => (Math.abs(brightness(bg) - brightness(ink)) > Math.abs(brightness(bg) - brightness(canvas)) ? ink : canvas),
  };
}
type Palette = ReturnType<typeof palette>;
const tokenColor = (p: Palette, t: string) =>
  /^['"`]/.test(t) ? mix(p.primary, p.ink, 0.45) : /^\d/.test(t) ? p.accent : /^[\w$]+\($/.test(t) ? p.primary : /^[{}()[\],:]$/.test(t) ? p.faint : p.ink;
function Code({ p, code }: { p: Palette; code: string }) {
  const tokens = code.match(/'[^']*'|"[^"]*"|\d[\d.]*|[\w$]+\(|[\w$-]+|\s+|./g) ?? [];
  return (
    <div style={{ display: 'flex', alignSelf: 'center', padding: '22px 36px', borderRadius: 18, backgroundColor: p.card, border: `1px solid ${p.border}`, fontSize: 34, letterSpacing: -0.3 }}>
      {tokens.map((t, i) => (/^\s+$/.test(t) ? <span key={i} style={{ width: t.length * 9 }} /> : <span key={i} style={{ color: tokenColor(p, t) }}>{t}</span>))}
    </div>
  );
}
function Frame({ p, name, label, code, full, children }: { p: Palette; name: string; label: string; code: string; full?: boolean; children: any }) {
  // full: children (e.g. scenes()) fill the whole canvas, with the title and code drawn on top
  return (
    <div style={{ display: 'flex', flexDirection: 'column', position: 'relative', width: '100%', height: '100%', padding: '72px 96px 80px', backgroundColor: p.canvas, color: p.ink }}>
      {full ? <div style={{ display: 'flex', position: 'absolute', left: 0, top: 0, width: '100%', height: '100%' }}>{children}</div> : null}
      <div style={{ display: 'flex', alignItems: 'baseline', gap: 20 }}>
        <span style={{ fontSize: 44, fontWeight: 700, letterSpacing: -1 }}>{name}</span>
        <span style={{ fontSize: 30, color: full ? p.ink : p.dim, opacity: full ? 0.65 : 1 }}>{label}</span>
      </div>
      <div style={{ display: 'flex', flex: 1, position: 'relative', alignItems: 'center', justifyContent: 'center' }}>{full ? null : children}</div>
      <Code p={p} code={code} />
    </div>
  );
}
// ─────────────────────────────────────────────────────────────────────────────

// Clicks at 1000ms (button) and 2200ms (toggle); the pointer uses the 'travel' curve by default
export default function DemoPointer({ config, pointer, frame }) {
  const p = palette(config.colors);
  const t = (frame / meta.video.fps) * 1000;
  const ramp = (from: number, ms = 220) => Math.min(1, Math.max(0, (t - from) / ms));
  const pressed = t >= 1000 && t < 1160;
  const on = ramp(2200) * (1 - ramp(4250));
  return (
    <Frame p={p} name="pointer()" label="An animated cursor that moves and clicks" code="pointer([{ x: 410, y: 300 }, { x: 770, y: 300, at: 2200, click: true }], { type: 'hand' })">
      <div style={{ display: 'flex', position: 'relative', width: 1100, height: 600, borderRadius: 28, backgroundColor: p.card, border: `1px solid ${p.border}` }}>
        <div style={{ display: 'flex', position: 'absolute', left: 250, top: 252, width: 320, height: 96, borderRadius: 20, alignItems: 'center', justifyContent: 'center', backgroundColor: p.ink, color: p.canvas, fontSize: 38, fontWeight: 700, transform: `scale(${pressed ? 0.95 : 1})` }}>Render</div>
        <div style={{ display: 'flex', position: 'absolute', left: 700, top: 265, width: 140, height: 70, borderRadius: 35, backgroundColor: on > 0.5 ? p.primary : mix(p.canvas, p.ink, 0.2), opacity: 1 }}>
          <div style={{ display: 'flex', position: 'absolute', top: 7, left: 7 + on * 70, width: 56, height: 56, borderRadius: 28, backgroundColor: on > 0.5 ? p.on(p.primary) : p.ink }} />
        </div>
        <span style={{ position: 'absolute', left: 700, top: 360, width: 140, textAlign: 'center', fontSize: 28, color: p.dim }}>Loop</span>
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
