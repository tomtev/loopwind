export const meta = {
  name: 'demo-morph',
  description: 'Feature showcase: morph-[name] flies an element from one scene to the next',
  type: 'video',
  size: { width: 1920, height: 1080 },
  video: { fps: 60, duration: 4.5 },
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

// The avatar and the name carry the same morph-[…] class in both scenes, so they fly between them
const team = [
  { name: 'Ava Martin', role: 'Design' },
  { name: 'Leo Park', role: 'Engineering' },
  { name: 'Mia Chen', role: 'Marketing' },
];
export default function DemoMorph({ config, scenes }) {
  const p = palette(config.colors);
  const people = team.map((m, i) => ({ ...m, color: [p.accent, p.primary, mix(p.primary, p.ink, 0.45)][i] }));
  return (
    <Frame p={p} full name="Morph" label="Elements fly between scenes" code="<div style={tw('morph-[avatar] …')} />  // same name in both scenes">
      {scenes([
        {
          duration: 2200,
          render: ({ tw }) => (
            <div style={tw('flex w-full h-full items-center justify-center')}>
              <div style={{ ...tw('flex flex-col gap-4'), width: 1100 }}>
                {people.map((p, i) => (
                  <div key={p.name} style={{ ...tw('flex items-center gap-8 px-10 py-7 rounded-3xl'), backgroundColor: i === 0 ? p.raised : 'transparent' }}>
                    <div style={{ ...tw(`flex w-20 h-20 rounded-full ${i === 0 ? 'morph-[avatar]' : ''}`), backgroundColor: p.color }} />
                    <span style={{ ...tw(`text-5xl font-bold ${i === 0 ? 'morph-[name]' : ''}`), color: p.ink }}>{p.name}</span>
                    <span style={{ ...tw('text-4xl ml-auto'), color: p.dim }}>{p.role}</span>
                  </div>
                ))}
              </div>
            </div>
          ),
        },
        {
          duration: 2800,
          morphDuration: 800,
          render: ({ tw }) => (
            <div style={tw('flex flex-col w-full h-full items-center justify-center')}>
              <div style={{ ...tw('flex w-60 h-60 rounded-full morph-[avatar]'), backgroundColor: people[0].color }} />
              <span style={{ ...tw('text-8xl font-bold mt-10 morph-[name]'), color: p.ink }}>{people[0].name}</span>
              <span style={{ ...tw('text-4xl mt-4 enter-fade-in-up/500/700'), color: p.dim }}>Design lead · Oslo</span>
            </div>
          ),
        },
      ], { transition: 'fade', transitionDuration: 500, loop: true })}
    </Frame>
  );
}
