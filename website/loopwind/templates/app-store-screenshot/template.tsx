export const meta = {
  name: 'app-store-screenshot',
  description: 'A light App Store screenshot with a tight two-line headline over a phone showing a realistic daily task list',
  type: 'image',
  size: { width: 1290, height: 2796 },
  props: {
    headline: 'string?',
    subhead: 'string?',
    screenTitle: 'string?',
    accent: 'string?',
    theme: 'string?',
  },
};

const INK = '#0a0a0a';

function StatusBar({ color }) {
  return (
    <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', height: 120, padding: '0 64px 0 76px' }}>
      <span style={{ fontSize: 40, fontWeight: 700, color, letterSpacing: -0.5 }}>9:41</span>
      <div style={{ display: 'flex', width: 250, height: 74, borderRadius: 37, backgroundColor: '#000' }} />
      <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
        <svg width="44" height="30" viewBox="0 0 22 15" fill="none">
          <rect x="0" y="10" width="4" height="5" rx="1" fill={color} />
          <rect x="6" y="7" width="4" height="8" rx="1" fill={color} />
          <rect x="12" y="4" width="4" height="11" rx="1" fill={color} />
          <rect x="18" y="0" width="4" height="15" rx="1" fill={color} />
        </svg>
        <svg width="64" height="30" viewBox="0 0 32 15" fill="none">
          <rect x="0.75" y="0.75" width="27" height="13.5" rx="4" stroke={color} strokeWidth="1.5" opacity="0.4" />
          <rect x="3" y="3" width="20" height="9" rx="2" fill={color} />
          <rect x="29.5" y="5" width="2" height="5" rx="1" fill={color} opacity="0.4" />
        </svg>
      </div>
    </div>
  );
}

function Checkbox({ done, accent, line }) {
  return (
    <div
      style={{
        display: 'flex',
        width: 56,
        height: 56,
        borderRadius: 28,
        alignItems: 'center',
        justifyContent: 'center',
        backgroundColor: done ? accent : 'transparent',
        border: done ? 'none' : `4px solid ${line}`,
      }}
    >
      {done ? (
        <svg width="30" height="30" viewBox="0 0 24 24" fill="none">
          <path d="M5 12.5l4.5 4.5L19 7.5" stroke="#fff" strokeWidth="3.2" strokeLinecap="round" strokeLinejoin="round" />
        </svg>
      ) : null}
    </div>
  );
}

function Task({ title, meta, tag, done, accent, c, last }) {
  return (
    <div style={{ display: 'flex', alignItems: 'flex-start', gap: 36, padding: '38px 0', borderBottom: last ? 'none' : `2px solid ${c.hair}` }}>
      <Checkbox done={done} accent={accent} line={c.line} />
      <div style={{ display: 'flex', flexDirection: 'column', flex: 1, gap: 10, marginTop: 4 }}>
        <span style={{ fontSize: 44, fontWeight: 400, color: done ? c.faint : c.text, letterSpacing: -0.6, textDecoration: done ? 'line-through' : 'none' }}>
          {title}
        </span>
        <div style={{ display: 'flex', alignItems: 'center', gap: 14 }}>
          <span style={{ fontSize: 34, color: c.muted }}>{meta}</span>
          {tag ? (
            <div style={{ display: 'flex', alignItems: 'center', gap: 14 }}>
              <div style={{ display: 'flex', width: 6, height: 6, borderRadius: 3, backgroundColor: c.faint }} />
              <span style={{ fontSize: 34, color: c.muted }}>{tag}</span>
            </div>
          ) : null}
        </div>
      </div>
    </div>
  );
}

export default function AppStoreScreenshot({
  tw,
  headline = 'Plan the day\nin one glance.',
  subhead = 'Everything due today, in the order you’ll do it.',
  screenTitle = 'Today',
  accent = '#16a34a',
  theme = 'light',
}) {
  const light = theme !== 'dark';
  const c = light
    ? { page: '#f5f5f4', head: INK, sub: '#78716c', screen: '#ffffff', text: '#1c1917', muted: '#8a8580', faint: '#b8b4ae', hair: '#efedea', line: '#d6d3d1', card: '#f7f7f5', bezel: '#1c1c1e' }
    : { page: '#0a0a0a', head: '#fafafa', sub: '#8a8a8a', screen: '#111111', text: '#f5f5f5', muted: '#8a8a8a', faint: '#5a5a5a', hair: '#1f1f1f', line: '#3a3a3a', card: '#181818', bezel: '#2a2a2c' };

  const tasks = [
    { title: 'Review Q3 roadmap draft', meta: '9:30', tag: 'Work', done: true },
    { title: 'Send invoice to Halden & Co.', meta: '11:00', tag: 'Finance', done: true },
    { title: 'Design critique with Mira', meta: '13:30', tag: 'Work', done: false },
    { title: 'Pick up dry cleaning', meta: '17:15', tag: 'Errands', done: false },
    { title: 'Read 20 pages', meta: 'Evening', tag: 'Personal', done: false },
  ];

  return (
    <div style={{ display: 'flex', flexDirection: 'column', width: '100%', height: '100%', backgroundColor: c.page, alignItems: 'center', overflow: 'hidden' }}>
      {/* Copy */}
      <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', paddingTop: 230 }}>
        {headline.split('\n').map((line) => (
          <span key={line} style={{ fontSize: 128, fontWeight: 700, color: c.head, letterSpacing: -5.5, lineHeight: 1.04 }}>
            {line}
          </span>
        ))}
        <span style={{ fontSize: 50, color: c.sub, marginTop: 52, letterSpacing: -0.6, maxWidth: 900, textAlign: 'center', lineHeight: 1.3 }}>
          {subhead}
        </span>
      </div>

      {/* Phone, cropped by the bottom edge */}
      <div
        style={{
          display: 'flex',
          marginTop: 150,
          width: 1060,
          height: 2200,
          borderRadius: 160,
          padding: 22,
          backgroundColor: c.bezel,
          backgroundImage: `linear-gradient(180deg, ${light ? '#4a4a4c' : '#4d4d4f'} 0%, ${c.bezel} 3%, ${c.bezel} 100%)`,
          boxShadow: '0 2px 6px rgba(0,0,0,0.08), 0 30px 60px rgba(0,0,0,0.10)',
        }}
      >
        <div style={{ display: 'flex', flexDirection: 'column', flex: 1, borderRadius: 140, backgroundColor: c.screen, overflow: 'hidden' }}>
          <StatusBar color={c.text} />

          <div style={{ display: 'flex', flexDirection: 'column', padding: '40px 76px 0' }}>
            <span style={{ fontSize: 36, fontWeight: 700, color: accent, letterSpacing: 0.5 }}>TUESDAY, MARCH 12</span>
            <div style={{ display: 'flex', alignItems: 'flex-end', justifyContent: 'space-between', marginTop: 10 }}>
              <span style={{ fontSize: 104, fontWeight: 700, color: c.text, letterSpacing: -3.5 }}>{screenTitle}</span>
              <div style={{ display: 'flex', width: 96, height: 96, borderRadius: 48, backgroundColor: c.card, alignItems: 'center', justifyContent: 'center', marginBottom: 14 }}>
                <svg width="44" height="44" viewBox="0 0 24 24" fill="none">
                  <path d="M12 5v14M5 12h14" stroke={c.text} strokeWidth="2.2" strokeLinecap="round" />
                </svg>
              </div>
            </div>

            {/* Progress summary */}
            <div style={{ display: 'flex', alignItems: 'center', gap: 40, marginTop: 50, padding: '44px 48px', borderRadius: 44, backgroundColor: c.card }}>
              <svg width="132" height="132" viewBox="0 0 44 44" fill="none">
                <circle cx="22" cy="22" r="18" stroke={c.hair === '#efedea' ? '#e7e5e4' : '#262626'} strokeWidth="5" />
                <path d="M22 4 A18 18 0 0 1 39.1 27.6" stroke={accent} strokeWidth="5" strokeLinecap="round" />
              </svg>
              <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
                <span style={{ fontSize: 50, fontWeight: 700, color: c.text, letterSpacing: -1.2 }}>2 of 5 done</span>
                <span style={{ fontSize: 36, color: c.muted }}>Next up: Design critique at 13:30</span>
              </div>
            </div>

            <span style={{ fontSize: 36, fontWeight: 700, color: c.muted, marginTop: 70, letterSpacing: 0.5 }}>SCHEDULED</span>
            <div style={{ display: 'flex', flexDirection: 'column', marginTop: 6 }}>
              {tasks.map((t, i) => (
                <Task key={t.title} {...t} accent={accent} c={c} last={i === tasks.length - 1} />
              ))}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
