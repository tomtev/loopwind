export const meta = {
  name: 'chat-notification-stack',
  description: 'A 9:16 promo for a chat app. On a phone lock screen, message notifications drop in one after another with a springy landing, pushing older ones down until they tuck into a pile. Then the pile folds into a single summary card, which lifts away to leave the clock for a seamless loop',
  type: 'video',
  size: { width: 1080, height: 1920 },
  video: { fps: 30, duration: 9 },
  props: {
    headline: 'string?',
    appName: 'string?',
    messages: { type: 'list', label: 'Messages', optional: true, min: 3, max: 6, item: { name: 'string', text: 'string' } },
    summary: 'string?',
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

const PW = 840;
const PHH = 1720;
const PX = 120;
const PY = 500;
const D = phoneDims(PW, PHH);
const CARD_W = D.sw - 56;
const CARD_H = 172;
const GAPY = 16;
const BASE = 540;

function Avatar({ P, name, k, size = 76 }) {
  const fills = [P.hl, P.text, P.muted, P.line];
  const bg = fills[k % 4];
  const ink = bg === P.hl ? P.hlFg : bg === P.line ? P.text : P.card;
  const ini = name.split(' ').map((w) => w[0]).join('').slice(0, 2);
  return (
    <div style={{ display: 'flex', width: size, height: size, borderRadius: size / 2, backgroundColor: bg, alignItems: 'center', justifyContent: 'center', flexShrink: 0 }}>
      <span style={{ fontSize: size * 0.36, fontWeight: 700, color: ink }}>{ini}</span>
    </div>
  );
}

function AppGlyph({ P, size = 26 }) {
  return (
    <div style={{ display: 'flex', width: size, height: size, borderRadius: size * 0.26, backgroundColor: P.hl, alignItems: 'center', justifyContent: 'center' }}>
      <svg width={size * 0.66} height={size * 0.66} viewBox="0 0 24 24">
        <path d="M4 11.5 C4 7 7.5 4.5 12 4.5 C16.5 4.5 20 7 20 11.5 C20 16 16.5 18.5 12 18.5 C11 18.5 10 18.4 9 18.1 L5 20 L6 16.3 C4.7 15 4 13.4 4 11.5 Z" fill={P.hlFg} />
      </svg>
    </div>
  );
}

export default function ChatNotificationStack({
  fit,
  frame,
  config,
  headline = 'Never miss the messages that matter',
  appName = 'Murmur',
  messages = [
    { name: 'Ines Okafor', text: 'Running 10 min late, save me a seat!' },
    { name: 'Climbing crew', text: 'Theo: Saturday 9:00 at the north wall?' },
    { name: 'Jonas Berg', text: 'Sent you the photos from last night' },
    { name: 'Mum', text: 'Call me when you land, love you' },
    { name: 'Priya Shah', text: 'The deck looks great, ship it' },
  ],
  summary = '',
}) {
  const P = palette(config.colors);
  const ms = (frame / 30) * 1000;
  const list = messages.slice(0, 6);
  const n = list.length;
  const GAP = Math.min(1000, 4800 / n);
  const arrive = (i) => 500 + i * GAP;
  const spring = (t) => {
    t = clamp(t);
    return 1 - Math.exp(-6.5 * t) * Math.cos(8 * t);
  };
  const COL = 6300;
  const col = seg(ms, COL, 700, inOut);
  const sum = seg(ms, COL + 450, 450);
  const leave = seg(ms, 8250, 600, inOut);
  const total = summary || `${n} new messages from ${Math.min(n, 4)} chats`;
  const times = ['now', '1m ago', '2m ago', '3m ago', '4m ago', '5m ago'];

  return (
    <div style={{ display: 'flex', width: '100%', height: '100%', position: 'relative', backgroundColor: P.bg, overflow: 'hidden' }}>
      <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', position: 'absolute', left: 90, top: 110, width: 900 }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: 14 }}>
          <AppGlyph P={P} size={52} />
          <span style={{ fontSize: 36, fontWeight: 700, color: P.fg }}>{appName}</span>
        </div>
        <div style={{ display: 'flex', width: 900, height: 210, alignItems: 'center', justifyContent: 'center', marginTop: 14 }}>
          <span style={{ ...fit(headline, { lines: 2, max: 92, min: 44, className: 'font-bold tracking-tight text-center text-balance', lineHeight: 1.04 }), color: P.fg, textAlign: 'center' }}>{headline}</span>
        </div>
      </div>

      <Phone P={P} w={PW} h={PHH} x={PX} y={PY} screen={mix(P.bg, P.fg, 0.04)}>
        <div style={{ display: 'flex', position: 'absolute', left: 0, top: 0, width: D.sw, height: D.sh, backgroundImage: `linear-gradient(180deg, ${mix(P.bg, P.fg, 0.12)} 0%, ${mix(P.bg, P.fg, 0.03)} 55%, ${P.bg} 100%)` }} />
        <div style={{ display: 'flex', position: 'absolute', left: D.sw - 420, top: 620, width: 760, height: 760, borderRadius: 380, backgroundColor: alpha(P.fg, 0.04) }} />
        {/* clock */}
        <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', position: 'absolute', left: 0, top: 150, width: D.sw }}>
          <span style={{ fontSize: 30, fontWeight: 600, color: P.fg, opacity: 0.8 }}>Thursday 14 May</span>
          <span style={{ fontSize: 200, fontWeight: 700, color: P.fg, letterSpacing: -8, lineHeight: 1 }}>9:41</span>
        </div>

        {/* notifications, newest at the top */}
        {list.map((m, i) => {
          const a = arrive(i);
          if (ms < a - 40) return null;
          const inP = spring((ms - a) / 700);
          // how many newer cards have arrived above this one
          let k = 0;
          for (let j = i + 1; j < n; j++) k += seg(ms, arrive(j), 520, inOut);
          const listY = k <= 2 ? k * (CARD_H + GAPY) : 2 * (CARD_H + GAPY) + (k - 2) * 22;
          const listS = k <= 2 ? 1 : 1 - (k - 2) * 0.05;
          const listO = k <= 3.2 ? 1 : 1 - clamp(k - 3.2);
          const kk = Math.min(k, 2);
          const pileY = kk * 20;
          const pileS = 1 - kk * 0.05;
          const y = BASE + (listY + (pileY - listY) * col) - (1 - inP) * 120 - leave * 160;
          const s = (listS + (pileS - listS) * col) * (0.92 + 0.08 * clamp(inP * 1.2));
          const top = k < 0.5;
          const op = clamp((ms - a) / 160) * listO * (k > 2.5 ? 1 - col : 1) * (1 - leave);
          const contentOp = top ? 1 - sum : 1 - col;
          return (
            <div key={i} style={{ display: 'flex', position: 'absolute', left: 28, top: y, width: CARD_W, height: CARD_H, borderRadius: 38, backgroundColor: mix(mix(P.bg, P.fg, 0.04), P.fg, 0.1 + 0.03 * kk), opacity: op, transform: `scale(${s})`, transformOrigin: '50% 0%', boxShadow: '0 14px 34px rgba(0,0,0,0.22)', padding: '0 28px', alignItems: 'center', gap: 22 }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: 22, width: CARD_W - 56, opacity: contentOp }}>
                <div style={{ display: 'flex', position: 'relative', width: 94, height: 94 }}>
                  <Avatar P={P} name={m.name} k={i} size={88} />
                  <div style={{ display: 'flex', position: 'absolute', right: -2, bottom: -2 }}>
                    <AppGlyph P={P} size={30} />
                  </div>
                </div>
                <div style={{ display: 'flex', flexDirection: 'column', flex: 1 }}>
                  <div style={{ display: 'flex', justifyContent: 'space-between' }}>
                    <span style={{ ...fit(m.name, { width: 420, lines: 1, max: 33, min: 20, className: 'font-bold' }), color: P.fg }}>{m.name}</span>
                    <span style={{ fontSize: 22, color: P.muted }}>{times[Math.round(k)]}</span>
                  </div>
                  <span style={{ ...fit(m.text, { width: 560, lines: 1, max: 30, min: 18 }), color: P.fg, opacity: 0.85, marginTop: 4 }}>{m.text}</span>
                </div>
              </div>
              {top && (
                <div style={{ display: 'flex', position: 'absolute', left: 28, top: 0, height: CARD_H, alignItems: 'center', gap: 22, opacity: sum }}>
                  <AppGlyph P={P} size={92} />
                  <div style={{ display: 'flex', flexDirection: 'column' }}>
                    <span style={{ fontSize: 30, fontWeight: 700, color: P.fg }}>{appName}</span>
                    <span style={{ ...fit(total, { width: 560, lines: 1, max: 28, min: 18 }), color: P.fg, opacity: 0.85, marginTop: 4 }}>{total}</span>
                  </div>
                </div>
              )}
            </div>
          );
        })}

      </Phone>
    </div>
  );
}
