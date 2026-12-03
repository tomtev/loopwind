export const meta = {
  name: 'app-icon',
  description: 'A 1024px app icon with Dock-style gloss (rim highlight, top sheen, soft shadow), in dark, light or brand-colour variants with a bold geometric glyph. Colours come from loopwind.json: the darker of background/foreground (dark), the lighter (light) or primary (color)',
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

// Parse a hex colour (#rgb or #rrggbb) to [r, g, b], or null for anything else
function rgb(color) {
  const h = String(color || '').replace('#', '');
  if (!/^[0-9a-f]{3}([0-9a-f]{3})?$/i.test(h)) return null;
  const f = h.length === 3 ? h.split('').map((x) => x + x).join('') : h;
  return [0, 2, 4].map((i) => parseInt(f.slice(i, i + 2), 16));
}

// Mix two hex colours: t=0 → a, t=1 → b (non-hex colours are returned as they are)
function mix(a, b, t) {
  const [x, y] = [rgb(a), rgb(b)];
  if (!x || !y) return a;
  return '#' + x.map((v, i) => Math.round(v + (y[i] - v) * t).toString(16).padStart(2, '0')).join('');
}

// Perceived brightness 0-1 of a hex colour (non-hex colours count as light)
function brightness(color) {
  const c = rgb(color);
  return c ? (0.299 * c[0] + 0.587 * c[1] + 0.114 * c[2]) / 255 : 1;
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

// variant: 'dark' (the darker of background/foreground as the tile, the lighter as glyph) | 'light' (the reverse)
//        | 'color' (primary tile, primary-foreground glyph). All from loopwind.json; `color` overrides primary.
// shape: 'macos' (824px tile on the 1024 canvas with a soft drop shadow, like Dock icons) | 'ios' (full-bleed square, no shadow)
export default function AppIcon({
  tw,
  config,
  variant = 'dark',
  glyph = 'loopwind',
  letter = 'F',
  color,
  shape = 'macos',
}) {
  const c = config.colors;
  const brand = color || c.primary;
  const darkBg = brightness(c.background) < brightness(c.foreground);
  const dark = darkBg ? c.background : c.foreground;
  const light = darkBg ? c.foreground : c.background;
  const v = {
    dark: {
      top: mix(dark, '#ffffff', 0.1), bottom: dark, fg: light,
      rimTop: mix(dark, '#ffffff', 0.5), rimBottom: mix(dark, '#000000', 0.6), sheen: 0.1, edge: 0.12,
    },
    light: {
      top: mix(light, '#ffffff', 0.6), bottom: mix(light, '#000000', 0.06), fg: dark,
      rimTop: mix(light, '#ffffff', 0.8), rimBottom: mix(light, '#000000', 0.2), sheen: 0.6, edge: 0.03,
    },
    color: {
      top: mix(brand, '#ffffff', 0.1), bottom: mix(brand, '#000000', 0.12), fg: color ? '#ffffff' : c['primary-foreground'],
      rimTop: mix(brand, '#ffffff', 0.55), rimBottom: mix(brand, '#000000', 0.4), sheen: 0.16, edge: 0.1,
    },
  }[variant] || null;
  const s = v || {
    top: mix(dark, '#ffffff', 0.1), bottom: dark, fg: light, rimTop: mix(dark, '#ffffff', 0.45), rimBottom: mix(dark, '#000000', 0.6), sheen: 0.1, edge: 0.12,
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
            <Glyph glyph={glyph} letter={letter} fg={s.fg} bg={s.bottom} size={tile * 0.58} />
          </div>
        </div>
      </div>
    </div>
  );
}
