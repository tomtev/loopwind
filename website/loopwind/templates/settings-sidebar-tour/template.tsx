export const meta = {
  name: 'settings-sidebar-tour',
  description: 'Settings tour: a cursor walks down the sidebar, the highlight glides after it, and the panel on the right changes to profile, notifications, billing and security',
  type: 'video',
  size: { width: 1920, height: 1080 },
  video: { fps: 30, duration: 10 },
  props: {
    product: 'string?',
    user: 'string?',
    email: 'string?',
    sections: { type: 'list', label: 'Sections (profile, notifications, billing, security)', min: 4, max: 4, optional: true, item: { name: 'string', description: 'string' } },
    moreNav: { type: 'list', label: 'Other sidebar items', max: 3, optional: true, item: 'string' },
    plan: 'string?',
    price: 'string?',
  },
};

// ── Colour helpers for the loopwind.json tokens ────────────────────────────
function rgb(c: string) {
  const h = String(c || '').replace('#', '');
  const f = h.length === 3 ? h.split('').map((x) => x + x).join('') : h.slice(0, 6);
  return [0, 2, 4].map((i) => parseInt(f.slice(i, i + 2), 16) || 0);
}
function mix(a: string, b: string, t: number) {
  const [x, y] = [rgb(a), rgb(b)];
  return '#' + x.map((v, i) => Math.round(v + (y[i] - v) * t).toString(16).padStart(2, '0')).join('');
}
function brightness(c: string) {
  const [r, g, b] = rgb(c);
  return (0.299 * r + 0.587 * g + 0.114 * b) / 255;
}
const hl = (c: Record<string, string>, surface: string) => (Math.abs(brightness(c.primary) - brightness(surface)) > 0.2 ? c.primary : c.foreground);
const onHl = (c: Record<string, string>, surface: string) => (hl(c, surface) === c.primary ? c['primary-foreground'] : c.background);

// ── Motion helpers ──────────────────────────────────────────────────────────
const clamp = (v: number) => Math.max(0, Math.min(1, v));
const outCubic = (t: number) => 1 - Math.pow(1 - t, 3);
const inOut = (t: number) => (t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2);
const ramp = (t: number, from: number, ms: number) => clamp((t - from) / ms);

const Check = ({ color, size = 16 }) => (
  <svg width={size} height={size} viewBox="0 0 20 20"><path d="M4.5 10.5 L8.5 14.5 L15.5 6" stroke={color} strokeWidth="3" fill="none" strokeLinecap="round" strokeLinejoin="round" /></svg>
);

const ICONS = [
  'M12 12a4 4 0 1 0 0-8 4 4 0 0 0 0 8z M4 20c1.5-3.5 4.5-5 8-5s6.5 1.5 8 5',
  'M6 16V11a6 6 0 0 1 12 0v5l1.5 2h-15z M10 20.5h4',
  'M3 7h18v10H3z M3 11h18 M7 15h3',
  'M12 3l7 3v5c0 4.5-3 8-7 10-4-2-7-5.5-7-10V6z',
  'M9 4v6 M15 4v6 M6 10h12v3a6 6 0 0 1-12 0z M12 19v2',
  'M9 11a3.5 3.5 0 1 0 0-7 3.5 3.5 0 0 0 0 7z M2.5 20c1-3 3.5-4.5 6.5-4.5s5.5 1.5 6.5 4.5 M16 5a3 3 0 0 1 0 6 M18 15.5c2 .6 3.2 2.2 3.5 4.5',
  'M8 14a4 4 0 1 1 3.5-6H21v3h-2v2h-3v-2h-4.5A4 4 0 0 1 8 14z',
];

export default function SettingsSidebarTour({
  tw, fit, pointer, counter, frame, config,
  product = 'Northwind',
  user = 'Ada Lindgren',
  email = 'ada@northwind.co',
  sections = [
    { name: 'Profile', description: 'How your teammates see you' },
    { name: 'Notifications', description: 'Pick what pings you, and where' },
    { name: 'Billing', description: 'Your plan, seats and invoices' },
    { name: 'Security', description: 'Two-step login and active sessions' },
  ],
  moreNav = ['Integrations', 'Members', 'API keys'],
  plan = 'Team plan',
  price = '$12 per seat / month',
}) {
  const c = config.colors;
  const t = (frame / meta.video.fps) * 1000;
  const A = hl(c, c.card);
  const onA = onHl(c, c.card);
  const raised = mix(c.card, c.foreground, 0.05);
  const line = mix(c.card, c.foreground, 0.09);
  const off = mix(c.card, c.foreground, 0.16);
  const MF = c['muted-foreground'];

  // Timing: Profile is open at the start; the cursor clicks each section, then Profile again for the loop
  const STEP = 2250;
  const clickAt = [1, 2, 3, 4].map((i) => 150 + i * STEP); // 2400, 4650, 6900, 9150
  const order = [1, 2, 3, 0];
  // Which panel is active after each click, and how far its entrance is
  let active = 0, since = -10000, prev = 0;
  clickAt.forEach((at, k) => { if (t >= at) { prev = active; active = order[k]; since = at; } });
  const enter = outCubic(ramp(t, since + 60, 520));
  const leave = ramp(t, since, 200);

  // Sidebar geometry
  // Designed at 1600 × 900 and scaled up 1.2× to fill the 1920 × 1080 frame
  const W = 1600, H = 900;
  const SIDE = 340, TOP = 76, NAV_Y = TOP + 104, ITEM = 60;
  const navItems = [...sections.slice(0, 4).map((s) => s.name), ...moreNav.slice(0, 3)];
  const ind = (() => {
    const from = prev, to = active;
    const k = inOut(ramp(t, since, 380));
    return NAV_Y + (from + (to - from) * k) * ITEM;
  })();

  const PX = SIDE + 80, PW = W - SIDE - 80 * 2;

  const Field = ({ label, value, w }) => (
    <div style={{ display: 'flex', flexDirection: 'column', width: w, gap: 10 }}>
      <span style={{ fontSize: 19, color: MF }}>{label}</span>
      <div style={{ display: 'flex', alignItems: 'center', height: 62, padding: '0 22px', borderRadius: 14, border: `1px solid ${c.border}`, backgroundColor: raised }}>
        <span style={{ ...fit(value, { width: w - 50, max: 22, min: 13 }), color: c.foreground }}>{value}</span>
      </div>
    </div>
  );
  const Toggle = ({ on }) => (
    <div style={{ display: 'flex', position: 'relative', width: 64, height: 36, borderRadius: 18, backgroundColor: mix(off, A, on) }}>
      <div style={{ display: 'flex', position: 'absolute', top: 4, left: 4 + on * 28, width: 28, height: 28, borderRadius: 14, backgroundColor: on > 0.5 ? onA : c.card }} />
    </div>
  );
  const ms = t - since; // time since this panel opened

  const panels = [
    // Profile
    () => (
      <div style={tw('flex flex-col')}>
        <div style={tw('flex items-center gap-8')}>
          <div style={{ display: 'flex', width: 120, height: 120, borderRadius: 60, backgroundColor: off, alignItems: 'center', justifyContent: 'center' }}>
            <span style={{ fontSize: 44, fontWeight: 700, color: c.foreground }}>{user.split(' ').map((w) => w[0]).join('').slice(0, 2)}</span>
          </div>
          <div style={tw('flex flex-col gap-2')}>
            <span style={{ ...fit(user, { width: 600, max: 34, min: 18, className: 'font-bold' }), color: c.foreground }}>{user}</span>
            <span style={{ fontSize: 21, color: MF }}>Admin · Joined March 2025</span>
          </div>
        </div>
        <div style={tw('flex gap-8 mt-14')}>
          <Field label="Full name" value={user} w={490} />
          <Field label="Email" value={email} w={490} />
        </div>
        <div style={tw('flex gap-8 mt-8')}>
          <Field label="Time zone" value="Europe/Oslo (GMT+1)" w={490} />
          <Field label="Language" value="English" w={490} />
        </div>
      </div>
    ),
    // Notifications
    () => {
      const rows = [
        ['Mentions and replies', 'When someone @mentions you', 1],
        ['Task assigned to you', 'Right away, by email and push', 1],
        ['Weekly digest', 'A summary every Monday morning', inOut(ramp(ms, 900, 280))],
        ['Product updates', 'New features, about once a month', 0],
      ];
      return (
        <div style={{ display: 'flex', flexDirection: 'column', borderRadius: 20, border: `1px solid ${c.border}` }}>
          {rows.map(([a, b, on], i) => (
            <div key={i} style={{ display: 'flex', alignItems: 'center', height: 104, padding: '0 32px', borderTop: i ? `1px solid ${line}` : 'none' }}>
              <div style={tw('flex flex-col flex-1')}>
                <span style={{ fontSize: 24, fontWeight: 600, color: c.foreground }}>{a}</span>
                <span style={{ fontSize: 19, color: MF, marginTop: 4 }}>{b}</span>
              </div>
              <Toggle on={on as number} />
            </div>
          ))}
        </div>
      );
    },
    // Billing
    () => {
      const seats = Math.round(18 * outCubic(ramp(ms, 300, 1100)));
      const seatsPrev = Math.round(18 * outCubic(ramp(ms - 33, 300, 1100)));
      return (
        <div style={tw('flex flex-col')}>
          <div style={{ display: 'flex', alignItems: 'center', padding: 36, borderRadius: 20, border: `1px solid ${c.border}`, backgroundColor: raised, gap: 40 }}>
            <div style={tw('flex flex-col flex-1')}>
              <span style={{ ...fit(plan, { width: 400, max: 30, min: 18, className: 'font-bold' }), color: c.foreground }}>{plan}</span>
              <span style={{ fontSize: 21, color: MF, marginTop: 6 }}>{price}</span>
            </div>
            <div style={tw('flex flex-col w-[420px]')}>
              <div style={tw('flex items-baseline justify-between')}>
                <span style={{ fontSize: 19, color: MF }}>Seats used</span>
                <div style={{ display: 'flex', fontSize: 24, fontWeight: 700, color: c.foreground }}>
                  {counter(seats, { previous: seatsPrev })}
                  <span style={{ color: MF, fontWeight: 400 }}>&nbsp;of 25</span>
                </div>
              </div>
              <div style={{ display: 'flex', height: 10, borderRadius: 5, backgroundColor: off, marginTop: 14, overflow: 'hidden' }}>
                <div style={{ display: 'flex', width: `${(seats / 25) * 100}%`, height: 10, borderRadius: 5, backgroundColor: A }} />
              </div>
            </div>
          </div>
          <span style={{ fontSize: 22, fontWeight: 600, color: c.foreground, marginTop: 44 }}>Invoices</span>
          <div style={{ display: 'flex', flexDirection: 'column', marginTop: 16 }}>
            {[['Nov 1, 2026', '$216.00'], ['Oct 1, 2026', '$204.00'], ['Sep 1, 2026', '$204.00']].map(([d, a], i) => (
              <div key={i} style={{ display: 'flex', alignItems: 'center', height: 72, borderTop: `1px solid ${line}`, opacity: ramp(ms, 300 + i * 120, 350) }}>
                <span style={{ width: 260, fontSize: 21, color: c.foreground }}>{d}</span>
                <span style={{ width: 200, fontSize: 21, color: c.foreground }}>{a}</span>
                <div style={tw('flex items-center gap-2 flex-1')}>
                  <Check color={A} size={18} />
                  <span style={{ fontSize: 19, color: MF }}>Paid</span>
                </div>
                <span style={{ fontSize: 19, fontWeight: 600, color: A }}>Download</span>
              </div>
            ))}
          </div>
        </div>
      );
    },
    // Security
    () => (
      <div style={tw('flex flex-col')}>
        <div style={{ display: 'flex', alignItems: 'center', padding: '30px 32px', borderRadius: 20, border: `1px solid ${c.border}`, gap: 24 }}>
          <div style={{ display: 'flex', width: 56, height: 56, borderRadius: 16, backgroundColor: off, alignItems: 'center', justifyContent: 'center' }}>
            <svg width="28" height="28" viewBox="0 0 24 24"><path d={ICONS[3]} stroke={c.foreground} strokeWidth="1.8" fill="none" strokeLinejoin="round" /></svg>
          </div>
          <div style={tw('flex flex-col flex-1')}>
            <span style={{ fontSize: 24, fontWeight: 600, color: c.foreground }}>Two-step login</span>
            <span style={{ fontSize: 19, color: MF, marginTop: 4 }}>A code from your authenticator app at every sign-in</span>
          </div>
          <Toggle on={inOut(ramp(ms, 800, 280))} />
        </div>
        <span style={{ fontSize: 22, fontWeight: 600, color: c.foreground, marginTop: 44 }}>Where you’re signed in</span>
        <div style={{ display: 'flex', flexDirection: 'column', marginTop: 16 }}>
          {[['Laptop · Oslo', 'This device', true], ['Phone · Oslo', 'Active 2 hours ago', false], ['Tablet · Bergen', 'Active 3 days ago', false]].map(([d, s, cur], i) => (
            <div key={i} style={{ display: 'flex', alignItems: 'center', height: 80, borderTop: `1px solid ${line}`, gap: 18 }}>
              <div style={{ display: 'flex', width: 12, height: 12, borderRadius: 6, backgroundColor: cur ? A : off }} />
              <span style={{ width: 300, fontSize: 21, color: c.foreground }}>{d as string}</span>
              <span style={{ flex: 1, fontSize: 19, color: MF }}>{s as string}</span>
              {!cur && <span style={{ fontSize: 19, fontWeight: 600, color: c.foreground }}>Sign out</span>}
            </div>
          ))}
        </div>
      </div>
    ),
  ];

  const stops = [
    { x: 1300, y: 830 },
    ...clickAt.map((at, k) => ({ x: 170, y: NAV_Y + order[k] * ITEM + 30, at, click: true })),
    { x: 1300, y: 830, at: 9950 },
  ];
  // Keep the cursor still a moment before the first move
  stops.splice(1, 0, { x: 1300, y: 830, at: 1100 });

  return (
    <div style={tw('flex w-full h-full relative bg-background')}>
     <div style={{ display: 'flex', position: 'absolute', left: (1920 - W) / 2, top: (1080 - H) / 2, width: W, height: H, transform: 'scale(1.2)' }}>
      {/* Top bar */}
      <div style={{ display: 'flex', position: 'absolute', left: 0, top: 0, width: W, height: TOP, alignItems: 'center', padding: '0 40px', gap: 16, borderBottom: `1px solid ${c.border}` }}>
        <div style={{ display: 'flex', width: 36, height: 36, borderRadius: 10, backgroundColor: hl(c, c.background), alignItems: 'center', justifyContent: 'center' }}>
          <div style={{ display: 'flex', width: 14, height: 14, transform: 'rotate(45deg)', backgroundColor: onHl(c, c.background) }} />
        </div>
        <span style={tw('text-[24px] font-bold text-foreground tracking-tight')}>{product}</span>
        <div style={tw('flex flex-1')} />
        <div style={{ display: 'flex', alignItems: 'center', gap: 12, width: 360, height: 46, padding: '0 18px', borderRadius: 12, backgroundColor: mix(c.background, c.foreground, 0.06) }}>
          <svg width="18" height="18" viewBox="0 0 20 20"><circle cx="9" cy="9" r="6" stroke={MF} strokeWidth="2" fill="none" /><path d="M13.5 13.5 L18 18" stroke={MF} strokeWidth="2" strokeLinecap="round" /></svg>
          <span style={{ fontSize: 18, color: MF }}>Search settings</span>
        </div>
        <div style={{ display: 'flex', width: 44, height: 44, borderRadius: 22, backgroundColor: off, alignItems: 'center', justifyContent: 'center', marginLeft: 12 }}>
          <span style={{ fontSize: 17, fontWeight: 700, color: c.foreground }}>{user.split(' ').map((w) => w[0]).join('').slice(0, 2)}</span>
        </div>
      </div>

      {/* Sidebar */}
      <div style={{ display: 'flex', flexDirection: 'column', position: 'absolute', left: 0, top: TOP, width: SIDE, height: H - TOP, borderRight: `1px solid ${c.border}` }}>
        <span style={{ position: 'absolute', left: 40, top: 40, fontSize: 18, color: MF }}>Settings</span>
        {/* Gliding highlight */}
        <div style={{ display: 'flex', position: 'absolute', left: 20, top: ind - TOP, width: SIDE - 40, height: 52, borderRadius: 14, backgroundColor: mix(c.background, c.foreground, 0.08) }} />
        <div style={{ display: 'flex', position: 'absolute', left: 20, top: ind - TOP + 14, width: 4, height: 24, borderRadius: 2, backgroundColor: hl(c, c.background) }} />
        {navItems.map((n, i) => {
          const on = i === active && ramp(t, since, 200) >= 0;
          const strength = i === active ? Math.max(ramp(t, since + 100, 250), since < 0 ? 1 : 0) : 0;
          return (
            <div key={i} style={{ display: 'flex', alignItems: 'center', position: 'absolute', left: 44, top: NAV_Y - TOP + i * ITEM, height: 52, gap: 16 }}>
              <svg width="24" height="24" viewBox="0 0 24 24"><path d={ICONS[i]} stroke={mix(MF, c.foreground, strength)} strokeWidth="1.8" fill="none" strokeLinecap="round" strokeLinejoin="round" /></svg>
              <span style={{ fontSize: 21, fontWeight: on ? 600 : 400, color: mix(MF, c.foreground, strength) }}>{n}</span>
            </div>
          );
        })}
      </div>

      {/* Panel */}
      <div style={{ display: 'flex', flexDirection: 'column', position: 'absolute', left: PX, top: TOP + 72, width: PW }}>
        {[prev, active].map((idx, k) => {
          if (k === 0 && (since < 0 || leave >= 1 || prev === active)) return null;
          const o = k === 0 ? 1 - leave : since < 0 ? 1 : enter;
          const y = k === 0 ? -leave * 20 : (1 - o) * 36;
          const s = sections[idx];
          return (
            <div key={`${idx}-${k}`} style={{ display: 'flex', flexDirection: 'column', position: 'absolute', left: 0, top: 0, width: PW, opacity: o, transform: `translateY(${y}px)` }}>
              <span style={{ ...fit(s.name, { width: PW, max: 52, min: 28, className: 'font-bold tracking-tight' }), color: c.foreground }}>{s.name}</span>
              <span style={{ ...fit(s.description, { width: PW, max: 24, min: 16 }), color: MF, marginTop: 10 }}>{s.description}</span>
              <div style={{ display: 'flex', height: 1, backgroundColor: c.border, marginTop: 36, marginBottom: 48 }} />
              {panels[idx]()}
            </div>
          );
        })}
      </div>

      {pointer(stops, { size: 28 })}
     </div>
    </div>
  );
}
