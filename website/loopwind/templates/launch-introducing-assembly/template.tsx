export const meta = {
  name: 'launch-introducing-assembly',
  description: 'An "Introducing" card built live in a design tool: a frame is drawn, the feature name is typed in, then a pointer drags the size slider, switches the weight to bold and picks the brand colour before the frame is deselected and the tagline appears',
  type: 'video',
  size: { width: 1200, height: 630 },
  video: { fps: 30, duration: 10 },
  props: {
    kicker: 'string?',
    feature: 'string?',
    tagline: 'string?',
  },
};

function rgb(c) {
  const h = String(c || '').replace('#', '');
  if (!/^[0-9a-f]{3}([0-9a-f]{3})?$/i.test(h)) return [128, 128, 128];
  const f = h.length === 3 ? h.split('').map((x) => x + x).join('') : h;
  return [0, 2, 4].map((i) => parseInt(f.slice(i, i + 2), 16));
}
const brightness = (c) => { const [r, g, b] = rgb(c); return (0.299 * r + 0.587 * g + 0.114 * b) / 255; };
const alpha = (c, a) => { const [r, g, b] = rgb(c); return `rgba(${r},${g},${b},${a})`; };
const clamp = (v) => Math.max(0, Math.min(1, v));
const ease = (t) => 1 - Math.pow(1 - clamp(t), 3);
const inOut = (t) => { t = clamp(t); return t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2; };

// Canvas frame
const FR = { x: 70, y: 150, w: 660, h: 300 };
// Inspector
const IN = { x: 800, y: 40, w: 360, h: 550 };

export default function LaunchIntroducingAssembly({
  tw, fit, frame, config, pointer,
  kicker = 'Introducing',
  feature = 'Smart Views',
  tagline = 'Saved filters that update themselves as your data changes.',
}) {
  const c = config?.colors || {};
  const ms = (frame / 30) * 1000;
  const hl = Math.abs(brightness(c.primary) - brightness(c.background)) > 0.2 ? c.primary : c.foreground;
  const hlCard = Math.abs(brightness(c.primary) - brightness(c.card)) > 0.2 ? c.primary : c.foreground;
  const out = inOut((ms - 9300) / 600);

  // 1. Frame draws
  const fd = inOut((ms - 300) / 800);
  const fw = FR.w * fd, fh = FR.h * fd;
  // 2. Text typed
  const T0 = 1150;
  const kick = kicker.slice(0, Math.max(0, Math.min(kicker.length, Math.floor((ms - T0) / 45))));
  const N0 = T0 + kicker.length * 45 + 150;
  const name = feature.slice(0, Math.max(0, Math.min(feature.length, Math.floor((ms - N0) / 55))));
  // 3. Size slider drag
  const sizeT = inOut((ms - 3000) / 900);
  const target = fit(feature, { width: FR.w - 80, max: 120, min: 40, className: 'font-bold tracking-tighter leading-none' }).fontSize;
  const small = Math.min(44, target);
  const fs = small + (target - small) * sizeT;
  // 4. Weight
  const bold = ms > 4500;
  const boldT = ease((ms - 4500) / 250);
  // 5. Colour
  const colT = ease((ms - 5900) / 300);
  // 6. Deselect + tagline
  const desel = ease((ms - 6800) / 400);
  const tagT = ease((ms - 7100) / 700);

  const sliderX = 24 + 260 * (0.15 + 0.85 * sizeT);
  const insRow = (y) => IN.y + y;

  const handle = (x, y) => (
    <div style={{ display: 'flex', position: 'absolute', left: x - 6, top: y - 6, width: 12, height: 12, backgroundColor: c.card, border: `2px solid ${hl}` }} />
  );

  return (
    <div style={{ ...tw('flex w-full h-full bg-background'), position: 'relative' }}>
      <div style={{ display: 'flex', position: 'absolute', left: 0, top: 0, width: 1200, height: 630, opacity: Math.min(ease(ms / 400), 1 - out) }}>
        {/* Canvas dots */}
        <svg width="760" height="630" style={{ position: 'absolute', left: 0, top: 0 }}>
          {Array.from({ length: 19 * 16 }).map((_, i) => (
            <circle key={i} cx={20 + (i % 19) * 40} cy={15 + Math.floor(i / 19) * 40} r="1.6" fill={c.border} />
          ))}
        </svg>

        {/* Frame label */}
        <div style={{ display: 'flex', position: 'absolute', left: FR.x, top: FR.y - 34, gap: 10, opacity: (fd > 0.05 ? 1 : 0) * (1 - desel) }}>
          <span style={{ fontSize: 15, color: hl, fontWeight: 600 }}>Frame</span>
          <span style={{ fontSize: 15, color: c['muted-foreground'] }}>{`${Math.round(fw)} × ${Math.round(fh)}`}</span>
        </div>
        {/* Frame */}
        <div style={{ display: 'flex', position: 'absolute', left: FR.x, top: FR.y, width: fw, height: fh, border: fd > 0.01 ? `2px solid ${alpha(hl, 1 - desel)}` : 'none' }} />
        {fd > 0.05 && desel < 1 && (
          <div style={{ display: 'flex', position: 'absolute', left: 0, top: 0, width: 760, height: 630, opacity: 1 - desel }}>
            {handle(FR.x, FR.y)}{handle(FR.x + fw, FR.y)}{handle(FR.x, FR.y + fh)}{handle(FR.x + fw, FR.y + fh)}
          </div>
        )}

        {/* Content inside the frame */}
        <div style={{ display: 'flex', flexDirection: 'column', justifyContent: 'center', position: 'absolute', left: FR.x + 40, top: FR.y, width: FR.w - 80, height: FR.h }}>
          <div style={{ display: 'flex', alignItems: 'center', height: 34 }}>
            <span style={{ fontSize: 28, fontWeight: 500, color: colT > 0.5 ? hl : c['muted-foreground'] }}>{kick}</span>
            {ms > T0 && ms < N0 && <div style={{ display: 'flex', width: 2, height: 28, marginLeft: 3, backgroundColor: c.foreground }} />}
          </div>
          <div style={{ display: 'flex', position: 'relative', alignItems: 'center', marginTop: 10, height: target * 1.05 }}>
            <span style={{ fontSize: fs, lineHeight: 1, letterSpacing: -fs * 0.04, fontWeight: 400, color: c.foreground, opacity: 1 - boldT, position: 'absolute', left: 0, whiteSpace: 'nowrap' }}>{name}</span>
            <span style={{ fontSize: fs, lineHeight: 1, letterSpacing: -fs * 0.04, fontWeight: 700, color: c.foreground, opacity: boldT, position: 'absolute', left: 0, whiteSpace: 'nowrap' }}>{name}</span>
            {ms > N0 && ms < N0 + feature.length * 55 + 300 && <div style={{ display: 'flex', position: 'absolute', left: 0, top: 0, width: 0, height: 0 }} />}
          </div>
          <div style={{ display: 'flex', marginTop: 18, opacity: tagT, transform: `translateY(${(1 - tagT) * 14}px)` }}>
            <span style={fit(tagline, { width: FR.w - 80, lines: 2, max: 24, min: 14, className: 'text-muted-foreground leading-snug' })}>{tagline}</span>
          </div>
        </div>

        {/* Inspector */}
        <div style={{ ...tw('flex flex-col bg-card border border-border rounded-2xl'), position: 'absolute', left: IN.x, top: IN.y, width: IN.w, height: IN.h, boxShadow: '0 20px 50px rgba(0,0,0,0.25)' }}>
          <div style={tw('flex items-center justify-between px-6 py-5 border-b border-border')}>
            <span style={tw('text-lg font-semibold text-foreground')}>Text</span>
            <span style={tw('text-base text-muted-foreground')}>{ms > N0 ? feature : 'Nothing selected'}</span>
          </div>
          {/* Size */}
          <div style={tw('flex flex-col px-6 pt-6')}>
            <div style={tw('flex justify-between')}>
              <span style={tw('text-base text-muted-foreground')}>Size</span>
              <span style={tw('text-base text-foreground')}>{Math.round(fs)}</span>
            </div>
            <div style={{ display: 'flex', position: 'relative', height: 28, marginTop: 10, alignItems: 'center' }}>
              <div style={{ display: 'flex', width: 284, height: 6, borderRadius: 3, backgroundColor: c.border, marginLeft: 24 }} />
              <div style={{ display: 'flex', position: 'absolute', left: 24, top: 11, width: sliderX - 24, height: 6, borderRadius: 3, backgroundColor: hlCard }} />
              <div style={{ display: 'flex', position: 'absolute', left: sliderX - 11, top: 3, width: 22, height: 22, borderRadius: 11, backgroundColor: c.foreground, boxShadow: '0 2px 6px rgba(0,0,0,0.3)' }} />
            </div>
          </div>
          {/* Weight */}
          <div style={tw('flex flex-col px-6 pt-7')}>
            <span style={tw('text-base text-muted-foreground')}>Weight</span>
            <div style={{ ...tw('flex mt-3 p-1 rounded-xl'), backgroundColor: c.muted }}>
              {['Regular', 'Bold'].map((w, i) => {
                const on = (i === 1) === bold;
                return (
                  <div key={w} style={{ ...tw('flex flex-1 justify-center py-2 rounded-lg'), backgroundColor: on ? c.card : 'transparent', boxShadow: on ? '0 1px 4px rgba(0,0,0,0.25)' : 'none' }}>
                    <span style={{ fontSize: 16, fontWeight: i === 1 ? 700 : 400, color: on ? c.foreground : c['muted-foreground'] }}>{w}</span>
                  </div>
                );
              })}
            </div>
          </div>
          {/* Colour */}
          <div style={tw('flex flex-col px-6 pt-7')}>
            <span style={tw('text-base text-muted-foreground')}>Accent</span>
            <div style={tw('flex gap-3 mt-3')}>
              {[c.foreground, c['muted-foreground'], hlCard].map((col, i) => (
                <div key={i} style={{ display: 'flex', width: 40, height: 40, borderRadius: 10, backgroundColor: col, transform: `scale(${i === 2 && colT > 0 ? 1 + 0.12 * Math.sin(Math.PI * colT) : 1})`, opacity: i === 2 || colT < 0.5 ? 1 : 0.55 }} />
              ))}
            </div>
          </div>
          {/* Layer list */}
          <div style={tw('flex flex-col px-6 pt-7 mt-auto pb-6')}>
            <span style={tw('text-base text-muted-foreground')}>Layers</span>
            {[['Frame', fd > 0.05], [kicker, ms > T0], [feature, ms > N0], ['Tagline', ms > 7100]].map(([l, on], i) => (
              <div key={i} style={{ display: 'flex', alignItems: 'center', gap: 10, marginTop: 10, opacity: on ? 1 : 0.25, paddingLeft: i ? 18 : 0 }}>
                <div style={{ display: 'flex', width: 12, height: 12, borderRadius: 3, border: `2px solid ${c['muted-foreground']}` }} />
                <span style={{ fontSize: 15, color: c.foreground }}>{l}</span>
              </div>
            ))}
          </div>
        </div>

        {pointer([
          { x: 1020, y: 610 },
          { x: FR.x + 10, y: FR.y + 10, at: 280 },
          { x: FR.x + FR.w, y: FR.y + FR.h, at: 1100 },
          { x: IN.x + 63, y: insRow(142), at: 2900, click: true },
          { x: IN.x + 284, y: insRow(142), at: 3900 },
          { x: IN.x + 262, y: insRow(241), at: 4450, click: true },
          { x: 952, y: insRow(347), at: 5850, click: true },
          { x: 1020, y: 610, at: 7000 },
        ], { color: c.foreground, outline: c.background, size: 26 })}
      </div>
    </div>
  );
}
