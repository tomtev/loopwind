export const meta = {
  name: 'team-intro',
  description: 'One scene per team member, with avatars that swap and morph into a final group row',
  type: 'video',
  size: { width: 1200, height: 630 },
  // 2200 * 3 + 3000 - 600 * 3 (transition overlaps) = 7800ms
  video: { fps: 30, duration: 7.8 },
  props: {
    eyebrow: 'string?',
    title: 'string?',
    members: '{name: string, role: string, bio?: string, colors?: string[]}[]?',
  },
};

// Members without colors get a gradient from loopwind.json (primary, accent, a primary/foreground mix)
const defaultMembers = [
  { name: 'Maya Lindqvist', role: 'Head of Design', bio: 'Turns rough ideas into calm, clear interfaces.' },
  { name: 'Theo Okafor', role: 'Lead Engineer', bio: 'Keeps everything fast, tested and boring to deploy.' },
  { name: 'Priya Raman', role: 'Product Manager', bio: 'Talks to customers and decides what ships next.' },
];

// Colour helpers for the loopwind.json tokens (hex)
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

function brandPalette(c) {
  const accentOk = c.accent && Math.abs(brightness(c.accent) - brightness(c.background)) > 0.25;
  return [c.primary, accentOk ? c.accent : mix(c.primary, c.foreground, 0.6), mix(c.primary, c.foreground, 0.4)];
}

// Initials take whichever of background/foreground stands out more on the avatar
function inkOn(color, c) {
  const b = brightness(color);
  return Math.abs(b - brightness(c.background)) >= Math.abs(b - brightness(c.foreground)) ? c.background : c.foreground;
}

const initials = (name) =>
  name
    .split(/\s+/)
    .map((part) => part[0])
    .slice(0, 2)
    .join('')
    .toUpperCase();

// Gradient circle with initials. The circle itself morphs between scenes.
function Avatar({ tw, member, size, morph, dim = false }) {
  const [a, b] = member.colors;
  return (
    <div
      style={{
        ...tw(`flex items-center justify-center rounded-full morph-[${morph}]`),
        width: size,
        height: size,
        backgroundImage: `linear-gradient(135deg, ${a}, ${b})`,
        opacity: dim ? 0.55 : 1,
      }}
    >
      <span style={{ fontSize: size * 0.36, fontWeight: 700, color: member.ink, letterSpacing: -size * 0.01 }}>{initials(member.name)}</span>
    </div>
  );
}

const MINI = 56;

// Row of small avatars along the bottom; the current person's slot is an empty ring
function TeamRow({ tw, members, current, ring }) {
  return (
    <div style={{ ...tw('flex items-center gap-4'), position: 'absolute', bottom: 48, left: 0, width: 1200, justifyContent: 'center' }}>
      {members.map((m, i) =>
        i === current ? (
          <div key={i} style={{ display: 'flex', width: MINI, height: MINI, borderRadius: MINI / 2, border: `2px solid ${ring}` }} />
        ) : (
          <Avatar key={i} tw={tw} member={m} size={MINI} morph={`p-${i}`} dim />
        )
      )}
    </div>
  );
}

function PersonScene({ tw, members, index, eyebrow, ring }) {
  const m = members[index];
  return (
    <div style={tw('flex w-full h-full')}>
      <div style={{ ...tw('flex items-center gap-16'), position: 'absolute', top: 0, left: 120, height: 540 }}>
        {/* Big avatar: swaps places with its small copy in the row as people change */}
        <Avatar tw={tw} member={m} size={240} morph={`p-${index}`} />
        <div style={tw('flex flex-col items-start')}>
          <span style={tw('text-xl font-semibold text-muted-foreground uppercase tracking-widest ease-out enter-fade-in/200/450')}>
            {eyebrow}
          </span>
          <span style={tw('text-7xl font-bold text-foreground tracking-tight mt-3 ease-out enter-fade-in/300/500 enter-slide-left/300/500')}>
            {m.name}
          </span>
          <span style={tw('text-4xl font-medium text-foreground mt-3 opacity-80 ease-out enter-fade-in/450/500 enter-slide-left/450/500')}>
            {m.role}
          </span>
          {m.bio ? (
            <span style={{ ...tw('text-2xl text-muted-foreground mt-6 ease-out enter-fade-in/650/500'), maxWidth: 560 }}>{m.bio}</span>
          ) : null}
        </div>
      </div>
      <TeamRow tw={tw} members={members} current={index} ring={ring} />
    </div>
  );
}

export default function TeamIntro({
  scenes,
  eyebrow = 'Meet the team',
  title = 'The people behind Fernway',
  members: membersProp = defaultMembers,
  config,
}) {
  const c = config?.colors || {};
  const palette = brandPalette(c);
  const members = membersProp.map((m, i) => {
    const base = palette[i % palette.length];
    const colors = m.colors || [base, mix(base, '#ffffff', 0.3)];
    const ink = !m.colors && base === c.primary ? c['primary-foreground'] : inkOn(mix(colors[0], colors[1], 0.5), c);
    return { ...m, colors, ink };
  });
  const personScenes = members.map((_, index) => ({
    duration: 2200,
    transition: 'fade',
    morphDuration: 800,
    render: ({ tw }) => <PersonScene tw={tw} members={members} index={index} eyebrow={eyebrow} ring={c.border} />,
  }));

  return scenes(
    [
      ...personScenes,
      {
        // Group row: every avatar flies into place
        duration: 3000,
        transition: 'fade',
        morphDuration: 900,
        render: ({ tw }) => (
          <div style={tw('flex flex-col w-full h-full items-center justify-center')}>
            <span style={tw('text-5xl font-bold text-foreground tracking-tight mb-14 ease-out enter-fade-in/500/500 enter-slide-up/500/500')}>
              {title}
            </span>
            <div style={tw('flex gap-8')}>
              {members.map((m, i) => (
                <div key={i} style={{ ...tw('flex flex-col items-center'), width: 300 }}>
                  <Avatar tw={tw} member={m} size={150} morph={`p-${i}`} />
                  <span style={tw(`text-3xl font-bold text-foreground mt-6 ease-out enter-fade-in/${650 + i * 120}/450 enter-slide-up/${650 + i * 120}/450`)}>
                    {m.name}
                  </span>
                  <span style={tw(`text-2xl text-muted-foreground mt-2 ease-out enter-fade-in/${750 + i * 120}/450`)}>{m.role}</span>
                </div>
              ))}
            </div>
          </div>
        ),
      },
    ],
    { background: 'bg-background', loop: true, transitionDuration: 600 }
  );
}
