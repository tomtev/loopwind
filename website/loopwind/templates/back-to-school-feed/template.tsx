export const meta = {
  name: 'back-to-school-feed',
  description: 'A 4:5 back-to-school ad on a notebook page: the ruled page slides in, the headline appears and a pencil underlines it with a scribble, then each product is slapped on as a sticker and the pencil ticks its checkbox on the list, before the CTA lands and the pencil leaves. Fades back to the empty canvas so it loops. Colours come from loopwind.json: background, foreground, card, card-foreground, border, primary, primary-foreground, secondary, accent and muted-foreground',
  type: 'video',
  size: { width: 1080, height: 1350 },
  video: { fps: 30, duration: 8 },
  props: {
    brand: 'string?',
    headline: 'string?',
    items: { type: 'list', label: 'Checklist', optional: true, min: 3, max: 3, item: { name: 'string', price: 'string', image: 'string' } },
    cta: 'string?',
    note: 'string?',
  },
};

const W = 1080;
const H = 1350;
const FPS = 30;
const D = 8000;

function brightness(color) {
  const h = String(color || '').replace('#', '');
  if (!/^[0-9a-f]{3}([0-9a-f]{3})?$/i.test(h)) return 1;
  const f = h.length === 3 ? h.split('').map((x) => x + x).join('') : h;
  const [r, g, b] = [0, 2, 4].map((i) => parseInt(f.slice(i, i + 2), 16) / 255);
  return 0.299 * r + 0.587 * g + 0.114 * b;
}
const clamp = (x) => Math.max(0, Math.min(1, x));
const easeOut = (t) => 1 - Math.pow(1 - clamp(t), 3);
const easeInOut = (t) => {
  const x = clamp(t);
  return x < 0.5 ? 4 * x * x * x : 1 - Math.pow(-2 * x + 2, 3) / 2;
};
const easeBack = (t) => {
  const x = clamp(t);
  return 1 + 2.70158 * Math.pow(x - 1, 3) + 1.70158 * Math.pow(x - 1, 2);
};
const lerp = (a, b, t) => a + (b - a) * t;

// Page geometry
const PX = 60;
const PY = 60;
const PW = W - 120;
const PH = H - 120;
const LINE0 = 250; // first ruled line (page coords)
const GAP = 74;
const MARGIN = 120;

// The underline scribble under the headline (page coords), as points
const UNDER = Array.from({ length: 41 }, (_, i) => {
  const t = i / 40;
  return [MARGIN + 40 + t * 600, 430 + Math.sin(t * Math.PI * 2.2) * 7 + t * 6];
});
const ROW_Y = [540, 730, 920];
const BOX = { x: MARGIN + 36, s: 54 };
const check = (y) => [
  [BOX.x + 10, y + 28],
  [BOX.x + 24, y + 44],
  [BOX.x + 50, y + 6],
];
// A point part-way along a polyline, and the part drawn so far
function along(pts, t) {
  const segs = pts.slice(1).map((p, i) => Math.hypot(p[0] - pts[i][0], p[1] - pts[i][1]));
  const total = segs.reduce((a, b) => a + b, 0);
  let d = clamp(t) * total;
  const drawn = [pts[0]];
  for (let i = 0; i < segs.length; i++) {
    if (d <= segs[i]) {
      const k = segs[i] ? d / segs[i] : 0;
      const p = [lerp(pts[i][0], pts[i + 1][0], k), lerp(pts[i][1], pts[i + 1][1], k)];
      drawn.push(p);
      return { p, drawn };
    }
    d -= segs[i];
    drawn.push(pts[i + 1]);
  }
  return { p: pts[pts.length - 1], drawn };
}

export default function BackToSchoolFeed({
  tw,
  fit,
  image,
  config,
  frame,
  brand = 'Northwind',
  headline = 'Back to school. Back to cool.',
  items = [
    { name: 'Canvas Backpack', price: '$59', image: 'backpack.jpg' },
    { name: 'Padded Laptop Sleeve', price: '$34', image: 'laptop-sleeve.jpg' },
    { name: 'Cloud Wireless Mouse', price: '$29', image: 'cloud-mouse.jpg' },
  ],
  cta = 'Shop back to school',
  note = '15% off with a student ID',
}) {
  const c = config.colors;
  const fs = (text, width, max, min, className, lines = 1) => fit(text, { width, lines, max, min, className }).fontSize;
  // Highlight sits on the page (card)
  const hl = Math.abs(brightness(c.primary) - brightness(c.card)) > 0.25 ? 'primary' : 'card-foreground';
  const hlFg = hl === 'primary' ? 'primary-foreground' : 'card';
  const ms = (frame / FPS) * 1000;
  const out = 1 - clamp((ms - (D - 600)) / 533);

  const pageIn = easeOut(ms / 700);
  const under = easeInOut((ms - 1350) / 650);
  const tick = (i) => easeInOut((ms - (2350 + i * 750) - 350) / 300);
  const sticker = (i) => easeBack((ms - (2350 + i * 750)) / 450);
  const ctaIn = easeBack((ms - 4600) / 650);

  // Pencil tip: follows the underline, then each check mark, then leaves
  let tip = [W + 200, H + 200];
  let pressing = false;
  const rest = (i) => [BOX.x + 70, ROW_Y[i] - 20];
  if (ms < 1350) tip = [lerp(W + 120, UNDER[0][0], easeOut((ms - 700) / 650)), lerp(H, UNDER[0][1], easeOut((ms - 700) / 650))];
  else if (ms < 2000) {
    tip = along(UNDER, under).p;
    pressing = true;
  } else {
    tip = UNDER[UNDER.length - 1];
    for (let i = 0; i < 3; i++) {
      const t0 = 2350 + i * 750;
      const from = i === 0 ? UNDER[UNDER.length - 1] : check(ROW_Y[i - 1])[2];
      if (ms >= t0 - 300) tip = [lerp(from[0], check(ROW_Y[i])[0][0], easeInOut((ms - (t0 - 300)) / 600)), lerp(from[1], check(ROW_Y[i])[0][1], easeInOut((ms - (t0 - 300)) / 600))];
      if (ms >= t0 + 350) {
        tip = along(check(ROW_Y[i]), tick(i)).p;
        pressing = ms < t0 + 650;
      }
    }
    if (ms > 4650) {
      const last = check(ROW_Y[2])[2];
      const t = easeInOut((ms - 4650) / 700);
      tip = [lerp(last[0], W + 100, t), lerp(last[1], H + 100, t)];
    }
  }

  const headSize = fs(headline, 760, 96, 44, 'font-bold tracking-tighter', 2);
  const words = headline.split(' ');
  const underDrawn = along(UNDER, under).drawn;

  return (
    <div style={tw('flex w-full h-full relative overflow-hidden bg-background')}>
      <div style={{ display: 'flex', position: 'absolute', left: 0, top: 0, width: W, height: H, opacity: out }}>
        {/* The page */}
        <div style={{ ...tw('flex absolute rounded-3xl bg-card overflow-hidden'), left: PX, top: PY, width: PW, height: PH, opacity: pageIn, transform: `translateY(${(1 - pageIn) * 80}px) rotate(${-1.2 - (1 - pageIn) * 5}deg)`, boxShadow: '0 30px 60px rgba(0,0,0,0.14)' }}>
          <svg width={PW} height={PH} viewBox={`0 0 ${PW} ${PH}`} style={{ position: 'absolute', left: 0, top: 0 }}>
            {Array.from({ length: 14 }, (_, i) => (
              <line key={i} x1="0" y1={LINE0 + i * GAP} x2={PW} y2={LINE0 + i * GAP} stroke={c.border} strokeWidth="2" />
            ))}
            <line x1={MARGIN} y1="0" x2={MARGIN} y2={PH} stroke={c[hl]} strokeWidth="3" opacity="0.6" />
            {[0.22, 0.5, 0.78].map((y, i) => (
              <circle key={i} cx="52" cy={PH * y} r="18" fill={c.background} />
            ))}
            {/* Underline scribble */}
            {under > 0 && <polyline points={underDrawn.map((q) => q.join(',')).join(' ')} stroke={c[hl]} strokeWidth="9" fill="none" strokeLinecap="round" strokeLinejoin="round" />}
            {/* Checkboxes and ticks */}
            {ROW_Y.map((y, i) => (
              <g key={i} opacity={easeOut((ms - 1900 - i * 120) / 400)}>
                <rect x={BOX.x} y={y} width={BOX.s} height={BOX.s} rx="10" fill="none" stroke={c['card-foreground']} strokeWidth="4" />
                {tick(i) > 0 && <polyline points={along(check(y), tick(i)).drawn.map((q) => q.join(',')).join(' ')} stroke={c[hl]} strokeWidth="9" fill="none" strokeLinecap="round" strokeLinejoin="round" />}
              </g>
            ))}
          </svg>

          <span style={{ ...tw('absolute font-bold tracking-tight text-card-foreground'), left: MARGIN + 40, top: 110, fontSize: fs(brand, 500, 30, 18, 'font-bold tracking-tight'), opacity: easeOut((ms - 500) / 500) }}>{brand}</span>
          <div style={{ ...tw('flex flex-wrap absolute'), left: MARGIN + 40, top: 230, width: 760, columnGap: headSize * 0.25 }}>
            {words.map((w, i) => {
              const t = easeOut((ms - 600 - i * 100) / 550);
              return (
                <span key={i} style={{ ...tw('font-bold tracking-tighter text-card-foreground'), fontSize: headSize, lineHeight: 1.02, opacity: t, transform: `translateY(${(1 - t) * 26}px)` }}>{w}</span>
              );
            })}
          </div>

          {/* Checklist rows: name, price and the product sticker */}
          {items.slice(0, 3).map((it, i) => {
            const s = sticker(i);
            return (
              <div key={i} style={{ display: 'flex', position: 'absolute', left: 0, top: 0 }}>
                <div style={{ ...tw('flex flex-col absolute'), left: BOX.x + BOX.s + 30, top: ROW_Y[i] - 4, width: 420, opacity: easeOut((ms - (2350 + i * 750)) / 400) }}>
                  <span style={{ ...tw('font-bold text-card-foreground'), fontSize: fs(it.name, 420, 40, 22, 'font-bold') }}>{it.name}</span>
                  <span style={{ ...tw(`font-bold text-${hl}`), fontSize: 34 }}>{it.price}</span>
                </div>
                <div style={{ ...tw('flex absolute rounded-3xl bg-card p-2'), left: PW - 260, top: ROW_Y[i] - 56, width: 184, height: 184, opacity: clamp(s * 3), transform: `scale(${1.5 - 0.5 * s}) rotate(${i % 2 ? 6 : -5}deg)`, boxShadow: '0 10px 24px rgba(0,0,0,0.18)' }}>
                  <div style={tw('flex w-full h-full rounded-2xl overflow-hidden')}>
                    <img src={image(it.image)} style={{ width: 168, height: 184, objectFit: 'cover' }} />
                  </div>
                </div>
              </div>
            );
          })}

          {/* CTA */}
          <div style={{ ...tw('flex absolute items-center gap-8'), left: MARGIN + 40, top: 1110 }}>
            <div style={{ ...tw(`flex items-center gap-3 px-10 py-5 rounded-full bg-${hl}`), opacity: clamp(ctaIn), transform: `scale(${0.8 + 0.2 * ctaIn})` }}>
              <span style={{ ...tw(`font-bold text-${hlFg}`), fontSize: fs(cta, 400, 32, 20, 'font-bold') }}>{cta}</span>
              <svg width="26" height="26" viewBox="0 0 24 24">
                <path d="M5 12 H18 M13 6 L19 12 L13 18" stroke={c[hlFg]} strokeWidth="2.8" fill="none" strokeLinecap="round" strokeLinejoin="round" />
              </svg>
            </div>
            <span style={{ ...tw('text-muted-foreground'), fontSize: fs(note, 340, 24, 15, ''), maxWidth: 340, opacity: easeOut((ms - 4900) / 500) }}>{note}</span>
          </div>

          {/* Pencil: its tip sits on the point being drawn */}
          <div style={{ display: 'flex', position: 'absolute', left: tip[0], top: tip[1] - 300, width: 300, height: 300, transformOrigin: '0px 300px', transform: `rotate(${pressing ? -2 : 0}deg) translate(${pressing ? 0 : 6}px, ${pressing ? 0 : -6}px)` }}>
            <svg width="300" height="300" viewBox="0 0 300 300">
              <g transform="translate(0 300) rotate(-48)">
                <polygon points="0,0 44,-14 44,14" fill={c.secondary} />
                <polygon points="0,0 15,-5 15,5" fill={c.foreground} />
                <rect x="44" y="-14" width="230" height="28" fill={c[hl]} />
                <rect x="44" y="-14" width="230" height="9" fill="#ffffff" opacity="0.18" />
                <rect x="274" y="-15" width="22" height="30" fill={c['muted-foreground']} />
                <rect x="296" y="-14" width="30" height="28" rx="8" fill={c.accent} />
              </g>
            </svg>
          </div>
        </div>
      </div>
    </div>
  );
}
