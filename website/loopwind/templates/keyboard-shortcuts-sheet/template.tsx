export const meta = {
  name: 'keyboard-shortcuts-sheet',
  description: 'A keyboard shortcuts cheat sheet: one shortcut at a time, big keycaps press down on the left while the matching row lights up and its keys press in the list',
  type: 'video',
  size: { width: 1200, height: 630 },
  video: { fps: 30, duration: 9 },
  props: {
    product: 'string?',
    title: 'string?',
    shortcuts: { type: 'list', label: 'Shortcuts', min: 4, max: 8, optional: true, item: { keys: 'string', action: 'string' } },
  },
};

// ── Colour helpers for the loopwind.json tokens ────────────────────────────
function rgb(c: string) {
  const h = String(c || '').replace('#', '');
  const f = h.length === 3 ? h.split('').map((x) => x + x).join('') : h.slice(0, 6);
  return [0, 2, 4].map((i) => parseInt(f.slice(i, i + 2), 16) || 0);
}
function mix(a: string, b: string, t: number) {
  const [x, y] = [rgb(a), rgb(b)];
  return '#' + x.map((v, i) => Math.round(v + (y[i] - v) * t).toString(16).padStart(2, '0')).join('');
}
function brightness(c: string) {
  const [r, g, b] = rgb(c);
  return (0.299 * r + 0.587 * g + 0.114 * b) / 255;
}
const hl = (c: Record<string, string>, surface: string) => (Math.abs(brightness(c.primary) - brightness(surface)) > 0.2 ? c.primary : c.foreground);

// ── Motion helpers ──────────────────────────────────────────────────────────
const clamp = (v: number) => Math.max(0, Math.min(1, v));
const outCubic = (t: number) => 1 - Math.pow(1 - t, 3);
const outBack = (t: number) => { const c1 = 1.5, c3 = c1 + 1; return 1 + c3 * Math.pow(t - 1, 3) + c1 * Math.pow(t - 1, 2); };

const defaultShortcuts = [
  { keys: 'Cmd K', action: 'Open the command menu' },
  { keys: 'C', action: 'Create an issue' },
  { keys: 'G I', action: 'Go to your inbox' },
  { keys: 'Shift A', action: 'Assign to yourself' },
  { keys: 'Cmd Enter', action: 'Send the comment' },
  { keys: 'E', action: 'Archive the thread' },
  { keys: 'Cmd B', action: 'Hide the sidebar' },
  { keys: '?', action: 'See every shortcut' },
];

const LEAD = 500, SLOT = 1000;

export default function KeyboardShortcutsSheet({ tw, fit, frame, config, product = 'Relay', title = 'Eight shortcuts that save you an hour a week', shortcuts = defaultShortcuts }) {
  const c = config.colors;
  const t = (frame / meta.video.fps) * 1000;
  const A = hl(c, c.card);
  const onA = A === c.primary ? c['primary-foreground'] : c.background;
  const cap = mix(c.card, c.foreground, 0.08);
  const capEdge = mix(c.card, c.foreground, 0.2);
  const list = shortcuts.slice(0, 8);
  const idx = Math.floor((t - LEAD) / SLOT);
  const local = t - LEAD - idx * SLOT;
  const active = t >= LEAD && idx < list.length ? idx : -1;

  // press amount of key j in the active slot (0 up, 1 down)
  const press = (j: number) => {
    const at = 260 + j * 160;
    return clamp((local - at) / 70) * (1 - clamp((local - 760) / 90));
  };

  function Key({ label, size, p, big }: { label: string; size: number; p: number; big?: boolean }) {
    const w = Math.max(size, label.length > 1 ? label.length * size * 0.24 + size * 0.5 : size);
    const depth = big ? 7 : 3;
    return (
      <div style={{ display: 'flex', position: 'relative', width: w, height: size + depth }}>
        <div style={{ display: 'flex', position: 'absolute', left: 0, top: depth, width: w, height: size, borderRadius: size * 0.2, backgroundColor: mix(capEdge, A, p * 0.6) }} />
        <div
          style={{
            display: 'flex', position: 'absolute', left: 0, top: depth * p, width: w, height: size, borderRadius: size * 0.2,
            alignItems: 'center', justifyContent: 'center',
            backgroundColor: mix(cap, A, p), border: `1px solid ${mix(c.border, A, p)}`,
          }}
        >
          <span style={{ fontSize: label.length > 1 ? size * 0.3 : size * 0.42, fontWeight: 600, color: mix(c.foreground, onA, p) }}>{label}</span>
        </div>
      </div>
    );
  }

  const cur = active >= 0 ? list[active] : null;
  const showK = clamp(local / 200) * (1 - clamp((local - 860) / 140));

  return (
    <div style={tw('flex w-full h-full relative bg-background')}>
      {/* Left: title + the big keys */}
      <div style={{ display: 'flex', flexDirection: 'column', position: 'absolute', left: 60, top: 56, width: 470, height: 518 }}>
        <span style={{ fontSize: 20, fontWeight: 600, color: c['muted-foreground'] }}>{`${product} shortcuts`}</span>
        <div style={tw('flex mt-3 h-[150px] items-start')}>
          <span style={fit(title, { lines: 3, max: 44, min: 26, className: 'font-bold tracking-tight text-foreground leading-tight text-balance' })}>{title}</span>
        </div>
        <div style={{ display: 'flex', flexDirection: 'column', flex: 1, justifyContent: 'center', gap: 22 }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: 14, height: 120, opacity: cur ? showK : 0, transform: `translateY(${(1 - outCubic(showK)) * 14}px)` }}>
            {cur
              ? cur.keys.split(' ').map((k, j, arr) => (
                  <div key={j} style={{ display: 'flex', alignItems: 'center', gap: 14 }}>
                    <Key label={k} size={96} p={press(j)} big />
                    {j < arr.length - 1 ? <span style={{ fontSize: 30, fontWeight: 500, color: c['muted-foreground'] }}>{cur.keys.split(' ')[0].length > 1 ? '+' : 'then'}</span> : null}
                  </div>
                ))
              : null}
          </div>
          <div style={{ display: 'flex', height: 40, opacity: cur ? clamp((local - 300) / 200) * (1 - clamp((local - 860) / 140)) : 0 }}>
            <span style={{ ...fit(cur?.action || ' ', { width: 470, max: 30, min: 18, className: 'font-semibold' }), color: A }}>{cur?.action || ''}</span>
          </div>
        </div>
      </div>

      {/* Right: the cheat sheet */}
      <div style={{ ...tw('flex flex-col absolute bg-card border border-border rounded-3xl'), left: 580, top: 40, width: 560, height: 550, padding: '18px 14px', boxShadow: '0 30px 60px rgba(0,0,0,0.2)' }}>
        {list.map((s, i) => {
          const on = i === active ? clamp(local / 150) * (1 - clamp((local - 880) / 120)) : 0;
          const keys = s.keys.split(' ');
          return (
            <div key={i} style={{ display: 'flex', flex: 1, alignItems: 'center', justifyContent: 'space-between', padding: '0 18px', borderRadius: 14, backgroundColor: mix(c.card, mix(c.card, c.foreground, 0.06), on), borderBottom: i < list.length - 1 && on === 0 && !(i + 1 === active) ? `1px solid ${mix(c.card, c.border, 0.7)}` : '1px solid transparent' }}>
              <span style={{ ...fit(s.action, { width: 330, max: 19, min: 13, className: on > 0.5 ? 'font-semibold' : 'font-normal' }), color: on > 0.5 ? c.foreground : mix(c['muted-foreground'], c.foreground, 0.35) }}>{s.action}</span>
              <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
                {keys.map((k, j) => (
                  <Key key={j} label={k} size={34} p={i === active ? press(j) : 0} />
                ))}
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}
