export const meta = {
  name: 'changelog-release-train',
  description: 'A release train: an engine carrying the version pulls carriages loaded with the release’s features along a track, stopping at each station (merged, nightly, beta, release candidate, stable). Each station lights up and shows its date as the train arrives, and the headline names the current stop. The train leaves on the right and the track resets, so it loops.',
  type: 'video',
  size: { width: 1920, height: 1080 },
  video: { fps: 30, duration: 11 },
  props: {
    product: 'string?',
    version: 'string?',
    nowLabel: 'string?',
    stations: { type: 'list', label: 'Stations', optional: true, min: 2, max: 6, item: { name: 'string', date: 'string?' } },
    cargo: { type: 'list', label: 'Carriages', optional: true, min: 1, max: 3, item: 'string' },
  },
};

const clamp = (v) => Math.max(0, Math.min(1, v));
const easeOut = (t) => 1 - Math.pow(1 - clamp(t), 3);
const inOut = (t) => {
  t = clamp(t);
  return t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2;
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

const defaultStations = [
  { name: 'Merged', date: 'Nov 4' },
  { name: 'Nightly', date: 'Nov 6' },
  { name: 'Beta', date: 'Nov 13' },
  { name: 'Release candidate', date: 'Nov 24' },
  { name: 'Stable', date: 'Dec 3' },
];

export default function ChangelogReleaseTrain({
  tw,
  fit,
  frame,
  config,
  product = 'Driftwood',
  version = 'v8.2',
  nowLabel = 'Now at',
  stations = defaultStations,
  cargo = ['Live cursors', 'Offline sync', 'Page history'],
}) {
  const c = config.colors;
  const hl = Math.abs(brightness(c.primary) - brightness(c.background)) > 0.2 ? c.primary : c.foreground;
  const hlFg = hl === c.primary ? c['primary-foreground'] : c.background;
  const ms = (frame / 30) * 1000;
  const W = 1920;
  const list = stations.slice(0, 6);
  const n = list.length;
  const X0 = 300;
  const X1 = W - 200;
  const sx = (i) => (n === 1 ? (X0 + X1) / 2 : X0 + ((X1 - X0) * i) / (n - 1));
  const TRACK_Y = 690;

  // Train sizes
  const ENGINE = 400;
  const CAR = 340;
  const GAPC = 18;
  const cars = cargo.slice(0, 3);
  const trainLen = ENGINE + cars.length * (CAR + GAPC);

  // Timeline: arrive at station i at A(i), dwell, travel
  const ENTER = 300;
  const FIRST = 1500;
  const LEG = Math.min(1100, 6000 / Math.max(1, n - 1)) ;
  const DWELL = 500;
  const A = (i) => FIRST + i * (LEG + DWELL);
  const lastArrive = A(n - 1);
  const LEAVE = lastArrive + 700;
  const GONE = LEAVE + 1300;
  const RESET = GONE + 150;
  const reset = inOut((ms - RESET) / 500);

  let front;
  let at = -1; // index of the station the train is at or last passed
  if (ms < FIRST) {
    front = -60 + (sx(0) + 60) * inOut((ms - ENTER) / (FIRST - ENTER));
    if (ms < ENTER) front = -60;
  } else if (ms < LEAVE) {
    let i = 0;
    while (i < n - 1 && ms >= A(i + 1)) i++;
    at = i;
    const dep = A(i) + DWELL;
    front = i < n - 1 && ms > dep ? sx(i) + (sx(i + 1) - sx(i)) * inOut((ms - dep) / LEG) : sx(i);
  } else {
    at = n - 1;
    front = sx(n - 1) + (W + trainLen + 80 - sx(n - 1)) * Math.pow(clamp((ms - LEAVE) / (GONE - LEAVE)), 2.1);
  }
  const prevFront = front; // wheel rotation uses distance
  const wheelAngle = (front / 18) * (180 / Math.PI) * 0.3;
  const reached = (i) => ms >= A(i) - 60;
  const current = list[Math.max(0, at)];

  const rail = mix(c.background, c.foreground, 0.22);
  const tie = mix(c.background, c.foreground, 0.1);
  const carBody = mix(c.background, c.foreground, 0.1);

  const Wheel = ({ x }) => (
    <div style={{ display: 'flex', position: 'absolute', left: x - 22, top: 116, width: 48, height: 48, borderRadius: 24, backgroundColor: c.background, border: `6px solid ${rail}`, alignItems: 'center', justifyContent: 'center', transform: `rotate(${wheelAngle}deg)` }}>
      <div style={{ display: 'flex', width: 26, height: 4, backgroundColor: rail }} />
    </div>
  );

  // Headline swaps with the station
  const swapAt = at >= 0 ? A(at) : 0;
  const swap = easeOut((ms - swapAt) / 400);

  return (
    <div style={tw('flex w-full h-full bg-background relative overflow-hidden')}>
      {/* Header */}
      <div style={{ ...tw('flex flex-col absolute'), left: 140, top: 110 }}>
        <span style={fit(product, { width: 700, max: 34, min: 18, className: 'font-bold text-muted-foreground' })}>{product}</span>
        <div style={{ display: 'flex', alignItems: 'baseline', gap: 36, marginTop: 10 }}>
          <span style={fit(version, { width: 520, max: 150, min: 70, className: 'font-bold tracking-tighter text-foreground', lineHeight: 1 })}>{version}</span>
        </div>
      </div>
      <div style={{ ...tw('flex flex-col absolute items-end'), right: 140, top: 140, width: 900, opacity: (at >= 0 ? swap : 0) * (1 - reset) }}>
        <span style={fit(nowLabel, { width: 400, max: 34, min: 18, className: 'text-muted-foreground' })}>{nowLabel}</span>
        <div style={{ display: 'flex', marginTop: 10, transform: `translateY(${(1 - swap) * 18}px)` }}>
          <span style={{ ...fit(current.name, { width: 900, max: 96, min: 40, className: 'font-bold tracking-tighter', lineHeight: 1 }), color: hl }}>{current.name}</span>
        </div>
      </div>

      {/* Track */}
      <div style={{ display: 'flex', position: 'absolute', left: 0, top: TRACK_Y + 4, width: W, height: 26 }}>
        {Array.from({ length: 49 }).map((_, k) => (
          <div key={k} style={{ display: 'flex', position: 'absolute', left: k * 40, top: 0, width: 14, height: 26, borderRadius: 3, backgroundColor: tie }} />
        ))}
      </div>
      <div style={{ display: 'flex', position: 'absolute', left: 0, top: TRACK_Y + 10, width: W, height: 6, borderRadius: 3, backgroundColor: rail }} />

      {/* Stations */}
      {list.map((s, i) => {
        const r = reached(i) ? easeOut((ms - A(i) + 60) / 380) * (1 - reset) : 0;
        const x = sx(i);
        return (
          <div key={i} style={{ display: 'flex', position: 'absolute', left: x - 150, top: TRACK_Y + 60, width: 300, flexDirection: 'column', alignItems: 'center' }}>
            <div style={{ display: 'flex', width: 4, height: 40, backgroundColor: mix(rail, hl, r) }} />
            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', width: 40, height: 40, borderRadius: 20, backgroundColor: mix(mix(c.background, c.foreground, 0.12), hl, r), marginTop: 6 }}>
              <svg width="22" height="22" viewBox="0 0 24 24"><path d="M5 12.5 L10 17 L19 7.5" stroke={hlFg} strokeWidth="3.2" fill="none" strokeLinecap="round" strokeLinejoin="round" strokeDasharray="24" strokeDashoffset={24 * (1 - r)} /></svg>
            </div>
            <span style={{ ...fit(s.name, { width: 280, max: 30, min: 16, className: 'font-bold tracking-tight' }), color: mix(c['muted-foreground'], c.foreground, r), marginTop: 18, textAlign: 'center' }}>{s.name}</span>
            <span style={{ fontSize: 24, color: c['muted-foreground'], marginTop: 6, opacity: r }}>{s.date || ' '}</span>
          </div>
        );
      })}

      {/* Train */}
      <div style={{ display: 'flex', position: 'absolute', left: front - trainLen, top: TRACK_Y - 156, width: trainLen, height: 176 }}>
        {cars.map((name, k) => {
          const left = k * (CAR + GAPC);
          return (
            <div key={k} style={{ display: 'flex', position: 'absolute', left, top: 0, width: CAR, height: 176 }}>
              <div style={{ display: 'flex', position: 'absolute', left: 0, top: 0, width: CAR, height: 134, borderRadius: 20, backgroundColor: carBody, alignItems: 'center', padding: '0 26px' }}>
                <span style={fit(name, { width: CAR - 52, lines: 2, max: 34, min: 16, className: 'font-bold tracking-tight text-foreground', lineHeight: 1.1 })}>{name}</span>
              </div>
              <Wheel x={60} />
              <Wheel x={CAR - 60} />
              <div style={{ display: 'flex', position: 'absolute', left: CAR, top: 84, width: GAPC, height: 8, backgroundColor: rail }} />
            </div>
          );
        })}
        {/* Engine */}
        <div style={{ display: 'flex', position: 'absolute', left: cars.length * (CAR + GAPC), top: 0, width: ENGINE, height: 176 }}>
          <div style={{ display: 'flex', position: 'absolute', left: 0, top: 0, width: ENGINE, height: 134, borderRadius: '20px 64px 20px 20px', backgroundColor: hl, alignItems: 'center', padding: '0 30px', boxShadow: '0 20px 40px rgba(0,0,0,0.25)' }}>
            <span style={fit(version, { width: ENGINE - 140, max: 60, min: 22, className: 'font-bold tracking-tight', style: { color: hlFg } })}>{version}</span>
          </div>
          <div style={{ display: 'flex', position: 'absolute', right: 46, top: 26, width: 74, height: 48, borderRadius: 10, backgroundColor: hlFg, opacity: 0.22 }} />
          <Wheel x={70} />
          <Wheel x={ENGINE - 80} />
        </div>
      </div>
    </div>
  );
}
