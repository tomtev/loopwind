export const meta = {
  name: 'launch-recap-video',
  description: 'Five days, five launches: one launch per day with a week strip, the week in numbers and a CTA',
  type: 'video',
  size: { width: 1200, height: 630 },
  // 2600 + (8600 − 600) + (3200 − 600) + (2800 − 600) = 15400ms
  video: { fps: 30, duration: 15.4 },
  props: {
    product: 'string?',
    edition: 'string?',
    dates: 'string?',
    launches: '{day: string, title: string, text: string, tag?: string}[]?',
    stats: '{value: number, decimals?: number, suffix?: string, label: string}[]?',
    url: 'string?',
  },
};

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

// Palette from loopwind.json. Designed dark: the darker of background/foreground is the canvas, primary the accent.
let INK, BONE, MUTED, RULE, DONE, ACCENT;
function setBrand(c) {
  const [canvas, ink] = brightness(c.background) <= brightness(c.foreground) ? [c.background, c.foreground] : [c.foreground, c.background];
  // primary unless it is too close to the canvas, then the text color
  const hl = Math.abs(brightness(c.primary) - brightness(canvas)) > 0.25 ? c.primary : ink;
  INK = canvas;
  BONE = ink;
  MUTED = mix(canvas, ink, 0.55);
  RULE = mix(canvas, ink, 0.14);
  DONE = mix(canvas, ink, 0.4);
  ACCENT = hl;
}

const defaultLaunches = [
  { day: 'Mon', title: 'Branching for every database', text: 'Copy production in two seconds, test on real data, throw it away.', tag: 'Generally available' },
  { day: 'Tue', title: 'Restore to any second', text: 'Point-in-time recovery for the last 30 days, on every plan.', tag: 'All plans' },
  { day: 'Wed', title: 'Read replicas in 14 regions', text: 'Put reads next to your users. Writes still go to one primary.', tag: 'Beta' },
  { day: 'Thu', title: 'Query insights', text: 'The ten slowest queries this week, and the index that fixes them.', tag: 'Generally available' },
  { day: 'Fri', title: 'Quarry CLI 2.0', text: 'Migrations, seeds and branches from one command, in any CI.', tag: 'Open source' },
];

const defaultStats = [
  { value: 12480, label: 'new workspaces' },
  { value: 318, label: 'pull requests merged' },
  { value: 4.2, decimals: 1, suffix: 'M', label: 'docs page views' },
];

const clamp = (v: number) => Math.max(0, Math.min(1, v));
const inOut = (t: number) => (t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2);

function Mark({ size = 22 }) {
  // A cut block: square with a corner notch
  return (
    <div style={{ display: 'flex', position: 'relative', width: size, height: size, backgroundColor: BONE, borderRadius: size * 0.12 }}>
      <div style={{ display: 'flex', position: 'absolute', right: 0, top: 0, width: size * 0.45, height: size * 0.45, backgroundColor: ACCENT }} />
    </div>
  );
}

export default function LaunchRecapVideo({
  scenes,
  product = 'Quarry',
  edition = 'Launch Week 03',
  dates = '17 – 21 November',
  launches = defaultLaunches,
  stats = defaultStats,
  url = 'quarry.dev/launch-week',
  config,
}) {
  setBrand(config?.colors || {});
  const DAY = 1600;
  const LEAD = 600;
  const daysMs = LEAD + launches.length * DAY;

  const Top = ({ tw }) => (
    <div style={tw('flex items-center justify-between')}>
      <div style={tw('flex items-center gap-3')}>
        <Mark />
        <span style={{ fontSize: 19, fontWeight: 700, color: BONE, letterSpacing: -0.3 }}>{product}</span>
      </div>
      <span style={{ fontSize: 15, fontWeight: 700, color: MUTED, letterSpacing: 2.4 }}>{`${edition} · RECAP`.toUpperCase()}</span>
    </div>
  );

  return scenes(
    [
      {
        // 1. Title card: the week as five blocks
        duration: 2600,
        render: ({ tw, progress, durationMs }) => {
          const ms = progress * durationMs;
          return (
            <div style={tw('flex flex-col w-full h-full px-[80px] py-[56px] ease-in-out exit-fade-out/2000/600')}>
              <div style={tw('flex flex-col ease-out enter-fade-in/0/500')}>
                <Top tw={tw} />
              </div>
              <div style={tw('flex flex-col flex-1 justify-center')}>
                <span style={{ ...tw('ease-out enter-fade-in/150/500'), fontSize: 18, fontWeight: 700, color: ACCENT, letterSpacing: 3 }}>
                  {`${edition} · ${dates}`.toUpperCase()}
                </span>
                <div style={tw('flex flex-col mt-4')}>
                  <span style={{ ...tw('ease-out-cubic enter-fade-in-up/250/700'), fontSize: 104, fontWeight: 700, color: BONE, letterSpacing: -4.5, lineHeight: 1 }}>
                    {`${launches.length} days,`}
                  </span>
                  <span style={{ ...tw('ease-out-cubic enter-fade-in-up/400/700'), fontSize: 104, fontWeight: 700, color: BONE, letterSpacing: -4.5, lineHeight: 1.02 }}>
                    {`${launches.length} launches.`}
                  </span>
                </div>
              </div>
              <div style={tw('flex gap-3')}>
                {launches.map((l, i) => {
                  const f = inOut(clamp((ms - 800 - i * 140) / 450));
                  return (
                    <div key={i} style={tw('flex flex-col flex-1')}>
                      <div style={{ display: 'flex', height: 6, backgroundColor: RULE }}>
                        <div style={{ display: 'flex', width: `${f * 100}%`, height: 6, backgroundColor: ACCENT }} />
                      </div>
                      <span style={{ ...tw(`ease-out enter-fade-in/${850 + i * 140}/400`), fontSize: 16, color: MUTED, marginTop: 10 }}>{l.day}</span>
                    </div>
                  );
                })}
              </div>
            </div>
          );
        },
      },
      {
        // 2. One launch per day, with the week's progress along the bottom
        duration: daysMs,
        render: ({ tw, progress, durationMs }) => {
          const ms = progress * durationMs;
          const active = Math.min(launches.length - 1, Math.max(0, Math.floor((ms - LEAD) / DAY)));
          return (
            <div style={tw(`flex flex-col w-full h-full px-[80px] py-[56px] ease-in-out exit-fade-out/${durationMs - 600}/600`)}>
              <Top tw={tw} />
              <div style={tw('flex flex-1 relative')}>
                {launches.map((l, i) => {
                  const at = LEAD + i * DAY;
                  const last = i === launches.length - 1;
                  const out = last ? '' : `exit-fade-out/${at + DAY - 260}/260`;
                  return (
                    <div key={i} style={tw('flex flex-col absolute inset-0 justify-center')}>
                      <div style={tw(`flex items-center gap-4 ease-out enter-fade-in/${at}/350 ${out}`)}>
                        <span style={{ fontSize: 18, fontWeight: 700, color: ACCENT, letterSpacing: 2.4 }}>{`DAY ${i + 1}`}</span>
                        <div style={{ display: 'flex', width: 28, height: 1, backgroundColor: MUTED }} />
                        <span style={{ fontSize: 18, color: MUTED }}>{l.day}</span>
                      </div>
                      <span style={{ ...tw(`ease-out-cubic enter-fade-in-up/${at + 40}/500 ${out}`), fontSize: 72, fontWeight: 700, color: BONE, letterSpacing: -3, lineHeight: 1.02, marginTop: 18, maxWidth: 980 }}>
                        {l.title}
                      </span>
                      <div style={tw(`flex items-center gap-5 mt-6 ease-out enter-fade-in/${at + 200}/450 ${out}`)}>
                        <span style={{ fontSize: 24, color: MUTED, letterSpacing: -0.3 }}>{l.text}</span>
                      </div>
                      {l.tag && (
                        <div style={tw(`flex mt-6 ease-out enter-fade-in/${at + 300}/450 ${out}`)}>
                          <div style={{ display: 'flex', padding: '5px 12px', borderRadius: 6, border: `1px solid ${RULE}` }}>
                            <span style={{ fontSize: 15, color: BONE }}>{l.tag}</span>
                          </div>
                        </div>
                      )}
                    </div>
                  );
                })}
              </div>
              {/* Week strip: each day's bar fills while it's on screen */}
              <div style={tw('flex gap-3')}>
                {launches.map((l, i) => {
                  const f = clamp((ms - LEAD - i * DAY) / DAY);
                  const on = i === active;
                  return (
                    <div key={i} style={tw('flex flex-col flex-1')}>
                      <div style={{ display: 'flex', height: 6, backgroundColor: RULE }}>
                        <div style={{ display: 'flex', width: `${(i < active ? 1 : on ? f : 0) * 100}%`, height: 6, backgroundColor: i < active ? DONE : ACCENT }} />
                      </div>
                      <span style={{ fontSize: 16, color: on ? BONE : MUTED, fontWeight: on ? 700 : 400, marginTop: 10 }}>{l.day}</span>
                    </div>
                  );
                })}
              </div>
            </div>
          );
        },
      },
      {
        // 3. The week in numbers
        duration: 3200,
        render: ({ tw, count }) => (
          <div style={tw('flex flex-col w-full h-full px-[80px] py-[56px] ease-in-out exit-fade-out/2600/600')}>
            <Top tw={tw} />
            <div style={tw('flex flex-col flex-1 justify-center')}>
              <span style={{ ...tw('ease-out-cubic enter-fade-in-up/100/600'), fontSize: 44, fontWeight: 700, color: BONE, letterSpacing: -1.6 }}>The week in numbers</span>
              <div style={tw('flex mt-10')}>
                {stats.map((s, i) => (
                  <div key={i} style={tw('flex flex-1')}>
                    <div style={{ ...tw(`flex ease-out enter-fade-in/${200 + i * 120}/400`), width: 1, backgroundColor: RULE, marginRight: 28 }} />
                    <div style={tw(`flex flex-col ease-out enter-fade-in/${250 + i * 120}/500`)}>
                      <div style={{ display: 'flex', fontSize: 76, fontWeight: 700, color: i === 0 ? ACCENT : BONE, letterSpacing: -3, lineHeight: 1 }}>
                        {count(s.value, { start: 300 + i * 150, duration: 1600, decimals: s.decimals || 0, suffix: s.suffix || '' })}
                      </div>
                      <span style={{ fontSize: 20, color: MUTED, marginTop: 12 }}>{s.label}</span>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </div>
        ),
      },
      {
        // 4. Where to catch up
        duration: 2800,
        render: ({ tw, progress, durationMs }) => {
          const ms = progress * durationMs;
          const line = inOut(clamp((ms - 900) / 700));
          return (
            <div style={tw('flex flex-col w-full h-full items-center justify-center ease-in-out exit-fade-out/2200/600')}>
              <div style={tw('flex ease-out enter-fade-in/350/500')}>
                <Mark size={44} />
              </div>
              <span style={{ ...tw('ease-out-cubic enter-fade-in-up/450/600'), fontSize: 64, fontWeight: 700, color: BONE, letterSpacing: -2.6, marginTop: 34 }}>
                Catch up on every launch
              </span>
              <div style={tw('flex flex-col items-center mt-5 ease-out enter-fade-in/700/500')}>
                <span style={{ fontSize: 26, color: BONE }}>{url}</span>
                <div style={{ display: 'flex', width: 300 * line, height: 3, backgroundColor: ACCENT, marginTop: 10 }} />
              </div>
            </div>
          );
        },
      },
    ],
    {
      loop: true,
      transition: 'fade',
      transitionDuration: 600,
      background: () => <div style={{ display: 'flex', width: '100%', height: '100%', backgroundColor: INK }} />,
    }
  );
}
