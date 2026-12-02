export const meta = {
  name: 'feature-highlight',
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

const C = {
  page: '#f5f5f4',
  ink: '#0c0a09',
  text: '#1c1917',
  muted: '#78716c',
  faint: '#a8a29e',
  line: '#e7e5e4',
  hair: '#f2f1ef',
};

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
  eyebrow = 'Invoicing',
  headline = 'Send an invoice in one click.',
  description = 'Tessel fills in the details, emails your client and follows up until it’s paid.',
  client = 'Northwind Studio',
  amount = '$4,200.00',
  accent = '#2563eb',
}) {
  const ms = (frame / 30) * 1000;

  // Cursor: rest → button → back to rest (rest position matches the first frame for a clean loop)
  const rest = { x: 1150, y: 592 };
  const target = { x: BTN.x + BTN.w / 2 - 6, y: BTN.y + BTN.h / 2 - 4 };
  const go = easeInOut(clamp((ms - 350) / 1000));
  const back = easeInOut(clamp((ms - 2500) / 900));
  const arc = Math.sin(Math.PI * go) * -26 + Math.sin(Math.PI * back) * 18;
  let cx = lerp(rest.x, target.x, go);
  let cy = lerp(rest.y, target.y, go) + arc;
  cx = lerp(cx, rest.x, back);
  cy = lerp(cy, rest.y, back);

  // Button: press (1450–1600), sending (1600–2150), sent (2150–4900), reset (4900–5400)
  const press = ms > 1450 && ms < 1620 ? 1 : 0;
  const sending = ms >= 1600 && ms < 2150;
  const sent = clamp((ms - 2150) / 200) * (1 - clamp((ms - 4900) / 500));
  const idle = 1 - sent;
  const cursorScale = press ? 0.86 : 1;

  // Toast
  const toastIn = easeOut(clamp((ms - 2250) / 380));
  const toastOut = clamp((ms - 4350) / 350);
  const toast = toastIn * (1 - toastOut);

  const spin = (ms / 700) * 360;

  return (
    <div style={{ display: 'flex', width: '100%', height: '100%', position: 'relative', overflow: 'hidden', backgroundColor: C.page }}>
      {/* Copy */}
      <div style={{ display: 'flex', flexDirection: 'column', justifyContent: 'center', paddingLeft: 80, width: 470 }}>
        <span style={{ fontSize: 17, fontWeight: 700, color: accent }}>{eyebrow}</span>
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
          backgroundColor: '#ffffff',
          border: `1px solid ${C.line}`,
          boxShadow: '0 1px 2px rgba(0,0,0,0.04), 0 12px 32px rgba(0,0,0,0.06)',
        }}
      >
        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
          <span style={{ fontSize: 13, color: C.muted }}>INV-0143 · Draft saved 2 min ago</span>
          <div style={{ display: 'flex', position: 'relative', width: 70, height: 24 }}>
            <Pill label="Draft" fg={C.muted} bg="#ffffff" dot="#d6d3d1" border={C.line} opacity={idle} />
            <Pill label="Sent" fg="#1d4ed8" bg="#eff6ff" dot={accent} border="#eff6ff" opacity={sent} />
          </div>
        </div>

        <div style={{ display: 'flex', alignItems: 'center', gap: 12, marginTop: 20 }}>
          <div style={{ display: 'flex', width: 40, height: 40, borderRadius: 20, backgroundColor: '#f0efed', alignItems: 'center', justifyContent: 'center' }}>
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
          backgroundColor: press ? '#1d4ed8' : accent,
          transform: `scale(${press ? 0.96 : 1})`,
          opacity: idle,
        }}
      >
        {sending ? (
          <div style={{ display: 'flex', width: 14, height: 14, borderRadius: 7, border: '2px solid rgba(255,255,255,0.35)', borderTopColor: '#ffffff', transform: `rotate(${spin}deg)` }} />
        ) : null}
        <span style={{ fontSize: 14, fontWeight: 700, color: '#ffffff' }}>{sending ? 'Sending…' : 'Send invoice'}</span>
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
          backgroundColor: '#ffffff',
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
          backgroundColor: '#0c0a09',
          boxShadow: '0 6px 16px rgba(0,0,0,0.16)',
          opacity: toast,
        }}
      >
        <div style={{ display: 'flex', width: 20, height: 20, borderRadius: 10, backgroundColor: accent, alignItems: 'center', justifyContent: 'center' }}>
          <svg width="12" height="12" viewBox="0 0 24 24" fill="none">
            <path d="M5 12.5l4.5 4.5L19 7.5" stroke="#fff" strokeWidth="3.4" strokeLinecap="round" strokeLinejoin="round" />
          </svg>
        </div>
        <span style={{ fontSize: 14, color: '#fafafa', flex: 1 }}>Invoice sent to {client}</span>
        <span style={{ fontSize: 14, fontWeight: 700, color: '#a8a29e' }}>Undo</span>
      </div>

      {/* Cursor */}
      <div style={{ display: 'flex', position: 'absolute', left: cx, top: cy, width: 24, height: 24 }}>
        <svg width={24 * cursorScale} height={24 * cursorScale} viewBox="0 0 24 24" fill="none">
          <path d="M4 2.5 L4 19.5 L8.6 15.2 L11.6 21.8 L14.6 20.5 L11.7 14 L18 14 Z" fill="#0c0a09" stroke="#ffffff" strokeWidth="1.6" strokeLinejoin="round" />
        </svg>
      </div>
    </div>
  );
}
