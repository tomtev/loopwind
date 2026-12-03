export const meta = {
  name: 'changelog-mobile-update-sheet',
  description: 'A mobile app update: on a phone, an update sheet slides up over the app with the version, size and what is new, a finger taps Update, the button fills as the download runs and turns into a done state, then the sheet slides away again, so it loops.',
  type: 'video',
  size: { width: 1080, height: 1350 },
  video: { fps: 30, duration: 9 },
  props: {
    title: 'string?',
    app: 'string?',
    version: 'string?',
    size: 'string?',
    heading: 'string?',
    notes: 'string[]?',
    button: 'string?',
    updating: 'string?',
    done: 'string?',
  },
};

const clamp = (v) => Math.max(0, Math.min(1, v));
const easeOut = (t) => 1 - Math.pow(1 - clamp(t), 3);
const easeIn = (t) => Math.pow(clamp(t), 2.2);
const inOut = (t) => {
  t = clamp(t);
  return t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2;
};
const spring = (t) => {
  t = clamp(t);
  return 1 - Math.exp(-6 * t) * Math.cos(7 * t) * (1 - t) - 0 * t;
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

const defaultNotes = [
  'Plan a whole week of meals in one swipe',
  'Shopping lists sorted by supermarket aisle',
  'Widgets for today’s recipe on your home screen',
];

export default function ChangelogMobileUpdateSheet({
  tw,
  fit,
  frame,
  config,
  pointer,
  title = 'Version 6.2 is rolling out',
  app = 'Pantry',
  version = 'Version 6.2',
  size = '48 MB',
  heading = 'What’s new',
  notes = defaultNotes,
  button = 'Update now',
  updating = 'Updating',
  done = 'Up to date',
}) {
  const c = config.colors;
  const hl = Math.abs(brightness(c.primary) - brightness(c.card)) > 0.2 ? c.primary : c.foreground;
  const hlFg = hl === c.primary ? c['primary-foreground'] : c.card;
  const f = frame % 270;
  const ms = (f / 30) * 1000;

  // Timeline
  const SHEET_IN = 16;
  const TAP = 104;
  const DL_END = 196;
  const SHEET_OUT = 236;
  const sheetIn = easeOut((f - SHEET_IN) / 22) * (1 - easeIn((f - SHEET_OUT) / 18));
  const dim = clamp((f - SHEET_IN) / 14) * (1 - clamp((f - SHEET_OUT - 4) / 16));
  const press = f >= TAP - 2 && f < TAP + 6 ? 1 - Math.abs(f - TAP - 2) / 4 : 0;
  const prog = inOut((f - TAP - 6) / (DL_END - TAP - 6));
  const isDl = f >= TAP + 4 && f < DL_END + 4;
  const isDone = f >= DL_END + 4;
  const doneIn = easeOut((f - DL_END - 4) / 10);

  // Phone
  const PW = 520;
  const PH = 1060;
  const PX = (1080 - PW) / 2;
  const PY = 250;
  const B = 14;
  const SW = PW - B * 2;
  const SH = PH - B * 2;
  const SHEET_H = 640;
  const sheetY = SH - SHEET_H * sheetIn + 10 * (1 - sheetIn);

  const line = mix(c.background, c.foreground, 0.1);
  const soft = mix(c.background, c.foreground, 0.05);
  const BTN_W = SW - 64;
  const btnY = sheetY + SHEET_H - 64 - 44;

  const list = notes.slice(0, 4);

  return (
    <div style={tw('flex w-full h-full bg-background relative overflow-hidden')}>
      <div style={{ ...tw('flex absolute justify-center'), left: 90, top: 70, width: 900, height: 150 }}>
        <span style={fit(title, { width: 900, height: 150, lines: 2, max: 76, min: 36, className: 'font-bold tracking-tight text-foreground text-center text-balance', lineHeight: 1.02 })}>{title}</span>
      </div>

      {/* Phone body */}
      <div style={{ display: 'flex', position: 'absolute', left: PX, top: PY, width: PW, height: PH, borderRadius: 72, backgroundColor: mix(c.background, c.foreground, 0.16), boxShadow: '0 50px 100px rgba(0,0,0,0.4)' }}>
        <div style={{ display: 'flex', position: 'absolute', left: B, top: B, width: SW, height: SH, borderRadius: 58, overflow: 'hidden', backgroundColor: c.background }}>
          {/* Status bar */}
          <div style={{ display: 'flex', position: 'absolute', left: 0, top: 0, width: SW, height: 56, alignItems: 'center', justifyContent: 'space-between', padding: '0 40px' }}>
            <span style={{ fontSize: 18, fontWeight: 700, color: c.foreground }}>9:41</span>
            <div style={{ display: 'flex', width: 110, height: 30, borderRadius: 15, backgroundColor: '#000000', position: 'absolute', left: SW / 2 - 55, top: 14 }} />
            <div style={{ display: 'flex', gap: 6, alignItems: 'center' }}>
              <div style={{ display: 'flex', width: 18, height: 10, borderRadius: 2, backgroundColor: c.foreground }} />
              <div style={{ display: 'flex', width: 26, height: 12, borderRadius: 3, border: `2px solid ${c.foreground}` }} />
            </div>
          </div>
          {/* App home */}
          <div style={{ display: 'flex', flexDirection: 'column', position: 'absolute', left: 28, top: 84, width: SW - 56, gap: 16 }}>
            <span style={fit(app, { width: 300, max: 40, min: 20, className: 'font-bold tracking-tight text-foreground' })}>{app}</span>
            <div style={{ display: 'flex', height: 220, borderRadius: 28, backgroundColor: soft, padding: 22, flexDirection: 'column', justifyContent: 'flex-end', gap: 10 }}>
              <div style={{ display: 'flex', width: 200, height: 14, borderRadius: 7, backgroundColor: line }} />
              <div style={{ display: 'flex', width: 140, height: 10, borderRadius: 5, backgroundColor: line }} />
            </div>
            <div style={{ display: 'flex', gap: 16 }}>
              {[0, 1].map((i) => (
                <div key={i} style={{ display: 'flex', flex: 1, height: 170, borderRadius: 24, backgroundColor: soft, padding: 18, flexDirection: 'column', justifyContent: 'flex-end', gap: 8 }}>
                  <div style={{ display: 'flex', width: 120 - i * 30, height: 10, borderRadius: 5, backgroundColor: line }} />
                  <div style={{ display: 'flex', width: 70, height: 8, borderRadius: 4, backgroundColor: line }} />
                </div>
              ))}
            </div>
            {[0, 1, 2].map((i) => (
              <div key={i} style={{ display: 'flex', alignItems: 'center', gap: 14, height: 64 }}>
                <div style={{ display: 'flex', width: 52, height: 52, borderRadius: 14, backgroundColor: soft }} />
                <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
                  <div style={{ display: 'flex', width: 180 - i * 30, height: 10, borderRadius: 5, backgroundColor: line }} />
                  <div style={{ display: 'flex', width: 110, height: 8, borderRadius: 4, backgroundColor: soft }} />
                </div>
              </div>
            ))}
          </div>

          {/* Dim */}
          <div style={{ display: 'flex', position: 'absolute', left: 0, top: 0, width: SW, height: SH, backgroundColor: '#000000', opacity: dim * 0.45 }} />

          {/* Sheet */}
          {sheetIn > 0.001 && (
            <div style={{ ...tw('flex flex-col absolute bg-card'), left: 0, top: sheetY, width: SW, height: SHEET_H + 40, borderRadius: '40px 40px 0 0', padding: '16px 32px 0 32px' }}>
              <div style={{ display: 'flex', justifyContent: 'center' }}>
                <div style={{ display: 'flex', width: 48, height: 6, borderRadius: 3, backgroundColor: mix(c.card, c.foreground, 0.2) }} />
              </div>
              <div style={{ display: 'flex', alignItems: 'center', gap: 18, marginTop: 26 }}>
                <div style={{ display: 'flex', width: 84, height: 84, borderRadius: 22, backgroundColor: hl, alignItems: 'center', justifyContent: 'center' }}>
                  <svg width="44" height="44" viewBox="0 0 24 24">
                    <path d="M5 10 H19 L17.5 19 A2 2 0 0 1 15.5 21 H8.5 A2 2 0 0 1 6.5 19 Z" fill={hlFg} />
                    <path d="M9 10 C9 6 10.5 4 12 4 C13.5 4 15 6 15 10" stroke={hlFg} strokeWidth="2" fill="none" />
                  </svg>
                </div>
                <div style={{ display: 'flex', flexDirection: 'column', gap: 4 }}>
                  <span style={fit(app, { width: 300, max: 32, min: 18, className: 'font-bold text-card-foreground' })}>{app}</span>
                  <span style={fit(`${version} · ${size}`, { width: 300, max: 20, min: 13, className: 'text-muted-foreground' })}>{`${version} · ${size}`}</span>
                </div>
              </div>
              <div style={{ display: 'flex', height: 1, backgroundColor: mix(c.card, c.foreground, 0.1), marginTop: 26 }} />
              <span style={{ ...fit(heading, { width: 400, max: 28, min: 14, className: 'font-bold text-card-foreground' }), marginTop: 26 }}>{heading}</span>
              <div style={{ display: 'flex', flexDirection: 'column', gap: 20, marginTop: 18 }}>
                {list.map((t, i) => {
                  const a = easeOut((f - SHEET_IN - 12 - i * 5) / 14);
                  return (
                    <div key={i} style={{ display: 'flex', alignItems: 'flex-start', gap: 14, opacity: a, transform: `translateY(${(1 - a) * 12}px)` }}>
                      <svg width="22" height="22" viewBox="0 0 24 24" style={{ marginTop: 2 }}>
                        <path d="M5 12.5 L10 17 L19 7" stroke={hl} strokeWidth="2.8" fill="none" strokeLinecap="round" strokeLinejoin="round" />
                      </svg>
                      <div style={{ display: 'flex', width: SW - 64 - 36, height: 62 }}>
                        <span style={fit(t, { width: SW - 64 - 36, height: 62, lines: 2, max: 25, min: 13, className: 'text-card-foreground', lineHeight: 1.25 })}>{t}</span>
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          )}

          {/* Button (positioned against the sheet) */}
          {sheetIn > 0.001 && (
            <div
              style={{
                display: 'flex',
                position: 'absolute',
                left: 32,
                top: btnY,
                width: BTN_W,
                height: 64,
                borderRadius: 18,
                overflow: 'hidden',
                backgroundColor: isDl ? mix(c.card, c.foreground, 0.08) : hl,
                transform: `scale(${1 - press * 0.04})`,
              }}
            >
              {isDl && <div style={{ display: 'flex', position: 'absolute', left: 0, top: 0, width: BTN_W * prog, height: 64, backgroundColor: hl }} />}
              <div style={{ display: 'flex', position: 'absolute', left: 0, top: 0, width: BTN_W, height: 64, alignItems: 'center', justifyContent: 'center', gap: 10 }}>
                {isDone && (
                  <svg width="24" height="24" viewBox="0 0 24 24" style={{ transform: `scale(${doneIn})` }}>
                    <path d="M5 12.5 L10 17 L19 7" stroke={hlFg} strokeWidth="3" fill="none" strokeLinecap="round" strokeLinejoin="round" />
                  </svg>
                )}
                {isDl ? (
                  <span style={{ fontSize: 22, fontWeight: 700, color: prog > 0.5 ? hlFg : c['card-foreground'] }}>{`${updating} ${Math.round(prog * 100)}%`}</span>
                ) : (
                  <span style={fit(isDone ? done : button, { width: BTN_W - 80, max: 22, min: 14, className: 'font-bold', style: { color: hlFg } })}>{isDone ? done : button}</span>
                )}
              </div>
            </div>
          )}

          {pointer(
            [
              { x: SW * 0.72, y: SH + 40 },
              { x: SW * 0.72, y: SH + 40, at: 2600 },
              { x: SW / 2 + 20, y: SH - 74, at: 3460, click: true },
              { x: SW * 0.8, y: SH + 60, at: 4300 },
            ],
            { type: 'touch', size: 64 }
          )}
        </div>
      </div>
    </div>
  );
}
