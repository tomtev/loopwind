export const meta = {
  name: 'changelog-shortcut-release',
  description: 'A keyboard shortcut release: two keycaps press down, a command menu pops open over the product, the search types itself and the list filters to the new command, which gets picked before the menu closes again. Ends where it starts, so it loops.',
  type: 'video',
  size: { width: 1200, height: 630 },
  video: { fps: 30, duration: 7 },
  props: {
    product: 'string?',
    title: 'string?',
    subtitle: 'string?',
    modifier: { type: 'select', options: ['cmd', 'ctrl'], optional: true },
    keyLabel: 'string?',
    query: 'string?',
    placeholder: 'string?',
    commands: { type: 'list', label: 'Commands', optional: true, min: 2, max: 7, item: { label: 'string', hint: { type: 'string', optional: true } } },
  },
};

const clamp = (v) => Math.max(0, Math.min(1, v));
const easeOut = (t) => 1 - Math.pow(1 - clamp(t), 3);
const easeIn = (t) => Math.pow(clamp(t), 2.2);
const easeBack = (t) => {
  t = clamp(t);
  const k = 1.6;
  return 1 + (k + 1) * Math.pow(t - 1, 3) + k * Math.pow(t - 1, 2);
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

const defaultCommands = [
  { label: 'Create issue', hint: 'C' },
  { label: 'Invite teammate', hint: 'I' },
  { label: 'Search docs', hint: '/' },
  { label: 'Switch workspace', hint: 'W' },
  { label: 'Invite a guest', hint: 'G' },
  { label: 'Open settings', hint: ',' },
];

export default function ChangelogShortcutRelease({
  tw,
  fit,
  frame,
  config,
  product = 'Tracklane',
  title = 'Everything is one shortcut away',
  subtitle = 'The command menu, new in Tracklane 3.1',
  modifier = 'cmd',
  keyLabel = 'K',
  query = 'invite',
  placeholder = 'Type a command…',
  commands = defaultCommands,
}) {
  const c = config.colors;
  const hl = Math.abs(brightness(c.primary) - brightness(c.card)) > 0.2 ? c.primary : c.foreground;
  const hlFg = hl === c.primary ? c['primary-foreground'] : c.card;
  const f = frame % 210;

  // Timeline (frames)
  const MOD_DOWN = 18;
  const KEY_DOWN = 28;
  const OPEN = 32;
  const TYPE = 52;
  const PER = 6;
  const PICK = TYPE + query.length * PER + 26;
  const CLOSE = 166;
  const RELEASE = 50;

  const modPress = easeOut((f - MOD_DOWN) / 5) * (1 - easeOut((f - RELEASE - 4) / 8));
  const keyPress = easeOut((f - KEY_DOWN) / 5) * (1 - easeOut((f - RELEASE) / 8));
  const open = easeBack((f - OPEN) / 14) * (1 - easeIn((f - CLOSE) / 12));
  const openFade = clamp((f - OPEN) / 8) * (1 - clamp((f - CLOSE) / 12));
  const typed = Math.max(0, Math.min(query.length, Math.floor((f - TYPE) / PER) + 1));
  const shown = f < TYPE ? '' : query.slice(0, typed);
  const caretOn = Math.floor(f / 15) % 2 === 0 || (f >= TYPE && f < TYPE + query.length * PER);
  const pick = easeOut((f - PICK) / 8);

  // Each command collapses at the moment the typed text stops matching it
  const q = query.toLowerCase();
  const list = commands.slice(0, 7);
  const goneAt = list.map((cm) => {
    const l = cm.label.toLowerCase();
    for (let k = 1; k <= q.length; k++) if (!l.includes(q.slice(0, k))) return TYPE + (k - 1) * PER;
    return Infinity;
  });
  const firstMatch = goneAt.findIndex((g) => g === Infinity);
  const ROWH = 44;

  const line = mix(c.card, c.foreground, 0.1);
  const soft = mix(c.card, c.foreground, 0.04);
  const keyBase = mix(c.card, c.foreground, 0.22);

  const Key = ({ press, children, w = 118 }) => (
    <div style={{ display: 'flex', position: 'relative', width: w, height: 118 }}>
      <div style={{ display: 'flex', position: 'absolute', left: 0, top: 12, width: w, height: 106, borderRadius: 22, backgroundColor: keyBase }} />
      <div
        style={{
          ...tw('flex items-center justify-center absolute bg-card border border-border'),
          left: 0,
          top: press * 9,
          width: w,
          height: 106,
          borderRadius: 22,
          boxShadow: `0 ${10 - press * 8}px ${22 - press * 14}px rgba(0,0,0,0.25)`,
        }}
      >
        {children}
      </div>
    </div>
  );

  return (
    <div style={tw('flex w-full h-full bg-background relative overflow-hidden')}>
      {/* Left: the announcement */}
      <div style={{ ...tw('flex flex-col absolute'), left: 64, top: 64, width: 440, height: 502 }}>
        <span style={fit(product, { width: 300, max: 22, min: 14, className: 'font-bold text-foreground' })}>{product}</span>
        <div style={{ display: 'flex', gap: 16, marginTop: 56 }}>
          <Key press={modPress}>
            {modifier === 'ctrl' ? (
              <span style={{ fontSize: 34, fontWeight: 700, color: c.foreground }}>Ctrl</span>
            ) : (
              <svg width="50" height="50" viewBox="0 0 24 24">
                <path d="M15 6v12a3 3 0 1 0 3-3H6a3 3 0 1 0 3 3V6a3 3 0 1 0-3 3h12a3 3 0 1 0-3-3" stroke={c.foreground} strokeWidth="2" fill="none" strokeLinecap="round" strokeLinejoin="round" />
              </svg>
            )}
          </Key>
          <div style={{ display: 'flex', alignItems: 'center', height: 118 }}>
            <svg width="26" height="26" viewBox="0 0 24 24">
              <path d="M12 5v14M5 12h14" stroke={c['muted-foreground']} strokeWidth="2.6" strokeLinecap="round" />
            </svg>
          </div>
          <Key press={keyPress}>
            <span style={fit(keyLabel, { width: 90, max: 52, min: 24, className: 'font-bold text-foreground' })}>{keyLabel}</span>
          </Key>
        </div>
        <div style={tw('flex flex-1 flex-col justify-end')}>
          <div style={{ display: 'flex', width: 440, height: 150, alignItems: 'flex-end' }}>
            <span style={fit(title, { width: 440, height: 150, lines: 3, max: 52, min: 28, className: 'font-bold tracking-tight text-foreground', lineHeight: 1.05 })}>{title}</span>
          </div>
          <div style={{ display: 'flex', width: 440, marginTop: 14 }}>
            <span style={fit(subtitle, { width: 440, lines: 2, max: 21, min: 14, className: 'text-muted-foreground', lineHeight: 1.35 })}>{subtitle}</span>
          </div>
        </div>
      </div>

      {/* Right: product window */}
      <div style={{ ...tw('flex flex-col absolute bg-card border border-border rounded-2xl overflow-hidden'), left: 560, top: 56, width: 600, height: 518, boxShadow: '0 30px 60px rgba(0,0,0,0.3)' }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: 8, height: 40, paddingLeft: 16, borderBottom: `1px solid ${line}` }}>
          {[0, 1, 2].map((i) => (
            <div key={i} style={{ display: 'flex', width: 11, height: 11, borderRadius: 6, backgroundColor: line }} />
          ))}
        </div>
        <div style={tw('flex flex-1')}>
          <div style={{ display: 'flex', flexDirection: 'column', width: 150, padding: 18, gap: 14, backgroundColor: soft }}>
            {[70, 90, 60, 84, 52].map((w, i) => (
              <div key={i} style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                <div style={{ display: 'flex', width: 12, height: 12, borderRadius: 3, backgroundColor: i === 1 ? hl : line }} />
                <div style={{ display: 'flex', width: w, height: 7, borderRadius: 4, backgroundColor: line }} />
              </div>
            ))}
          </div>
          <div style={{ display: 'flex', flexDirection: 'column', flex: 1, padding: 24, gap: 12 }}>
            <div style={{ display: 'flex', width: 180, height: 14, borderRadius: 7, backgroundColor: line }} />
            {[0, 1, 2, 3, 4, 5].map((i) => (
              <div key={i} style={{ display: 'flex', alignItems: 'center', gap: 12, padding: '12px 14px', borderRadius: 10, backgroundColor: soft }}>
                <div style={{ display: 'flex', width: 14, height: 14, borderRadius: 7, border: `2px solid ${line}` }} />
                <div style={{ display: 'flex', width: 200 - (i % 3) * 40, height: 7, borderRadius: 4, backgroundColor: line }} />
                <div style={{ display: 'flex', flex: 1 }} />
                <div style={{ display: 'flex', width: 22, height: 22, borderRadius: 11, backgroundColor: line }} />
              </div>
            ))}
          </div>
        </div>

        {/* Dim + command menu */}
        <div style={{ display: 'flex', position: 'absolute', left: 0, top: 0, width: 600, height: 518, backgroundColor: c.background, opacity: openFade * 0.6 }} />
        {openFade > 0 && (
          <div
            style={{
              ...tw('flex flex-col absolute bg-card border border-border rounded-2xl'),
              left: 70,
              top: 72,
              width: 460,
              opacity: openFade,
              transform: `scale(${0.94 + open * 0.06}) translateY(${(1 - open) * -10}px)`,
              boxShadow: '0 24px 50px rgba(0,0,0,0.35)',
            }}
          >
            <div style={{ display: 'flex', alignItems: 'center', gap: 12, height: 56, padding: '0 18px', borderBottom: `1px solid ${line}` }}>
              <svg width="20" height="20" viewBox="0 0 24 24">
                <circle cx="10.5" cy="10.5" r="6.5" stroke={c['muted-foreground']} strokeWidth="2.2" fill="none" />
                <path d="M15.5 15.5 L20 20" stroke={c['muted-foreground']} strokeWidth="2.2" strokeLinecap="round" />
              </svg>
              <div style={{ display: 'flex', alignItems: 'center' }}>
                {shown ? <span style={{ fontSize: 20, color: c['card-foreground'] }}>{shown}</span> : null}
                <div style={{ display: 'flex', width: 2, height: 22, marginLeft: shown ? 2 : 0, marginRight: shown ? 0 : 4, backgroundColor: hl, opacity: caretOn ? 1 : 0 }} />
                {shown ? null : <span style={fit(placeholder, { width: 340, max: 20, min: 13, className: 'text-muted-foreground' })}>{placeholder}</span>}
              </div>
            </div>
            <div style={{ display: 'flex', flexDirection: 'column', padding: 8 }}>
              {list.map((cm, i) => {
                const g = goneAt[i];
                const out = g === Infinity ? 0 : easeOut((f - g) / 8);
                const h = ROWH * (1 - out);
                const sel = i === firstMatch ? pick : 0;
                const rowBg = mix(c.card, hl, sel);
                const txt = mix(c['card-foreground'], hlFg, sel);
                return (
                  <div key={i} style={{ display: 'flex', alignItems: 'center', gap: 12, height: h, padding: '0 12px', borderRadius: 10, overflow: 'hidden', opacity: 1 - out, backgroundColor: rowBg }}>
                    <div style={{ display: 'flex', width: 22, height: 22, borderRadius: 6, backgroundColor: sel > 0.5 ? mix(hlFg, hl, 0.3) : line }} />
                    <span style={fit(cm.label, { width: 300, max: 20, min: 12, className: 'font-bold', style: { color: txt } })}>{cm.label}</span>
                    <div style={{ display: 'flex', flex: 1 }} />
                    {cm.hint ? <span style={{ fontSize: 15, color: sel > 0.5 ? hlFg : c['muted-foreground'] }}>{cm.hint}</span> : null}
                  </div>
                );
              })}
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
