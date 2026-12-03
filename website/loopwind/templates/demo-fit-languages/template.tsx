export const meta = {
  name: 'demo-fit-languages',
  description: 'Feature showcase: the same banner in six languages, every headline sized by fit()',
  type: 'video',
  size: { width: 1920, height: 1080 },
  video: { fps: 60, duration: 6.6 },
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

// The fit-banner template in six languages: fit() sizes the headline and button text for each
const languages = [
  {
    "lang": "EN",
    "eyebrow": "Summer sale",
    "headline": "Everything you need for summer, now 30% off",
    "cta": "Shop now"
  },
  {
    "lang": "DE",
    "eyebrow": "Sommerschlussverkauf",
    "headline": "Alles, was Sie für den Sommer brauchen, jetzt 30 % günstiger",
    "cta": "Jetzt einkaufen"
  },
  {
    "lang": "FR",
    "eyebrow": "Soldes d'été",
    "headline": "Tout ce qu'il vous faut pour l'été, maintenant à −30 %",
    "cta": "Acheter maintenant"
  },
  {
    "lang": "ES",
    "eyebrow": "Rebajas de verano",
    "headline": "Todo lo que necesitas para el verano, ahora con un 30 % de descuento",
    "cta": "Comprar ahora"
  },
  {
    "lang": "NO",
    "eyebrow": "Sommersalg",
    "headline": "Alt du trenger til sommeren, nå 30 % rabatt",
    "cta": "Handle nå"
  },
  {
    "lang": "FI",
    "eyebrow": "Kesäale",
    "headline": "Kaikki mitä tarvitset kesään, nyt 30 % alennuksella",
    "cta": "Osta nyt"
  }
];
const EACH = 1100; // ms per language
const FADE = 220;

export default function DemoFitLanguages({ config, template, frame }) {
  const p = palette(config.colors);
  const t = (frame / meta.video.fps) * 1000;
  const i = Math.floor(t / EACH) % languages.length;
  const local = t - Math.floor(t / EACH) * EACH;
  const prev = (i + languages.length - 1) % languages.length;
  // Crossfade from the previous language at the start of each slot (the first slot fades from the last, so it loops)
  const mix = Math.min(1, local / FADE);
  return (
    <Frame p={p} name="fit()" label="One banner, every language" code="fit(headline, { lines: 3, max: 110, min: 40, className: 'font-bold text-balance' })">
      <div style={{ display: 'flex', position: 'relative', width: 1200, height: 630, borderRadius: 24, overflow: 'hidden' }}>
        <div style={{ display: 'flex', position: 'absolute', left: 0, top: 0, opacity: 1 - mix }}>{template('fit-banner', languages[prev])}</div>
        <div style={{ display: 'flex', position: 'absolute', left: 0, top: 0, opacity: mix }}>{template('fit-banner', languages[i])}</div>
      </div>
    </Frame>
  );
}
