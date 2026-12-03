export const meta = {
  name: 'changelog-contributor-credits',
  description: 'Release credits that roll like the end of a film: the version title, then every contributor with initials avatars, names and pull request counts, grouped into sections, scrolling up past soft edges. The roll wraps around, so it loops.',
  type: 'video',
  size: { width: 1920, height: 1080 },
  video: { fps: 30, duration: 12 },
  props: {
    product: 'string?',
    version: 'string?',
    subtitle: 'string?',
    totals: 'string?',
    people: {
      type: 'list',
      label: 'Contributors',
      optional: true,
      min: 3,
      max: 36,
      item: { name: 'string', prs: 'number?', group: 'string?' },
    },
  },
};

function rgb(c) {
  const h = String(c || '').replace('#', '');
  const f = h.length === 3 ? h.split('').map((x) => x + x).join('') : h.slice(0, 6);
  return [0, 2, 4].map((i) => parseInt(f.slice(i, i + 2), 16) || 0);
}
function mix(a, b, t) {
  const [x, y] = [rgb(a), rgb(b)];
  return '#' + x.map((v, i) => Math.round(v + (y[i] - v) * t).toString(16).padStart(2, '0')).join('');
}
const brightness = (c) => {
  const [r, g, b] = rgb(c);
  return (0.299 * r + 0.587 * g + 0.114 * b) / 255;
};
const hexA = (c, a) => {
  const [r, g, b] = rgb(c);
  return `rgba(${r},${g},${b},${a})`;
};

const defaultPeople = [
  { name: 'Mara Lindqvist', prs: 48, group: 'Core team' },
  { name: 'Tobias Okafor', prs: 41, group: 'Core team' },
  { name: 'Sun-hee Park', prs: 37, group: 'Core team' },
  { name: 'Diego Ferreira', prs: 33, group: 'Core team' },
  { name: 'Anya Volkova', prs: 29, group: 'Core team' },
  { name: 'Felix Brandt', prs: 26, group: 'Core team' },
  { name: 'Priya Raman', prs: 14, group: 'Contributors' },
  { name: 'Jonas Weber', prs: 11, group: 'Contributors' },
  { name: 'Leila Haddad', prs: 9, group: 'Contributors' },
  { name: 'Owen McCarthy', prs: 8, group: 'Contributors' },
  { name: 'Hana Sato', prs: 7, group: 'Contributors' },
  { name: 'Mateo Rossi', prs: 6, group: 'Contributors' },
  { name: 'Ingrid Holm', prs: 5, group: 'Contributors' },
  { name: 'Kwame Asante', prs: 5, group: 'Contributors' },
  { name: 'Clara Novak', prs: 4, group: 'Contributors' },
  { name: 'Ravi Menon', prs: 4, group: 'Contributors' },
  { name: 'Elif Demir', prs: 3, group: 'Contributors' },
  { name: 'Noah Bergström', prs: 3, group: 'Contributors' },
  { name: 'Yuki Tanaka', prs: 1, group: 'First contributions' },
  { name: 'Sofia Marquez', prs: 1, group: 'First contributions' },
  { name: 'Ben Achterberg', prs: 1, group: 'First contributions' },
  { name: 'Amara Diallo', prs: 1, group: 'First contributions' },
  { name: 'Lukas Meyer', prs: 1, group: 'First contributions' },
  { name: 'Zoe Chen', prs: 1, group: 'First contributions' },
];

const initials = (n) =>
  String(n || '')
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((w) => w[0].toUpperCase())
    .join('');

export default function ChangelogContributorCredits({
  tw,
  fit,
  progress,
  config,
  product = 'Lumen',
  version = 'Lumen 3.0',
  subtitle = 'Made by these people. Thank you.',
  totals = '24 contributors · 318 pull requests',
  people = defaultPeople,
}) {
  const c = config.colors;
  const hl = Math.abs(brightness(c.primary) - brightness(c.background)) > 0.2 ? c.primary : c.foreground;
  const hlFg = hl === c.primary ? c['primary-foreground'] : c.background;

  // Group in order of first appearance
  const groups = [];
  people.slice(0, 36).forEach((p) => {
    const g = p.group || 'Contributors';
    let k = groups.find((x) => x.name === g);
    if (!k) groups.push((k = { name: g, people: [] }));
    k.people.push(p);
  });

  const COLS = 3;
  const COLW = 440;
  const ROWH = 124;
  const HEAD = 96;
  const GAP = 70;
  const TITLE = 460;
  const TAIL = 180;
  const H = TITLE + groups.reduce((s, g) => s + HEAD + Math.ceil(g.people.length / COLS) * ROWH + GAP, 0) + TAIL;
  const offset = progress * H;
  const avatarFills = [mix(c.background, c.foreground, 0.16), mix(c.background, c.foreground, 0.24), mix(c.background, c.foreground, 0.1)];

  const Roll = () => (
    <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', width: COLS * COLW, height: H }}>
      <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', height: TITLE, width: COLS * COLW }}>
        <span style={fit(version, { width: COLS * COLW, max: 150, min: 60, className: 'font-bold tracking-tighter text-foreground text-center', lineHeight: 1 })}>{version}</span>
        <span style={{ ...fit(subtitle, { width: 900, max: 34, min: 18, className: 'text-muted-foreground text-center' }), marginTop: 22 }}>{subtitle}</span>
      </div>
      {groups.map((g, gi) => (
        <div key={gi} style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', width: COLS * COLW, marginBottom: GAP }}>
          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', height: HEAD, width: COLS * COLW, gap: 24 }}>
            <div style={{ display: 'flex', width: 60, height: 2, backgroundColor: mix(c.background, c.foreground, 0.18) }} />
            <span style={fit(g.name, { width: 600, max: 34, min: 16, className: 'font-bold text-muted-foreground' })}>{g.name}</span>
            <div style={{ display: 'flex', width: 60, height: 2, backgroundColor: mix(c.background, c.foreground, 0.18) }} />
          </div>
          <div style={{ display: 'flex', flexWrap: 'wrap', width: COLS * COLW }}>
            {g.people.map((p, i) => {
              const lead = gi === 0;
              const fill = lead ? hl : avatarFills[(i + gi) % 3];
              const ink = lead ? hlFg : c.foreground;
              return (
                <div key={i} style={{ display: 'flex', alignItems: 'center', gap: 22, width: COLW, height: ROWH, paddingLeft: 30 }}>
                  <div style={{ display: 'flex', width: 80, height: 80, borderRadius: 40, backgroundColor: fill, alignItems: 'center', justifyContent: 'center' }}>
                    <span style={{ fontSize: 30, fontWeight: 700, color: ink }}>{initials(p.name)}</span>
                  </div>
                  <div style={{ display: 'flex', flexDirection: 'column' }}>
                    <span style={fit(p.name, { width: 300, max: 32, min: 16, className: 'font-bold text-foreground' })}>{p.name}</span>
                    {p.prs ? <span style={{ fontSize: 22, color: c['muted-foreground'], marginTop: 4 }}>{`${p.prs} pull request${p.prs === 1 ? '' : 's'}`}</span> : null}
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      ))}
      <div style={{ display: 'flex', height: TAIL }} />
    </div>
  );

  return (
    <div style={tw('flex w-full h-full bg-background relative overflow-hidden')}>
      {/* Rolling credits, drawn twice so the roll wraps */}
      <div style={{ display: 'flex', flexDirection: 'column', position: 'absolute', left: (1920 - COLS * COLW) / 2, top: 140 - offset }}>
        <Roll />
        <Roll />
      </div>
      {/* Soft edges */}
      <div style={{ display: 'flex', position: 'absolute', left: 0, top: 0, width: 1920, height: 260, backgroundImage: `linear-gradient(to bottom, ${hexA(c.background, 1)} 35%, ${hexA(c.background, 0)})` }} />
      <div style={{ display: 'flex', position: 'absolute', left: 0, bottom: 0, width: 1920, height: 260, backgroundImage: `linear-gradient(to top, ${hexA(c.background, 1)} 35%, ${hexA(c.background, 0)})` }} />
      {/* Fixed corners */}
      <div style={{ ...tw('flex items-center gap-4 absolute'), left: 80, top: 64 }}>
        <div style={{ display: 'flex', width: 36, height: 36, borderRadius: 10, backgroundColor: c.foreground, alignItems: 'center', justifyContent: 'center' }}>
          <div style={{ display: 'flex', width: 14, height: 14, borderRadius: 7, backgroundColor: hl }} />
        </div>
        <span style={fit(product, { width: 400, max: 28, min: 16, className: 'font-bold text-foreground' })}>{product}</span>
      </div>
      <div style={{ ...tw('flex absolute justify-end'), right: 80, bottom: 64, width: 800 }}>
        <span style={fit(totals, { width: 800, max: 24, min: 14, className: 'text-muted-foreground text-right' })}>{totals}</span>
      </div>
    </div>
  );
}
