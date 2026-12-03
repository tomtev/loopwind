export const meta = {
  name: 'app-icon',
  description: 'A 1024px app icon with Dock-style gloss (rim highlight, top sheen, soft shadow), in dark, light or brand-colour variants with a bold geometric glyph',
  type: 'image',
  size: { width: 1024, height: 1024 },
  props: {
    variant: 'string?',
    glyph: 'string?',
    letter: 'string?',
    color: 'string?',
    shape: 'string?',
  },
};

// Mix two hex colours: t=0 → a, t=1 → b
function mix(a, b, t) {
  const p = (h) => [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16));
  const [x, y] = [p(a), p(b)];
  return '#' + x.map((v, i) => Math.round(v + (y[i] - v) * t).toString(16).padStart(2, '0')).join('');
}

// Simple, bold geometric glyphs on a 100x100 grid.
// glyph: 'loopwind' | 'focus' | 'stack' | 'check' | 'wave' | 'letter'
function Glyph({ glyph, letter, fg, bg, size }) {
  if (glyph === 'letter') {
    return (
      <span style={{ fontSize: size * 0.9, fontWeight: 700, color: fg, lineHeight: 1, letterSpacing: -size * 0.04, marginTop: -size * 0.05 }}>
        {letter}
      </span>
    );
  }
  if (glyph === 'loopwind') {
    // The loopwind swirl, centred on its own bounds
    return (
      <svg width={size} height={size} viewBox="6 3 84 84" fill="none">
        <path
          d="M50 15 C20 15, 10 45, 30 65 C45 80, 70 75, 75 55 C80 35, 60 25, 50 35 C40 45, 45 60, 55 60 C65 60, 70 50, 65 42"
          stroke={fg}
          strokeWidth="8.5"
          strokeLinecap="round"
        />
      </svg>
    );
  }
  if (glyph === 'stack') {
    return (
      <svg width={size} height={size} viewBox="0 0 100 100" fill="none">
        <path d="M50 14 L88 34 L50 54 L12 34 Z" fill={fg} />
        <path d="M18 52 L50 69 L82 52" stroke={fg} strokeWidth="8" strokeLinecap="round" strokeLinejoin="round" opacity="0.7" />
        <path d="M18 68 L50 85 L82 68" stroke={fg} strokeWidth="8" strokeLinecap="round" strokeLinejoin="round" opacity="0.4" />
      </svg>
    );
  }
  if (glyph === 'check') {
    return (
      <svg width={size} height={size} viewBox="0 0 100 100" fill="none">
        <rect x="14" y="14" width="72" height="72" rx="22" fill={fg} />
        <path d="M33 51 L45 63 L68 39" stroke={bg} strokeWidth="9" strokeLinecap="round" strokeLinejoin="round" />
      </svg>
    );
  }
  if (glyph === 'wave') {
    return (
      <svg width={size} height={size} viewBox="0 0 100 100" fill="none">
        <path d="M12 50 C22 26, 32 26, 41 50 S59 74, 68 50 S82 30, 88 42" stroke={fg} strokeWidth="11" strokeLinecap="round" />
      </svg>
    );
  }
  // focus: a three-quarter ring with a solid dot — reads as a timer / focus mark
  return (
    <svg width={size} height={size} viewBox="0 0 100 100" fill="none">
      <path d="M50 17 A33 33 0 1 1 17 50" stroke={fg} strokeWidth="14" strokeLinecap="round" />
      <circle cx="50" cy="50" r="12" fill={fg} />
    </svg>
  );
}

// variant: 'dark' (charcoal tile, white glyph) | 'light' (off-white tile, dark glyph) | 'color' (solid brand colour, white glyph)
// shape: 'macos' (824px tile on the 1024 canvas with a soft drop shadow, like Dock icons) | 'ios' (full-bleed square, no shadow)
export default function AppIcon({
  tw,
  variant = 'dark',
  glyph = 'loopwind',
  letter = 'F',
  color = '#2563eb',
  shape = 'macos',
}) {
  const v = {
    dark: {
      top: '#2a2a2a', bottom: '#151515', fg: '#ffffff',
      rimTop: '#8a8a8a', rimBottom: '#050505', sheen: 0.1, edge: 0.12,
    },
    light: {
      top: '#ffffff', bottom: '#ebebe8', fg: '#171717',
      rimTop: '#ffffff', rimBottom: '#c9c9c5', sheen: 0.6, edge: 0.03,
    },
    color: {
      top: mix(color, '#ffffff', 0.1), bottom: mix(color, '#000000', 0.12), fg: '#ffffff',
      rimTop: mix(color, '#ffffff', 0.55), rimBottom: mix(color, '#000000', 0.4), sheen: 0.16, edge: 0.1,
    },
  }[variant] || null;
  const s = v || {
    top: '#2a2a2a', bottom: '#151515', fg: '#ffffff', rimTop: '#7a7a7a', rimBottom: '#050505', sheen: 0.1, edge: 0.12,
  };

  const mac = shape !== 'ios';
  const tile = mac ? 824 : 1024;
  const radius = mac ? 185 : 228;
  const rim = mac ? 3 : 4;
  const inner = tile - rim * 2;

  return (
    <div style={tw('flex w-full h-full items-center justify-center')}>
      {/* Tile. Its own background is the rim: bright at the top, fading through the body colour to a darker bottom edge. */}
      <div
        style={{
          display: 'flex',
          position: 'relative',
          width: tile,
          height: tile,
          marginTop: mac ? -12 : 0,
          borderRadius: radius,
          backgroundImage: `linear-gradient(180deg, ${s.rimTop} 0%, ${s.top} 22%, ${s.bottom} 78%, ${s.rimBottom} 100%)`,
          boxShadow: mac ? '0 12px 20px rgba(0,0,0,0.22), 0 2px 5px rgba(0,0,0,0.18)' : 'none',
        }}
      >
        {/* Body, inset by the rim width */}
        <div
          style={{
            display: 'flex',
            position: 'absolute',
            top: rim,
            left: rim,
            width: inner,
            height: inner,
            borderRadius: radius - rim,
            overflow: 'hidden',
            alignItems: 'center',
            justifyContent: 'center',
            backgroundImage: `linear-gradient(180deg, ${s.top} 0%, ${s.bottom} 100%)`,
          }}
        >
          {/* Glossy top sheen over the top ~45% */}
          <div
            style={{
              display: 'flex',
              position: 'absolute',
              top: 0,
              left: 0,
              width: inner,
              height: inner * 0.46,
              backgroundImage: `linear-gradient(180deg, rgba(255,255,255,${s.sheen}) 0%, rgba(255,255,255,${s.sheen * 0.35}) 55%, rgba(255,255,255,0) 100%)`,
            }}
          />
          {/* Faint darker inner edge along the bottom */}
          <div
            style={{
              display: 'flex',
              position: 'absolute',
              bottom: 0,
              left: 0,
              width: inner,
              height: inner * 0.14,
              backgroundImage: `linear-gradient(180deg, rgba(0,0,0,0) 0%, rgba(0,0,0,${s.edge}) 100%)`,
            }}
          />
          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
            <Glyph glyph={glyph} letter={letter} fg={variant === 'color' ? '#ffffff' : s.fg} bg={variant === 'light' ? '#ffffff' : s.bottom} size={tile * 0.58} />
          </div>
        </div>
      </div>
    </div>
  );
}
