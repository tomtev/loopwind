export const meta = {
  name: 'feed-hiring-roles',
  description: 'A 4:5 hiring post with a deck of job cards: the front card shows the role, team, location and salary, then flicks away to the back of the deck so the next role comes forward. Perks and the careers link sit below. The deck comes full circle, so it loops.',
  type: 'video',
  size: { width: 1080, height: 1350 },
  video: { fps: 30, duration: 9 },
  props: {
    company: 'string?',
    headline: 'string?',
    subline: 'string?',
    roles: '{title: string, team: string, location: string, salary: string, type: string}[]?',
    perks: 'string[]?',
    url: 'string?',
    cta: 'string?',
  },
};

const clamp = (v) => Math.max(0, Math.min(1, v));
const inOut = (t) => {
  t = clamp(t);
  return t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2;
};
const easeIn = (t) => Math.pow(clamp(t), 2);
function brightness(c) {
  const h = String(c || '').replace('#', '');
  if (!/^[0-9a-f]{6}/i.test(h)) return 1;
  const [r, g, b] = [0, 2, 4].map((i) => parseInt(h.slice(i, i + 2), 16) / 255);
  return 0.299 * r + 0.587 * g + 0.114 * b;
}

const defaultRoles = [
  { title: 'Senior Product Designer', team: 'Design', location: 'Oslo or remote (EU)', salary: '€85k – €105k', type: 'Full-time' },
  { title: 'Staff Backend Engineer', team: 'Platform', location: 'Remote (EU)', salary: '€110k – €135k', type: 'Full-time' },
  { title: 'Developer Advocate', team: 'Growth', location: 'Berlin or remote', salary: '€75k – €92k', type: 'Full-time' },
  { title: 'Support Engineer', team: 'Customer', location: 'Oslo', salary: '€58k – €70k', type: 'Full-time' },
];

export default function FeedHiringRoles({
  tw,
  fit,
  frame,
  config,
  company = 'Ostrand',
  headline = 'We’re hiring',
  subline = 'Help 4,000 teams ship calmer software',
  roles = defaultRoles,
  perks = ['4-day summer weeks', 'Equity for everyone', '€2k learning budget'],
  url = 'ostrand.io/careers',
  cta = 'Apply',
}) {
  const c = config.colors;
  const hl = Math.abs(brightness(c.primary) - brightness(c.card)) > 0.25 ? 'primary' : 'foreground';
  const hlFg = hl === 'primary' ? 'primary-foreground' : 'background';
  const hlBg = Math.abs(brightness(c.primary) - brightness(c.background)) > 0.25 ? 'primary' : 'foreground';
  const list = roles.slice(0, 6);
  const n = list.length;
  const total = 9000;
  const step = total / n;
  const MOVE = 700;
  const ms = ((frame / 30) * 1000) % total;
  const k = Math.floor(ms / step);
  const local = ms - k * step;
  const phase = k + inOut((local - (step - MOVE)) / MOVE);

  const CW = 900;
  const CH = 470;
  const CX = 90;
  const CY = 470;

  const cards = list.map((r, i) => {
    let d = (((i - phase) % n) + n) % n;
    return { r, i, d };
  });
  // Back of the deck first; the card being thrown goes last (on top)
  const leaving = (d) => d > n - 1;
  const flying = (d) => leaving(d) && n - d < 0.7;
  cards.sort((a, b) => {
    if (flying(a.d)) return 1;
    if (flying(b.d)) return -1;
    const da = leaving(a.d) ? n : a.d;
    const db = leaving(b.d) ? n : b.d;
    return db - da;
  });

  const place = (d) => {
    if (leaving(d)) {
      const v = n - d; // 0 → 1 while it leaves
      const e = easeIn(v / 0.7);
      if (v < 0.7) return { x: -1200 * e, y: -60 * e, rot: -9 * e, s: 1, o: 1, ink: 1 };
      const back = Math.min(3, n - 1);
      const t = (v - 0.7) / 0.3;
      return { x: 0, y: -back * 36, rot: 0, s: 1 - back * 0.06, o: t, ink: 0 };
    }
    const s = Math.min(d, 3);
    return { x: 0, y: -s * 36, rot: 0, s: 1 - s * 0.06, o: d > 3 ? clamp(4 - d) : 1, ink: clamp(1 - s) };
  };

  return (
    <div style={tw('flex w-full h-full bg-background relative overflow-hidden')}>
      {/* Header */}
      <div style={{ ...tw('flex flex-col absolute'), left: 90, top: 88, width: 900 }}>
        <span style={fit(company, { width: 600, max: 30, min: 20, className: 'font-semibold text-muted-foreground' })}>{company}</span>
        <div style={{ ...tw('flex mt-2'), width: 900 }}>
          <span style={fit(headline, { width: 900, height: 140, lines: 1, max: 132, min: 60, className: 'font-bold tracking-tighter text-foreground', lineHeight: 1 })}>{headline}</span>
        </div>
        <div style={{ ...tw('flex mt-4'), width: 900 }}>
          <span style={fit(subline, { width: 900, lines: 1, max: 36, min: 22, className: 'text-muted-foreground' })}>{subline}</span>
        </div>
      </div>

      {/* Deck */}
      {cards.map(({ r, i, d }) => {
        const p = place(d);
        const front = d < 0.5 || leaving(d);
        return (
          <div
            key={i}
            style={{
              ...tw('flex flex-col absolute rounded-[36px] bg-card border border-border justify-between'),
              left: CX,
              top: CY,
              width: CW,
              height: CH,
              padding: 52,
              opacity: p.o,
              transform: `translate(${p.x}px, ${p.y}px) rotate(${p.rot}deg) scale(${p.s})`,
              transformOrigin: '50% 0%',
              boxShadow: front ? '0 30px 70px rgba(0,0,0,0.28)' : '0 10px 30px rgba(0,0,0,0.12)',
            }}
          >
            <div style={{ ...tw('flex items-center justify-between'), opacity: p.ink }}>
              <span style={fit(r.team, { width: 380, max: 28, min: 18, className: 'font-semibold text-muted-foreground' })}>{r.team}</span>
              <span style={tw('text-2xl text-muted-foreground')}>{`${i + 1} of ${n}`}</span>
            </div>
            <div style={{ ...tw('flex'), width: CW - 104, opacity: p.ink }}>
              <span style={fit(r.title, { width: CW - 104, height: 150, lines: 2, max: 72, min: 36, className: 'font-bold tracking-tight text-card-foreground text-balance', lineHeight: 1.04 })}>{r.title}</span>
            </div>
            <div style={{ ...tw('flex items-end justify-between'), opacity: p.ink }}>
              <div style={tw('flex flex-col gap-2')}>
                <span style={fit(r.location, { width: 520, max: 28, min: 18, className: 'text-card-foreground' })}>{r.location}</span>
                <span style={fit(`${r.salary} · ${r.type}`, { width: 520, max: 28, min: 18, className: 'text-muted-foreground' })}>{`${r.salary} · ${r.type}`}</span>
              </div>
              <div style={tw(`flex items-center gap-3 px-9 py-5 rounded-2xl bg-${hl}`)}>
                <span style={fit(cta, { width: 160, max: 28, min: 18, className: `font-bold text-${hlFg}` })}>{cta}</span>
                <svg width="22" height="22" viewBox="0 0 24 24">
                  <path d="M5 12 H18 M13 6 L19 12 L13 18" stroke={c[hlFg]} strokeWidth="3" fill="none" strokeLinecap="round" strokeLinejoin="round" />
                </svg>
              </div>
            </div>
          </div>
        );
      })}

      {/* Perks + link */}
      <div style={{ ...tw('flex flex-col absolute gap-5'), left: 90, top: 1000, width: 900 }}>
        {perks.slice(0, 3).map((p, i) => (
          <div key={i} style={tw('flex items-center gap-5')}>
            <svg width="30" height="30" viewBox="0 0 24 24">
              <path d="M4.5 12.5 L9.5 17.5 L19.5 6.5" stroke={c[hlBg]} strokeWidth="3.2" fill="none" strokeLinecap="round" strokeLinejoin="round" />
            </svg>
            <span style={fit(p, { width: 820, max: 32, min: 20, className: 'font-semibold text-foreground' })}>{p}</span>
          </div>
        ))}
      </div>
      <div style={{ ...tw('flex absolute items-center justify-between'), left: 90, top: 1214, width: 900, paddingTop: 26, borderTop: `2px solid ${c.border}` }}>
        <span style={fit(url, { width: 600, max: 32, min: 20, className: 'font-semibold text-foreground' })}>{url}</span>
        <span style={tw('text-2xl text-muted-foreground')}>{`${n} open roles`}</span>
      </div>
    </div>
  );
}
