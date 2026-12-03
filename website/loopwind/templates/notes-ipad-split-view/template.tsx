export const meta = {
  name: 'notes-ipad-split-view',
  description: 'A 16:9 promo for a notes app on a tablet in split view. A reading app slides in beside the note, the divider is dragged to half and half, then a finger lifts a photo out of the article and drops it into the note, which makes room for it, and a new checklist line types itself. The steps on the left light up as each one happens, and the second app slides away again for a seamless loop',
  type: 'video',
  size: { width: 1920, height: 1080 },
  video: { fps: 30, duration: 10 },
  props: {
    appName: 'string?',
    headline: 'string?',
    steps: 'string[]?',
    noteTitle: 'string?',
    typedLine: 'string?',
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

const TX = 660;
const TY = 110;
const TW = 1180;
const TH = 860;
const TB = 26;
const SW = TW - TB * 2;
const SH = TH - TB * 2;
const DIV = 14;

function Landscape({ P, w, h }) {
  return (
    <svg width={w} height={h} viewBox="0 0 400 200" preserveAspectRatio="xMidYMid slice">
      <rect x="0" y="0" width="400" height="200" fill={mix(P.card, P.text, 0.08)} />
      <circle cx="300" cy="60" r="26" fill={P.hl} />
      <path d="M0 150 L80 90 L150 135 L230 70 L320 140 L400 100 V200 H0 Z" fill={mix(P.card, P.text, 0.22)} />
      <path d="M0 175 L110 130 L200 170 L290 140 L400 170 V200 H0 Z" fill={mix(P.card, P.text, 0.35)} />
    </svg>
  );
}

function Check({ P, on }) {
  return (
    <div style={{ display: 'flex', width: 30, height: 30, borderRadius: 9, backgroundColor: on ? P.hl : P.line, alignItems: 'center', justifyContent: 'center', flexShrink: 0 }}>
      {on && (
        <svg width="20" height="20" viewBox="0 0 24 24">
          <path d="M5 12.5 L10 17 L19 7" stroke={P.hlFg} strokeWidth="3.2" fill="none" strokeLinecap="round" strokeLinejoin="round" />
        </svg>
      )}
    </div>
  );
}

export default function NotesIpadSplitView({
  fit,
  frame,
  config,
  appName = 'Margin',
  headline = 'Two apps side by side. No copy and paste.',
  steps = ['Open any app beside your note', 'Drag the divider to resize', 'Drop photos and links right in'],
  noteTitle = 'Coastal path, day two',
  typedLine = 'Book the 9:40 ferry back',
}) {
  const P = palette(config.colors);
  const ms = (frame / 30) * 1000;

  const back = seg(ms, 8500, 900, inOut);
  const keep = 1 - back;
  const split = (0.34 * seg(ms, 900, 900, inOut) + 0.16 * seg(ms, 2500, 900, inOut)) * keep;
  const rightW = SW * split;
  const leftW = SW - rightW - (split > 0.001 ? DIV : 0);
  const side = 280 * (1 - seg(ms, 2500, 900, inOut) * keep);
  const paneX = SW - rightW;

  // drag & drop
  const lift = seg(ms, 4000, 300);
  const move = seg(ms, 4300, 1000, inOut);
  const drop = seg(ms, 5300, 350);
  const insertH = 200 * seg(ms, 5200, 500, inOut) * keep;
  const inserted = ms > 5450;
  const editorX = side + 56;
  const editorW = leftW - side - 112;
  const srcX = paneX + 40;
  const srcY = 250;
  const srcW = Math.max(10, rightW - 80);
  const dstX = editorX;
  const dstY = 344;
  const g = { x: srcX + (dstX - srcX) * move, y: srcY + (dstY - srcY) * move - Math.sin(move * Math.PI) * 60 };
  const gw = srcW + (editorW - srcW) * move;
  const dragging = ms > 4000 && !inserted;
  // finger
  const fingerOn = (ms > 2450 && ms < 3500) || (ms > 3900 && ms < 5700);
  const fx = ms < 3600 ? SW - rightW - DIV / 2 : g.x + gw / 2;
  const fy = ms < 3600 ? SH / 2 : g.y + 110;
  const fingerOp = seg(ms, 2450, 150) * (1 - seg(ms, 3350, 150)) + seg(ms, 3900, 150) * (1 - seg(ms, 5550, 150));

  // typing
  const typed = typedLine.slice(0, Math.floor(typedLine.length * clamp((ms - 6200) / 1300)));
  const typedOp = (ms > 6100 ? 1 : 0) * keep;
  const caretOn = Math.floor(ms / 400) % 2 === 0 && ms < 8200;

  const active = ms < 2400 ? 0 : ms < 3900 ? 1 : ms < 8400 ? 2 : 0;

  return (
    <div style={{ display: 'flex', width: '100%', height: '100%', position: 'relative', backgroundColor: P.bg, overflow: 'hidden' }}>
      {/* left copy */}
      <div style={{ display: 'flex', alignItems: 'center', gap: 16, position: 'absolute', left: 110, top: 150 }}>
        <div style={{ display: 'flex', width: 56, height: 56, borderRadius: 15, backgroundColor: P.hl, alignItems: 'center', justifyContent: 'center' }}>
          <svg width="30" height="30" viewBox="0 0 24 24">
            <path d="M6 4 H15 L19 8 V20 H6 Z M9 11 H16 M9 15 H14" stroke={P.hlFg} strokeWidth="2.2" fill="none" strokeLinejoin="round" strokeLinecap="round" />
          </svg>
        </div>
        <span style={{ fontSize: 36, fontWeight: 700, color: P.fg, letterSpacing: -0.6 }}>{appName}</span>
      </div>
      <div style={{ display: 'flex', position: 'absolute', left: 110, top: 250, width: 520, height: 330, alignItems: 'center' }}>
        <span style={{ ...fit(headline, { lines: 4, max: 80, min: 40, className: 'font-bold tracking-tight text-balance', lineHeight: 1.05 }), color: P.fg }}>{headline}</span>
      </div>
      <div style={{ display: 'flex', flexDirection: 'column', position: 'absolute', left: 110, top: 650, width: 500, gap: 26 }}>
        {steps.slice(0, 3).map((s, i) => (
          <div key={i} style={{ display: 'flex', alignItems: 'center', gap: 20 }}>
            <div style={{ display: 'flex', width: 5, height: 46, borderRadius: 3, backgroundColor: i === active ? P.hl : mix(P.bg, P.fg, 0.16) }} />
            <div style={{ display: 'flex', width: 470 }}>
              <span style={{ ...fit(s, { lines: 1, max: 28, min: 18, className: 'font-semibold' }), color: i === active ? P.fg : P.muted }}>{s}</span>
            </div>
          </div>
        ))}
      </div>

      {/* tablet */}
      <div style={{ display: 'flex', position: 'absolute', left: TX, top: TY, width: TW, height: TH, borderRadius: 64, backgroundColor: P.bezel, backgroundImage: `linear-gradient(160deg, ${mix(P.bezel, '#ffffff', 0.18)} 0%, ${P.bezel} 12%, ${P.bezel} 100%)`, boxShadow: '0 40px 100px rgba(0,0,0,0.32)' }}>
        <div style={{ display: 'flex', position: 'absolute', left: TB, top: TB, width: SW, height: SH, borderRadius: 40, backgroundColor: P.card, overflow: 'hidden' }}>
          {/* NOTES APP */}
          <div style={{ display: 'flex', position: 'absolute', left: 0, top: 0, width: leftW, height: SH, overflow: 'hidden', borderRadius: split > 0.001 ? 22 : 0 }}>
            {/* sidebar */}
            <div style={{ display: 'flex', flexDirection: 'column', position: 'absolute', left: side - 280, top: 0, width: 280, height: SH, backgroundColor: P.tile, padding: '70px 26px 0' }}>
              <span style={{ fontSize: 30, fontWeight: 700, color: P.text }}>Notes</span>
              {[
                ['Coastal path, day two', 'Today'],
                ['Packing list', 'Yesterday'],
                ['Ferry times', 'Mon'],
                ['Gift ideas', 'Sun'],
                ['Reading list', '2 May'],
              ].map(([a, b], i) => (
                <div key={a} style={{ display: 'flex', flexDirection: 'column', marginTop: i ? 6 : 22, padding: '14px 16px', borderRadius: 14, backgroundColor: i === 0 ? P.line : 'transparent' }}>
                  <span style={{ fontSize: 20, fontWeight: 600, color: P.text }}>{i === 0 ? noteTitle : a}</span>
                  <span style={{ fontSize: 16, color: P.muted, marginTop: 2 }}>{b}</span>
                </div>
              ))}
            </div>
            {/* editor */}
            <div style={{ display: 'flex', flexDirection: 'column', position: 'absolute', left: editorX, top: 70, width: editorW }}>
              <span style={{ fontSize: 16, color: P.muted }}>14 May · 08:12</span>
              <span style={{ ...fit(noteTitle, { width: 430, lines: 1, max: 42, min: 28, className: 'font-bold' }), color: P.text, letterSpacing: -1.2, marginTop: 6 }}>{noteTitle}</span>
              <span style={{ fontSize: 22, color: P.text, lineHeight: 1.5, marginTop: 18, opacity: 0.85 }}>Fog until ten, then the cliffs opened up. Lunch at the harbour café, then 14 km along the ridge to the lighthouse.</span>
              <div style={{ display: 'flex', height: insertH, marginTop: insertH > 1 ? 24 : 0, borderRadius: 20, overflow: 'hidden', opacity: inserted ? keep : 0 }}>
                <Landscape P={P} w={editorW} h={180} />
              </div>
              <span style={{ fontSize: 24, fontWeight: 700, color: P.text, marginTop: 30 }}>Tomorrow</span>
              {[
                ['Refill water at the hostel', true],
                ['Pick up trail map', true],
                ['Call Ines about dinner', false],
              ].map(([a, on]) => (
                <div key={a} style={{ display: 'flex', alignItems: 'center', gap: 16, marginTop: 16 }}>
                  <Check P={P} on={on} />
                  <span style={{ fontSize: 22, color: P.text, opacity: on ? 0.55 : 1 }}>{a}</span>
                </div>
              ))}
              <div style={{ display: 'flex', alignItems: 'center', gap: 16, marginTop: 16, opacity: typedOp }}>
                <Check P={P} on={false} />
                <span style={{ fontSize: 22, color: P.text }}>{typed}</span>
                <div style={{ display: 'flex', width: 3, height: 28, marginLeft: -12, backgroundColor: P.hl, opacity: caretOn ? 1 : 0 }} />
              </div>
            </div>
          </div>

          {/* divider handle */}
          {split > 0.001 && (
            <div style={{ display: 'flex', position: 'absolute', left: leftW, top: 0, width: DIV, height: SH, backgroundColor: P.bezel, alignItems: 'center', justifyContent: 'center' }}>
              <div style={{ display: 'flex', width: 5, height: 70, borderRadius: 3, backgroundColor: mix(P.bezel, '#ffffff', 0.45) }} />
            </div>
          )}

          {/* READER APP */}
          <div style={{ display: 'flex', flexDirection: 'column', position: 'absolute', left: paneX, top: 0, width: Math.max(1, rightW), height: SH, backgroundColor: P.card, borderRadius: 22, overflow: 'hidden' }}>
            <div style={{ display: 'flex', flexDirection: 'column', width: 660, padding: '62px 40px 0' }}>
              <div style={{ display: 'flex', alignItems: 'center', height: 50, borderRadius: 14, backgroundColor: P.tile, padding: '0 18px', width: Math.max(40, rightW - 80) }}>
                <span style={{ fontSize: 18, color: P.muted }}>atlas.guide/coastal-path</span>
              </div>
              <span style={{ fontSize: 30, fontWeight: 700, color: P.text, letterSpacing: -0.6, marginTop: 26, whiteSpace: 'nowrap' }}>The lighthouse loop</span>
              <span style={{ fontSize: 18, color: P.muted, marginTop: 6 }}>Atlas Guides · 8 min read</span>
              <div style={{ display: 'flex', position: 'absolute', left: 40, top: srcY, width: srcW, height: 200, borderRadius: 18, overflow: 'hidden', opacity: dragging ? 0.25 : 1 }}>
                <Landscape P={P} w={srcW} h={200} />
              </div>
              <span style={{ position: 'absolute', left: 40, top: srcY + 226, fontSize: 20, color: P.text, lineHeight: 1.55, width: Math.max(40, rightW - 80), opacity: 0.85 }}>The trail leaves the harbour on an old cart road, climbs through heather and follows the ridge for most of the afternoon. Start early: the last ferry leaves at 17:20.</span>
            </div>
          </div>

          {/* dragged photo */}
          {dragging && (
            <div style={{ display: 'flex', position: 'absolute', left: g.x, top: g.y, width: gw, height: 200 - 20 * move, borderRadius: 20, overflow: 'hidden', transform: `scale(${1 + 0.05 * lift * (1 - drop)}) rotate(${Math.sin(move * Math.PI) * -3}deg)`, boxShadow: `0 ${30 * lift}px ${60 * lift}px rgba(0,0,0,0.35)` }}>
              <Landscape P={P} w={gw} h={200 - 20 * move} />
            </div>
          )}

          {/* finger */}
          <div style={{ display: 'flex', position: 'absolute', left: fx - 34, top: fy - 34, width: 68, height: 68, borderRadius: 34, backgroundColor: alpha(P.text, 0.28), opacity: fingerOn ? fingerOp : 0 }} />
          {/* status bar */}
          <div style={{ display: 'flex', position: 'absolute', left: 0, top: 0, width: SW, height: 44, alignItems: 'center', justifyContent: 'space-between', padding: '0 34px' }}>
            <span style={{ fontSize: 18, fontWeight: 700, color: P.text }}>9:41  Thu 14 May</span>
            <span style={{ fontSize: 18, fontWeight: 700, color: P.text }}>100%</span>
          </div>
        </div>
      </div>
    </div>
  );
}
