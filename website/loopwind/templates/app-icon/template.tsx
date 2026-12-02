export const meta = {
  name: 'app-icon',
  type: 'image',
  size: { width: 1024, height: 1024 },
  props: {
    glyph: 'string?',
    letter: 'string?',
    from: 'string?',
    to: 'string?',
    glyphColor: 'string?',
  },
};

// glyph: 'spark' | 'wave' | 'check' | 'letter'
function Glyph({ glyph, letter, color }) {
  if (glyph === 'letter') {
    return (
      <span style={{ fontSize: 560, fontWeight: 800, color, lineHeight: 1, letterSpacing: -20, marginTop: -40 }}>
        {letter}
      </span>
    );
  }
  if (glyph === 'wave') {
    return (
      <svg width="560" height="560" viewBox="0 0 100 100" fill="none">
        <path d="M14 42c10-12 18-12 28 0s18 12 28 0 12-10 16-6" stroke={color} strokeWidth="9" strokeLinecap="round" />
        <path d="M14 66c10-12 18-12 28 0s18 12 28 0 12-10 16-6" stroke={color} strokeWidth="9" strokeLinecap="round" opacity="0.55" />
      </svg>
    );
  }
  if (glyph === 'check') {
    return (
      <svg width="560" height="560" viewBox="0 0 100 100" fill="none">
        <circle cx="50" cy="50" r="34" stroke={color} strokeWidth="8" opacity="0.4" />
        <path d="M34 51l11 11 22-24" stroke={color} strokeWidth="9" strokeLinecap="round" strokeLinejoin="round" />
      </svg>
    );
  }
  // spark (default)
  return (
    <svg width="580" height="580" viewBox="0 0 100 100" fill="none">
      <path d="M50 8c3 22 12 31 34 34-22 3-31 12-34 34-3-22-12-31-34-34 22-3 31-12 34-34z" fill={color} transform="translate(0 8)" />
      <path d="M80 10c1.2 7 4 9.8 11 11-7 1.2-9.8 4-11 11-1.2-7-4-9.8-11-11 7-1.2 9.8-4 11-11z" fill={color} opacity="0.7" />
    </svg>
  );
}

export default function AppIcon({
  tw,
  glyph = 'spark',
  letter = 'N',
  from = '#8b5cf6',
  to = '#ec4899',
  glyphColor = '#ffffff',
}) {
  return (
    <div style={tw('flex w-full h-full items-center justify-center')}>
      <div
        style={{
          display: 'flex',
          position: 'relative',
          width: 1024,
          height: 1024,
          borderRadius: 228,
          overflow: 'hidden',
          alignItems: 'center',
          justifyContent: 'center',
          backgroundImage: `linear-gradient(145deg, ${from} 0%, ${to} 100%)`,
        }}
      >
        {/* Top sheen */}
        <div
          style={{
            display: 'flex',
            position: 'absolute',
            top: -380,
            left: -200,
            width: 1100,
            height: 900,
            backgroundImage: 'radial-gradient(circle, rgba(255,255,255,0.35) 0%, rgba(255,255,255,0) 60%)',
          }}
        />
        {/* Bottom shade */}
        <div
          style={{
            display: 'flex',
            position: 'absolute',
            bottom: -420,
            right: -300,
            width: 1200,
            height: 900,
            backgroundImage: 'radial-gradient(circle, rgba(0,0,0,0.22) 0%, rgba(0,0,0,0) 60%)',
          }}
        />
        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
          <Glyph glyph={glyph} letter={letter} color={glyphColor} />
        </div>
      </div>
    </div>
  );
}
