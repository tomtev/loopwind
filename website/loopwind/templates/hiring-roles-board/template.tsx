export const meta = {
  name: 'hiring-roles-board',
  description: "Seamless loop: a we're-hiring jobs board where a pointer clicks through the team filters and the open-role list collapses and expands to match, with the role count updating each time",
  type: 'video',
  size: { width: 1080, height: 1080 },
  video: { fps: 30, duration: 9 },
  props: {
    product: 'string?',
    headline: 'string?',
    countLabel: 'string?',
    tabs: 'string[]?',
    roles: { type: 'list', optional: true, min: 2, max: 6, item: { title: 'string', team: 'string', location: 'string' } },
    url: 'string?',
  },
};

const clamp = (v: number) => Math.max(0, Math.min(1, v));
const inOut = (t: number) => (t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2);
const outCubic = (t: number) => 1 - Math.pow(1 - t, 3);

const defaultRoles = [
  { title: 'Senior Backend Engineer', team: 'Engineering', location: 'Remote, Europe' },
  { title: 'Product Designer', team: 'Design', location: 'Oslo or remote' },
  { title: 'Staff Frontend Engineer', team: 'Engineering', location: 'Remote' },
  { title: 'Account Executive', team: 'Sales', location: 'New York' },
  { title: 'Design Engineer', team: 'Design', location: 'Remote' },
  { title: 'Site Reliability Engineer', team: 'Engineering', location: 'Remote, Americas' },
];

export default function HiringRolesBoard({
  tw,
  fit,
  pointer,
  frame,
  config,
  product = 'Fernway',
  headline = "We're hiring",
  countLabel = 'open roles',
  tabs = ['All', 'Engineering', 'Design', 'Sales'],
  roles = defaultRoles,
  url = 'fernway.com/careers',
}) {
  const c = config?.colors || {};
  const ms = (frame / 30) * 1000;
  const list = roles.slice(0, 6);
  const tabList = tabs.slice(0, 4);

  // Filter timeline: which tab is active, and when it switches
  const steps = [
    { at: 0, tab: 0 },
    { at: 2700, tab: Math.min(1, tabList.length - 1) },
    { at: 5000, tab: Math.min(2, tabList.length - 1) },
    { at: 7300, tab: 0 },
  ];
  const activeAt = (t: number) => steps.filter((s) => t >= s.at).pop().tab;
  const shows = (tabIdx: number, r) => tabIdx === 0 || r.team === tabList[tabIdx];
  const ROW = 104;
  const SW = 1080 - 144;
  const tabW = SW / tabList.length;
  const TABS_Y = 300;

  // Visibility of each row, eased around each switch
  const vis = (r) => {
    let v = shows(steps[0].tab, r) ? 1 : 0;
    for (let i = 1; i < steps.length; i++) {
      const target = shows(steps[i].tab, r) ? 1 : 0;
      const k = inOut(clamp((ms - steps[i].at) / 450));
      v = v + (target - v) * k;
    }
    return v;
  };
  const active = activeAt(ms);
  const visibleCount = list.filter((r) => shows(active, r)).length;

  // Underline glides between tabs
  let ux = 0;
  {
    let x = steps[0].tab * tabW;
    for (let i = 1; i < steps.length; i++) {
      const k = inOut(clamp((ms - steps[i].at) / 450));
      x = x + (steps[i].tab * tabW - x) * k;
    }
    ux = x;
  }
  // Seamless loop: the board starts and ends on the All tab, fully shown
  const intro = (_d: number) => 1;
  const tabCenter = (i: number) => 72 + i * tabW + tabW / 2;

  return (
    <div style={tw('flex w-full h-full bg-background relative')}>
      <div style={tw('flex flex-col w-full h-full px-[72px] pt-[64px]')}>
        <div style={{ ...tw('flex items-center justify-between'), opacity: intro(0) }}>
          <span style={fit(product, { width: 460, max: 28, min: 16, className: 'font-semibold text-foreground tracking-tight' })}>{product}</span>
          <span style={fit(url, { width: 420, max: 22, min: 13, className: 'text-muted-foreground text-right' })}>{url}</span>
        </div>
        <div style={{ ...tw('flex items-end justify-between mt-10 h-[110px]'), opacity: intro(100), transform: `translateY(${(1 - intro(100)) * 20}px)` }}>
          <span style={fit(headline, { width: 640, max: 104, min: 48, className: 'font-bold text-foreground tracking-tighter leading-none' })}>{headline}</span>
          <div style={tw('flex items-baseline gap-3 mb-2')}>
            <span style={{ fontSize: 56, fontWeight: 700, color: c.primary, letterSpacing: -2 }}>{String(visibleCount)}</span>
            <span style={fit(countLabel, { width: 170, max: 26, min: 14, className: 'text-muted-foreground font-medium' })}>{countLabel}</span>
          </div>
        </div>

        {/* Tabs */}
        <div style={{ ...tw('flex flex-col mt-10'), opacity: intro(250) }}>
          <div style={tw('flex')}>
            {tabList.map((t, i) => (
              <div key={i} style={{ ...tw('flex justify-center h-[56px] items-center'), width: tabW }}>
                <span style={{ ...fit(t, { width: tabW - 20, max: 28, min: 14, className: 'font-semibold' }), color: i === active ? c.foreground : c['muted-foreground'] }}>{t}</span>
              </div>
            ))}
          </div>
          <div style={{ display: 'flex', height: 2, backgroundColor: c.border, position: 'relative' }}>
            <div style={{ display: 'flex', position: 'absolute', left: ux + tabW * 0.18, top: -1, width: tabW * 0.64, height: 4, borderRadius: 2, backgroundColor: c.primary }} />
          </div>
        </div>

        {/* Roles */}
        <div style={tw('flex flex-col mt-4')}>
          {list.map((r, i) => {
            const v = vis(r);
            const k = intro(400 + i * 90);
            if (v < 0.01) return null;
            return (
              <div key={i} style={{ ...tw('flex items-center overflow-hidden'), height: ROW * v, opacity: v * k, borderBottom: `1px solid ${c.border}` }}>
                <div style={{ ...tw('flex flex-1 items-center justify-between'), transform: `translateY(${(1 - k) * 20}px)` }}>
                  <div style={tw('flex flex-col')}>
                    <span style={fit(r.title, { width: 660, max: 32, min: 18, className: 'font-semibold text-foreground tracking-tight' })}>{r.title}</span>
                    <span style={fit(`${r.team} · ${r.location}`, { width: 660, max: 22, min: 13, className: 'text-muted-foreground mt-1' })}>{`${r.team} · ${r.location}`}</span>
                  </div>
                  <div style={tw('flex w-[52px] h-[52px] rounded-2xl bg-card border border-border items-center justify-center')}>
                    <svg width="22" height="22" viewBox="0 0 22 22">
                      <path d="M4 11 H17 M12 6 L17 11 L12 16" stroke={c.foreground} strokeWidth="2.4" fill="none" strokeLinecap="round" strokeLinejoin="round" />
                    </svg>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      </div>

      {pointer(
        [
          { x: 900, y: 1010 },
          { x: 900, y: 1010, at: 1600 },
          { x: tabCenter(steps[1].tab) + 10, y: TABS_Y + 30, at: 2650, click: true },
          { x: tabCenter(steps[2].tab) + 10, y: TABS_Y + 30, at: 4950, click: true },
          { x: tabCenter(0) + 10, y: TABS_Y + 30, at: 7250, click: true },
          { x: 900, y: 1010, at: 8700 },
        ],
        { size: 34, color: c.foreground, outline: c.background, rippleColor: c.primary }
      )}
    </div>
  );
}
