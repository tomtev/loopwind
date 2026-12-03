export const meta = {
  name: 'banking-app-redesign',
  description: 'A 16:9 before and after reveal for a banking app redesign. One phone shows both versions at once, split by a divider that glides back and forth: the cramped old home screen with its tiny table, button grid and banner on one side, the new one with a big balance, a card, quick actions and clear transactions on the other. The divider’s motion is a smooth cycle, so the video loops seamlessly',
  type: 'video',
  size: { width: 1920, height: 1080 },
  video: { fps: 30, duration: 9 },
  props: {
    appName: 'string?',
    headline: 'string?',
    points: 'string[]?',
    balance: 'string?',
    beforeLabel: 'string?',
    afterLabel: 'string?',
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

const PW = 470;
const PHH = 960;
const PX = 1180;
const PY = 70;
const D = phoneDims(PW, PHH);

function OldScreen({ P, balance }) {
  const box = mix(P.card, P.text, 0.08);
  const edge = mix(P.card, P.text, 0.22);
  return (
    <div style={{ display: 'flex', flexDirection: 'column', width: D.sw, height: D.sh, backgroundColor: mix(P.card, P.text, 0.03), padding: `${D.sb + 4}px 14px 0` }}>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', height: 54, padding: '0 12px', backgroundColor: mix(P.card, P.text, 0.3) }}>
        <span style={{ fontSize: 17, fontWeight: 700, color: P.card }}>MY ACCOUNTS</span>
        <span style={{ fontSize: 13, color: P.card }}>Log out</span>
      </div>
      <div style={{ display: 'flex', flexDirection: 'column', marginTop: 8, border: `1px solid ${edge}`, backgroundColor: box }}>
        {[
          ['Current acct. ****4821', balance],
          ['Savings acct. ****0937', '3,200.00'],
          ['Credit card ****5512', '-412.80'],
        ].map(([a, b]) => (
          <div key={a} style={{ display: 'flex', justifyContent: 'space-between', padding: '8px 10px', borderBottom: `1px solid ${edge}` }}>
            <span style={{ fontSize: 13, color: P.text }}>{a}</span>
            <span style={{ fontSize: 13, color: P.text }}>{b}</span>
          </div>
        ))}
      </div>
      <div style={{ display: 'flex', flexWrap: 'wrap', marginTop: 8, gap: 6 }}>
        {['Transfer', 'Pay bill', 'Top up', 'Statements', 'Standing ord.', 'Payees', 'Cards', 'Limits', 'Messages'].map((b) => (
          <div key={b} style={{ display: 'flex', width: (D.sw - 28 - 12) / 3, height: 56, alignItems: 'center', justifyContent: 'center', border: `1px solid ${edge}`, backgroundColor: box }}>
            <span style={{ fontSize: 12, color: P.text }}>{b}</span>
          </div>
        ))}
      </div>
      <div style={{ display: 'flex', flexDirection: 'column', marginTop: 8, padding: 12, backgroundColor: mix(P.card, P.text, 0.45) }}>
        <span style={{ fontSize: 15, fontWeight: 700, color: P.card }}>Apply for a credit line today!</span>
        <span style={{ fontSize: 11, color: P.card, marginTop: 2 }}>Terms apply. Representative APR 24.9% variable.</span>
      </div>
      <span style={{ fontSize: 13, fontWeight: 700, color: P.text, marginTop: 10 }}>Recent transactions</span>
      <div style={{ display: 'flex', flexDirection: 'column', marginTop: 4, border: `1px solid ${edge}` }}>
        {[
          ['12/05 CARD PMT GROCER 2231', '-54.20'],
          ['12/05 DD STREAMING SVC', '-11.99'],
          ['11/05 TFR FROM J BERG', '+120.00'],
          ['10/05 CARD PMT CAFE NORD', '-4.60'],
          ['10/05 ATM WDL 0091', '-60.00'],
          ['09/05 SALARY MAY', '+3,240.00'],
          ['08/05 CARD PMT PHARMACY', '-18.35'],
          ['08/05 DD ELECTRICITY', '-64.00'],
          ['07/05 CARD PMT BAKERY 12', '-6.10'],
        ].map(([a, b]) => (
          <div key={a} style={{ display: 'flex', justifyContent: 'space-between', padding: '7px 8px', borderBottom: `1px solid ${edge}` }}>
            <span style={{ fontSize: 11, color: P.text }}>{a}</span>
            <span style={{ fontSize: 11, color: P.text }}>{b}</span>
          </div>
        ))}
      </div>
      <div style={{ display: 'flex', justifyContent: 'space-between', marginTop: 10, padding: '8px 10px', backgroundColor: box, border: `1px solid ${edge}` }}>
        {['Help', 'Contact', 'Branches', 'Security', 'Legal'].map((l) => (
          <span key={l} style={{ fontSize: 11, color: P.text }}>{l}</span>
        ))}
      </div>
    </div>
  );
}

function NewScreen({ P, balance }) {
  const tx = [
    ['Grocer', 'Today · Groceries', '−54.20', 'G'],
    ['Jonas Berg', 'Yesterday · Transfer', '+120.00', 'J'],
    ['Café Nord', 'Mon · Eating out', '−4.60', 'C'],
  ];
  return (
    <div style={{ display: 'flex', flexDirection: 'column', width: D.sw, height: D.sh, backgroundColor: P.card, padding: `${D.sb + 14}px 30px 0` }}>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
        <span style={{ fontSize: 20, color: P.muted }}>Good morning, Ada</span>
        <div style={{ display: 'flex', width: 44, height: 44, borderRadius: 22, backgroundColor: P.tile, alignItems: 'center', justifyContent: 'center' }}>
          <span style={{ fontSize: 18, fontWeight: 700, color: P.text }}>A</span>
        </div>
      </div>
      <span style={{ fontSize: 18, color: P.muted, marginTop: 18 }}>Total balance</span>
      <span style={{ fontSize: 54, fontWeight: 700, color: P.text, letterSpacing: -2 }}>{`€${balance}`}</span>
      <div style={{ display: 'flex', flexDirection: 'column', justifyContent: 'space-between', height: 150, marginTop: 18, borderRadius: 24, padding: '20px 22px', backgroundColor: P.hl }}>
        <div style={{ display: 'flex', justifyContent: 'space-between' }}>
          <span style={{ fontSize: 18, fontWeight: 700, color: P.hlFg }}>Everyday</span>
          <div style={{ display: 'flex', width: 40, height: 28, borderRadius: 6, backgroundColor: alpha(P.hlFg, 0.3) }} />
        </div>
        <span style={{ fontSize: 20, color: P.hlFg, letterSpacing: 2 }}>•••• 4821</span>
      </div>
      <div style={{ display: 'flex', justifyContent: 'space-between', marginTop: 22 }}>
        {[
          ['Send', 'M5 12 H19 M13 6 L19 12 L13 18'],
          ['Request', 'M19 12 H5 M11 6 L5 12 L11 18'],
          ['Top up', 'M12 5 V19 M5 12 H19'],
          ['Cards', 'M4 7 H20 V17 H4 Z M4 11 H20'],
        ].map(([l, d]) => (
          <div key={l} style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 8 }}>
            <div style={{ display: 'flex', width: 66, height: 66, borderRadius: 22, backgroundColor: P.tile, alignItems: 'center', justifyContent: 'center' }}>
              <svg width="28" height="28" viewBox="0 0 24 24">
                <path d={d} stroke={P.text} strokeWidth="2.2" fill="none" strokeLinecap="round" strokeLinejoin="round" />
              </svg>
            </div>
            <span style={{ fontSize: 15, color: P.text }}>{l}</span>
          </div>
        ))}
      </div>
      <span style={{ fontSize: 20, fontWeight: 700, color: P.text, marginTop: 26 }}>Recent</span>
      {tx.map(([a, b, c, k]) => (
        <div key={a} style={{ display: 'flex', alignItems: 'center', gap: 14, padding: '13px 0', borderBottom: `1.5px solid ${P.hair}` }}>
          <div style={{ display: 'flex', width: 46, height: 46, borderRadius: 14, backgroundColor: P.tile, alignItems: 'center', justifyContent: 'center' }}>
            <span style={{ fontSize: 18, fontWeight: 700, color: P.text }}>{k}</span>
          </div>
          <div style={{ display: 'flex', flexDirection: 'column', flex: 1 }}>
            <span style={{ fontSize: 18, fontWeight: 600, color: P.text }}>{a}</span>
            <span style={{ fontSize: 14, color: P.muted }}>{b}</span>
          </div>
          <span style={{ fontSize: 18, fontWeight: 700, color: c.startsWith('+') ? P.hl : P.text }}>{c}</span>
        </div>
      ))}
    </div>
  );
}

export default function BankingAppRedesign({
  fit,
  frame,
  config,
  appName = 'Vault',
  headline = 'Your bank, redesigned from the ground up',
  points = ['Your balance, front and centre', 'Send money in one tap', 'Transactions you can actually read'],
  balance = '12,480.32',
  beforeLabel = 'Before',
  afterLabel = 'After',
}) {
  const P = palette(config.colors);
  const ms = (frame / 30) * 1000;
  const T = 9000;
  const split = 0.5 - 0.36 * Math.sin((2 * Math.PI * ms) / T);
  const cut = split * D.sw;
  const pageHl = Math.abs(brightness(config.colors.primary) - brightness(P.bg)) > 0.25 ? config.colors.primary : P.fg;

  return (
    <div style={{ display: 'flex', width: '100%', height: '100%', position: 'relative', backgroundColor: P.bg, overflow: 'hidden' }}>
      <div style={{ display: 'flex', flexDirection: 'column', position: 'absolute', left: 130, top: 190, width: 860 }}>
        <span style={{ fontSize: 30, fontWeight: 700, color: P.muted }}>{appName}</span>
        <div style={{ display: 'flex', width: 860, height: 300, alignItems: 'center', marginTop: 8 }}>
          <span style={{ ...fit(headline, { lines: 3, max: 96, min: 48, className: 'font-bold tracking-tight text-balance', lineHeight: 1.04 }), color: P.fg }}>{headline}</span>
        </div>
        <div style={{ display: 'flex', flexDirection: 'column', gap: 22, marginTop: 44 }}>
          {points.slice(0, 3).map((p, i) => (
            <div key={i} style={{ display: 'flex', alignItems: 'center', gap: 20 }}>
              <svg width="34" height="34" viewBox="0 0 24 24">
                <path d="M5 12.5 L10 17 L19 7" stroke={pageHl} strokeWidth="2.8" fill="none" strokeLinecap="round" strokeLinejoin="round" />
              </svg>
              <div style={{ display: 'flex', width: 760 }}>
                <span style={{ ...fit(p, { lines: 1, max: 34, min: 20 }), color: P.fg }}>{p}</span>
              </div>
            </div>
          ))}
        </div>
      </div>

      {/* labels */}
      <div style={{ display: 'flex', position: 'absolute', left: PX - 170, top: PY + 420, width: 150, justifyContent: 'flex-end', opacity: 0.35 + 0.65 * clamp((split - 0.2) / 0.4) }}>
        <span style={{ fontSize: 30, fontWeight: 700, color: P.muted }}>{beforeLabel}</span>
      </div>
      <div style={{ display: 'flex', position: 'absolute', left: PX + PW + 24, top: PY + 420, width: 150, opacity: 0.35 + 0.65 * clamp((0.8 - split) / 0.4) }}>
        <span style={{ fontSize: 30, fontWeight: 700, color: P.fg }}>{afterLabel}</span>
      </div>

      <Phone P={P} w={PW} h={PHH} x={PX} y={PY}>
        <div style={{ display: 'flex', position: 'absolute', left: 0, top: 0, width: D.sw, height: D.sh }}>
          <OldScreen P={P} balance={balance} />
        </div>
        <div style={{ display: 'flex', position: 'absolute', left: cut, top: 0, width: D.sw - cut, height: D.sh, overflow: 'hidden' }}>
          <div style={{ display: 'flex', position: 'absolute', left: -cut, top: 0, width: D.sw, height: D.sh }}>
            <NewScreen P={P} balance={balance} />
          </div>
        </div>
        {/* divider */}
        <div style={{ display: 'flex', position: 'absolute', left: cut - 2, top: 0, width: 4, height: D.sh, backgroundColor: P.fg }} />
        <div style={{ display: 'flex', position: 'absolute', left: cut - 30, top: D.sh / 2 - 46, width: 60, height: 92, borderRadius: 30, backgroundColor: P.fg, alignItems: 'center', justifyContent: 'center', boxShadow: '0 8px 20px rgba(0,0,0,0.3)' }}>
          <svg width="34" height="34" viewBox="0 0 24 24">
            <path d="M9 7 L4 12 L9 17 M15 7 L20 12 L15 17" stroke={P.bg} strokeWidth="2.4" fill="none" strokeLinecap="round" strokeLinejoin="round" />
          </svg>
        </div>
      </Phone>
    </div>
  );
}
