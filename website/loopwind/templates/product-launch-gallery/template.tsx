export const meta = {
  name: 'product-launch-gallery',
  type: 'image',
  size: { width: 1270, height: 760 },
  props: {
    productName: 'string?',
    tagline: 'string?',
    url: 'string?',
    accent: 'string?',
    accent2: 'string?',
  },
};

function Logo({ size, from, to }) {
  return (
    <div
      style={{
        display: 'flex',
        width: size,
        height: size,
        borderRadius: size * 0.26,
        alignItems: 'center',
        justifyContent: 'center',
        backgroundImage: `linear-gradient(145deg, ${from}, ${to})`,
      }}
    >
      <svg width={size * 0.56} height={size * 0.56} viewBox="0 0 24 24" fill="none">
        <path d="M4 7h10M4 12h16M4 17h7" stroke="#fff" strokeWidth="2.6" strokeLinecap="round" />
        <circle cx="18" cy="7" r="2.4" fill="#fff" />
      </svg>
    </div>
  );
}

function Card({ title, tag, tagColor, avatars, progress }) {
  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 10, padding: 14, borderRadius: 12, backgroundColor: '#1a1a1d', border: '1px solid #27272a' }}>
      <div style={{ display: 'flex' }}>
        <div style={{ display: 'flex', padding: '3px 9px', borderRadius: 999, backgroundColor: `${tagColor}22`, color: tagColor, fontSize: 11, fontWeight: 600 }}>{tag}</div>
      </div>
      <span style={{ fontSize: 14, fontWeight: 600, color: '#f4f4f5', lineHeight: 1.3 }}>{title}</span>
      {progress != null ? (
        <div style={{ display: 'flex', height: 4, borderRadius: 2, backgroundColor: '#2a2a2e' }}>
          <div style={{ display: 'flex', width: `${progress}%`, height: 4, borderRadius: 2, backgroundColor: tagColor }} />
        </div>
      ) : null}
      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
        <div style={{ display: 'flex' }}>
          {avatars.map((c, i) => (
            <div key={i} style={{ display: 'flex', width: 20, height: 20, borderRadius: 10, backgroundColor: c, border: '2px solid #1a1a1d', marginLeft: i ? -6 : 0 }} />
          ))}
        </div>
        <span style={{ fontSize: 11, color: '#71717a' }}>Mar 12</span>
      </div>
    </div>
  );
}

function Column({ name, count, dot, children }) {
  return (
    <div style={{ display: 'flex', flexDirection: 'column', flex: 1, gap: 10 }}>
      <div style={{ display: 'flex', alignItems: 'center', gap: 8, marginBottom: 2 }}>
        <div style={{ display: 'flex', width: 8, height: 8, borderRadius: 4, backgroundColor: dot }} />
        <span style={{ fontSize: 13, fontWeight: 600, color: '#d4d4d8' }}>{name}</span>
        <span style={{ fontSize: 12, color: '#71717a' }}>{count}</span>
      </div>
      {children}
    </div>
  );
}

function NavItem({ label, active, accent }) {
  return (
    <div
      style={{
        display: 'flex',
        alignItems: 'center',
        gap: 10,
        padding: '8px 10px',
        borderRadius: 8,
        backgroundColor: active ? '#1f1f23' : 'transparent',
      }}
    >
      <div style={{ display: 'flex', width: 14, height: 14, borderRadius: 4, backgroundColor: active ? accent : '#3f3f46' }} />
      <span style={{ fontSize: 13, fontWeight: active ? 600 : 500, color: active ? '#fafafa' : '#a1a1aa' }}>{label}</span>
    </div>
  );
}

export default function ProductLaunchGallery({
  tw,
  productName = 'Trackline',
  tagline = 'The project board your whole team will actually use',
  url = 'app.trackline.io',
  accent = '#f97316',
  accent2 = '#ef4444',
}) {
  return (
    <div style={{ display: 'flex', flexDirection: 'column', width: '100%', height: '100%', position: 'relative', overflow: 'hidden', backgroundColor: '#0a0a0a' }}>
      <div
        style={{
          display: 'flex',
          position: 'absolute',
          top: 100,
          left: -100,
          width: 1500,
          height: 1300,
          backgroundImage: `radial-gradient(circle, ${accent}38 0%, ${accent}00 60%)`,
        }}
      />

      {/* Header */}
      <div style={{ display: 'flex', alignItems: 'center', gap: 22, padding: '52px 64px 0 64px' }}>
        <Logo size={72} from={accent} to={accent2} />
        <div style={{ display: 'flex', flexDirection: 'column', flex: 1 }}>
          <span style={{ fontSize: 40, fontWeight: 800, color: '#fafafa', letterSpacing: -1 }}>{productName}</span>
          <span style={{ fontSize: 22, color: '#a1a1a1', marginTop: 2 }}>{tagline}</span>
        </div>
      </div>

      {/* Browser */}
      <div
        style={{
          display: 'flex',
          flexDirection: 'column',
          position: 'absolute',
          top: 190,
          left: 64,
          width: 1142,
          height: 640,
          borderRadius: 16,
          overflow: 'hidden',
          backgroundColor: '#111113',
          border: '1px solid #2e2e33',
        }}
      >
        {/* Chrome */}
        <div style={{ display: 'flex', alignItems: 'center', height: 44, padding: '0 16px', backgroundColor: '#18181b', borderBottom: '1px solid #27272a' }}>
          <div style={{ display: 'flex', gap: 8, width: 120 }}>
            <div style={{ display: 'flex', width: 12, height: 12, borderRadius: 6, backgroundColor: '#ff5f57' }} />
            <div style={{ display: 'flex', width: 12, height: 12, borderRadius: 6, backgroundColor: '#febc2e' }} />
            <div style={{ display: 'flex', width: 12, height: 12, borderRadius: 6, backgroundColor: '#28c840' }} />
          </div>
          <div style={{ display: 'flex', flex: 1, justifyContent: 'center' }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: 8, padding: '6px 80px', borderRadius: 8, backgroundColor: '#0f0f11' }}>
              <svg width="11" height="11" viewBox="0 0 24 24" fill="none">
                <rect x="5" y="11" width="14" height="10" rx="2" fill="#71717a" />
                <path d="M8 11V8a4 4 0 018 0v3" stroke="#71717a" strokeWidth="2.5" />
              </svg>
              <span style={{ fontSize: 13, color: '#a1a1aa' }}>{url}</span>
            </div>
          </div>
          <div style={{ display: 'flex', width: 120 }} />
        </div>

        {/* App */}
        <div style={{ display: 'flex', flex: 1 }}>
          {/* Sidebar */}
          <div style={{ display: 'flex', flexDirection: 'column', width: 200, padding: 14, gap: 4, borderRight: '1px solid #222225' }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: 10, padding: '6px 10px', marginBottom: 12 }}>
              <Logo size={24} from={accent} to={accent2} />
              <span style={{ fontSize: 14, fontWeight: 700, color: '#fafafa' }}>{productName}</span>
            </div>
            <NavItem label="Inbox" accent={accent} />
            <NavItem label="My issues" accent={accent} />
            <NavItem label="Roadmap" accent={accent} active />
            <NavItem label="Cycles" accent={accent} />
            <NavItem label="Reports" accent={accent} />
            <span style={{ fontSize: 11, fontWeight: 600, color: '#52525b', marginTop: 18, marginBottom: 4, paddingLeft: 10, letterSpacing: 1 }}>TEAMS</span>
            <NavItem label="Design" accent={accent} />
            <NavItem label="Engineering" accent={accent} />
          </div>

          {/* Board */}
          <div style={{ display: 'flex', flexDirection: 'column', flex: 1, padding: '18px 22px' }}>
            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: 18 }}>
              <span style={{ fontSize: 20, fontWeight: 700, color: '#fafafa' }}>Q2 Roadmap</span>
              <div style={{ display: 'flex', gap: 8 }}>
                <div style={{ display: 'flex', padding: '6px 12px', borderRadius: 8, border: '1px solid #2e2e33', fontSize: 12, color: '#d4d4d8' }}>Filter</div>
                <div style={{ display: 'flex', padding: '6px 12px', borderRadius: 8, backgroundColor: accent, fontSize: 12, fontWeight: 600, color: '#fff' }}>New issue</div>
              </div>
            </div>
            <div style={{ display: 'flex', gap: 14 }}>
              <Column name="Backlog" count="8" dot="#71717a">
                <Card title="Onboarding checklist for new workspaces" tag="Growth" tagColor="#a78bfa" avatars={['#f472b6', '#60a5fa']} />
                <Card title="Dark mode for email digests" tag="Design" tagColor="#f472b6" avatars={['#34d399']} />
                <Card title="Public changelog page" tag="Growth" tagColor="#a78bfa" avatars={['#fbbf24', '#f472b6']} />
              </Column>
              <Column name="In progress" count="3" dot="#fbbf24">
                <Card title="Realtime cursors on boards" tag="Core" tagColor={accent} avatars={['#fbbf24', '#a78bfa', '#60a5fa']} progress={64} />
                <Card title="Bulk edit for issues" tag="Core" tagColor={accent} avatars={['#60a5fa']} progress={30} />
                <Card title="Faster search across projects" tag="Perf" tagColor="#38bdf8" avatars={['#34d399', '#a78bfa']} progress={82} />
              </Column>
              <Column name="Done" count="12" dot="#34d399">
                <Card title="Keyboard shortcuts everywhere" tag="UX" tagColor="#34d399" avatars={['#f472b6', '#fbbf24']} progress={100} />
                <Card title="Chat notifications" tag="Integrations" tagColor="#38bdf8" avatars={['#a78bfa']} />
                <Card title="CSV import and export" tag="Core" tagColor={accent} avatars={['#60a5fa', '#34d399']} progress={100} />
              </Column>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
