export const meta = {
  name: 'demo-fit',
  description: 'Feature showcase: fit() picks the largest font size at which a text fits its box',
  type: 'video',
  size: { width: 1920, height: 1080 },
  video: { fps: 60, duration: 6 },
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

// Four titles take turns in the same box; fit() picks the largest size each one fits at
const titles = ['Launch', 'Designing for Motion', 'How small animations make interfaces feel alive', 'Supercalifragilisticexpialidocious'];
const EACH = 1500;
// fit() fits the dashed box: its size minus the padding and border
const BOX = { width: 1100, height: 400 };

export default function DemoFit({ config, fit, tw, frame }) {
  const p = palette(config.colors);
  const t = (frame / meta.video.fps) * 1000;
  const i = Math.min(titles.length - 1, Math.floor(t / EACH));
  const local = t - i * EACH;
  const title = titles[i];
  const s = fit(title, { lines: 2, max: 200, min: 24, className: 'font-bold tracking-tight text-balance', lineHeight: 1.05 });
  const fade = Math.min(1, local / 250) * Math.min(1, (EACH - local) / 250);
  return (
    <Frame p={p} name="fit()" label="The largest font size that fits the box" code="fit(title, { lines: 2, max: 200, className: 'font-bold text-balance' })">
      <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 28 }}>
        <div style={{ display: 'flex', width: BOX.width, height: BOX.height, padding: 40, alignItems: 'center', borderRadius: 24, border: `3px dashed ${p.accent}`, backgroundColor: p.card }}>
          <span style={{ ...s, color: p.ink, opacity: fade }}>{title}</span>
        </div>
        <div style={{ display: 'flex', gap: 18, fontSize: 32, color: p.dim, opacity: fade }}>
          <span>fontSize:</span>
          <span style={{ color: p.accent, fontWeight: 700 }}>{`${s.fontSize}px`}</span>
          <span style={{ color: p.faint }}>·</span>
          <span>{`${title.length} characters`}</span>
        </div>
      </div>
    </Frame>
  );
}
