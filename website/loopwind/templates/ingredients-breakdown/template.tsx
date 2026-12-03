export const meta = {
  name: 'ingredients-breakdown',
  description: "A 4:5 \"what goes into it\" ad: a scanner line sweeps down the product, showing it in X-ray as it passes, and each material gets a dot and leader line as the beam reaches it. Then the product settles with its name, price and button. Use it for ingredients, materials or parts.",
  type: 'video',
  size: { width: 1080, height: 1350 },
  video: { fps: 30, duration: 8 },
  props: {
    brand: 'string?',
    headline: 'string?',
    items: {
      type: 'list',
      label: 'Materials',
      optional: true,
      min: 2,
      max: 4,
      // x, y: where the item is on the photo, 0..1
      item: { label: 'string', detail: 'string', x: { type: 'number' }, y: { type: 'number' } },
    },
    name: 'string?',
    price: 'string?',
    cta: 'string?',
    photo: 'string?',
  },
};

const W = 1080;
const PHOTO = { x: 270, y: 390, s: 540 };
const SCAN_START = 900;
const SCAN_MS = 3000;
const OUT = 7300; // everything fades back to the empty canvas, so the loop starts clean

function brightness(color) {
  const h = String(color || '').replace('#', '');
  if (!/^[0-9a-f]{6}/i.test(h)) return 1;
  const [r, g, b] = [0, 2, 4].map((i) => parseInt(h.slice(i, i + 2), 16) / 255);
  return 0.299 * r + 0.587 * g + 0.114 * b;
}
function alpha(hex, a) {
  const h = String(hex || '').replace('#', '');
  if (!/^[0-9a-f]{6}/i.test(h)) return `rgba(0,0,0,${a})`;
  const n = parseInt(h.slice(0, 6), 16);
  return `rgba(${(n >> 16) & 255}, ${(n >> 8) & 255}, ${n & 255}, ${a})`;
}
const clamp = (x) => Math.max(0, Math.min(1, x));
const easeOut = (t) => 1 - Math.pow(1 - clamp(t), 3);
const easeInOut = (t) => (t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2);
const back = (t) => {
  const x = clamp(t);
  const c1 = 1.70158;
  return 1 + (c1 + 1) * Math.pow(x - 1, 3) + c1 * Math.pow(x - 1, 2);
};

export default function IngredientsBreakdown({
  tw,
  fit,
  image,
  config,
  frame,
  brand = 'Oakhide',
  headline = 'What goes into it.',
  items = [
    { label: 'Top-grain hide', detail: 'A single Tuscan hide, bark-tanned', x: 0.5, y: 0.6 },
    { label: 'Hand-sewn handles', detail: 'Stitched with waxed linen', x: 0.36, y: 0.22 },
    { label: 'Solid brass hardware', detail: 'Nothing plated to rub off', x: 0.66, y: 0.38 },
    { label: 'Polished raw edges', detail: 'Finished in beeswax', x: 0.72, y: 0.82 },
  ],
  name = 'The Daily Carry Tote',
  price = '$235',
  cta = 'Shop the tote',
  photo = 'tote-leather.jpg',
}) {
  const c = config.colors;
  const ms = (frame / 30) * 1000;
  const src = image(photo);
  const hl = Math.abs(brightness(c.primary) - brightness(c.background)) > 0.25 ? 'primary' : 'foreground';
  const hlFg = hl === 'primary' ? 'primary-foreground' : 'background';
  const list = items.slice(0, 4);

  const out = 1 - easeOut((ms - OUT) / 600);
  const intro = easeOut(ms / 700);
  const photoIn = back((ms - 200) / 800);
  // Beam y inside the photo, 0..1 (eased so it slows near the ends)
  const scanT = clamp((ms - SCAN_START) / SCAN_MS);
  const beam = easeInOut(scanT);
  const scanning = ms > SCAN_START && ms < SCAN_START + SCAN_MS + 150;
  const beamY = PHOTO.y + beam * PHOTO.s;
  // After the scan the X-ray fades away and the product gives a small "done" bounce
  const done = clamp((ms - SCAN_START - SCAN_MS - 100) / 500);
  const bounce = Math.sin(done * Math.PI) * 0.03;

  // Labels on alternating sides; side chosen by the point's x
  const LABEL_W = 218;
  // Labels alternate sides in order down the photo, and are pushed apart so they never overlap
  const byY = list.map((it, i) => ({ ...it, i })).sort((p, q) => p.y - q.y);
  const lastY = { left: 0, right: 0 };
  const placed = byY.map((it, k) => {
    const px = PHOTO.x + it.x * PHOTO.s;
    const py = PHOTO.y + it.y * PHOTO.s;
    const left = k % 2 === 0;
    const side = left ? 'left' : 'right';
    // when the beam passes the point (invert the beam's easing numerically)
    let t = 0;
    while (t < 1 && easeInOut(t) < it.y) t += 0.01;
    const hitMs = SCAN_START + t * SCAN_MS;
    const ly = Math.max(lastY[side] + 150, PHOTO.y - 10, Math.min(PHOTO.y + PHOTO.s - 110, py - 30));
    lastY[side] = ly;
    return { ...it, px, py, left, hitMs, ly };
  });

  const labelSize = Math.min(...placed.map((it) => fit(it.label, { width: LABEL_W, lines: 2, max: 28, min: 17, className: 'font-bold leading-tight' }).fontSize));
  const detailSize = Math.min(...placed.map((it) => fit(it.detail, { width: LABEL_W, lines: 2, max: 21, min: 14, className: 'leading-snug' }).fontSize));

  return (
    <div style={tw('flex w-full h-full bg-background relative overflow-hidden')}>
      <div style={{ display: 'flex', position: 'absolute', left: 0, top: 0, width: W, height: 1350, opacity: out }}>
        {/* Header */}
        <div style={{ ...tw('flex flex-col absolute'), left: 70, top: 120, width: 940, opacity: intro, transform: `translateY(${(1 - intro) * 20}px)` }}>
          <span style={fit(brand, { width: 600, lines: 1, max: 28, min: 18, className: 'font-bold tracking-tight text-muted-foreground' })}>{brand}</span>
          <span style={fit(headline, { width: 940, lines: 1, max: 88, min: 44, className: 'font-bold tracking-tighter text-foreground mt-2' })}>{headline}</span>
        </div>

        {/* Product, with the X-ray copy shown only around the beam */}
        <div
          style={{
            ...tw('flex absolute rounded-[40px] overflow-hidden'),
            left: PHOTO.x,
            top: PHOTO.y,
            width: PHOTO.s,
            height: PHOTO.s,
            opacity: clamp((ms - 200) / 300),
            transform: `scale(${0.85 + 0.15 * photoIn + bounce})`,
            boxShadow: '0 30px 70px rgba(0,0,0,0.16)',
          }}
        >
          <img src={src} style={{ width: PHOTO.s, height: PHOTO.s, objectFit: 'cover' }} />
          {/* X-ray: a band just behind the beam, so the beam looks like it sees through the product */}
          {scanning && (() => {
            const y = beam * PHOTO.s;
            const top = Math.max(0, y - 190);
            return (
              <div style={{ display: 'flex', position: 'absolute', left: 0, top, width: PHOTO.s, height: y - top, overflow: 'hidden' }}>
                <img src={src} style={{ position: 'absolute', left: 0, top: -top, width: PHOTO.s, height: PHOTO.s, objectFit: 'cover', filter: 'invert(1) grayscale(1) contrast(1.25)' }} />
              </div>
            );
          })()}
        </div>

        {/* The beam: a bright line with a glow, a little wider than the photo */}
        {scanning && (
          <div style={{ display: 'flex', position: 'absolute', left: PHOTO.x - 30, top: beamY - 40, width: PHOTO.s + 60, height: 80 }}>
            <div style={{ display: 'flex', position: 'absolute', left: 0, top: 0, width: PHOTO.s + 60, height: 80, backgroundImage: `linear-gradient(to bottom, ${alpha(c[hl], 0)}, ${alpha(c[hl], 0.35)} 50%, ${alpha(c[hl], 0)})` }} />
            <div style={{ ...tw(`flex absolute rounded-full bg-${hl}`), left: 0, top: 37, width: PHOTO.s + 60, height: 6 }} />
          </div>
        )}

        {/* Pins and leader lines */}
        <svg width={W} height={1350} style={{ position: 'absolute', left: 0, top: 0 }}>
          {placed.map((it) => {
            const t = easeOut((ms - it.hitMs) / 450);
            if (t <= 0) return null;
            const ex = it.left ? 36 + LABEL_W + 8 : W - 36 - LABEL_W - 8;
            const ey = it.ly + labelSize * 0.6;
            // elbow: horizontal out from the point, then to the label
            const mx = it.left ? PHOTO.x - 6 : PHOTO.x + PHOTO.s + 6;
            const len1 = Math.abs(mx - it.px);
            const len2 = Math.hypot(ex - mx, ey - it.py);
            const total = len1 + len2;
            return (
              <g key={it.i}>
                <path
                  d={`M${it.px} ${it.py} L${mx} ${it.py} L${ex} ${ey}`}
                  stroke={c.foreground}
                  strokeOpacity="0.6"
                  strokeWidth="2.5"
                  fill="none"
                  strokeDasharray={`${total} ${total}`}
                  strokeDashoffset={total * (1 - t)}
                />
                <circle cx={it.px} cy={it.py} r={12 * back((ms - it.hitMs) / 400)} fill={c[hl]} stroke={c.background} strokeWidth="4" />
              </g>
            );
          })}
        </svg>

        {/* Labels */}
        {placed.map((it) => {
          const t = easeOut((ms - it.hitMs - 150) / 500);
          return (
            <div
              key={it.i}
              style={{
                ...tw(`flex flex-col absolute ${it.left ? 'items-end' : 'items-start'}`),
                left: it.left ? 36 : W - 36 - LABEL_W,
                top: it.ly,
                width: LABEL_W,
                opacity: t,
                transform: `translateX(${(1 - t) * (it.left ? -24 : 24)}px)`,
              }}
            >
              <span style={{ ...tw(`font-bold text-foreground leading-tight ${it.left ? 'text-right' : 'text-left'}`), fontSize: labelSize }}>{it.label}</span>
              <span style={{ ...tw(`text-muted-foreground leading-snug mt-1 ${it.left ? 'text-right' : 'text-left'}`), fontSize: detailSize }}>{it.detail}</span>
            </div>
          );
        })}

        {/* Product bar */}
        {(() => {
          const t = easeOut((ms - SCAN_START - SCAN_MS - 200) / 700);
          return (
            <div style={{ ...tw('flex items-center justify-between absolute'), left: 70, top: 1100, width: 940, opacity: t, transform: `translateY(${(1 - t) * 30}px)` }}>
              <div style={tw('flex flex-col')}>
                <span style={fit(name, { width: 560, lines: 1, max: 52, min: 28, className: 'font-bold tracking-tight text-foreground' })}>{name}</span>
                <span style={fit(price, { width: 300, lines: 1, max: 36, min: 22, className: 'text-muted-foreground mt-1' })}>{price}</span>
              </div>
              <div style={tw(`flex items-center gap-3 px-10 py-5 rounded-full bg-${hl}`)}>
                <span style={fit(cta, { width: 280, lines: 1, max: 32, min: 20, className: `font-bold text-${hlFg}` })}>{cta}</span>
                <svg width="28" height="28" viewBox="0 0 24 24">
                  <path d="M5 12 H18 M13 6 L19 12 L13 18" stroke={c[hlFg]} strokeWidth="2.6" fill="none" strokeLinecap="round" strokeLinejoin="round" />
                </svg>
              </div>
            </div>
          );
        })()}
      </div>
    </div>
  );
}
