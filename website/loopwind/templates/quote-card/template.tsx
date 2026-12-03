export const meta = {
  name: 'quote-card',
  description: 'Dark square quote with a series name and number, a large quote and attribution. Colours come from loopwind.json (the darker of background and foreground is the canvas)',
  type: 'image',
  size: { width: 1080, height: 1080 },
  props: {
    quote: 'string?',
    author: 'string?',
    role: 'string?',
    handle: 'string?',
    series: 'string?',
    number: 'string?',
    accent: 'string?',
  },
};

// Mix two hex colours: t=0 → a, t=1 → b (non-hex colours are returned as a)
function mix(a, b, t) {
  const p = (h) => {
    const x = String(h).replace('#', '');
    const f = x.length === 3 ? x.split('').map((v) => v + v).join('') : x;
    return /^[0-9a-f]{6}$/i.test(f) ? [0, 2, 4].map((i) => parseInt(f.slice(i, i + 2), 16)) : null;
  };
  const [x, y] = [p(a), p(b)];
  if (!x || !y) return a;
  return '#' + x.map((v, i) => Math.round(v + (y[i] - v) * t).toString(16).padStart(2, '0')).join('');
}

// Perceived brightness 0-1 of a hex colour (non-hex colours count as light)
function brightness(color) {
  const h = String(color || '').replace('#', '');
  if (!/^[0-9a-f]{3}([0-9a-f]{3})?$/i.test(h)) return 1;
  const f = h.length === 3 ? h.split('').map((x) => x + x).join('') : h;
  const [r, g, b] = [0, 2, 4].map((i) => parseInt(f.slice(i, i + 2), 16) / 255);
  return 0.299 * r + 0.587 * g + 0.114 * b;
}


// Dark square quote: series masthead, large left-aligned quote with a hanging mark, attribution row.
export default function QuoteCard({
  tw,
  quote = 'Simplicity is not the absence of detail. It is the presence of only what matters.',
  author = 'Noor Haddad',
  role = 'Type designer, Studio Haddad',
  handle = '@noorhaddad',
  series = 'Notes on craft',
  number = 'No. 031',
  accent,
  config,
}) {
  const c = config.colors;
  // Designed dark: the darker of the brand's background and foreground is the canvas
  const dark = brightness(c.background) <= brightness(c.foreground);
  const BG = dark ? c.background : c.foreground;
  const INK = dark ? c.foreground : c.background;
  const LINE = dark ? c.border : mix(BG, INK, 0.16);
  const DIM = dark ? c['muted-foreground'] : mix(INK, BG, 0.42);
  // Quote mark: the accent prop, else primary when it stands out on the canvas, else the text colour
  accent = accent || (Math.abs(brightness(c.primary) - brightness(BG)) > 0.25 ? c.primary : INK);
  return (
    <div style={{ ...tw('flex w-full h-full'), backgroundColor: BG, position: 'relative' }}>
      {/* Masthead */}
      <div style={{ display: 'flex', position: 'absolute', left: 88, right: 88, top: 80, alignItems: 'center', justifyContent: 'space-between' }}>
        <span style={{ fontSize: 26, fontWeight: 700, color: INK, letterSpacing: -0.5 }}>{series}</span>
        <span style={{ fontSize: 24, color: DIM }}>{number}</span>
      </div>
      <div style={{ display: 'flex', position: 'absolute', left: 88, right: 88, top: 140, height: 1, backgroundColor: LINE }} />

      {/* Quote, centred in the band between the two rules */}
      <div style={{ display: 'flex', flexDirection: 'column', position: 'absolute', left: 84, top: 141, width: 900, height: 739, justifyContent: 'center' }}>
        <svg width="60" height="48" viewBox="0 0 96 76" style={{ marginLeft: 4 }}>
          <path
            d="M0 76V44C0 18 14 3 38 0l4 10C28 14 21 23 20 36h20v40H0zm54 0V44C54 18 68 3 92 0l4 10C82 14 75 23 74 36h20v40H54z"
            fill={accent}
          />
        </svg>
        <span style={{ fontSize: 86, fontWeight: 700, color: INK, lineHeight: 1.04, letterSpacing: -3.4, marginTop: 40 }}>{quote}</span>
      </div>

      {/* Attribution */}
      <div style={{ display: 'flex', position: 'absolute', left: 88, right: 88, top: 880, height: 1, backgroundColor: LINE }} />
      <div style={{ display: 'flex', position: 'absolute', left: 88, right: 88, top: 914, alignItems: 'flex-start', justifyContent: 'space-between' }}>
        <div style={{ display: 'flex', flexDirection: 'column' }}>
          <span style={{ fontSize: 28, fontWeight: 700, color: INK }}>{author}</span>
          <span style={{ fontSize: 24, color: DIM, marginTop: 6 }}>{role}</span>
        </div>
        <span style={{ fontSize: 24, color: DIM, marginTop: 4 }}>{handle}</span>
      </div>
    </div>
  );
}
