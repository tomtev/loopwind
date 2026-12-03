export const meta = {
  name: 'launch-command-palette',
  description: 'Command menu launch: the shortcut keys press, the palette opens over the app, a query types and filters the results live, the selection moves and Enter runs the action, which lands as a new row and a toast',
  type: 'video',
  size: { width: 1200, height: 630 },
  video: { fps: 30, duration: 9 },
  props: {
    kicker: 'string?',
    headline: 'string?',
    sub: 'string?',
    query: 'string?',
    commands: '{label: string, group: string, hint?: string}[]?',
    pick: 'number?',
    toast: 'string?',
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

const DEFAULT_COMMANDS = [
  { label: 'Create invoice', group: 'Actions', hint: 'C I' },
  { label: 'Create customer', group: 'Actions', hint: 'C U' },
  { label: 'Search invoices', group: 'Actions', hint: '/' },
  { label: 'Invite teammate', group: 'Actions' },
  { label: 'Go to Reports', group: 'Navigate', hint: 'G R' },
  { label: 'Go to Invoice settings', group: 'Navigate', hint: 'G S' },
  { label: 'Switch theme', group: 'Navigate' },
];

const ROWS = [
  ['INV-2041', 'Halden & Co.', '$4,200.00', 'Paid'],
  ['INV-2040', 'Northwind Labs', '$12,850.00', 'Due in 5 days'],
  ['INV-2039', 'Kestrel Health', '$980.00', 'Paid'],
  ['INV-2038', 'Oakridge Studio', '$3,100.00', 'Overdue'],
  ['INV-2037', 'Pinecrest Ltd.', '$7,460.00', 'Paid'],
  ['INV-2036', 'Brightwater', '$2,240.00', 'Paid'],
];

function CmdIcon({ size = 22, color }) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24">
      <path d="M9 9 V6.5 A2.5 2.5 0 1 0 6.5 9 H17.5 A2.5 2.5 0 1 0 15 6.5 V17.5 A2.5 2.5 0 1 0 17.5 15 H6.5 A2.5 2.5 0 1 0 9 17.5 Z" stroke={color} strokeWidth="1.9" fill="none" strokeLinejoin="round" />
    </svg>
  );
}

export default function LaunchCommandPalette({
  tw, fit, frame, config,
  kicker = 'New in Tally',
  headline = 'Every action, one shortcut away',
  sub = 'Create, search and jump anywhere without leaving the keyboard.',
  query = 'invoice',
  commands = DEFAULT_COMMANDS,
  pick = 0,
  toast = 'Invoice INV-2042 created',
}) {
  const c = config?.colors || {};
  const ms = (frame / 30) * 1000;
  const hl = Math.abs(brightness(c.primary) - brightness(c.card)) > 0.2 ? c.primary : c.foreground;

  const PRESS = 500, OPEN = 800;
  const Q0 = 1300, QP = 140;
  const typedQ = query.slice(0, Math.max(0, Math.min(query.length, Math.floor((ms - Q0) / QP))));
  const qDone = Q0 + query.length * QP;
  const tokens = typedQ.toLowerCase().split(' ').filter(Boolean);
  const results = commands.filter((cm) => tokens.every((t) => cm.label.toLowerCase().includes(t)));
  // selection: down, down, back up to the pick, then Enter
  const DOWN1 = qDone + 500, DOWN2 = DOWN1 + 450, UP = DOWN2 + 450, ENTER = UP + 600;
  let sel = 0;
  if (ms >= DOWN1) sel = 1;
  if (ms >= DOWN2) sel = 2;
  if (ms >= UP) sel = Math.min(pick, Math.max(0, results.length - 1));
  sel = Math.min(sel, Math.max(0, results.length - 1));
  const CLOSE = ENTER + 220;
  const openT = ease((ms - OPEN) / 280) * (1 - ease((ms - CLOSE) / 220));
  const isOpen = ms >= OPEN && ms < CLOSE + 220;
  const enterFlash = ms >= ENTER && ms < CLOSE;
  const rowT = ease((ms - CLOSE - 150) / 450) * (1 - inOut((ms - 8100) / 500));
  const toastT = ease((ms - CLOSE - 300) / 400) * (1 - inOut((ms - 7700) / 400));
  const keyDown = (ms >= PRESS && ms < OPEN + 120);

  const Key = ({ children, w = 66, down }) => (
    <div style={{ display: 'flex', width: w, height: 66, borderRadius: 14, alignItems: 'center', justifyContent: 'center', backgroundColor: c.card, border: `1px solid ${c.border}`, boxShadow: down ? `0 1px 0 ${c.border}` : `0 5px 0 ${c.border}`, transform: `translateY(${down ? 4 : 0}px)` }}>
      {children}
    </div>
  );

  // Highlight matched characters
  const label = (text, active) => {
    const t = typedQ.trim().toLowerCase();
    const i = t ? text.toLowerCase().indexOf(t) : -1;
    const col = active ? c.foreground : c.foreground;
    if (i < 0) return <span style={{ fontSize: 18, color: col }}>{text}</span>;
    return (
      <div style={{ display: 'flex' }}>
        <span style={{ fontSize: 18, color: col, whiteSpace: 'pre' }}>{text.slice(0, i)}</span>
        <span style={{ fontSize: 18, color: col, fontWeight: 700, whiteSpace: 'pre' }}>{text.slice(i, i + t.length)}</span>
        <span style={{ fontSize: 18, color: col, whiteSpace: 'pre' }}>{text.slice(i + t.length)}</span>
      </div>
    );
  };

  let lastGroup = '';
  return (
    <div style={{ ...tw('flex w-full h-full bg-background'), position: 'relative' }}>
      {/* Left copy */}
      <div style={{ display: 'flex', flexDirection: 'column', position: 'absolute', left: 56, top: 64, width: 380, height: 500, justifyContent: 'space-between' }}>
        <div style={tw('flex flex-col')}>
          <span style={{ ...tw('text-xl font-medium'), color: hl }}>{kicker}</span>
          <span style={{ ...fit(headline, { width: 380, lines: 3, max: 58, min: 30, className: 'font-bold text-foreground tracking-tighter leading-none' }), marginTop: 12 }}>{headline}</span>
          <span style={{ ...fit(sub, { width: 360, lines: 3, max: 21, min: 14, className: 'text-muted-foreground leading-snug' }), marginTop: 18 }}>{sub}</span>
        </div>
        <div style={tw('flex items-center gap-3')}>
          <Key down={keyDown}><CmdIcon size={28} color={c.foreground} /></Key>
          <Key down={keyDown}><span style={{ fontSize: 28, fontWeight: 600, color: c.foreground }}>K</span></Key>
        </div>
      </div>

      {/* App window */}
      <div style={{ ...tw('flex flex-col bg-card border border-border rounded-2xl'), position: 'absolute', left: 480, top: 40, width: 680, height: 550, overflow: 'hidden' }}>
        <div style={tw('flex items-center justify-between px-6 py-4 border-b border-border')}>
          <span style={tw('text-xl font-semibold text-foreground')}>Invoices</span>
          <div style={tw('flex items-center gap-2 px-3 py-1 rounded-lg bg-muted')}>
            <CmdIcon size={14} color={c['muted-foreground']} />
            <span style={tw('text-sm text-muted-foreground')}>K</span>
          </div>
        </div>
        <div style={{ display: 'flex', flexDirection: 'column', paddingLeft: 24, paddingRight: 24 }}>
          {/* New row */}
          <div style={{ display: 'flex', alignItems: 'center', height: 58 * rowT, overflow: 'hidden', backgroundColor: alpha(hl, 0.12 * rowT), marginLeft: -24, marginRight: -24, paddingLeft: 24, paddingRight: 24, opacity: rowT }}>
            <span style={{ fontSize: 17, width: 120, color: c.foreground, fontWeight: 600 }}>INV-2042</span>
            <span style={{ fontSize: 17, width: 210, color: c.foreground }}>Draft</span>
            <span style={{ fontSize: 17, width: 140, color: c.foreground }}>$0.00</span>
            <span style={{ fontSize: 17, color: hl, fontWeight: 600 }}>Just now</span>
          </div>
          {ROWS.map((r, i) => (
            <div key={i} style={{ display: 'flex', alignItems: 'center', height: 58, borderTop: i || rowT > 0.05 ? `1px solid ${c.border}` : 'none' }}>
              <span style={{ fontSize: 17, width: 120, color: c['muted-foreground'] }}>{r[0]}</span>
              <span style={{ fontSize: 17, width: 210, color: c.foreground }}>{r[1]}</span>
              <span style={{ fontSize: 17, width: 140, color: c.foreground }}>{r[2]}</span>
              <span style={{ fontSize: 17, color: c['muted-foreground'] }}>{r[3]}</span>
            </div>
          ))}
        </div>
      </div>
      {/* Dim */}
      <div style={{ display: 'flex', position: 'absolute', left: 480, top: 40, width: 680, height: 550, borderRadius: 16, backgroundColor: `rgba(0,0,0,${0.35 * openT})` }} />

      {/* Palette */}
      {isOpen && (
        <div style={{ ...tw('flex flex-col bg-card border border-border rounded-2xl'), position: 'absolute', left: 530, top: 86, width: 580, opacity: openT, transform: `scale(${0.96 + 0.04 * openT})`, boxShadow: '0 30px 80px rgba(0,0,0,0.45)', overflow: 'hidden' }}>
          <div style={tw('flex items-center gap-3 px-5 border-b border-border h-[62px]')}>
            <svg width="20" height="20" viewBox="0 0 20 20"><circle cx="8.5" cy="8.5" r="5.5" stroke={c['muted-foreground']} strokeWidth="2" fill="none" /><path d="M13 13 L17 17" stroke={c['muted-foreground']} strokeWidth="2" strokeLinecap="round" /></svg>
            {typedQ ? <span style={{ fontSize: 20, color: c.foreground }}>{typedQ}</span> : <span style={{ fontSize: 20, color: c['muted-foreground'] }}>Type a command or search…</span>}
            {ms < qDone + 200 && Math.floor(ms / 400) % 2 === 0 && <div style={{ display: 'flex', width: 2, height: 24, marginLeft: -10, backgroundColor: c.foreground }} />}
          </div>
          <div style={{ display: 'flex', flexDirection: 'column', padding: '8px 8px 10px' }}>
            {results.map((cm, i) => {
              const head = cm.group !== lastGroup;
              lastGroup = cm.group;
              const active = i === sel;
              return (
                <div key={cm.label} style={{ display: 'flex', flexDirection: 'column' }}>
                  {head && <span style={{ fontSize: 14, color: c['muted-foreground'], padding: '10px 12px 6px' }}>{cm.group}</span>}
                  <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', height: 44, padding: '0 12px', borderRadius: 10, backgroundColor: active ? (enterFlash ? alpha(hl, 0.3) : c.muted) : 'transparent' }}>
                    <div style={tw('flex items-center gap-3')}>
                      <div style={{ display: 'flex', width: 24, height: 24, borderRadius: 6, backgroundColor: active ? hl : c.border }} />
                      {label(cm.label, active)}
                    </div>
                    {active ? (
                      <svg width="20" height="20" viewBox="0 0 20 20"><path d="M16 4 V11 H5 M8 7.5 L4.5 11 L8 14.5" stroke={c['muted-foreground']} strokeWidth="1.8" fill="none" strokeLinecap="round" strokeLinejoin="round" /></svg>
                    ) : (
                      cm.hint ? <span style={{ fontSize: 14, color: c['muted-foreground'] }}>{cm.hint}</span> : null
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      )}

      {/* Toast */}
      <div style={{ ...tw('flex items-center gap-3 px-5 py-3 rounded-xl'), position: 'absolute', left: 820 - 170, top: 520, width: 340, justifyContent: 'center', backgroundColor: c.foreground, opacity: toastT, transform: `translateY(${(1 - toastT) * 16}px)`, boxShadow: '0 12px 30px rgba(0,0,0,0.3)' }}>
        <svg width="18" height="18" viewBox="0 0 20 20"><path d="M4 10.5 L8.5 15 L16 6" stroke={c.background} strokeWidth="2.6" fill="none" strokeLinecap="round" strokeLinejoin="round" /></svg>
        <span style={{ ...fit(toast, { width: 270, max: 17, min: 12, className: 'font-medium' }), color: c.background }}>{toast}</span>
      </div>
    </div>
  );
}
