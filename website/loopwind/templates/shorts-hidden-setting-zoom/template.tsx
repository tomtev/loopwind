export const meta = {
  name: 'shorts-hidden-setting-zoom',
  description: 'A 9:16 "the one setting nobody uses" short: a dense settings screen sits under the hook, then the camera pushes in on one row while everything else dims, a finger flips its toggle on, and a card explains what it does with a before and after number. The camera pulls back out at the end so it loops. The rows and the highlighted setting are props.',
  type: 'video',
  size: { width: 1080, height: 1920 },
  video: { fps: 30, duration: 10 },
  props: {
    hook: 'string?',
    appName: 'string?',
    rows: {
      type: 'list',
      label: 'Rows',
      optional: true,
      min: 2,
      max: 10,
      item: { section: 'string', label: 'string', note: 'string?', value: 'string?', on: 'boolean?', highlight: 'boolean?' },
    },
    calloutTitle: 'string?',
    calloutBody: 'string?',
    beforeValue: 'string?',
    afterValue: 'string?',
    unit: 'string?',
  },
};

const FRAMES = 300;
const X = 72;
const W = 936;
const TOP = 470;
const HEAD = 110;
const SEC = 76;
const ROW = 118;

function rgb(c) {
  const h = String(c || '').replace('#', '');
  const f = h.length === 3 ? h.split('').map((x) => x + x).join('') : h.slice(0, 6);
  return [0, 2, 4].map((i) => parseInt(f.slice(i, i + 2), 16) || 0);
}
const brightness = (c) => {
  const [r, g, b] = rgb(c);
  return (0.299 * r + 0.587 * g + 0.114 * b) / 255;
};
const clamp = (x) => Math.max(0, Math.min(1, x));
const easeOut = (t) => 1 - Math.pow(1 - clamp(t), 3);
const easeIn = (t) => Math.pow(clamp(t), 2.4);
const house = (t) => {
  t = clamp(t);
  return t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2;
};
const back = (t) => {
  t = clamp(t);
  return 1 + 2.4 * Math.pow(t - 1, 3) + 1.4 * Math.pow(t - 1, 2);
};

const defaultRows = [
  { section: 'Notifications', label: 'Push notifications', note: 'On this device', on: true },
  { section: 'Notifications', label: 'Email updates', note: 'Product news and tips', on: true },
  { section: 'Notifications', label: 'Daily digest', note: 'Bundle everything into one summary', on: false, highlight: true },
  { section: 'Notifications', label: 'Quiet hours', value: '10 pm – 7 am' },
  { section: 'Workspace', label: 'Compact mode', on: false },
  { section: 'Workspace', label: 'Start of week', value: 'Monday' },
  { section: 'Workspace', label: 'Language', value: 'English' },
];

export default function ShortsHiddenSettingZoom({
  tw,
  fit,
  config,
  frame,
  pointer,
  hook = 'The one setting nobody turns on',
  appName = 'Settings',
  rows = defaultRows,
  calloutTitle = 'One message instead of forty',
  calloutBody = 'Every mention, comment and update, in one message at 9 am.',
  beforeValue = '43',
  afterValue = '1',
  unit = 'pings a day',
}) {
  const c = config.colors;
  const f = frame % FRAMES;
  const hl = Math.abs(brightness(c.primary) - brightness(c.card)) > 0.22 ? 'primary' : 'foreground';
  const hlFg = hl === 'primary' ? 'primary-foreground' : 'background';

  // Layout pass: where is every row, and which is the highlighted one
  let y = HEAD;
  let target = { y: HEAD + SEC + ROW / 2 };
  const sections = [];
  rows.slice(0, 10).forEach((r) => {
    const last = sections[sections.length - 1];
    if (last && last.title === r.section) last.rows.push(r);
    else sections.push({ title: r.section, rows: [r] });
  });
  const placed = sections.slice(0, 3).map((s) => {
    const sy = y;
    y += SEC;
    const rows = (s.rows || []).slice(0, 5).map((r) => {
      const ry = y;
      y += ROW;
      if (r.highlight) target = { y: ry + ROW / 2 };
      return { ...r, y: ry };
    });
    y += 24;
    return { ...s, y: sy, rows };
  });
  const H = y;

  const Z0 = 44;
  const Z1 = 92;
  const TAP = 112;
  const OUT0 = 254;
  const zoom = house((f - Z0) / (Z1 - Z0)) * (1 - house((f - OUT0) / 34));
  const S = 1 - 0.06 * zoom;
  // The highlighted row lifts out of the list and grows into a big card
  const lerp = (a, b, t) => a + (b - a) * t;
  const tRow = TOP + target.y - ROW / 2;
  const ZR = { y: lerp(tRow, 640, zoom), h: lerp(ROW, 250, zoom), x: lerp(X, X - 8, zoom), w: lerp(W, W + 16, zoom) };
  const tgt = rows.find((r) => r.highlight) || rows[0];
  const labelFs = lerp(fit(tgt.label, { width: 560, max: 36, min: 20, className: 'font-bold' }).fontSize, fit(tgt.label, { width: 600, max: 64, min: 28, className: 'font-bold' }).fontSize, zoom);
  const noteFs = lerp(tgt.note ? fit(tgt.note, { width: 600, max: 26, min: 16 }).fontSize : 26, tgt.note ? fit(tgt.note, { width: 640, max: 34, min: 18 }).fontSize : 34, zoom);
  const togS = lerp(1, 1.5, zoom);
  const flipped = f >= TAP + 2 && f < OUT0 + 30;
  const knob = flipped ? back((f - TAP - 2) / 10) : 0;
  const callout = easeOut((f - TAP - 12) / 16) * (1 - easeIn((f - OUT0 + 6) / 14));
  const hookIn = easeOut((f - 2) / 12) * (1 - 0.3 * zoom);
  const intro = easeOut(f / 8);
  const outro = easeIn((f - (FRAMES - 10)) / 10);

  const Toggle = ({ on, t = on ? 1 : 0 }) => (
    <div style={{ ...tw(`flex items-center rounded-full ${on ? `bg-${hl}` : 'bg-border'}`), width: 104, height: 60, padding: 6 }}>
      <div style={{ ...tw(`flex rounded-full ${on ? `bg-${hlFg}` : 'bg-muted-foreground'}`), width: 48, height: 48, transform: `translateX(${44 * t}px)` }} />
    </div>
  );

  const toggleX = X + W - 40 - 104 / 2;
  const toggleY = TOP + target.y;
  const scrToggleX = X + W - 40 - 30;
  const scrToggleY = 640 + 125;

  return (
    <div style={tw('flex w-full h-full bg-background relative overflow-hidden')}>
      <div style={{ ...tw('flex absolute w-full h-full'), opacity: intro * (1 - outro) }}>
        {/* Settings screen, with its own camera */}
        <div
          style={{
            ...tw('flex flex-col absolute rounded-[44px] bg-card overflow-hidden'),
            left: X,
            top: TOP,
            width: W,
            height: H,
            transform: `scale(${S})`,
            opacity: 1 - 0.55 * zoom,
            boxShadow: '0 30px 60px rgba(0,0,0,0.25)',
          }}
        >
          <div style={{ ...tw('flex items-center justify-between px-10 absolute'), left: 0, top: 0, width: W, height: HEAD, opacity: 1 - 0.6 * zoom }}>
            <span style={fit(appName, { width: 600, max: 48, min: 26, className: 'font-bold tracking-tight text-card-foreground' })}>{appName}</span>
            <svg width="40" height="40" viewBox="0 0 24 24">
              <circle cx="11" cy="11" r="6.5" stroke={c['muted-foreground']} strokeWidth="2" fill="none" />
              <path d="M16 16l4.5 4.5" stroke={c['muted-foreground']} strokeWidth="2" strokeLinecap="round" />
            </svg>
          </div>
          {placed.map((s, si) => (
            <div key={si} style={tw('flex')}>
              <span style={{ ...tw('absolute text-[28px] font-bold text-muted-foreground'), left: 40, top: s.y + 30, opacity: 1 - 0.6 * zoom }}>{s.title}</span>
              {s.rows.map((r, ri) => {
                const isT = !!r.highlight;
                const dim = isT ? 0 : 1 - 0.6 * zoom;
                return (
                  <div key={ri} style={{ ...tw('flex items-center absolute px-10'), left: 0, top: r.y, width: W, height: ROW, opacity: dim }}>
                    <div style={{ ...tw('flex absolute bg-border'), left: 40, right: 0, top: 0, height: 2, opacity: ri ? 1 : 0 }} />
                    <div style={tw('flex flex-col flex-1')}>
                      <span style={fit(r.label, { width: 560, max: 36, min: 20, className: 'font-bold text-card-foreground' })}>{r.label}</span>
                      {r.note ? <span style={fit(r.note, { width: 600, max: 26, min: 16, className: 'text-muted-foreground' })}>{r.note}</span> : null}
                    </div>
                    {r.value ? (
                      <div style={tw('flex items-center gap-3')}>
                        <span style={tw('text-[30px] text-muted-foreground')}>{r.value}</span>
                        <svg width="26" height="26" viewBox="0 0 24 24">
                          <path d="M9 6l6 6-6 6" stroke={c['muted-foreground']} strokeWidth="2.4" fill="none" strokeLinecap="round" strokeLinejoin="round" />
                        </svg>
                      </div>
                    ) : isT ? (
                      <Toggle on={flipped} t={knob} />
                    ) : (
                      <Toggle on={!!r.on} />
                    )}
                  </div>
                );
              })}
            </div>
          ))}
        </div>

        {/* The highlighted row, lifted out */}
        <div style={{ ...tw('flex items-center absolute px-10 rounded-[36px] bg-card'), left: ZR.x, top: ZR.y, width: ZR.w, height: ZR.h, boxShadow: `0 30px 70px rgba(0,0,0,${0.35 * zoom})` }}>
          <div style={tw('flex flex-col flex-1')}>
            <span style={{ fontSize: labelFs, fontWeight: 700, color: c['card-foreground'] }}>{tgt.label}</span>
            {tgt.note ? <span style={{ fontSize: noteFs, color: c['muted-foreground'] }}>{tgt.note}</span> : null}
          </div>
          <div style={{ ...tw('flex'), transform: `scale(${togS})`, transformOrigin: '100% 50%' }}>
            <Toggle on={flipped} t={knob} />
          </div>
        </div>

        {/* Hook */}
        <div style={{ ...tw('flex absolute items-end'), left: X, top: 190, width: W, height: 240, opacity: hookIn, transform: `translateY(${(1 - easeOut((f - 2) / 14)) * 30}px)` }}>
          <span style={fit(hook, { width: W, height: 240, lines: 2, max: 96, min: 44, className: 'font-bold tracking-tighter leading-tight text-foreground' })}>{hook}</span>
        </div>

        {/* Callout */}
        <div style={{ ...tw('flex flex-col absolute rounded-[40px] bg-card p-12'), left: X, top: 960, width: W, opacity: callout, transform: `translateY(${(1 - callout) * 60}px)`, boxShadow: '0 30px 60px rgba(0,0,0,0.3)' }}>
          <span style={fit(calloutTitle, { width: W - 96, max: 56, min: 28, className: 'font-bold tracking-tight text-card-foreground' })}>{calloutTitle}</span>
          <div style={{ ...tw('flex mt-3'), height: 110 }}>
            <span style={fit(calloutBody, { width: W - 96, height: 110, lines: 2, max: 36, min: 20, className: 'leading-snug text-muted-foreground' })}>{calloutBody}</span>
          </div>
          <div style={tw('flex items-center gap-6 mt-8')}>
            <span style={tw('text-[96px] font-bold tracking-tighter leading-none text-muted-foreground')}>{beforeValue}</span>
            <svg width="56" height="56" viewBox="0 0 24 24">
              <path d="M4 12h15M13 6l6 6-6 6" stroke={c['muted-foreground']} strokeWidth="2.4" fill="none" strokeLinecap="round" strokeLinejoin="round" />
            </svg>
            <span style={tw(`text-[96px] font-bold tracking-tighter leading-none text-${hl}`)}>{afterValue}</span>
            <span style={fit(unit, { width: 360, max: 34, min: 18, className: 'text-muted-foreground' })}>{unit}</span>
          </div>
        </div>

          <div style={{ ...tw('flex absolute w-full h-full'), left: 0, top: 0, opacity: easeOut((f - TAP + 24) / 8) * (1 - easeOut((f - TAP - 16) / 10)) }}>
            {pointer([
              { x: 900, y: 1500 },
              { x: 900, y: 1500, at: ((TAP - 24) / 30) * 1000 },
              { x: scrToggleX + 20, y: scrToggleY + 10, at: (TAP / 30) * 1000, click: true },
              { x: 940, y: 1560, at: ((TAP + 26) / 30) * 1000 },
            ], { type: 'touch', size: 64, color: c.foreground, outline: c.background })}
          </div>
      </div>
    </div>
  );
}
