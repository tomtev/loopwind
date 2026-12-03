export const meta = {
  name: 'smart-home-qr-download',
  description: 'A 16:9 “scan to download” promo for a smart home app. A large QR code in brand colours sits on the left with a scan line sweeping over it; a phone slides in on the right with its camera pointed at the code, the corners lock on, a download banner drops in and is tapped, and the app opens on a home dashboard where the thermostat warms up and the lights switch on. The phone slides away at the end for a loop. The QR code is real and encodes the url prop',
  type: 'video',
  size: { width: 1920, height: 1080 },
  video: { fps: 30, duration: 10 },
  props: {
    appName: 'string?',
    headline: 'string?',
    url: 'string?',
    rooms: 'string[]?',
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

// Minimal QR encoder: version 4, error correction L, byte mode, mask 0 (up to 78 bytes)
function qrMatrix(text) {
  const SIZE = 33;
  const bytes = Array.from(new TextEncoder().encode(String(text))).slice(0, 78);
  const bits = [];
  const put = (v, n) => { for (let i = n - 1; i >= 0; i--) bits.push((v >>> i) & 1); };
  put(4, 4);
  put(bytes.length, 8);
  bytes.forEach((b) => put(b, 8));
  const cap = 80 * 8;
  put(0, Math.min(4, cap - bits.length));
  while (bits.length % 8) bits.push(0);
  const data = [];
  for (let i = 0; i < bits.length; i += 8) data.push(bits.slice(i, i + 8).reduce((a, b) => (a << 1) | b, 0));
  for (let k = 0; data.length < 80; k++) data.push(k % 2 ? 0x11 : 0xec);
  const mul = (x, y) => {
    let z = 0;
    for (let i = 7; i >= 0; i--) {
      z = (z << 1) ^ ((z >>> 7) * 0x11d);
      z ^= ((y >>> i) & 1) * x;
    }
    return z;
  };
  const deg = 20;
  const div = new Array(deg).fill(0);
  div[deg - 1] = 1;
  let root = 1;
  for (let i = 0; i < deg; i++) {
    for (let j = 0; j < deg; j++) {
      div[j] = mul(div[j], root);
      if (j + 1 < deg) div[j] ^= div[j + 1];
    }
    root = mul(root, 2);
  }
  const ec = new Array(deg).fill(0);
  data.forEach((b) => {
    const f = b ^ ec.shift();
    ec.push(0);
    div.forEach((c, i) => (ec[i] ^= mul(c, f)));
  });
  const all = data.concat(ec);
  const m = Array.from({ length: SIZE }, () => new Array(SIZE).fill(false));
  const fn = Array.from({ length: SIZE }, () => new Array(SIZE).fill(false));
  const set = (x, y, v) => { m[y][x] = v; fn[y][x] = true; };
  for (let i = 0; i < SIZE; i++) { set(6, i, i % 2 === 0); set(i, 6, i % 2 === 0); }
  [[3, 3], [SIZE - 4, 3], [3, SIZE - 4]].forEach(([cx, cy]) => {
    for (let dy = -4; dy <= 4; dy++) for (let dx = -4; dx <= 4; dx++) {
      const x = cx + dx, y = cy + dy;
      if (x < 0 || y < 0 || x >= SIZE || y >= SIZE) continue;
      const d = Math.max(Math.abs(dx), Math.abs(dy));
      set(x, y, d !== 2 && d !== 4);
    }
  });
  for (let dy = -2; dy <= 2; dy++) for (let dx = -2; dx <= 2; dx++) set(26 + dx, 26 + dy, Math.max(Math.abs(dx), Math.abs(dy)) !== 1);
  // format bits: level L (1), mask 0
  const fd = (1 << 3) | 0;
  let rem = fd;
  for (let i = 0; i < 10; i++) rem = (rem << 1) ^ ((rem >>> 9) * 0x537);
  const fb = ((fd << 10) | rem) ^ 0x5412;
  const gb = (i) => ((fb >>> i) & 1) === 1;
  for (let i = 0; i <= 5; i++) set(8, i, gb(i));
  set(8, 7, gb(6));
  set(8, 8, gb(7));
  set(7, 8, gb(8));
  for (let i = 9; i < 15; i++) set(14 - i, 8, gb(i));
  for (let i = 0; i < 8; i++) set(SIZE - 1 - i, 8, gb(i));
  for (let i = 8; i < 15; i++) set(8, SIZE - 15 + i, gb(i));
  set(8, SIZE - 8, true);
  let bi = 0;
  for (let right = SIZE - 1; right >= 1; right -= 2) {
    if (right === 6) right = 5;
    for (let v = 0; v < SIZE; v++) for (let j = 0; j < 2; j++) {
      const x = right - j;
      const up = ((right + 1) & 2) === 0;
      const y = up ? SIZE - 1 - v : v;
      if (!fn[y][x] && bi < all.length * 8) {
        m[y][x] = ((all[bi >>> 3] >>> (7 - (bi & 7))) & 1) === 1;
        bi++;
      }
    }
  }
  for (let y = 0; y < SIZE; y++) for (let x = 0; x < SIZE; x++) if (!fn[y][x] && (x + y) % 2 === 0) m[y][x] = !m[y][x];
  return m;
}


const PW = 450;
const PHH = 920;
const PX = 1330;
const PY = 80;
const D = phoneDims(PW, PHH);

function QR({ m, size, dark, light, pad = 0.06 }) {
  const n = m.length;
  const q = 4; // quiet zone in modules
  const total = n + q * 2;
  const rects = [];
  for (let y = 0; y < n; y++) {
    let x = 0;
    while (x < n) {
      if (m[y][x]) {
        let w = 1;
        while (x + w < n && m[y][x + w]) w++;
        rects.push(<rect key={`${x}-${y}`} x={x + q} y={y + q} width={w} height={1.02} fill={dark} />);
        x += w;
      } else x++;
    }
  }
  return (
    <svg width={size} height={size} viewBox={`0 0 ${total} ${total}`} shapeRendering="crispEdges">
      <rect x="0" y="0" width={total} height={total} fill={light} />
      {rects}
    </svg>
  );
}

function Corners({ x, y, s, color, w = 8 }) {
  const L = s * 0.22;
  return (
    <>
      {[
        [0, 0, 1, 1],
        [1, 0, -1, 1],
        [0, 1, 1, -1],
        [1, 1, -1, -1],
      ].map(([cx, cy, dx, dy], i) => (
        <div key={i} style={{ display: 'flex', position: 'absolute', left: x + cx * s - (dx < 0 ? L : 0), top: y + cy * s - (dy < 0 ? L : 0), width: L, height: L }}>
          <div style={{ display: 'flex', position: 'absolute', left: 0, top: dy > 0 ? 0 : L - w, width: L, height: w, borderRadius: w / 2, backgroundColor: color }} />
          <div style={{ display: 'flex', position: 'absolute', left: dx > 0 ? 0 : L - w, top: 0, width: w, height: L, borderRadius: w / 2, backgroundColor: color }} />
        </div>
      ))}
    </>
  );
}

export default function SmartHomeQrDownload({
  fit,
  frame,
  config,
  appName = 'Hearth',
  headline = 'Scan to set up your smart home',
  url = 'https://hearth.example/get',
  rooms = ['Living room', 'Kitchen', 'Bedroom'],
}) {
  const P = palette(config.colors);
  const c = config.colors;
  const ms = (frame / 30) * 1000;
  const tones = [c.background, c.foreground, c.card].sort((a, b) => brightness(a) - brightness(b));
  const qrDark = tones[0];
  const qrLight = tones[2];
  const m = qrMatrix(url);
  const pageHl = Math.abs(brightness(c.primary) - brightness(c.background)) > 0.25 ? c.primary : c.foreground;
  const pageHlFg = pageHl === c.primary ? c['primary-foreground'] : c.background;

  const phoneIn = seg(ms, 150, 900, inOut) * (1 - seg(ms, 9050, 850, inOut));
  const lock = seg(ms, 1700, 350, (t) => 1 - Math.exp(-6 * clamp(t)) * Math.cos(9 * clamp(t)));
  const banner = seg(ms, 2300, 500, (t) => 1 - Math.pow(1 - clamp(t), 4)) * (1 - seg(ms, 3500, 300));
  const TAP = 3150;
  const tap = clamp((ms - TAP) / 450);
  const openApp = seg(ms, 3450, 550, inOut);
  const temp = 19 + 2.5 * seg(ms, 4600, 1800, inOut);
  const lights = (i) => seg(ms, 5400 + i * 450, 250);
  const scan = (ms % 2400) / 2400;
  const scanY = Math.sin(scan * Math.PI * 2) * 0.5 + 0.5;

  const QS = 520;
  const QX = 160;
  const QY = 380;
  // the QR as the camera sees it
  const camQS = 230;
  const camX = (D.sw - camQS) / 2;
  const camY = 300;
  const ringR = 92;
  const ringC = 2 * Math.PI * ringR;
  const tp = (temp - 15) / 10;

  return (
    <div style={{ display: 'flex', width: '100%', height: '100%', position: 'relative', backgroundColor: P.bg, overflow: 'hidden' }}>
      {/* left */}
      <div style={{ display: 'flex', alignItems: 'center', gap: 18, position: 'absolute', left: QX, top: 110 }}>
        <div style={{ display: 'flex', width: 60, height: 60, borderRadius: 16, backgroundColor: pageHl, alignItems: 'center', justifyContent: 'center' }}>
          <svg width="34" height="34" viewBox="0 0 24 24">
            <path d="M4 11 L12 4 L20 11 V20 H4 Z M10 20 V14 H14 V20" stroke={pageHlFg} strokeWidth="2.2" fill="none" strokeLinejoin="round" />
          </svg>
        </div>
        <span style={{ fontSize: 38, fontWeight: 700, color: P.fg }}>{appName}</span>
      </div>
      <div style={{ display: 'flex', position: 'absolute', left: QX, top: 190, width: 1000, height: 150, alignItems: 'center' }}>
        <span style={{ ...fit(headline, { lines: 2, max: 64, min: 36, className: 'font-bold tracking-tight text-balance', lineHeight: 1.05 }), color: P.fg }}>{headline}</span>
      </div>
      <div style={{ display: 'flex', position: 'absolute', left: QX, top: QY, width: QS, height: QS, borderRadius: 36, overflow: 'hidden', boxShadow: '0 30px 70px rgba(0,0,0,0.3)' }}>
        <QR m={m} size={QS} dark={qrDark} light={qrLight} />
        <div style={{ display: 'flex', position: 'absolute', left: 0, top: scanY * (QS - 6), width: QS, height: 6, backgroundColor: pageHl, opacity: 0.85, boxShadow: `0 0 24px ${alpha(pageHl, 0.8)}` }} />
      </div>
      <div style={{ display: 'flex', flexDirection: 'column', position: 'absolute', left: QX + QS + 50, top: QY + 60, width: 560 }}>
        {[
          ['1', 'Point your camera at the code'],
          ['2', 'Get the free app'],
          ['3', 'Your rooms appear in seconds'],
        ].map(([n, t]) => (
          <div key={n} style={{ display: 'flex', alignItems: 'center', gap: 20, marginBottom: 34 }}>
            <div style={{ display: 'flex', width: 54, height: 54, borderRadius: 16, backgroundColor: mix(P.bg, P.fg, 0.1), alignItems: 'center', justifyContent: 'center' }}>
              <span style={{ fontSize: 26, fontWeight: 700, color: P.fg }}>{n}</span>
            </div>
            <span style={{ fontSize: 30, color: P.fg, width: 470 }}>{t}</span>
          </div>
        ))}
        <span style={{ fontSize: 24, color: P.muted, marginTop: 10 }}>{url.replace(/^https?:\/\//, '')}</span>
      </div>

      {/* phone */}
      <div style={{ display: 'flex', position: 'absolute', left: PX + (1 - phoneIn) * 700, top: PY, width: PW, height: PHH, transform: `rotate(${(1 - phoneIn) * 8}deg)` }}>
        <Phone P={P} w={PW} h={PHH} screen={tones[0]} statusColor={tones[2]}>
          {/* camera view */}
          <div style={{ display: 'flex', position: 'absolute', left: 0, top: 0, width: D.sw, height: D.sh, opacity: 1 - openApp }}>
            <div style={{ display: 'flex', position: 'absolute', left: -60, top: 120, width: D.sw + 120, height: 560, borderRadius: 40, backgroundColor: mix(tones[0], tones[2], 0.08), transform: 'rotate(-4deg)' }} />
            <div style={{ display: 'flex', position: 'absolute', left: camX, top: camY, transform: `rotate(-4deg)` }}>
              <QR m={m} size={camQS} dark={qrDark} light={qrLight} />
            </div>
            <Corners x={camX - 16 + (1 - lock) * -30} y={camY - 16 + (1 - lock) * -30} s={camQS + 32 + (1 - lock) * 60} color={pageHl === P.fg ? tones[2] : pageHl} />
            <div style={{ display: 'flex', position: 'absolute', left: 0, bottom: 70, width: D.sw, justifyContent: 'center' }}>
              <div style={{ display: 'flex', width: 92, height: 92, borderRadius: 46, backgroundColor: tones[2], opacity: 0.9 }} />
            </div>
            {/* banner */}
            <div style={{ display: 'flex', alignItems: 'center', gap: 14, position: 'absolute', left: 16, top: D.sb - 10 + (banner - 1) * 160, width: D.sw - 32, height: 96, padding: '0 18px', borderRadius: 28, backgroundColor: mix(tones[2], tones[0], 0.04), opacity: clamp(banner * 2), boxShadow: '0 12px 30px rgba(0,0,0,0.3)' }}>
              <div style={{ display: 'flex', width: 58, height: 58, borderRadius: 15, backgroundColor: pageHl === P.fg ? tones[0] : pageHl, alignItems: 'center', justifyContent: 'center' }}>
                <svg width="32" height="32" viewBox="0 0 24 24">
                  <path d="M4 11 L12 4 L20 11 V20 H4 Z M10 20 V14 H14 V20" stroke={pageHl === P.fg ? tones[2] : pageHlFg} strokeWidth="2.2" fill="none" strokeLinejoin="round" />
                </svg>
              </div>
              <div style={{ display: 'flex', flexDirection: 'column', flex: 1 }}>
                <span style={{ fontSize: 19, fontWeight: 700, color: tones[0] }}>{`Get ${appName}`}</span>
                <span style={{ fontSize: 15, color: mix(tones[0], tones[2], 0.4) }}>{url.replace(/^https?:\/\//, '')}</span>
              </div>
              <div style={{ display: 'flex', position: 'relative', height: 44, padding: '0 18px', borderRadius: 22, backgroundColor: pageHl === P.fg ? tones[0] : pageHl, alignItems: 'center', transform: `scale(${1 - 0.08 * Math.sin(tap * Math.PI)})` }}>
                <span style={{ fontSize: 17, fontWeight: 700, color: pageHl === P.fg ? tones[2] : pageHlFg }}>Open</span>
              </div>
            </div>
            <div style={{ display: 'flex', position: 'absolute', left: D.sw - 78 - 50 * tap, top: D.sb + 38 - 50 * tap, width: 100 * tap, height: 100 * tap, borderRadius: 50, backgroundColor: alpha(tones[2], 0.4 * (1 - tap)) }} />
          </div>

          {/* app */}
          {openApp > 0 && (
            <div style={{ display: 'flex', flexDirection: 'column', position: 'absolute', left: 0, top: 0, width: D.sw, height: D.sh, backgroundColor: P.card, opacity: openApp, padding: `${D.sb + 8}px 26px 0`, transform: `scale(${0.9 + 0.1 * openApp})` }}>
              <span style={{ fontSize: 17, color: P.muted }}>Good evening</span>
              <span style={{ fontSize: 32, fontWeight: 700, color: P.text, letterSpacing: -0.6 }}>{`${appName} home`}</span>
              <div style={{ display: 'flex', alignItems: 'center', gap: 20, marginTop: 20, padding: 20, borderRadius: 26, backgroundColor: P.tile }}>
                <div style={{ display: 'flex', position: 'relative', width: 200, height: 200, alignItems: 'center', justifyContent: 'center' }}>
                  <svg width="200" height="200" viewBox="0 0 200 200" style={{ position: 'absolute', left: 0, top: 0 }}>
                    <circle cx="100" cy="100" r={ringR} stroke={P.line} strokeWidth="14" fill="none" strokeLinecap="round" strokeDasharray={`${ringC * 0.75} ${ringC}`} transform="rotate(135 100 100)" />
                    <circle cx="100" cy="100" r={ringR} stroke={P.hl} strokeWidth="14" fill="none" strokeLinecap="round" strokeDasharray={`${ringC * 0.75 * tp} ${ringC}`} transform="rotate(135 100 100)" />
                  </svg>
                  <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center' }}>
                    <span style={{ fontSize: 46, fontWeight: 700, color: P.text, letterSpacing: -1.5 }}>{`${temp.toFixed(1)}°`}</span>
                    <span style={{ fontSize: 15, color: P.muted }}>{ms > 4600 && temp < 21.4 ? 'Heating' : 'Holding'}</span>
                  </div>
                </div>
                <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
                  <span style={{ fontSize: 15, color: P.muted }}>{rooms[0]}</span>
                  <span style={{ fontSize: 22, fontWeight: 700, color: P.text }}>Target 21.5°</span>
                  <span style={{ fontSize: 15, color: P.muted }}>Humidity 42%</span>
                </div>
              </div>
              <span style={{ fontSize: 19, fontWeight: 700, color: P.text, marginTop: 22 }}>Lights</span>
              {rooms.slice(0, 3).map((r, i) => {
                const on = lights(i);
                return (
                  <div key={i} style={{ display: 'flex', alignItems: 'center', gap: 14, marginTop: 12, padding: '14px 16px', borderRadius: 20, backgroundColor: P.tile }}>
                    <div style={{ display: 'flex', width: 44, height: 44, borderRadius: 14, backgroundColor: mix(P.line, P.hl, on), alignItems: 'center', justifyContent: 'center' }}>
                      <svg width="24" height="24" viewBox="0 0 24 24">
                        <path d="M9 18 H15 M10 21 H14 M12 3 A6 6 0 0 0 8 13.5 V15 H16 V13.5 A6 6 0 0 0 12 3 Z" stroke={on > 0.5 ? P.hlFg : P.text} strokeWidth="1.8" fill="none" strokeLinejoin="round" />
                      </svg>
                    </div>
                    <div style={{ display: 'flex', flexDirection: 'column', flex: 1 }}>
                      <span style={{ fontSize: 18, fontWeight: 600, color: P.text }}>{r}</span>
                      <span style={{ fontSize: 14, color: P.muted }}>{on > 0.5 ? `On · ${[80, 60, 30][i]}%` : 'Off'}</span>
                    </div>
                    <div style={{ display: 'flex', position: 'relative', width: 60, height: 34, borderRadius: 17, backgroundColor: mix(P.line, P.hl, on) }}>
                      <div style={{ display: 'flex', position: 'absolute', top: 3, left: 3 + 26 * on, width: 28, height: 28, borderRadius: 14, backgroundColor: P.card }} />
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </Phone>
      </div>
    </div>
  );
}
