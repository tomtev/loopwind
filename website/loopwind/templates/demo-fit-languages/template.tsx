export const meta = {
  name: 'demo-fit-languages',
  description: 'Feature showcase: the same banner in six languages, every headline sized by fit()',
  type: 'video',
  size: { width: 1920, height: 1080 },
  video: { fps: 120, duration: 6.6 },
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

export default function DemoFitLanguages({ template, frame }) {
  const t = (frame / meta.video.fps) * 1000;
  const i = Math.floor(t / EACH) % languages.length;
  const local = t - Math.floor(t / EACH) * EACH;
  const prev = (i + languages.length - 1) % languages.length;
  // Crossfade from the previous language at the start of each slot (the first slot fades from the last, so it loops)
  const mix = Math.min(1, local / FADE);
  return (
    <Frame name="fit()" label="One banner, every language" code="fit(headline, { lines: 3, max: 110, min: 40, className: 'font-bold text-balance' })">
      <div style={{ display: 'flex', position: 'relative', width: 1200, height: 630, borderRadius: 24, overflow: 'hidden' }}>
        <div style={{ display: 'flex', position: 'absolute', left: 0, top: 0, opacity: 1 - mix }}>{template('fit-banner', languages[prev])}</div>
        <div style={{ display: 'flex', position: 'absolute', left: 0, top: 0, opacity: mix }}>{template('fit-banner', languages[i])}</div>
      </div>
    </Frame>
  );
}
