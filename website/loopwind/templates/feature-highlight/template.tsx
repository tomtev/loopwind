export const meta = {
  name: 'feature-highlight',
  description: 'A product-demo micro-interaction: a cursor glides to Send invoice, presses it, a spinner resolves to Sent and a confirmation toast appears. Colours come from loopwind.json: background, foreground, card, border, muted-foreground and primary',
  type: 'video',
  size: { width: 1200, height: 630 },
  video: { fps: 30, duration: 6 },
  props: {
    eyebrow: 'string?',
    headline: 'string?',
    description: 'string?',
    client: 'string?',
    amount: 'string?',
    accent: 'string?',
  },
};

// Colour helpers. Every colour comes from loopwind.json (config.colors), so the template follows any brand.
// Parse a hex colour (#rgb or #rrggbb) to [r, g, b], or null for anything else
function rgb(color) {
  const h = String(color || '').replace('#', '');
  if (!/^[0-9a-f]{3}([0-9a-f]{3})?$/i.test(h)) return null;
  const f = h.length === 3 ? h.split('').map((x) => x + x).join('') : h;
  return [0, 2, 4].map((i) => parseInt(f.slice(i, i + 2), 16));
}
// Perceived brightness 0-1 of a hex colour (non-hex colours count as light)
function brightness(color) {
  const c = rgb(color);
  return c ? (0.299 * c[0] + 0.587 * c[1] + 0.114 * c[2]) / 255 : 1;
}
// Mix two hex colours: t=0 → a, t=1 → b (non-hex colours are returned as they are)
function mix(a, b, t) {
  const [x, y] = [rgb(a), rgb(b)];
  if (!x || !y) return a;
  return '#' + x.map((v, i) => Math.round(v + (y[i] - v) * t).toString(16).padStart(2, '0')).join('');
}
// A hex colour at the given opacity
function alpha(color, a) {
  const c = rgb(color);
  return c ? `rgba(${c[0]},${c[1]},${c[2]},${a})` : color;
}

// Palette, filled from loopwind.json when the template renders (the sub-components read it)
const C = {};

const clamp = (x) => Math.max(0, Math.min(1, x));
const easeOut = (t) => 1 - Math.pow(1 - t, 3);
const easeInOut = (t) => (t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2);
const lerp = (a, b, t) => a + (b - a) * t;

// Panel geometry (absolute, so the cursor can aim at the button)
const P = { x: 520, y: 70, w: 610, h: 490 };
const BTN = { w: 150, h: 40 };
BTN.x = P.x + P.w - 28 - BTN.w;
BTN.y = P.y + P.h - 28 - BTN.h;

function Item({ name, detail, qty, total }) {
  return (
    <div style={{ display: 'flex', alignItems: 'center', padding: '11px 0', borderBottom: `1px solid ${C.hair}` }}>
      <div style={{ display: 'flex', flexDirection: 'column', flex: 1 }}>
        <span style={{ fontSize: 15, color: C.text }}>{name}</span>
        <span style={{ fontSize: 12, color: C.faint, marginTop: 1 }}>{detail}</span>
      </div>
      <span style={{ fontSize: 14, color: C.muted, width: 110 }}>{qty}</span>
      <span style={{ fontSize: 15, color: C.text, width: 90, textAlign: 'right' }}>{total}</span>
    </div>
  );
}

function Pill({ label, fg, bg, dot, border, opacity }) {
  return (
    <div style={{ display: 'flex', position: 'absolute', top: 0, right: 0, alignItems: 'center', gap: 6, padding: '4px 10px', borderRadius: 999, backgroundColor: bg, border: `1px solid ${border}`, opacity }}>
      <div style={{ display: 'flex', width: 6, height: 6, borderRadius: 3, backgroundColor: dot }} />
      <span style={{ fontSize: 12, color: fg }}>{label}</span>
    </div>
  );
}

export default function FeatureHighlight({
  frame = 0,
  pointer,
  config,
  eyebrow = 'Invoicing',
  headline = 'Send an invoice in one click.',
  description = 'Tessel fills in the details, emails your client and follows up until it’s paid.',
  client = 'Northwind Studio',
  amount = '$4,200.00',
  accent,
}) {
  const b = config.colors;
  const panel = b.card;
  const text = b['card-foreground'];
  Object.assign(C, {
    page: b.background, ink: b.foreground, text, muted: b['muted-foreground'], faint: mix(b['muted-foreground'], panel, 0.25),
    line: b.border, hair: mix(panel, text, 0.05), panel,
  });
  // The button and its states use primary (or the accent prop); the eyebrow falls back to the ink when primary is too close to the page
  const btn = accent || b.primary;
  const btnFg = accent ? '#ffffff' : b['primary-foreground'];
  const hl = accent || (Math.abs(brightness(b.primary) - brightness(b.background)) > 0.25 ? b.primary : b.foreground);
  const toastBg = b.foreground;
  const toastFg = b.background;
  const ms = (frame / 30) * 1000;

  // Pointer: rest → button (click) → back to rest, so the loop is seamless
  const rest = { x: 1150, y: 592 };
  const target = { x: BTN.x + BTN.w / 2, y: BTN.y + BTN.h / 2 };
  const stops = [rest, { ...target, at: 1450, click: true }, { ...rest, at: 3400 }];

  // Button: press (1450–1600), sending (1600–2150), sent (2150–4900), reset (4900–5400)
  const press = ms > 1450 && ms < 1620 ? 1 : 0;
  const sending = ms >= 1600 && ms < 2150;
  const sent = clamp((ms - 2150) / 200) * (1 - clamp((ms - 4900) / 500));
  const idle = 1 - sent;

  // Toast
  const toastIn = easeOut(clamp((ms - 2250) / 380));
  const toastOut = clamp((ms - 4350) / 350);
  const toast = toastIn * (1 - toastOut);

  const spin = (ms / 700) * 360;

  return (
    <div style={{ display: 'flex', width: '100%', height: '100%', position: 'relative', overflow: 'hidden', backgroundColor: C.page }}>
      {/* Copy */}
      <div style={{ display: 'flex', flexDirection: 'column', justifyContent: 'center', paddingLeft: 80, width: 470 }}>
        <span style={{ fontSize: 17, fontWeight: 700, color: hl }}>{eyebrow}</span>
        <span style={{ fontSize: 50, fontWeight: 700, color: C.ink, letterSpacing: -2.2, lineHeight: 1.05, marginTop: 14 }}>{headline}</span>
        <span style={{ fontSize: 19, color: C.muted, lineHeight: 1.45, marginTop: 20 }}>{description}</span>
      </div>

      {/* Invoice panel */}
      <div
        style={{
          display: 'flex',
          flexDirection: 'column',
          position: 'absolute',
          left: P.x,
          top: P.y,
          width: P.w,
          height: P.h,
          padding: 28,
          borderRadius: 16,
          backgroundColor: C.panel,
          border: `1px solid ${C.line}`,
          boxShadow: '0 1px 2px rgba(0,0,0,0.04), 0 12px 32px rgba(0,0,0,0.06)',
        }}
      >
        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
          <span style={{ fontSize: 13, color: C.muted }}>INV-0143 · Draft saved 2 min ago</span>
          <div style={{ display: 'flex', position: 'relative', width: 70, height: 24 }}>
            <Pill label="Draft" fg={C.muted} bg={C.panel} dot={C.line} border={C.line} opacity={idle} />
            <Pill label="Sent" fg={mix(btn, text, 0.25)} bg={mix(panel, btn, 0.14)} dot={btn} border={mix(panel, btn, 0.14)} opacity={sent} />
          </div>
        </div>

        <div style={{ display: 'flex', alignItems: 'center', gap: 12, marginTop: 20 }}>
          <div style={{ display: 'flex', width: 40, height: 40, borderRadius: 20, backgroundColor: mix(panel, text, 0.07), alignItems: 'center', justifyContent: 'center' }}>
            <span style={{ fontSize: 15, fontWeight: 700, color: C.muted }}>{client[0]}</span>
          </div>
          <div style={{ display: 'flex', flexDirection: 'column' }}>
            <span style={{ fontSize: 19, fontWeight: 700, color: C.ink, letterSpacing: -0.4 }}>{client}</span>
            <span style={{ fontSize: 13, color: C.muted }}>ap@northwind.studio</span>
          </div>
        </div>

        <div style={{ display: 'flex', flexDirection: 'column', marginTop: 20 }}>
          <div style={{ display: 'flex', paddingBottom: 8, borderBottom: `1px solid ${C.line}` }}>
            <span style={{ fontSize: 11, color: C.faint, flex: 1 }}>ITEM</span>
            <span style={{ fontSize: 11, color: C.faint, width: 110 }}>QTY</span>
            <span style={{ fontSize: 11, color: C.faint, width: 90, textAlign: 'right' }}>AMOUNT</span>
          </div>
          <Item name="Brand system, phase 2" detail="Logo, type, colour" qty="1 × $3,200" total="$3,200.00" />
          <Item name="Icon set" detail="24 icons, 2 weights" qty="1 × $640" total="$640.00" />
          <Item name="Revisions" detail="March 4 – March 9" qty="4h × $90" total="$360.00" />
        </div>

        <div style={{ display: 'flex', alignItems: 'baseline', justifyContent: 'space-between', marginTop: 18 }}>
          <span style={{ fontSize: 14, color: C.muted }}>Total due</span>
          <span style={{ fontSize: 30, fontWeight: 700, color: C.ink, letterSpacing: -1 }}>{amount}</span>
        </div>

        <div style={{ display: 'flex', alignItems: 'center', marginTop: 'auto', height: BTN.h }}>
          <span style={{ fontSize: 13, color: C.muted }}>Due Apr 14 · Net 30</span>
          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', marginLeft: 'auto', marginRight: BTN.w + 10, height: BTN.h, padding: '0 16px', borderRadius: 9, border: `1px solid ${C.line}` }}>
            <span style={{ fontSize: 14, color: C.text }}>Preview</span>
          </div>
        </div>
      </div>

      {/* Primary button: idle / pressed / sending state */}
      <div
        style={{
          display: 'flex',
          position: 'absolute',
          left: BTN.x,
          top: BTN.y,
          width: BTN.w,
          height: BTN.h,
          borderRadius: 9,
          alignItems: 'center',
          justifyContent: 'center',
          gap: 8,
          backgroundColor: press ? mix(btn, '#000000', 0.18) : btn,
          transform: `scale(${press ? 0.96 : 1})`,
          opacity: idle,
        }}
      >
        {sending ? (
          <div style={{ display: 'flex', width: 14, height: 14, borderRadius: 7, border: `2px solid ${alpha(btnFg, 0.35)}`, borderTopColor: btnFg, transform: `rotate(${spin}deg)` }} />
        ) : null}
        <span style={{ fontSize: 14, fontWeight: 700, color: btnFg }}>{sending ? 'Sending…' : 'Send invoice'}</span>
      </div>
      {/* Primary button: sent state */}
      <div
        style={{
          display: 'flex',
          position: 'absolute',
          left: BTN.x,
          top: BTN.y,
          width: BTN.w,
          height: BTN.h,
          borderRadius: 9,
          alignItems: 'center',
          justifyContent: 'center',
          gap: 8,
          backgroundColor: C.panel,
          border: `1px solid ${C.line}`,
          opacity: sent,
        }}
      >
        <div style={{ display: 'flex', width: 5, height: 10, marginTop: -3, borderRight: `2px solid ${C.text}`, borderBottom: `2px solid ${C.text}`, transform: 'rotate(45deg)' }} />
        <span style={{ fontSize: 14, fontWeight: 700, color: C.text }}>Sent</span>
      </div>

      {/* Toast */}
      <div
        style={{
          display: 'flex',
          position: 'absolute',
          left: P.x + (P.w - 400) / 2,
          top: 26 - (1 - toastIn) * 14,
          width: 400,
          height: 50,
          alignItems: 'center',
          gap: 12,
          padding: '0 16px',
          borderRadius: 12,
          backgroundColor: toastBg,
          boxShadow: '0 6px 16px rgba(0,0,0,0.16)',
          opacity: toast,
        }}
      >
        <div style={{ display: 'flex', width: 20, height: 20, borderRadius: 10, backgroundColor: btn, alignItems: 'center', justifyContent: 'center' }}>
          <svg width="12" height="12" viewBox="0 0 24 24" fill="none">
            <path d="M5 12.5l4.5 4.5L19 7.5" stroke={btnFg} strokeWidth="3.4" strokeLinecap="round" strokeLinejoin="round" />
          </svg>
        </div>
        <span style={{ fontSize: 14, color: toastFg, flex: 1 }}>Invoice sent to {client}</span>
        <span style={{ fontSize: 14, fontWeight: 700, color: mix(toastFg, toastBg, 0.4) }}>Undo</span>
      </div>

      {/* Pointer with click ripple (built-in helper) */}
      {pointer(stops, { type: 'hand', size: 26, rippleColor: btn })}
    </div>
  );
}
