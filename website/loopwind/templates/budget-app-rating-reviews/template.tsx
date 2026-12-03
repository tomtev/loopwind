export const meta = {
  name: 'budget-app-rating-reviews',
  description: 'A square ratings and reviews promo for a budgeting app. The average rating counts up next to five stars that fill in turn and a breakdown of five-to-one star bars that grow, then review cards slide through one at a time below, each with its stars, a short title, the quote and the reviewer. Everything fades at the end so it loops',
  type: 'video',
  size: { width: 1080, height: 1080 },
  video: { fps: 30, duration: 10 },
  props: {
    appName: 'string?',
    category: 'string?',
    rating: 'number?',
    ratingsCount: 'string?',
    breakdown: 'number[]?',
    reviews: { type: 'list', label: 'Reviews', optional: true, min: 1, max: 4, item: { title: 'string', quote: 'text', author: 'string' } },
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

const STAR = 'M12 2.5 L14.9 8.6 L21.5 9.4 L16.6 13.9 L17.9 20.5 L12 17.2 L6.1 20.5 L7.4 13.9 L2.5 9.4 L9.1 8.6 Z';
function Star({ fill, color, empty, size }) {
  return (
    <div style={{ display: 'flex', position: 'relative', width: size, height: size }}>
      <svg width={size} height={size} viewBox="0 0 24 24" style={{ position: 'absolute', left: 0, top: 0 }}>
        <path d={STAR} fill={empty} />
      </svg>
      <div style={{ display: 'flex', position: 'absolute', left: 0, top: 0, width: size * fill, height: size, overflow: 'hidden' }}>
        <svg width={size} height={size} viewBox="0 0 24 24">
          <path d={STAR} fill={color} />
        </svg>
      </div>
    </div>
  );
}

export default function BudgetAppRatingReviews({
  fit,
  frame,
  config,
  appName = 'Tally',
  category = 'Budgeting & money',
  rating = 4.9,
  ratingsCount = '18,240 ratings',
  breakdown = [0.86, 0.09, 0.03, 0.01, 0.01],
  reviews = [
    { title: 'Finally stuck to a budget', quote: 'I tried four apps before this one. Tally is the first that made me want to open it every morning.', author: 'Maya R., nurse' },
    { title: 'Saved for our trip in 5 months', quote: 'The savings pots are genius. Watching the bar fill up kept us on track all spring.', author: 'Daniel & Sofie' },
    { title: 'Clear, calm and no ads', quote: 'Bills, subscriptions and spending in one quiet place. It just tells me where my money went.', author: 'Arjun P., designer' },
  ],
}) {
  const P = palette(config.colors);
  const ms = (frame / 30) * 1000;
  const fade = 1 - seg(ms, 9350, 600, inOut);
  const card = brightness(P.bg) > 0.5 ? config.colors.card : mix(P.bg, P.fg, 0.07);
  const empty = mix(P.bg, P.fg, 0.16);
  const pr = config.colors.primary;
  const hlPage = Math.abs(brightness(pr) - brightness(P.bg)) > 0.25 ? pr : P.fg;
  const val = rating * seg(ms, 200, 1400);
  const list = reviews.slice(0, 4);
  const SLOT = 7800 / list.length;
  const T0 = 1300;

  return (
    <div style={{ display: 'flex', width: '100%', height: '100%', position: 'relative', backgroundColor: P.bg, overflow: 'hidden' }}>
      <div style={{ display: 'flex', position: 'absolute', left: 0, top: 0, width: 1080, height: 1080, opacity: fade }}>
        {/* app row */}
        <div style={{ display: 'flex', alignItems: 'center', gap: 20, position: 'absolute', left: 80, top: 76, opacity: seg(ms, 0, 400) }}>
          <div style={{ display: 'flex', width: 76, height: 76, borderRadius: 20, backgroundColor: hlPage, alignItems: 'center', justifyContent: 'center' }}>
            <svg width="44" height="44" viewBox="0 0 24 24">
              <path d="M5 19 V13 M10 19 V8 M15 19 V11 M20 19 V5" stroke={hlPage === P.fg ? P.bg : config.colors['primary-foreground']} strokeWidth="2.8" strokeLinecap="round" />
            </svg>
          </div>
          <div style={{ display: 'flex', flexDirection: 'column' }}>
            <span style={{ fontSize: 36, fontWeight: 700, color: P.fg, letterSpacing: -0.6 }}>{appName}</span>
            <span style={{ fontSize: 22, color: P.muted }}>{category}</span>
          </div>
        </div>

        {/* score */}
        <div style={{ display: 'flex', flexDirection: 'column', position: 'absolute', left: 80, top: 200, opacity: seg(ms, 0, 350) }}>
          <span style={{ fontSize: 180, fontWeight: 700, color: P.fg, letterSpacing: -8, lineHeight: 1 }}>{val.toFixed(1)}</span>
          <div style={{ display: 'flex', gap: 6, marginTop: 14 }}>
            {[0, 1, 2, 3, 4].map((i) => (
              <Star key={i} size={46} fill={clamp(rating - i) * seg(ms, 400 + i * 140, 320)} color={hlPage} empty={empty} />
            ))}
          </div>
          <span style={{ fontSize: 24, color: P.muted, marginTop: 12 }}>{ratingsCount}</span>
        </div>

        {/* breakdown */}
        <div style={{ display: 'flex', flexDirection: 'column', position: 'absolute', left: 560, top: 224, width: 440, gap: 18, opacity: seg(ms, 100, 350) }}>
          {[5, 4, 3, 2, 1].map((n, i) => (
            <div key={n} style={{ display: 'flex', alignItems: 'center', gap: 18 }}>
              <span style={{ fontSize: 22, color: P.muted, width: 16 }}>{n}</span>
              <div style={{ display: 'flex', flex: 1, height: 14, borderRadius: 7, backgroundColor: empty }}>
                <div style={{ display: 'flex', width: `${(breakdown[i] || 0) * 100 * seg(ms, 500 + i * 90, 900)}%`, height: 14, borderRadius: 7, backgroundColor: i === 0 ? hlPage : mix(P.bg, P.fg, 0.45) }} />
              </div>
            </div>
          ))}
        </div>

        {/* reviews carousel */}
        <div style={{ display: 'flex', position: 'absolute', left: 0, top: 580, width: 1080, height: 430 }}>
          {list.map((r, i) => {
            const start = T0 + i * SLOT;
            const inP = seg(ms, start, 700, inOut);
            const outP = i === list.length - 1 ? 0 : seg(ms, start + SLOT, 700, inOut);
            if (inP <= 0) return null;
            const x = 80 + (1 - inP) * 900 - outP * 700;
            const s = 1 - outP * 0.12;
            return (
              <div key={i} style={{ display: 'flex', flexDirection: 'column', position: 'absolute', left: x, top: 0, width: 920, height: 400, borderRadius: 40, backgroundColor: card, padding: '44px 50px', opacity: 1 - outP, transform: `scale(${s}) rotate(${(1 - inP) * 4 - outP * 3}deg)`, boxShadow: '0 24px 60px rgba(0,0,0,0.22)' }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                  <div style={{ display: 'flex', gap: 4 }}>
                    {[0, 1, 2, 3, 4].map((k) => (
                      <Star key={k} size={30} fill={seg(ms, start + 300 + k * 70, 200)} color={hlPage} empty={empty} />
                    ))}
                  </div>
                  <span style={{ fontSize: 22, color: P.muted }}>{`${i + 1} of ${list.length}`}</span>
                </div>
                <div style={{ display: 'flex', width: 820, marginTop: 24 }}>
                  <span style={{ ...fit(r.title, { lines: 1, max: 44, min: 26, className: 'font-bold tracking-tight' }), color: P.fg }}>{r.title}</span>
                </div>
                <div style={{ display: 'flex', width: 820, height: 150, marginTop: 14 }}>
                  <span style={{ ...fit(`“${r.quote}”`, { lines: 3, max: 34, min: 20, lineHeight: 1.35 }), color: P.fg, opacity: 0.85 }}>{`“${r.quote}”`}</span>
                </div>
                <span style={{ fontSize: 24, color: P.muted, marginTop: 'auto' }}>{r.author}</span>
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
}
