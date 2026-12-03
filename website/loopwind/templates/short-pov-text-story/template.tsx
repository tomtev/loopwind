export const meta = {
  name: 'short-pov-text-story',
  description: 'A 9:16 POV short told in text-on-screen boxes: each beat of the story pops in as tight caption boxes above a laptop screen that plays along: a deploy bar fills to Deployed, alert notifications stack up, an error graph spikes, then a pointer clicks Roll back and the graph drops back to calm. Text stays clear of the bottom fifth and right edge where the app buttons sit',
  type: 'video',
  size: { width: 1080, height: 1920 },
  video: { fps: 30, duration: 9 },
  props: {
    beats: 'string[]?',
    service: 'string?',
    alerts: 'string[]?',
    rollback: 'string?',
    resolved: 'string?',
  },
};

const X0 = 64;
const SAFE_W = 930 - X0;

function rgb(c) {
  const h = String(c || '').replace('#', '');
  const f = h.length === 3 ? h.split('').map((x) => x + x).join('') : h.slice(0, 6);
  return [0, 2, 4].map((i) => parseInt(f.slice(i, i + 2), 16) || 0);
}
const lum = (c) => {
  const [r, g, b] = rgb(c);
  return (0.299 * r + 0.587 * g + 0.114 * b) / 255;
};
const clamp = (v) => Math.max(0, Math.min(1, v));
const out3 = (t) => 1 - Math.pow(1 - clamp(t), 3);
const in2 = (t) => Math.pow(clamp(t), 2.2);
const inOut = (t) => {
  t = clamp(t);
  return t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2;
};
const back = (t) => {
  t = clamp(t);
  return 1 + 2.4 * Math.pow(t - 1, 3) + 1.4 * Math.pow(t - 1, 2);
};

// Beat boundaries (ms)
const B = [0, 2200, 4300, 6300, 9000];

export default function ShortPovTextStory({
  tw,
  fit,
  config,
  frame,
  pointer,
  beats = ['POV: you deploy at\n4:59 on a Friday', '5:02pm. your phone\nstarts buzzing', 'the error graph\nlooks like this', 'one click.\nback to normal.'],
  service = 'billing-api',
  alerts = ['Error rate above 5%', 'p95 latency 2.4s', '38 failed checkouts'],
  rollback = 'Roll back',
  resolved = 'Rolled back in 41s',
}) {
  const c = config.colors;
  const hl = Math.abs(lum(c.primary) - lum(c.card)) > 0.25 ? c.primary : c.foreground;
  const hlFg = hl === c.primary ? c['primary-foreground'] : c.background;
  const ms = (frame / 30) * 1000;
  const beat = Math.max(0, B.findIndex((b, i) => ms >= b && ms < B[i + 1]));
  const local = ms - B[beat];
  const endFade = in2((ms - 8650) / 350);

  // Native text-on-screen: every line in its own tight box, popping in one after another
  const Boxes = ({ text, k }) => {
    const lines = String(text).split('\n');
    const size = Math.min(...lines.map((l) => fit(l, { width: SAFE_W - 64, lines: 1, max: 74, min: 36, className: 'font-bold tracking-tight' }).fontSize));
    const leave = k < beats.length - 1 ? in2((local - (B[k + 1] - B[k] - 160)) / 160) : 0;
    return (
      <div style={{ ...tw('flex flex-col items-center absolute'), left: X0, top: 300, width: SAFE_W, gap: 8, opacity: 1 - leave }}>
        {lines.map((l, i) => {
          const t = (local - 60 - i * 140) / 300;
          return (
            <div key={i} style={{ ...tw('flex px-7 py-3 rounded-2xl bg-foreground'), opacity: t < 0 ? 0 : 1, transform: `scale(${t < 0 ? 0.6 : 0.6 + 0.4 * back(t)})` }}>
              <span style={{ ...tw('font-bold tracking-tight text-background'), fontSize: size, lineHeight: 1.15 }}>{l}</span>
            </div>
          );
        })}
      </div>
    );
  };

  // ---- The laptop screen that plays along ----
  const SW = 900;
  const SH = 760;
  const sx = (1080 - SW) / 2 - 30;
  const sy = 660;
  const screenIn = out3((ms - 100) / 600);

  // Error-rate series: calm, spike, then calm again after the rollback
  const N = 40;
  const series = Array.from({ length: N }, (_, i) => {
    const calm = 0.12 + 0.05 * Math.sin(i * 1.7) + 0.03 * Math.cos(i * 3.1);
    const spike = i > 22 ? Math.min(1, (i - 22) / 6) * (0.72 + 0.06 * Math.sin(i * 2.3)) : 0;
    return calm + spike;
  });
  const after = series.map((v, i) => (i > 30 ? 0.12 + 0.04 * Math.sin(i * 1.7) : v));
  const drop = inOut((ms - (B[3] + 1050)) / 600);
  const draw = beat >= 3 ? 1 : out3((ms - B[2] - 200) / 1400);
  const gw = SW - 96;
  const gh = 400;
  const pts = series.map((v, i) => {
    const y = v + (after[i] - v) * drop;
    return [(i / (N - 1)) * gw, gh - y * gh * 0.9];
  });
  const shown = Math.max(2, Math.round(draw * N));
  const line = pts.slice(0, shown).map((p, i) => `${i ? 'L' : 'M'}${p[0].toFixed(1)},${p[1].toFixed(1)}`).join(' ');
  const area = `${line} L${pts[shown - 1][0].toFixed(1)},${gh} L0,${gh} Z`;

  const logs = ['> compiled 214 modules in 6.1s', '> migrations: nothing to run', '> health checks passed (3/3)'];
  const deploy = inOut((ms - 500) / 1200);
  const press = ms > B[3] + 900 && ms < B[3] + 1100 ? 0.94 : 1;

  const screen = (
    <div style={{ ...tw('flex flex-col absolute rounded-[36px] bg-card overflow-hidden'), left: sx, top: sy, width: SW, height: SH, opacity: screenIn, transform: `translateY(${(1 - screenIn) * 60}px)`, boxShadow: '0 40px 80px rgba(0,0,0,0.35)' }}>
      <div style={tw('flex items-center gap-3 px-8 h-16 bg-muted')}>
        {[0, 1, 2].map((k) => (
          <div key={k} style={tw('flex w-4 h-4 rounded-full bg-border')} />
        ))}
        <span style={tw('ml-4 text-2xl text-muted-foreground')}>{`${service} · production`}</span>
      </div>
      <div style={tw('flex flex-col flex-1 px-12 py-10 relative')}>
        {beat === 0 && (
          <div style={tw('flex flex-col')}>
            <span style={tw('text-3xl text-muted-foreground')}>{`$ deploy ${service} --prod`}</span>
            <div style={tw('flex mt-10 h-6 rounded-full bg-muted overflow-hidden')}>
              <div style={{ ...tw('flex h-6 rounded-full'), backgroundColor: hl, width: `${deploy * 100}%` }} />
            </div>
            <div style={tw('flex items-center justify-between mt-6')}>
              <span style={tw('text-3xl text-card-foreground')}>{deploy < 1 ? 'Building and uploading…' : 'Deployed'}</span>
              <span style={tw('text-3xl font-bold text-card-foreground')}>{`${Math.round(deploy * 100)}%`}</span>
            </div>
            <div style={{ ...tw('flex items-center gap-4 mt-12'), opacity: out3((ms - 1750) / 250) }}>
              <div style={{ ...tw('flex w-14 h-14 rounded-full items-center justify-center'), backgroundColor: hl }}>
                <svg width="32" height="32" viewBox="0 0 24 24"><path d="M5 12.5 L10 17.5 L19 7" stroke={hlFg} strokeWidth="3" fill="none" strokeLinecap="round" strokeLinejoin="round" /></svg>
              </div>
              <span style={tw('text-4xl font-bold text-card-foreground')}>Live. Laptop closed.</span>
            </div>
            <div style={tw('flex flex-col gap-3 mt-12')}>
              {logs.map((l, i) => (
                <span key={i} style={{ ...tw('text-2xl text-muted-foreground'), opacity: ms > 600 + i * 380 ? 1 : 0 }}>{l}</span>
              ))}
            </div>
          </div>
        )}
        {beat === 1 && (
          <div style={tw('flex flex-col gap-5')}>
            {alerts.slice(0, 3).map((a, i) => {
              const t = (local - 250 - i * 420) / 320;
              const shake = t > 0 && t < 1.6 ? Math.sin(t * 40) * 6 * (1 - t / 1.6) : 0;
              return (
                <div key={i} style={{ ...tw('flex items-center gap-6 px-7 py-6 rounded-3xl bg-muted'), opacity: t < 0 ? 0 : 1, transform: `translate(${shake}px, ${(1 - out3(t)) * -50}px)` }}>
                  <div style={{ ...tw('flex w-14 h-14 rounded-2xl items-center justify-center'), backgroundColor: hl }}>
                    <span style={{ ...tw('text-3xl font-bold'), color: hlFg }}>!</span>
                  </div>
                  <div style={tw('flex flex-col flex-1')}>
                    <span style={fit(a, { width: 560, lines: 1, max: 34, min: 20, className: 'font-bold text-card-foreground' })}>{a}</span>
                    <span style={tw('text-2xl text-muted-foreground')}>{`${service} · just now`}</span>
                  </div>
                </div>
              );
            })}
          </div>
        )}
        {beat >= 2 && (
          <div style={tw('flex flex-col')}>
            <div style={tw('flex items-baseline justify-between')}>
              <span style={tw('text-3xl text-muted-foreground')}>Error rate</span>
              <span style={{ ...tw('text-5xl font-bold'), color: drop > 0.5 ? c['card-foreground'] : hl }}>{`${(series[shown - 1] * 10 * (1 - drop) + 1.2 * drop).toFixed(1)}%`}</span>
            </div>
            <svg width={gw} height={gh} viewBox={`0 0 ${gw} ${gh}`} style={{ marginTop: 24 }}>
              <path d={area} fill={hl} fillOpacity="0.16" />
              <path d={line} stroke={hl} strokeWidth="6" fill="none" strokeLinejoin="round" strokeLinecap="round" />
            </svg>
            {beat === 3 && (
              <div style={{ ...tw('flex items-center justify-between mt-6'), opacity: out3(local / 300) }}>
                <div style={{ ...tw('flex px-10 py-4 rounded-2xl'), backgroundColor: hl, transform: `scale(${press})` }}>
                  <span style={{ ...tw('text-3xl font-bold'), color: hlFg }}>{rollback}</span>
                </div>
                <span style={{ ...tw('text-3xl font-bold text-card-foreground'), opacity: out3((local - 1600) / 300) }}>{resolved}</span>
              </div>
            )}
          </div>
        )}
      </div>
    </div>
  );

  return (
    <div style={tw('flex w-full h-full bg-background relative overflow-hidden')}>
      <div style={{ ...tw('flex absolute inset-0'), opacity: 1 - endFade }}>
        <Boxes text={beats[Math.min(beat, beats.length - 1)]} k={beat} />
        {screen}
        {beat === 3 &&
          pointer(
            [
              { x: 760, y: 1500 },
              { x: sx + 48 + 110, y: sy + 64 + 40 + 60 + 24 + gh + 24 + 40, at: B[3] + 900, click: true },
              { x: 700, y: 1500, at: B[3] + 1900 },
            ],
            { type: 'touch', size: 46, fade: true }
          )}
      </div>
    </div>
  );
}
