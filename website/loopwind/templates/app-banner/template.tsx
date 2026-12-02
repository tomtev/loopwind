export const meta = {
  name: 'app-banner',
  type: 'image',
  size: { width: 1500, height: 500 },
  props: {
    appName: 'string?',
    tagline: 'string?',
    rating: 'string?',
    accent: 'string?',
    accent2: 'string?',
  },
};

function AppMark({ size, from, to }) {
  return (
    <div
      style={{
        display: 'flex',
        width: size,
        height: size,
        borderRadius: size * 0.225,
        alignItems: 'center',
        justifyContent: 'center',
        backgroundImage: `linear-gradient(145deg, ${from}, ${to})`,
      }}
    >
      <svg width={size * 0.6} height={size * 0.6} viewBox="0 0 100 100" fill="none">
        <path d="M50 8c3 22 12 31 34 34-22 3-31 12-34 34-3-22-12-31-34-34 22-3 31-12 34-34z" fill="#fff" transform="translate(0 8)" />
        <path d="M80 10c1.2 7 4 9.8 11 11-7 1.2-9.8 4-11 11-1.2-7-4-9.8-11-11 7-1.2 9.8-4 11-11z" fill="#fff" opacity="0.7" />
      </svg>
    </div>
  );
}

function StoreBadge({ icon, small, big, primary }) {
  return (
    <div
      style={{
        display: 'flex',
        alignItems: 'center',
        gap: 14,
        padding: '12px 24px 12px 18px',
        borderRadius: 14,
        backgroundColor: primary ? '#fafafa' : '#18181b',
        border: primary ? '1px solid #fafafa' : '1px solid #3f3f46',
      }}
    >
      {icon}
      <div style={{ display: 'flex', flexDirection: 'column' }}>
        <span style={{ fontSize: 13, color: primary ? '#52525b' : '#a1a1aa', lineHeight: 1.2 }}>{small}</span>
        <span style={{ fontSize: 22, fontWeight: 700, color: primary ? '#0a0a0a' : '#fafafa', lineHeight: 1.2 }}>{big}</span>
      </div>
    </div>
  );
}

function PhoneIcon({ color }) {
  return (
    <svg width="30" height="30" viewBox="0 0 24 24" fill="none">
      <rect x="6" y="2" width="12" height="20" rx="3" stroke={color} strokeWidth="2" />
      <path d="M10 18.5h4" stroke={color} strokeWidth="2" strokeLinecap="round" />
    </svg>
  );
}

function DownloadIcon({ color }) {
  return (
    <svg width="30" height="30" viewBox="0 0 24 24" fill="none">
      <path d="M12 3v12M7 10.5l5 5 5-5" stroke={color} strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" />
      <path d="M4 19.5h16" stroke={color} strokeWidth="2.2" strokeLinecap="round" />
    </svg>
  );
}

function Star() {
  return (
    <svg width="22" height="22" viewBox="0 0 24 24">
      <path d="M12 2.5l2.9 6.1 6.6.8-4.9 4.6 1.3 6.6L12 17.3l-5.9 3.3 1.3-6.6L2.5 9.4l6.6-.8z" fill="#fbbf24" />
    </svg>
  );
}

function Notif({ title, body, time, color, top, left, opacity, from, to }) {
  return (
    <div
      style={{
        display: 'flex',
        position: 'absolute',
        top,
        left,
        width: 440,
        alignItems: 'center',
        gap: 16,
        padding: '18px 22px',
        borderRadius: 22,
        backgroundColor: '#17171b',
        border: '1px solid #2a2a30',
        opacity,
      }}
    >
      <AppMark size={48} from={from} to={to} />
      <div style={{ display: 'flex', flexDirection: 'column', flex: 1 }}>
        <div style={{ display: 'flex', justifyContent: 'space-between' }}>
          <span style={{ fontSize: 18, fontWeight: 700, color: '#fafafa' }}>{title}</span>
          <span style={{ fontSize: 14, color: '#71717a' }}>{time}</span>
        </div>
        <span style={{ fontSize: 16, color: '#a1a1aa', marginTop: 2 }}>{body}</span>
      </div>
      <div style={{ display: 'flex', width: 8, height: 8, borderRadius: 4, backgroundColor: color }} />
    </div>
  );
}

export default function AppBanner({
  tw,
  appName = 'Nimbo',
  tagline = 'Your day, beautifully planned.',
  rating = '4.9',
  accent = '#8b5cf6',
  accent2 = '#ec4899',
}) {
  return (
    <div style={{ display: 'flex', width: '100%', height: '100%', position: 'relative', overflow: 'hidden', backgroundColor: '#0a0a0c' }}>
      <div
        style={{
          display: 'flex',
          position: 'absolute',
          top: -500,
          left: 750,
          width: 1300,
          height: 1300,
          backgroundImage: `radial-gradient(circle, ${accent}50 0%, ${accent}00 60%)`,
        }}
      />
      <div
        style={{
          display: 'flex',
          position: 'absolute',
          top: 0,
          left: 1050,
          width: 900,
          height: 900,
          backgroundImage: `radial-gradient(circle, ${accent2}3a 0%, ${accent2}00 60%)`,
        }}
      />

      {/* Left copy */}
      <div style={{ display: 'flex', flexDirection: 'column', justifyContent: 'center', paddingLeft: 110, width: 800 }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: 24 }}>
          <AppMark size={96} from={accent} to={accent2} />
          <div style={{ display: 'flex', flexDirection: 'column' }}>
            <span style={{ fontSize: 60, fontWeight: 800, color: '#fafafa', letterSpacing: -2, lineHeight: 1.05 }}>{appName}</span>
            <div style={{ display: 'flex', alignItems: 'center', gap: 4, marginTop: 6 }}>
              <Star />
              <Star />
              <Star />
              <Star />
              <Star />
              <span style={{ fontSize: 18, fontWeight: 600, color: '#d4d4d8', marginLeft: 8 }}>{rating}</span>
            </div>
          </div>
        </div>
        <span style={{ fontSize: 34, fontWeight: 600, color: '#e4e4e7', marginTop: 32, letterSpacing: -0.5 }}>{tagline}</span>
        <div style={{ display: 'flex', gap: 16, marginTop: 32 }}>
          <StoreBadge primary icon={<PhoneIcon color="#0a0a0a" />} small="Download for" big="iOS" />
          <StoreBadge icon={<DownloadIcon color="#fafafa" />} small="Get it for" big="Android" />
        </div>
      </div>

      {/* Right: notification stack */}
      <Notif title={appName} body="Design sync starts in 10 min" time="now" color={accent2} top={88} left={900} opacity={1} from={accent} to={accent2} />
      <Notif title={appName} body="5 of 8 tasks done. Keep going!" time="2m" color={accent} top={200} left={980} opacity={0.85} from={accent} to={accent2} />
      <Notif title={appName} body="Weekly review is ready" time="1h" color="#34d399" top={312} left={920} opacity={0.6} from={accent} to={accent2} />
    </div>
  );
}
