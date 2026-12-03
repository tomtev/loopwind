export const meta = {
  name: 'event-card',
  description: 'Light webinar or event card with the title, speakers and a calendar column with date, time and place. Colours come from loopwind.json',
  type: 'image',
  size: { width: 1200, height: 630 },
  props: {
    eventType: 'string?',
    title: 'string?',
    month: 'string?',
    day: 'string?',
    weekday: 'string?',
    time: 'string?',
    location: 'string?',
    speakers: { type: 'list', label: 'Speakers', optional: true, min: 1, max: 6, item: { name: 'string', role: 'string' } },
    host: 'string?',
    accent: 'string?',
  },
};

// Mix two hex colours: t=0 → a, t=1 → b (non-hex colours are returned as a)
function mix(a, b, t) {
  const p = (h) => {
    const x = String(h).replace('#', '');
    const f = x.length === 3 ? x.split('').map((v) => v + v).join('') : x;
    return /^[0-9a-f]{6}$/i.test(f) ? [0, 2, 4].map((i) => parseInt(f.slice(i, i + 2), 16)) : null;
  };
  const [x, y] = [p(a), p(b)];
  if (!x || !y) return a;
  return '#' + x.map((v, i) => Math.round(v + (y[i] - v) * t).toString(16).padStart(2, '0')).join('');
}

// Perceived brightness 0-1 of a hex colour (non-hex colours count as light)
function brightness(color) {
  const h = String(color || '').replace('#', '');
  if (!/^[0-9a-f]{3}([0-9a-f]{3})?$/i.test(h)) return 1;
  const f = h.length === 3 ? h.split('').map((x) => x + x).join('') : h;
  const [r, g, b] = [0, 2, 4].map((i) => parseInt(f.slice(i, i + 2), 16) / 255);
  return 0.299 * r + 0.587 * g + 0.114 * b;
}


// Light event card: title and speakers on the left, a calendar column on the right.
export default function EventCard({
  tw,
  eventType = 'Live webinar',
  title = 'Shipping AI features without breaking production',
  month = 'JAN',
  day = '14',
  weekday = 'Thursday',
  time = '17:00 CET',
  location = 'Online, free',
  speakers = [
    { name: 'Priya Natarajan', role: 'Staff engineer, Ledgerly' },
    { name: 'Tomas Brandt', role: 'Head of product, Ledgerly' },
  ],
  host = 'Ledgerly Sessions',
  accent,
  config,
}) {
  const c = config.colors;
  const INK = c.foreground;
  const MUTED = c['muted-foreground'];
  const SOFT = mix(c['muted-foreground'], c.background, 0.2);
  const LINE = c.border;
  // Accent: the prop, else primary when it stands out on the background, else the text colour
  accent = accent || (Math.abs(brightness(c.primary) - brightness(c.background)) > 0.25 ? c.primary : c.foreground);
  return (
    <div style={{ ...tw('flex w-full h-full'), backgroundColor: c.background, position: 'relative' }}>
      {/* Column rule */}
      <div style={{ display: 'flex', position: 'absolute', left: 816, top: 0, width: 1, height: 630, backgroundColor: LINE }} />

      {/* Left column */}
      <div style={{ display: 'flex', flexDirection: 'column', position: 'absolute', left: 64, top: 52, bottom: 52, width: 700 }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: 14 }}>
          <span style={{ fontSize: 22, fontWeight: 700, color: INK, letterSpacing: -0.4 }}>{host}</span>
          <div style={{ display: 'flex', width: 1, height: 16, backgroundColor: c.border }} />
          <div style={{ display: 'flex', alignItems: 'center', gap: 9 }}>
            <div style={{ display: 'flex', width: 8, height: 8, borderRadius: 4, backgroundColor: accent }} />
            <span style={{ fontSize: 20, color: MUTED }}>{eventType}</span>
          </div>
        </div>

        <div style={{ display: 'flex', flex: 1 }} />
        <span style={{ fontSize: 62, fontWeight: 700, color: INK, lineHeight: 1.03, letterSpacing: -2.6 }}>{title}</span>
        <div style={{ display: 'flex', flex: 1 }} />

        <div style={{ display: 'flex', height: 1, backgroundColor: LINE }} />
        <div style={{ display: 'flex', marginTop: 22 }}>
          {speakers.slice(0, 3).map((s) => (
            <div key={s.name} style={{ display: 'flex', flexDirection: 'column', width: 300 }}>
              <span style={{ fontSize: 21, fontWeight: 700, color: INK }}>{s.name}</span>
              <span style={{ fontSize: 18, color: SOFT, marginTop: 4 }}>{s.role}</span>
            </div>
          ))}
        </div>
      </div>

      {/* Calendar column */}
      <div style={{ display: 'flex', flexDirection: 'column', position: 'absolute', left: 856, right: 64, top: 52, bottom: 52 }}>
        <span style={{ fontSize: 22, fontWeight: 700, color: accent, letterSpacing: 2 }}>{month}</span>
        <span style={{ fontSize: 176, fontWeight: 700, color: INK, letterSpacing: -9, lineHeight: 0.92, marginTop: 14, marginLeft: -8 }}>{day}</span>
        <span style={{ fontSize: 24, color: MUTED, marginTop: 14 }}>{weekday}</span>

        <div style={{ display: 'flex', flex: 1 }} />

        {[
          { label: 'Time', value: time },
          { label: 'Where', value: location },
        ].map((r) => (
          <div key={r.label} style={{ display: 'flex', flexDirection: 'column' }}>
            <div style={{ display: 'flex', height: 1, backgroundColor: LINE }} />
            <div style={{ display: 'flex', justifyContent: 'space-between', paddingTop: 14, paddingBottom: 14 }}>
              <span style={{ fontSize: 18, color: SOFT }}>{r.label}</span>
              <span style={{ fontSize: 18, color: INK }}>{r.value}</span>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
