export const meta = {
  name: 'music-app-phone-spin',
  description: 'A 16:9 Google Play promo for a music app. The phone turns edge-on like a card flip and comes back round with a new screen each time: now playing with a moving scrubber, a playlist, then synced lyrics scrolling line by line. The headline on the left changes with each turn, and the last turn lands back on the first screen for a seamless loop',
  type: 'video',
  size: { width: 1920, height: 1080 },
  video: { fps: 30, duration: 9.9 },
  props: {
    appName: 'string?',
    features: { type: 'list', label: 'Features', optional: true, min: 3, max: 3, item: { title: 'string', subtitle: 'string' } },
    track: 'string?',
    artist: 'string?',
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

const PW = 440;
const PHH = 900;
const D = phoneDims(PW, PHH);

// Generated cover art: overlapping shapes in brand tones
function Cover({ P, size, variant = 0, radius = 22 }) {
  const shapes = [
    [
      ['circle', 0.62, 0.38, 0.34, P.hl],
      ['rect', 0.08, 0.52, 0.5, P.text],
      ['circle', 0.3, 0.72, 0.16, P.muted],
    ],
    [
      ['rect', 0.12, 0.12, 0.56, P.muted],
      ['circle', 0.66, 0.66, 0.26, P.hl],
    ],
    [
      ['circle', 0.5, 0.5, 0.4, P.text],
      ['circle', 0.5, 0.5, 0.18, P.hl],
    ],
    [
      ['rect', 0.5, 0.1, 0.4, P.hl],
      ['rect', 0.1, 0.5, 0.4, P.text],
    ],
  ][variant % 4];
  return (
    <div style={{ display: 'flex', width: size, height: size, borderRadius: radius, overflow: 'hidden', backgroundColor: P.line, flexShrink: 0 }}>
      <svg width={size} height={size} viewBox="0 0 100 100">
        {shapes.map(([k, a, b, c, col], i) =>
          k === 'circle' ? <circle key={i} cx={a * 100} cy={b * 100} r={c * 100} fill={col} /> : <rect key={i} x={a * 100} y={b * 100} width={c * 100} height={c * 100} fill={col} />
        )}
      </svg>
    </div>
  );
}

function Icon({ d, color, size = 30, fill = false }) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24">
      <path d={d} fill={fill ? color : 'none'} stroke={fill ? 'none' : color} strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  );
}

function NowPlaying({ P, t, track, artist }) {
  const pos = 72 + t / 1000;
  const p = pos / 214;
  const mmss = (s) => `${Math.floor(s / 60)}:${String(Math.floor(s % 60)).padStart(2, '0')}`;
  return (
    <div style={{ display: 'flex', flexDirection: 'column', width: D.sw, height: D.sh, padding: `${D.sb + 18}px 30px 0` }}>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
        <Icon d="M6 9 L12 15 L18 9" color={P.muted} size={26} />
        <span style={{ fontSize: 16, color: P.muted }}>Playing from Late Drive</span>
        <Icon d="M5 12 h.01 M12 12 h.01 M19 12 h.01" color={P.muted} size={26} />
      </div>
      <div style={{ display: 'flex', marginTop: 26 }}>
        <Cover P={P} size={D.sw - 60} variant={0} radius={26} />
      </div>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginTop: 30 }}>
        <div style={{ display: 'flex', flexDirection: 'column', width: 290 }}>
          <span style={{ fontSize: 30, fontWeight: 700, color: P.text, letterSpacing: -0.6 }}>{track}</span>
          <span style={{ fontSize: 20, color: P.muted, marginTop: 2 }}>{artist}</span>
        </div>
        <Icon d="M12 20 C5 15 3 12 3 8.5 A4.5 4.5 0 0 1 12 6 A4.5 4.5 0 0 1 21 8.5 C21 12 19 15 12 20 Z" color={P.hl} size={34} fill />
      </div>
      <div style={{ display: 'flex', height: 6, borderRadius: 3, backgroundColor: P.line, marginTop: 30 }}>
        <div style={{ display: 'flex', width: `${p * 100}%`, height: 6, borderRadius: 3, backgroundColor: P.text }} />
      </div>
      <div style={{ display: 'flex', justifyContent: 'space-between', marginTop: 10 }}>
        <span style={{ fontSize: 15, color: P.muted }}>{mmss(pos)}</span>
        <span style={{ fontSize: 15, color: P.muted }}>{`-${mmss(214 - pos)}`}</span>
      </div>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginTop: 22, padding: '0 6px' }}>
        <Icon d="M4 7 h3 l10 10 h3 M4 17 h3 l3-3 M14 10 l3-3 h3" color={P.muted} size={28} />
        <Icon d="M18 6 L9 12 L18 18 Z M6 6 V18" color={P.text} size={36} fill={false} />
        <div style={{ display: 'flex', width: 84, height: 84, borderRadius: 42, backgroundColor: P.hl, alignItems: 'center', justifyContent: 'center' }}>
          <div style={{ display: 'flex', gap: 9 }}>
            <div style={{ display: 'flex', width: 9, height: 30, borderRadius: 3, backgroundColor: P.hlFg }} />
            <div style={{ display: 'flex', width: 9, height: 30, borderRadius: 3, backgroundColor: P.hlFg }} />
          </div>
        </div>
        <Icon d="M6 6 L15 12 L6 18 Z M18 6 V18" color={P.text} size={36} />
        <Icon d="M17 2 l4 4 -4 4 M3 11 V9 a3 3 0 0 1 3-3 h15 M7 22 l-4-4 4-4 M21 13 v2 a3 3 0 0 1-3 3 H3" color={P.muted} size={28} />
      </div>
    </div>
  );
}

function Playlist({ P, t, tr }) {
  const rows = [
    ['Neon Harbour', 'Coastal Static', '3:34'],
    ['Paper Planes at Dusk', 'Juniper Vale', '4:02'],
    ['Low Tide Radio', 'The Morrow Set', '3:11'],
    ['Glasshouse', 'Ada Kestrel', '2:58'],
    ['Slow Motion City', 'Coastal Static', '3:47'],
    ['Overpass', 'Fen & Ivory', '4:20'],
  ];
  const playing = 2;
  return (
    <div style={{ display: 'flex', flexDirection: 'column', width: D.sw, height: D.sh, padding: `${D.sb + 18}px 30px 0` }}>
      <div style={{ display: 'flex', gap: 22, alignItems: 'flex-end' }}>
        <Cover P={P} size={150} variant={1} radius={18} />
        <div style={{ display: 'flex', flexDirection: 'column' }}>
          <span style={{ fontSize: 16, color: P.muted }}>Playlist · 42 songs</span>
          <span style={{ fontSize: 34, fontWeight: 700, color: P.text, letterSpacing: -0.8, marginTop: 4 }}>Late Drive</span>
          <span style={{ fontSize: 16, color: P.muted, marginTop: 4 }}>2 h 31 min</span>
        </div>
      </div>
      <div style={{ display: 'flex', gap: 14, marginTop: 26 }}>
        <div style={{ display: 'flex', flex: 1, height: 56, borderRadius: 16, backgroundColor: P.hl, alignItems: 'center', justifyContent: 'center' }}>
          <span style={{ fontSize: 19, fontWeight: 700, color: P.hlFg }}>Play</span>
        </div>
        <div style={{ display: 'flex', flex: 1, height: 56, borderRadius: 16, backgroundColor: P.tile, alignItems: 'center', justifyContent: 'center' }}>
          <span style={{ fontSize: 19, fontWeight: 700, color: P.text }}>Shuffle</span>
        </div>
      </div>
      <div style={{ display: 'flex', flexDirection: 'column', marginTop: 18 }}>
        {rows.map(([a, b, c], i) => (
          <div key={a} style={{ display: 'flex', alignItems: 'center', gap: 16, padding: '13px 0', borderBottom: `1.5px solid ${P.hair}`, opacity: seg(tr, -300 + i * 70, 400), transform: `translateY(${(1 - seg(tr, -300 + i * 70, 500)) * 16}px)` }}>
            <Cover P={P} size={52} variant={i + 1} radius={10} />
            <div style={{ display: 'flex', flexDirection: 'column', flex: 1 }}>
              <span style={{ fontSize: 20, fontWeight: 600, color: i === playing ? P.hl : P.text }}>{a}</span>
              <span style={{ fontSize: 15, color: P.muted }}>{b}</span>
            </div>
            {i === playing ? (
              <div style={{ display: 'flex', alignItems: 'flex-end', gap: 3, height: 20 }}>
                {[0, 1, 2].map((k) => (
                  <div key={k} style={{ display: 'flex', width: 4, height: 6 + 14 * Math.abs(Math.sin(t / 260 + k * 1.3)), borderRadius: 2, backgroundColor: P.hl }} />
                ))}
              </div>
            ) : (
              <span style={{ fontSize: 15, color: P.muted }}>{c}</span>
            )}
          </div>
        ))}
      </div>
    </div>
  );
}

function Lyrics({ P, t, track, artist }) {
  const lines = ['Headlights on the water', 'Counting every mile', 'You said we’d never make it', 'But we drove it all the while', 'Turn the radio louder', 'Let the city fade away'];
  const LH = 112;
  const cur = Math.min(lines.length - 1, 1 + Math.floor(Math.max(0, t - 300) / 900));
  const scroll = (1 + Math.max(0, Math.min(lines.length - 2, (t - 300) / 900))) ;
  const s = Math.floor(scroll) + inOut((scroll % 1) / 0.45);
  return (
    <div style={{ display: 'flex', flexDirection: 'column', width: D.sw, height: D.sh, padding: `${D.sb + 18}px 30px 0` }}>
      <div style={{ display: 'flex', alignItems: 'center', gap: 16 }}>
        <Cover P={P} size={64} variant={0} radius={12} />
        <div style={{ display: 'flex', flexDirection: 'column' }}>
          <span style={{ fontSize: 21, fontWeight: 700, color: P.text }}>{track}</span>
          <span style={{ fontSize: 16, color: P.muted }}>{artist}</span>
        </div>
      </div>
      <div style={{ display: 'flex', position: 'relative', height: 560, marginTop: 36, overflow: 'hidden' }}>
        {lines.map((l, i) => {
          const y = (i - s + 1) * LH;
          const on = i === cur;
          return (
            <span key={l} style={{ position: 'absolute', left: 0, top: y, width: D.sw - 60, fontSize: 31, fontWeight: 700, lineHeight: 1.15, letterSpacing: -0.6, color: on ? P.text : P.muted, opacity: on ? 1 : 0.45 }}>
              {l}
            </span>
          );
        })}
      </div>
      <div style={{ display: 'flex', height: 5, borderRadius: 3, backgroundColor: P.line, marginTop: 10 }}>
        <div style={{ display: 'flex', width: `${(0.38 + t / 60000) * 100}%`, height: 5, borderRadius: 3, backgroundColor: P.hl }} />
      </div>
    </div>
  );
}

export default function MusicAppPhoneSpin({
  fit,
  frame,
  config,
  appName = 'Tempo',
  track = 'Neon Harbour',
  artist = 'Coastal Static',
  features = [
    { title: 'Music that follows your mood', subtitle: 'Mixes that change with your day, made fresh every morning.' },
    { title: 'Playlists built for the drive', subtitle: 'Save, reorder and share in a couple of taps.' },
    { title: 'Sing along with live lyrics', subtitle: 'Every line lights up right on the beat.' },
  ],
}) {
  const P = palette(config.colors);
  const ms = (frame / 30) * 1000;
  const PER = 3300;
  const FLIP = 760;
  const k = Math.min(2, Math.floor(ms / PER));
  const local = ms - k * PER;
  const u = inOut((local - (PER - FLIP)) / FLIP); // 0 → 1 over the flip
  const theta = u * Math.PI; // 0 → 180°
  const showNext = theta > Math.PI / 2;
  const screenIdx = showNext ? (k + 1) % 3 : k;
  const phi = showNext ? theta - Math.PI : theta;
  const sx = Math.max(0.002, Math.abs(Math.cos(phi)));
  const skew = Math.sin(phi) * 9;
  const shade = Math.abs(Math.sin(phi)) * 0.55;
  // screen-local time: the next screen starts fresh when it turns in
  const tScreen = showNext ? local - PER : local;
  const t = Math.max(0, tScreen);
  const Screens = [NowPlaying, Playlist, Lyrics];
  const S = Screens[screenIdx];
  const float = Math.sin((ms / 9900) * Math.PI * 2) * 10;

  // headline index changes halfway through the flip
  const hIdx = screenIdx;
  const hLocal = showNext ? local - PER : local;
  const hIn = seg(hLocal, -FLIP / 2, FLIP / 2);
  const hOut = seg(local, PER - FLIP + 40, 300, inOut);
  const hOp = showNext ? hIn : 1 - hOut;
  const hY = showNext ? (1 - hIn) * 30 : -hOut * 20;

  return (
    <div style={{ display: 'flex', width: '100%', height: '100%', position: 'relative', backgroundColor: P.bg, overflow: 'hidden' }}>
      {/* stage disc behind the phone */}
      <div style={{ display: 'flex', position: 'absolute', left: 1360 - 470, top: 540 - 470, width: 940, height: 940, borderRadius: 470, backgroundColor: mix(P.bg, P.fg, 0.04) }} />
      <div style={{ display: 'flex', position: 'absolute', left: 1360 - 330, top: 540 - 330, width: 660, height: 660, borderRadius: 330, backgroundColor: mix(P.bg, P.fg, 0.07) }} />

      {/* left copy */}
      <div style={{ display: 'flex', position: 'absolute', left: 150, top: 150, alignItems: 'center', gap: 18 }}>
        <div style={{ display: 'flex', width: 64, height: 64, borderRadius: 17, backgroundColor: P.hl, alignItems: 'center', justifyContent: 'center' }}>
          <div style={{ display: 'flex', alignItems: 'flex-end', gap: 5, height: 30 }}>
            {[0.5, 1, 0.7, 0.35].map((h, i) => (
              <div key={i} style={{ display: 'flex', width: 6, height: 30 * h, borderRadius: 3, backgroundColor: P.hlFg }} />
            ))}
          </div>
        </div>
        <span style={{ fontSize: 40, fontWeight: 700, color: P.fg, letterSpacing: -0.8 }}>{appName}</span>
      </div>
      <div style={{ display: 'flex', flexDirection: 'column', position: 'absolute', left: 150, top: 330, width: 760, opacity: hOp, transform: `translateY(${hY}px)` }}>
        <div style={{ display: 'flex', width: 760, height: 250, alignItems: 'flex-end' }}>
          <span style={{ ...fit(features[hIdx].title, { lines: 2, max: 104, min: 48, className: 'font-bold tracking-tight text-balance', lineHeight: 1.04 }), color: P.fg }}>{features[hIdx].title}</span>
        </div>
        <div style={{ display: 'flex', width: 640, marginTop: 28 }}>
          <span style={{ ...fit(features[hIdx].subtitle, { lines: 2, max: 34, min: 22, lineHeight: 1.35, className: 'text-balance' }), color: P.muted }}>{features[hIdx].subtitle}</span>
        </div>
      </div>
      {/* step bars */}
      <div style={{ display: 'flex', position: 'absolute', left: 150, top: 860, gap: 12 }}>
        {[0, 1, 2].map((i) => (
          <div key={i} style={{ display: 'flex', width: 72, height: 6, borderRadius: 3, backgroundColor: mix(P.bg, P.fg, 0.16), overflow: 'hidden' }}>
            <div style={{ display: 'flex', width: i === hIdx ? 72 : 0, height: 6, backgroundColor: P.hl }} />
          </div>
        ))}
      </div>

      {/* floor shadow */}
      <div style={{ display: 'flex', position: 'absolute', left: 1360 - (PW * sx) / 2 - 20, top: 1010, width: PW * sx + 40, height: 30, borderRadius: 30, backgroundColor: 'rgba(0,0,0,0.35)', filter: 'blur(14px)' }} />

      {/* phone */}
      <div style={{ display: 'flex', position: 'absolute', left: 1360 - PW / 2, top: 90 + float, width: PW, height: PHH, transform: `scaleX(${sx}) skewY(${skew}deg)` }}>
        <Phone P={P} w={PW} h={PHH}>
          <S P={P} t={t} tr={tScreen} track={track} artist={artist} />
        </Phone>
        <div style={{ display: 'flex', position: 'absolute', left: 0, top: 0, width: PW, height: PHH, borderRadius: D.r, backgroundColor: `rgba(0,0,0,${shade})` }} />
      </div>
    </div>
  );
}
