export const meta = {
  name: 'calendar-cross-device-sync',
  description: 'A 16:9 promo for a calendar app syncing across devices. On the phone a new event is typed into a sheet and added; a dot then travels along arcs to the laptop and the tablet, and the same event lands in the laptop’s week view and the tablet’s month grid, each marked as synced. The event clears at the end so the video loops',
  type: 'video',
  size: { width: 1920, height: 1080 },
  video: { fps: 30, duration: 10 },
  props: {
    headline: 'string?',
    appName: 'string?',
    eventTitle: 'string?',
    eventTime: 'string?',
    syncedLabel: 'string?',
  },
};

// ---------- colour + easing helpers (all colours come from loopwind.json) ----------
function rgb(c) {
  const h = String(c || '').replace('#', '');
  if (!/^[0-9a-f]{3}([0-9a-f]{3})?$/i.test(h)) return null;
  const f = h.length === 3 ? h.split('').map((x) => x + x).join('') : h;
  return [0, 2, 4].map((i) => parseInt(f.slice(i, i + 2), 16));
}
const brightness = (c) => {
  const v = rgb(c);
  return v ? (0.299 * v[0] + 0.587 * v[1] + 0.114 * v[2]) / 255 : 1;
};
function mix(a, b, t) {
  const x = rgb(a), y = rgb(b);
  if (!x || !y) return a;
  return '#' + x.map((v, i) => Math.round(v + (y[i] - v) * t).toString(16).padStart(2, '0')).join('');
}
function alpha(c, a) {
  const v = rgb(c);
  return v ? `rgba(${v[0]},${v[1]},${v[2]},${a})` : c;
}
const clamp = (x) => Math.max(0, Math.min(1, x));
const out3 = (t) => 1 - Math.pow(1 - clamp(t), 3);
const inOut = (t) => {
  t = clamp(t);
  return t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2;
};
const seg = (ms, s, d, e = out3) => e((ms - s) / d);

function palette(c) {
  const dark = brightness(c.background) < brightness(c.foreground);
  const P = { bg: c.background, fg: c.foreground, card: c.card, text: c['card-foreground'], muted: c['muted-foreground'], border: c.border };
  P.hl = Math.abs(brightness(c.primary) - brightness(c.card)) > 0.25 ? c.primary : P.text;
  P.hlFg = P.hl === c.primary ? c['primary-foreground'] : c.card;
  P.line = mix(c.card, P.text, 0.12);
  P.hair = mix(c.card, P.text, 0.07);
  P.tile = mix(c.card, P.text, 0.045);
  P.bezel = mix(dark ? c.background : c.foreground, '#ffffff', 0.13);
  return P;
}

// ---------- device ----------
function StatusBar({ P, w, sb, color }) {
  const fs = Math.round(w * 0.043);
  const ink = color || P.text;
  return (
    <div style={{ display: 'flex', position: 'absolute', left: 0, top: 0, width: '100%', height: sb, alignItems: 'center', justifyContent: 'space-between', padding: `0 ${w * 0.075}px 0 ${w * 0.09}px` }}>
      <span style={{ fontSize: fs, fontWeight: 700, color: ink }}>9:41</span>
      <div style={{ display: 'flex', width: w * 0.28, height: w * 0.08, borderRadius: w * 0.04, backgroundColor: mix(P.bezel, '#000000', 0.7) }} />
      <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
        <div style={{ display: 'flex', alignItems: 'flex-end', gap: 3 }}>
          {[0.4, 0.6, 0.8, 1].map((k) => (
            <div key={k} style={{ display: 'flex', width: 5, height: fs * 0.62 * k, borderRadius: 1, backgroundColor: ink }} />
          ))}
        </div>
        <div style={{ display: 'flex', width: fs * 1.35, height: fs * 0.66, borderRadius: 6, border: `2px solid ${alpha(ink, 0.45)}`, padding: 2 }}>
          <div style={{ display: 'flex', width: '72%', height: '100%', borderRadius: 3, backgroundColor: ink }} />
        </div>
      </div>
    </div>
  );
}

const phoneDims = (w, h) => {
  const bz = Math.round(w * 0.028);
  return { bz, sw: w - bz * 2, sh: h - bz * 2, sb: Math.round(w * 0.133), r: Math.round(w * 0.16) };
};
function Phone({ P, w, h, x = 0, y = 0, screen, children, style = {}, statusColor, status = true }) {
  const d = phoneDims(w, h);
  return (
    <div
      style={{
        display: 'flex',
        position: 'absolute',
        left: x,
        top: y,
        width: w,
        height: h,
        borderRadius: d.r,
        backgroundColor: P.bezel,
        backgroundImage: `linear-gradient(160deg, ${mix(P.bezel, '#ffffff', 0.2)} 0%, ${P.bezel} 14%, ${P.bezel} 100%)`,
        boxShadow: '0 40px 90px rgba(0,0,0,0.30), 0 10px 24px rgba(0,0,0,0.16)',
        ...style,
      }}
    >
      <div style={{ display: 'flex', position: 'absolute', left: d.bz, top: d.bz, width: d.sw, height: d.sh, borderRadius: d.r - d.bz, backgroundColor: screen || P.card, overflow: 'hidden' }}>
        {children}
        {status && <StatusBar P={P} w={w} sb={d.sb} color={statusColor} />}
      </div>
    </div>
  );
}

// laptop
const LX = 500;
const LY = 190;
const LW = 920;
const LH = 590;
const LB = 18;
// tablet
const TX = 100;
const TY = 540;
const TW = 590;
const TH = 440;
const TB = 16;
// phone
const PX = 1500;
const PY = 400;
const PW = 290;
const PHH = 600;
const D = phoneDims(PW, PHH);

function arcPoint(a, b, lift, t) {
  const cx = (a[0] + b[0]) / 2;
  const cy = Math.min(a[1], b[1]) - lift;
  const u = 1 - t;
  return [u * u * a[0] + 2 * u * t * cx + t * t * b[0], u * u * a[1] + 2 * u * t * cy + t * t * b[1]];
}

export default function CalendarCrossDeviceSync({
  fit,
  frame,
  config,
  headline = 'Plan it on one. See it everywhere.',
  appName = 'Agenda',
  eventTitle = 'Dinner with Ines',
  eventTime = 'Fri 19:30',
  syncedLabel = 'Synced',
}) {
  const P = palette(config.colors);
  const ms = (frame / 30) * 1000;
  const clear = seg(ms, 8900, 600, inOut);
  const sheet = seg(ms, 500, 450, inOut) * (1 - seg(ms, 2600, 400, inOut));
  const typed = eventTitle.slice(0, Math.floor(eventTitle.length * clamp((ms - 1000) / 1100)));
  const addTap = clamp((ms - 2450) / 450);
  const phoneEv = seg(ms, 2750, 400) * (1 - clear);
  const toLaptop = clamp((ms - 3000) / 800);
  const toTablet = clamp((ms - 3200) / 900);
  const lapEv = seg(ms, 3800, 450) * (1 - clear);
  const tabEv = seg(ms, 4100, 450) * (1 - clear);
  const synced = (t0) => seg(ms, t0, 350) * (1 - clear);
  const e = (k) => out3(k);

  const phoneSrc = [PX + PW / 2, PY + 60];
  const lapDst = [LX + LW - 160, LY + 60];
  const tabDst = [TX + TW / 2, TY + 30];
  
  const bezel = P.bezel;
  const lapSW = LW - LB * 2;
  const lapSH = LH - LB * 2;
  const tabSW = TW - TB * 2;
  const tabSH = TH - TB * 2;
  const hours = ['16:00', '17:00', '18:00', '19:00', '20:00', '21:00'];
  const days = ['Mon 11', 'Tue 12', 'Wed 13', 'Thu 14', 'Fri 15'];
  const COLW = (lapSW - 90 - 40) / 5;
  const ROWH = 72;

  return (
    <div style={{ display: 'flex', width: '100%', height: '100%', position: 'relative', backgroundColor: P.bg, overflow: 'hidden' }}>
      <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', position: 'absolute', left: 260, top: 46, width: 1400 }}>
        <div style={{ display: 'flex', width: 1400, height: 110, alignItems: 'center', justifyContent: 'center' }}>
          <span style={{ ...fit(headline, { lines: 1, max: 80, min: 40, className: 'font-bold tracking-tight' }), color: P.fg }}>{headline}</span>
        </div>
      </div>

      {/* LAPTOP */}
      <div style={{ display: 'flex', position: 'absolute', left: LX, top: LY, width: LW, height: LH, borderRadius: 26, backgroundColor: bezel, boxShadow: '0 30px 70px rgba(0,0,0,0.3)' }}>
        <div style={{ display: 'flex', flexDirection: 'column', position: 'absolute', left: LB, top: LB, width: lapSW, height: lapSH, borderRadius: 10, backgroundColor: P.card, overflow: 'hidden', padding: '20px 20px 0' }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
            <span style={{ fontSize: 24, fontWeight: 700, color: P.text }}>May 2026</span>
            <span style={{ fontSize: 15, color: P.muted }}>{appName}</span>
          </div>
          <div style={{ display: 'flex', marginTop: 14, marginLeft: 70 }}>
            {days.map((d, i) => (
              <span key={d} style={{ width: COLW, fontSize: 15, fontWeight: i === 4 ? 700 : 400, color: i === 4 ? P.hl : P.muted }}>{d}</span>
            ))}
          </div>
          <div style={{ display: 'flex', position: 'relative', marginTop: 10, height: hours.length * ROWH }}>
            {hours.map((h, i) => (
              <div key={h} style={{ display: 'flex', position: 'absolute', left: 0, top: i * ROWH, width: lapSW - 40, alignItems: 'center' }}>
                <span style={{ fontSize: 13, color: P.muted, width: 70 }}>{h}</span>
                <div style={{ display: 'flex', flex: 1, height: 1.5, backgroundColor: P.hair }} />
              </div>
            ))}
            {[
              [0, 0.3, 1.2, 'Design review'],
              [1, 1.5, 1, 'Gym'],
              [2, 0.2, 0.8, '1:1 with Theo'],
              [3, 2.2, 1.4, 'Book club'],
              [4, 0.4, 1, 'Ship notes'],
            ].map(([c, s, l, t]) => (
              <div key={t} style={{ display: 'flex', position: 'absolute', left: 70 + c * COLW + 3, top: s * ROWH + 8, width: COLW - 8, height: l * ROWH - 4, borderRadius: 8, backgroundColor: P.tile, padding: '6px 8px' }}>
                <span style={{ fontSize: 13, fontWeight: 600, color: P.text }}>{t}</span>
              </div>
            ))}
            <div style={{ display: 'flex', flexDirection: 'column', position: 'absolute', left: 70 + 4 * COLW + 3, top: 3.5 * ROWH + 8, width: COLW - 8, height: 1.6 * ROWH, borderRadius: 8, backgroundColor: P.hl, padding: '6px 8px', opacity: lapEv, transform: `scale(${0.8 + 0.2 * lapEv})` }}>
              <span style={{ fontSize: 13, fontWeight: 700, color: P.hlFg }}>{eventTitle}</span>
              <span style={{ fontSize: 12, color: P.hlFg, opacity: 0.85 }}>{eventTime.split(' ').pop()}</span>
            </div>
          </div>
        </div>
      </div>
      <div style={{ display: 'flex', position: 'absolute', left: LX - 70, top: LY + LH, width: LW + 140, height: 24, borderRadius: '0 0 22px 22px', backgroundColor: mix(bezel, '#ffffff', 0.18) }} />
      <div style={{ display: 'flex', position: 'absolute', left: LX + LW / 2 - 70, top: LY + LH, width: 140, height: 9, borderRadius: '0 0 8px 8px', backgroundColor: mix(bezel, '#000000', 0.2) }} />

      {/* TABLET */}
      <div style={{ display: 'flex', position: 'absolute', left: TX, top: TY, width: TW, height: TH, borderRadius: 34, backgroundColor: bezel, boxShadow: '0 30px 70px rgba(0,0,0,0.35)' }}>
        <div style={{ display: 'flex', flexDirection: 'column', position: 'absolute', left: TB, top: TB, width: tabSW, height: tabSH, borderRadius: 20, backgroundColor: P.card, overflow: 'hidden', padding: '16px 18px 0' }}>
          <span style={{ fontSize: 20, fontWeight: 700, color: P.text }}>May</span>
          <div style={{ display: 'flex', flexWrap: 'wrap', marginTop: 8 }}>
            {Array.from({ length: 28 }, (_, i) => {
              const day = i + 1;
              const isEv = day === 15;
              return (
                <div key={i} style={{ display: 'flex', flexDirection: 'column', width: (tabSW - 36) / 7, height: 84, padding: '4px 4px', borderTop: `1px solid ${P.hair}` }}>
                  <span style={{ fontSize: 12, fontWeight: day === 14 ? 700 : 400, color: day === 14 ? P.hl : P.muted }}>{day}</span>
                  {[3, 9, 12, 20, 24].includes(day) && <div style={{ display: 'flex', height: 6, width: '80%', borderRadius: 3, backgroundColor: P.line, marginTop: 4 }} />}
                  {isEv && (
                    <div style={{ display: 'flex', marginTop: 3, borderRadius: 4, padding: '2px 4px', backgroundColor: P.hl, opacity: tabEv }}>
                      <span style={{ fontSize: 9, fontWeight: 700, color: P.hlFg }}>{eventTitle}</span>
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        </div>
      </div>

      {/* PHONE */}
      <Phone P={P} w={PW} h={PHH} x={PX} y={PY}>
        <div style={{ display: 'flex', flexDirection: 'column', width: D.sw, padding: `${D.sb + 6}px 16px 0` }}>
          <span style={{ fontSize: 12, color: P.muted }}>Friday 15 May</span>
          <span style={{ fontSize: 24, fontWeight: 700, color: P.text }}>Agenda</span>
          {[
            ['09:00', 'Ship notes'],
            ['12:30', 'Lunch with Sam'],
            ['15:00', 'Dentist'],
          ].map(([t, n]) => (
            <div key={n} style={{ display: 'flex', gap: 10, padding: '9px 0', borderBottom: `1px solid ${P.hair}` }}>
              <span style={{ fontSize: 12, color: P.muted, width: 38 }}>{t}</span>
              <span style={{ fontSize: 13, fontWeight: 600, color: P.text }}>{n}</span>
            </div>
          ))}
          <div style={{ display: 'flex', gap: 10, padding: '9px 8px', marginTop: 4, borderRadius: 8, backgroundColor: P.tile, borderLeft: `4px solid ${P.hl}`, opacity: phoneEv, transform: `translateY(${(1 - phoneEv) * 10}px)` }}>
            <span style={{ fontSize: 12, color: P.hl, width: 38 }}>{eventTime.split(' ').pop()}</span>
            <span style={{ fontSize: 13, fontWeight: 700, color: P.text }}>{eventTitle}</span>
          </div>
        </div>
        {/* new event sheet */}
        <div style={{ display: 'flex', flexDirection: 'column', position: 'absolute', left: 0, top: D.sh - 300 * sheet, width: D.sw, height: 300, borderRadius: '22px 22px 0 0', backgroundColor: mix(P.card, P.text, 0.07), padding: '16px 16px', boxShadow: '0 -10px 30px rgba(0,0,0,0.25)' }}>
          <span style={{ fontSize: 15, fontWeight: 700, color: P.text }}>New event</span>
          <div style={{ display: 'flex', alignItems: 'center', height: 40, marginTop: 10, padding: '0 10px', borderRadius: 10, backgroundColor: P.card }}>
            <span style={{ fontSize: 14, color: P.text }}>{typed}</span>
            <div style={{ display: 'flex', width: 2, height: 18, backgroundColor: P.hl, opacity: Math.floor(ms / 380) % 2 ? 1 : 0.2 }} />
          </div>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', height: 40, marginTop: 8, padding: '0 10px', borderRadius: 10, backgroundColor: P.card }}>
            <span style={{ fontSize: 13, color: P.muted }}>When</span>
            <span style={{ fontSize: 13, fontWeight: 600, color: P.text }}>{eventTime}</span>
          </div>
          <div style={{ display: 'flex', position: 'relative', height: 44, marginTop: 14, borderRadius: 12, backgroundColor: P.hl, alignItems: 'center', justifyContent: 'center', transform: `scale(${1 - 0.05 * Math.sin(addTap * Math.PI)})` }}>
            <span style={{ fontSize: 15, fontWeight: 700, color: P.hlFg }}>Add</span>
            <div style={{ display: 'flex', position: 'absolute', left: D.sw / 2 - 16 - 50 * addTap, top: 22 - 50 * addTap, width: 100 * addTap, height: 100 * addTap, borderRadius: 50, backgroundColor: alpha(P.hlFg, 0.4 * (1 - addTap)) }} />
          </div>
        </div>
      </Phone>

      {/* sync arcs */}
      <svg width="1920" height="1080" viewBox="0 0 1920 1080" style={{ position: 'absolute', left: 0, top: 0 }}>
        {[[toLaptop, lapDst, 120], [toTablet, tabDst, 260]].map(([t, dst, lift], j) =>
          t > 0 && t < 1
            ? [0, 1, 2, 3, 4, 5].map((k) => {
                const [x, y] = arcPoint(phoneSrc, dst, lift, e(Math.max(0, t - k * 0.035)));
                return <circle key={`${j}-${k}`} cx={x} cy={y} r={12 - k * 1.6} fill={P.hl === P.text ? P.fg : P.hl} opacity={1 - k * 0.15} />;
              })
            : null
        )}
      </svg>

      {/* synced labels */}
      {[
        [LX + LW / 2, LY + LH + 50, 4000],
        [TX + TW / 2, TY + TH + 24, 4300],
        [PX + PW / 2, PY + PHH + 24, 2900],
      ].map(([x, y, t0], i) => (
        <div key={i} style={{ display: 'flex', alignItems: 'center', gap: 8, position: 'absolute', left: x - 80, top: y, width: 160, justifyContent: 'center', opacity: synced(t0) }}>
          <svg width="22" height="22" viewBox="0 0 24 24">
            <path d="M5 12.5 L10 17 L19 7" stroke={P.fg} strokeWidth="3" fill="none" strokeLinecap="round" strokeLinejoin="round" />
          </svg>
          <span style={{ fontSize: 20, fontWeight: 600, color: P.fg }}>{syncedLabel}</span>
        </div>
      ))}
    </div>
  );
}
