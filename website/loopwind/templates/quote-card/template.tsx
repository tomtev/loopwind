export const meta = {
  name: 'quote-card',
  description: 'Dark square quote with a series name and number, a large quote and attribution',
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

const LINE = '#262626';

// Dark square quote: series masthead, large left-aligned quote with a hanging mark, attribution row.
export default function QuoteCard({
  tw,
  quote = 'Simplicity is not the absence of detail. It is the presence of only what matters.',
  author = 'Noor Haddad',
  role = 'Type designer, Studio Haddad',
  handle = '@noorhaddad',
  series = 'Notes on craft',
  number = 'No. 031',
  accent = '#f59e0b',
}) {
  return (
    <div style={{ ...tw('flex w-full h-full'), backgroundColor: '#0a0a0a', position: 'relative' }}>
      {/* Masthead */}
      <div style={{ display: 'flex', position: 'absolute', left: 88, right: 88, top: 80, alignItems: 'center', justifyContent: 'space-between' }}>
        <span style={{ fontSize: 26, fontWeight: 700, color: '#fafafa', letterSpacing: -0.5 }}>{series}</span>
        <span style={{ fontSize: 24, color: '#a1a1a1' }}>{number}</span>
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
        <span style={{ fontSize: 86, fontWeight: 700, color: '#fafafa', lineHeight: 1.04, letterSpacing: -3.4, marginTop: 40 }}>{quote}</span>
      </div>

      {/* Attribution */}
      <div style={{ display: 'flex', position: 'absolute', left: 88, right: 88, top: 880, height: 1, backgroundColor: LINE }} />
      <div style={{ display: 'flex', position: 'absolute', left: 88, right: 88, top: 914, alignItems: 'flex-start', justifyContent: 'space-between' }}>
        <div style={{ display: 'flex', flexDirection: 'column' }}>
          <span style={{ fontSize: 28, fontWeight: 700, color: '#fafafa' }}>{author}</span>
          <span style={{ fontSize: 24, color: '#a1a1a1', marginTop: 6 }}>{role}</span>
        </div>
        <span style={{ fontSize: 24, color: '#a1a1a1', marginTop: 4 }}>{handle}</span>
      </div>
    </div>
  );
}
