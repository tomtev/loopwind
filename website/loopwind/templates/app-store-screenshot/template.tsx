export const meta = {
  name: 'app-store-screenshot',
  type: 'image',
  size: { width: 1290, height: 2796 },
  props: {
    headline: 'string?',
    subhead: 'string?',
    screenTitle: 'string?',
    accent: 'string?',
    accent2: 'string?',
  },
};

function Check({ color }) {
  return (
    <svg width="30" height="30" viewBox="0 0 24 24" fill="none">
      <path d="M5 12.5l4.5 4.5L19 7.5" stroke={color} strokeWidth="3" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  );
}

function Task({ title, meta, done, accent, tag, tagColor }) {
  return (
    <div
      style={{
        display: 'flex',
        alignItems: 'center',
        gap: 28,
        padding: '34px 36px',
        borderRadius: 36,
        backgroundColor: '#17171c',
        border: '2px solid #24242b',
      }}
    >
      <div
        style={{
          display: 'flex',
          width: 52,
          height: 52,
          borderRadius: 26,
          alignItems: 'center',
          justifyContent: 'center',
          backgroundColor: done ? accent : 'transparent',
          border: done ? 'none' : '4px solid #3a3a44',
        }}
      >
        {done ? <Check color="#ffffff" /> : null}
      </div>
      <div style={{ display: 'flex', flexDirection: 'column', flex: 1, gap: 6 }}>
        <span
          style={{
            fontSize: 38,
            fontWeight: 600,
            color: done ? '#6b6b76' : '#f4f4f5',
            textDecoration: done ? 'line-through' : 'none',
          }}
        >
          {title}
        </span>
        <span style={{ fontSize: 28, color: '#71717a' }}>{meta}</span>
      </div>
      <div
        style={{
          display: 'flex',
          padding: '10px 20px',
          borderRadius: 999,
          backgroundColor: `${tagColor}22`,
          color: tagColor,
          fontSize: 26,
          fontWeight: 600,
        }}
      >
        {tag}
      </div>
    </div>
  );
}

export default function AppStoreScreenshot({
  tw,
  headline = 'Your day, beautifully planned',
  subhead = 'Smart lists that sort themselves, so you can focus on what matters.',
  screenTitle = 'Today',
  accent = '#8b5cf6',
  accent2 = '#ec4899',
}) {
  const ringR = 70;
  const circ = 2 * Math.PI * ringR;
  const progress = 0.68;

  return (
    <div
      style={{
        display: 'flex',
        flexDirection: 'column',
        alignItems: 'center',
        width: '100%',
        height: '100%',
        position: 'relative',
        overflow: 'hidden',
        backgroundColor: '#0a0a0c',
      }}
    >
      {/* Glows */}
      <div
        style={{
          display: 'flex',
          position: 'absolute',
          top: 900,
          left: -500,
          width: 2300,
          height: 2300,
          backgroundImage: `radial-gradient(circle, ${accent}66 0%, ${accent}00 60%)`,
        }}
      />
      <div
        style={{
          display: 'flex',
          position: 'absolute',
          top: -700,
          left: 300,
          width: 1600,
          height: 1600,
          backgroundImage: `radial-gradient(circle, ${accent2}33 0%, ${accent2}00 60%)`,
        }}
      />

      {/* Copy */}
      <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', paddingTop: 200, paddingLeft: 70, paddingRight: 70 }}>
        <span
          style={{
            fontSize: 112,
            fontWeight: 800,
            color: '#fafafa',
            textAlign: 'center',
            lineHeight: 1.05,
            letterSpacing: -4,
          }}
        >
          {headline}
        </span>
        <span
          style={{
            marginTop: 40,
            fontSize: 48,
            color: '#a1a1aa',
            textAlign: 'center',
            lineHeight: 1.35,
          }}
        >
          {subhead}
        </span>
      </div>

      {/* Phone */}
      <div
        style={{
          display: 'flex',
          position: 'absolute',
          top: 860,
          left: 155,
          width: 980,
          height: 2100,
          borderRadius: 150,
          padding: 26,
          backgroundColor: '#2a2a30',
          border: '4px solid #3f3f46',

        }}
      >
        <div
          style={{
            display: 'flex',
            flexDirection: 'column',
            flex: 1,
            borderRadius: 126,
            overflow: 'hidden',
            backgroundColor: '#0c0c0f',
            padding: '40px 56px',
          }}
        >
          {/* Status bar */}
          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', height: 80, paddingLeft: 30, paddingRight: 30 }}>
            <span style={{ fontSize: 34, fontWeight: 600, color: '#fafafa' }}>9:41</span>
            <div style={{ display: 'flex', width: 250, height: 74, borderRadius: 40, backgroundColor: '#000000' }} />
            <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
              <div style={{ display: 'flex', alignItems: 'flex-end', gap: 4 }}>
                <div style={{ display: 'flex', width: 7, height: 10, borderRadius: 2, backgroundColor: '#fafafa' }} />
                <div style={{ display: 'flex', width: 7, height: 15, borderRadius: 2, backgroundColor: '#fafafa' }} />
                <div style={{ display: 'flex', width: 7, height: 20, borderRadius: 2, backgroundColor: '#fafafa' }} />
                <div style={{ display: 'flex', width: 7, height: 25, borderRadius: 2, backgroundColor: '#fafafa' }} />
              </div>
              <div style={{ display: 'flex', width: 50, height: 25, borderRadius: 7, border: '3px solid #a1a1aa', padding: 3 }}>
                <div style={{ display: 'flex', width: 30, height: '100%', borderRadius: 3, backgroundColor: '#fafafa' }} />
              </div>
            </div>
          </div>

          {/* Header */}
          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginTop: 60 }}>
            <div style={{ display: 'flex', flexDirection: 'column' }}>
              <span style={{ fontSize: 32, color: '#71717a', fontWeight: 500 }}>Tuesday, March 4</span>
              <span style={{ fontSize: 84, fontWeight: 800, color: '#fafafa', letterSpacing: -2 }}>{screenTitle}</span>
            </div>
            <div
              style={{
                display: 'flex',
                width: 100,
                height: 100,
                borderRadius: 50,
                alignItems: 'center',
                justifyContent: 'center',
                backgroundImage: `linear-gradient(135deg, ${accent}, ${accent2})`,
                fontSize: 40,
                fontWeight: 700,
                color: '#ffffff',
              }}
            >
              JL
            </div>
          </div>

          {/* Progress card */}
          <div
            style={{
              display: 'flex',
              alignItems: 'center',
              gap: 44,
              marginTop: 50,
              padding: 44,
              borderRadius: 44,
              backgroundImage: `linear-gradient(135deg, ${accent} 0%, ${accent2} 100%)`,
            }}
          >
            <div style={{ display: 'flex', position: 'relative', width: 170, height: 170, alignItems: 'center', justifyContent: 'center' }}>
              <svg width="170" height="170" viewBox="0 0 170 170" style={{ position: 'absolute', top: 0, left: 0 }}>
                <circle cx="85" cy="85" r={ringR} stroke="rgba(255,255,255,0.25)" strokeWidth="16" fill="none" />
                <circle
                  cx="85"
                  cy="85"
                  r={ringR}
                  stroke="#ffffff"
                  strokeWidth="16"
                  fill="none"
                  strokeLinecap="round"
                  strokeDasharray={`${circ * progress} ${circ}`}
                  transform="rotate(-90 85 85)"
                />
              </svg>
              <span style={{ fontSize: 44, fontWeight: 800, color: '#ffffff' }}>68%</span>
            </div>
            <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
              <span style={{ fontSize: 46, fontWeight: 700, color: '#ffffff' }}>Great momentum</span>
              <span style={{ fontSize: 32, color: 'rgba(255,255,255,0.8)' }}>5 of 8 tasks done today</span>
            </div>
          </div>

          {/* Section label */}
          <div style={{ display: 'flex', justifyContent: 'space-between', marginTop: 56, marginBottom: 26 }}>
            <span style={{ fontSize: 34, fontWeight: 700, color: '#fafafa' }}>Up next</span>
            <span style={{ fontSize: 30, color: accent, fontWeight: 600 }}>See all</span>
          </div>

          {/* Tasks */}
          <div style={{ display: 'flex', flexDirection: 'column', gap: 22 }}>
            <Task title="Review sprint board" meta="9:30 AM · 15 min" done accent={accent} tag="Work" tagColor="#a78bfa" />
            <Task title="Design sync with team" meta="11:00 AM · 45 min" accent={accent} tag="Meeting" tagColor="#38bdf8" />
            <Task title="Write launch notes" meta="2:00 PM · 1 hr" accent={accent} tag="Focus" tagColor="#f472b6" />
            <Task title="Evening run" meta="6:30 PM · 30 min" accent={accent} tag="Health" tagColor="#34d399" />
            <Task title="Call the landlord" meta="7:30 PM · 10 min" accent={accent} tag="Home" tagColor="#fbbf24" />
          </div>

          {/* Floating add button */}
          <div style={{ display: 'flex', justifyContent: 'flex-end', marginTop: 40 }}>
            <div
              style={{
                display: 'flex',
                width: 128,
                height: 128,
                borderRadius: 64,
                alignItems: 'center',
                justifyContent: 'center',
                backgroundImage: `linear-gradient(135deg, ${accent}, ${accent2})`,
              }}
            >
              <svg width="56" height="56" viewBox="0 0 24 24" fill="none">
                <path d="M12 4v16M4 12h16" stroke="#ffffff" strokeWidth="3" strokeLinecap="round" />
              </svg>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
