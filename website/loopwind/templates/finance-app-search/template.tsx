export const meta = {
  name: 'finance-app-search',
  description: 'A square promo for an investing app’s search. On a tilted phone, a query is typed letter by letter into the search bar while matching companies filter into a results list, the top match is tapped and its detail screen opens with a price chart that draws itself, a counting price and a buy button. The caption on the left changes with each step, and the phone returns to an empty search for a loop',
  type: 'video',
  size: { width: 1080, height: 1080 },
  video: { fps: 30, duration: 9 },
  props: {
    appName: 'string?',
    headline: 'string?',
    query: 'string?',
    company: 'string?',
    symbol: 'string?',
    price: 'number?',
    change: 'string?',
    results: 'string[]?',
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
const PX = 560;
const PY = 60;
const D = phoneDims(PW, PHH);

export default function FinanceAppSearch({
  fit,
  frame,
  config,
  appName = 'Ticker',
  headline = 'Find any stock in a few keystrokes',
  query = 'north',
  company = 'Northwind Energy',
  symbol = 'NWE',
  price = 128.46,
  change = '+4.82%',
  results = ['Northwind Energy · NWE', 'Northgate Foods · NGF', 'North Peak Mining · NPM', 'Nordic Rail · NRL', 'Novatech Labs · NVL', 'Nimbus Cloud · NMB'],
}) {
  const P = palette(config.colors);
  const ms = (frame / 30) * 1000;
  const TYPE0 = 700;
  const PER = 160;
  const typed = Math.max(0, Math.min(query.length, Math.floor((ms - TYPE0) / PER) + 1));
  const typedOut = ms > 8300 ? Math.max(0, query.length - Math.floor((ms - 8300) / 60)) : typed;
  const q = query.slice(0, ms > 8300 ? typedOut : typed).toLowerCase();
  const TAP = TYPE0 + query.length * PER + 700;
  const open = seg(ms, TAP + 150, 550, inOut) * (1 - seg(ms, 7900, 450, inOut));
  const draw = seg(ms, TAP + 500, 2200, inOut) * (1 - seg(ms, 7900, 300));
  const BUY = TAP + 3100;
  const pos = seg(ms, BUY + 600, 500) * (1 - seg(ms, 7900, 300));
  const press = seg(ms, BUY, 110) * (1 - seg(ms, BUY + 140, 240));
  const bought = seg(ms, BUY + 250, 400) * (1 - seg(ms, 7900, 300));
  const fade = 1;
  const caretOn = Math.floor(ms / 450) % 2 === 0;

  // results filtered by typed letters
  const parsed = results.map((r) => {
    const [n, s] = r.split(' · ');
    return { n, s: s || '' };
  });
  const shown = parsed.filter((r) => r.n.toLowerCase().startsWith(q));
  const list = q.length === 0 ? parsed.slice(0, 5) : shown.slice(0, 5);

  // chart data
  const N = 40;
  const pts = Array.from({ length: N }, (_, i) => {
    const t = i / (N - 1);
    return 0.25 + 0.5 * t + 0.08 * Math.sin(t * 13) + 0.05 * Math.sin(t * 29 + 1);
  });
  const CW = D.sw - 48;
  const CH = 260;
  const toXY = (i) => [(i / (N - 1)) * CW, CH - pts[i] * CH];
  const path = pts.map((_, i) => toXY(i)).map(([x, y], i) => `${i ? 'L' : 'M'}${x.toFixed(1)} ${y.toFixed(1)}`).join(' ');
  const len = 1400;
  const headI = Math.min(N - 1, Math.floor(draw * (N - 1)));
  const [hx, hy] = toXY(headI);
  const shownPrice = price * (0.94 + 0.06 * draw);

  const step = ms < TAP || ms > 8000 ? 0 : ms < BUY ? 1 : 2;
  const caps = ['Type a name', 'See the trend', 'Buy in one tap'];
  const tapPt = { x: D.sw * 0.5, y: D.sb + 236 };
  const rt = clamp((ms - TAP) / 450);
  const rb = clamp((ms - BUY) / 450);

  return (
    <div style={{ display: 'flex', width: '100%', height: '100%', position: 'relative', backgroundColor: P.bg, overflow: 'hidden' }}>
      <div style={{ display: 'flex', flexDirection: 'column', position: 'absolute', left: 70, top: 120, width: 440 }}>
        <span style={{ fontSize: 30, fontWeight: 700, color: P.muted }}>{appName}</span>
        <div style={{ display: 'flex', height: 300, alignItems: 'center' }}>
          <span style={{ ...fit(headline, { width: 440, lines: 4, max: 76, min: 40, className: 'font-bold tracking-tight', lineHeight: 1.04 }), color: P.fg }}>{headline}</span>
        </div>
        <div style={{ display: 'flex', flexDirection: 'column', gap: 22, marginTop: 70 }}>
          {caps.map((c, i) => {
            const on = step === i ? 1 : 0;
            return (
              <div key={i} style={{ display: 'flex', alignItems: 'center', gap: 18 }}>
                <div style={{ display: 'flex', width: 8, height: 44, borderRadius: 4, backgroundColor: on ? P.hl : P.line }} />
                <span style={{ fontSize: 32, fontWeight: on ? 700 : 400, color: on ? P.fg : P.muted }}>{c}</span>
              </div>
            );
          })}
        </div>
      </div>

      <div style={{ display: 'flex', position: 'absolute', left: PX, top: PY, width: PW, height: PHH, transform: 'rotate(4deg)' }}>
        <Phone P={P} w={PW} h={PHH}>
          {/* search screen */}
          <div style={{ display: 'flex', flexDirection: 'column', position: 'absolute', left: 0, top: 0, width: D.sw, height: D.sh, padding: `${D.sb + 10}px 24px 0`, opacity: fade }}>
            <span style={{ fontSize: 40, fontWeight: 700, color: P.text, letterSpacing: -1 }}>Search</span>
            <div style={{ display: 'flex', alignItems: 'center', gap: 12, marginTop: 18, height: 64, padding: '0 18px', borderRadius: 20, backgroundColor: P.tile }}>
              <svg width="26" height="26" viewBox="0 0 24 24">
                <path d="M10.5 4 A6.5 6.5 0 1 0 10.51 4 M15.5 15.5 L20 20" stroke={P.muted} strokeWidth="2.2" fill="none" strokeLinecap="round" />
              </svg>
              <span style={{ fontSize: 26, color: q.length ? P.text : P.muted }}>{q.length ? query.slice(0, q.length) : 'Companies, symbols'}</span>
              <div style={{ display: 'flex', width: 3, height: 32, marginLeft: -8, backgroundColor: P.hl, opacity: caretOn && ms < TAP ? 1 : 0 }} />
            </div>
            <span style={{ fontSize: 20, color: P.muted, marginTop: 26 }}>{q.length ? `${list.length} results` : 'Trending'}</span>
            <div style={{ display: 'flex', flexDirection: 'column', marginTop: 8 }}>
              {list.map((r, i) => {
                const k = q.length ? Math.min(q.length, r.n.length) : 0;
                return (
                  <div key={r.n} style={{ display: 'flex', alignItems: 'center', gap: 16, height: 92, borderBottom: `1.5px solid ${P.hair}`, backgroundColor: i === 0 && ms > TAP && ms < TAP + 400 ? P.tile : 'transparent' }}>
                    <div style={{ display: 'flex', width: 56, height: 56, borderRadius: 16, backgroundColor: i === 0 && q.length ? P.hl : mix(P.card, P.text, 0.1), alignItems: 'center', justifyContent: 'center' }}>
                      <span style={{ fontSize: 20, fontWeight: 700, color: i === 0 && q.length ? P.hlFg : P.text }}>{r.s.slice(0, 2)}</span>
                    </div>
                    <div style={{ display: 'flex', flexDirection: 'column', flex: 1 }}>
                      <div style={{ display: 'flex' }}>
                        <span style={{ fontSize: 24, fontWeight: 700, color: P.text, whiteSpace: 'pre' }}>{r.n.slice(0, k)}</span>
                        <span style={{ fontSize: 24, fontWeight: 400, color: P.text, whiteSpace: 'pre' }}>{r.n.slice(k)}</span>
                      </div>
                      <span style={{ fontSize: 18, color: P.muted }}>{r.s}</span>
                    </div>
                    <svg width="60" height="28" viewBox="0 0 60 28">
                      <path d={['M0 22 L12 18 L24 20 L36 10 L48 12 L60 4', 'M0 8 L12 12 L24 10 L36 16 L48 14 L60 20', 'M0 16 L12 10 L24 14 L36 8 L48 12 L60 6', 'M0 12 L12 16 L24 8 L36 12 L48 18 L60 14', 'M0 20 L12 14 L24 16 L36 12 L48 8 L60 10'][i % 5]} stroke={i % 5 === 1 ? P.muted : P.hl} strokeWidth="2.5" fill="none" strokeLinecap="round" strokeLinejoin="round" />
                    </svg>
                  </div>
                );
              })}
            </div>
          </div>

          {/* detail */}
          <div style={{ display: 'flex', flexDirection: 'column', position: 'absolute', left: (1 - open) * D.sw, top: 0, width: D.sw, height: D.sh, padding: `${D.sb + 10}px 24px 0`, backgroundColor: P.card, boxShadow: '-20px 0 40px rgba(0,0,0,0.25)', opacity: open > 0.001 ? 1 : 0 }}>
            <svg width="28" height="28" viewBox="0 0 24 24">
              <path d="M15 5 L8 12 L15 19" stroke={P.hl} strokeWidth="2.6" fill="none" strokeLinecap="round" strokeLinejoin="round" />
            </svg>
            <div style={{ display: 'flex', alignItems: 'center', gap: 14, marginTop: 14 }}>
              <div style={{ display: 'flex', width: 56, height: 56, borderRadius: 16, backgroundColor: P.hl, alignItems: 'center', justifyContent: 'center' }}>
                <span style={{ fontSize: 20, fontWeight: 700, color: P.hlFg }}>{symbol.slice(0, 2)}</span>
              </div>
              <div style={{ display: 'flex', flexDirection: 'column' }}>
                <span style={{ ...fit(company, { width: D.sw - 130, lines: 1, max: 28, min: 18, className: 'font-bold' }), color: P.text }}>{company}</span>
                <span style={{ fontSize: 18, color: P.muted }}>{symbol}</span>
              </div>
            </div>
            <span style={{ fontSize: 64, fontWeight: 700, color: P.text, letterSpacing: -2, marginTop: 20 }}>{`$${shownPrice.toFixed(2)}`}</span>
            <span style={{ fontSize: 22, fontWeight: 700, color: P.hl, opacity: draw }}>{`${change} today`}</span>
            <div style={{ display: 'flex', position: 'relative', width: CW, height: CH, marginTop: 26 }}>
              {[0.25, 0.5, 0.75].map((g) => (
                <div key={g} style={{ display: 'flex', position: 'absolute', left: 0, top: CH * g, width: CW, height: 1.5, backgroundColor: P.hair }} />
              ))}
              <svg width={CW} height={CH} viewBox={`0 0 ${CW} ${CH}`} style={{ position: 'absolute', left: 0, top: 0 }}>
                <path d={path} stroke={P.hl} strokeWidth="4" fill="none" strokeLinecap="round" strokeLinejoin="round" strokeDasharray={`${len}`} strokeDashoffset={len * (1 - draw)} opacity={draw > 0.01 ? 1 : 0} />
              </svg>
              <div style={{ display: 'flex', position: 'absolute', left: hx - 9, top: hy - 9, width: 18, height: 18, borderRadius: 9, backgroundColor: P.hl, opacity: draw > 0.02 ? 1 : 0 }} />
            </div>
            <div style={{ display: 'flex', justifyContent: 'space-between', marginTop: 16 }}>
              {['1D', '1W', '1M', '1Y', 'All'].map((t, i) => (
                <div key={t} style={{ display: 'flex', width: 70, height: 42, borderRadius: 12, backgroundColor: i === 3 ? mix(P.card, P.text, 0.1) : 'transparent', alignItems: 'center', justifyContent: 'center' }}>
                  <span style={{ fontSize: 19, fontWeight: i === 3 ? 700 : 400, color: i === 3 ? P.text : P.muted }}>{t}</span>
                </div>
              ))}
            </div>
            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginTop: 22, padding: '18px 20px', borderRadius: 20, backgroundColor: P.tile, opacity: pos, transform: `translateY(${(1 - pos) * 20}px)` }}>
              <div style={{ display: 'flex', flexDirection: 'column' }}>
                <span style={{ fontSize: 18, color: P.muted }}>Your position</span>
                <span style={{ fontSize: 24, fontWeight: 700, color: P.text }}>2 shares</span>
              </div>
              <span style={{ fontSize: 26, fontWeight: 700, color: P.text }}>{`$${(price * 2).toFixed(2)}`}</span>
            </div>
            <div style={{ display: 'flex', position: 'absolute', left: 24, bottom: 46, width: D.sw - 48, height: 80, borderRadius: 24, backgroundColor: P.hl, alignItems: 'center', justifyContent: 'center', gap: 12, transform: `scale(${1 - 0.04 * press})` }}>
              {bought > 0.01 && (
                <svg width="30" height="30" viewBox="0 0 24 24" style={{ opacity: bought }}>
                  <path d="M5 12.5 L10 17 L19 7" stroke={P.hlFg} strokeWidth="3" fill="none" strokeLinecap="round" strokeLinejoin="round" />
                </svg>
              )}
              <span style={{ fontSize: 28, fontWeight: 700, color: P.hlFg }}>{bought > 0.5 ? `Bought 2 ${symbol}` : `Buy ${symbol}`}</span>
            </div>
          </div>

          {/* touches */}
          <div style={{ display: 'flex', position: 'absolute', left: tapPt.x - 60 * rt, top: tapPt.y - 60 * rt, width: 120 * rt, height: 120 * rt, borderRadius: 60, backgroundColor: alpha(P.text, 0.3 * (1 - rt)) }} />
          <div style={{ display: 'flex', position: 'absolute', left: D.sw / 2 - 60 * rb, top: D.sh - 86 - 60 * rb, width: 120 * rb, height: 120 * rb, borderRadius: 60, backgroundColor: alpha(P.hlFg, 0.4 * (1 - rb)) }} />
        </Phone>
      </div>
    </div>
  );
}
