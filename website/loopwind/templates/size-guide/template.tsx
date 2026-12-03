export const meta = {
  name: 'size-guide',
  description: 'A 4:5 fit guide: measuring lines draw in around the product, which then grows through S, M and L with a bouncy settle as the lines stretch, the numbers roll over and a bar slides under the current size, finishing on the price and a button.',
  type: 'video',
  size: { width: 1080, height: 1350 },
  video: { fps: 30, duration: 8.4 },
  props: {
    brand: 'string?',
    headline: 'string?',
    unit: 'string?',
    sizes: {
      type: 'list',
      label: 'Sizes',
      optional: true,
      min: 2,
      max: 4,
      // height and width in your unit; scale: how big this size looks next to the largest (1)
      item: { name: 'string', note: 'string', height: { type: 'number' }, width: { type: 'number' }, scale: { type: 'number' } },
    },
    name: 'string?',
    price: 'string?',
    cta: 'string?',
    photo: 'string?',
    // Where the product sits in its photo, 0..1 (left, top, right, bottom)
    bounds: 'string?',
  },
};

const W = 1080;
const CARD = { x: 230, y: 300, s: 620 };
const STEP = 1800; // each size is shown this long
const FIRST = 1300;

function brightness(color) {
  const h = String(color || '').replace('#', '');
  if (!/^[0-9a-f]{6}/i.test(h)) return 1;
  const [r, g, b] = [0, 2, 4].map((i) => parseInt(h.slice(i, i + 2), 16) / 255);
  return 0.299 * r + 0.587 * g + 0.114 * b;
}
const clamp = (x) => Math.max(0, Math.min(1, x));
const easeOut = (t) => 1 - Math.pow(1 - clamp(t), 3);
// Spring settle: overshoots once, then rests
const spring = (t) => {
  const x = clamp(t);
  return 1 - Math.cos(x * Math.PI * 2.5) * Math.exp(-6 * x);
};

export default function SizeGuide({
  tw,
  fit,
  image,
  config,
  frame,
  brand = 'Trailmark',
  headline = 'Pick your size.',
  unit = 'cm',
  sizes = [
    { name: 'S', note: '18 L · short outings', height: 40, width: 27, scale: 0.78 },
    { name: 'M', note: '24 L · work + training', height: 46, width: 30, scale: 0.89 },
    { name: 'L', note: '30 L · two nights out', height: 52, width: 33, scale: 1 },
  ],
  name = 'Fold-Top Daypack',
  price = 'From $119',
  cta = 'Choose your size',
  photo = 'rolltop.jpg',
  bounds = '0.19,0.09,0.80,0.93',
}) {
  const c = config.colors;
  const ms = (frame / 30) * 1000;
  const src = image(photo);
  const hl = Math.abs(brightness(c.primary) - brightness(c.background)) > 0.25 ? 'primary' : 'foreground';
  const hlFg = hl === 'primary' ? 'primary-foreground' : 'background';
  const list = sizes.slice(0, 4);
  const n = list.length;
  const [bx0, by0, bx1, by1] = String(bounds).split(',').map(Number);
  const OUT = FIRST + n * STEP + 600;

  // Which size, and how far into the change to the next one
  const idx = Math.max(0, Math.min(n - 1, Math.floor((ms - FIRST) / STEP)));
  const into = ms - FIRST - idx * STEP;
  const prev = list[Math.max(0, idx - 1)];
  const cur = list[idx];
  const k = idx === 0 ? 1 : spring(into / 900);
  const lerp = (a, b) => a + (b - a) * k;
  const scale = lerp(prev.scale, cur.scale);
  // numbers roll with an ease, not the spring, so they never count past the target
  const kn = idx === 0 ? 1 : easeOut(into / 600);
  const hNum = Math.round(prev.height + (cur.height - prev.height) * kn);
  const wNum = Math.round(prev.width + (cur.width - prev.width) * kn);

  const intro = easeOut((ms - 100) / 700);
  const out = 1 - easeOut((ms - OUT) / 600);
  const draw = easeOut((ms - 700) / 700);

  // Product bounds on screen (it scales around the card centre)
  const cx = CARD.x + CARD.s / 2;
  const cy = CARD.y + CARD.s / 2;
  const S = CARD.s * scale;
  const top = cy + (by0 - 0.5) * S;
  const bottom = cy + (by1 - 0.5) * S;
  const left = cx + (bx0 - 0.5) * S;
  const right = cx + (bx1 - 0.5) * S;
  const vx = CARD.x - 56; // vertical dimension line
  const hy = CARD.y + CARD.s + 56; // horizontal dimension line
  const ink = c.foreground;

  // Size selector: a bar slides under the active one
  const SEL_W = 940;
  const cell = SEL_W / n;
  const barX = (idx === 0 ? 0 : (idx - 1 + easeOut(into / 500)) ) * cell;

  const tick = (x1, y1, x2, y2) => <path d={`M${x1} ${y1} L${x2} ${y2}`} stroke={ink} strokeWidth="3" strokeLinecap="round" />;

  return (
    <div style={tw('flex w-full h-full bg-background relative overflow-hidden')}>
      <div style={{ display: 'flex', position: 'absolute', left: 0, top: 0, width: W, height: 1350, opacity: out }}>
        <div style={{ ...tw('flex flex-col absolute'), left: 70, top: 90, width: 940, opacity: intro, transform: `translateY(${(1 - intro) * 20}px)` }}>
          <span style={fit(brand, { width: 600, lines: 1, max: 28, min: 18, className: 'font-bold tracking-tight text-muted-foreground' })}>{brand}</span>
          <span style={fit(headline, { width: 940, lines: 1, max: 84, min: 44, className: 'font-bold tracking-tighter text-foreground mt-2' })}>{headline}</span>
        </div>

        {/* Product card: card and product grow together around the card centre */}
        <div
          style={{
            ...tw('flex absolute rounded-[44px] overflow-hidden'),
            left: cx - S / 2,
            top: cy - S / 2,
            width: S,
            height: S,
            opacity: clamp((ms - 100) / 400),
            transform: `translateY(${(1 - intro) * 40}px)`,
            boxShadow: '0 30px 70px rgba(0,0,0,0.14)',
          }}
        >
          <img src={src} style={{ width: S, height: S }} />
        </div>

        {/* Dimension lines */}
        <svg width={W} height={1350} style={{ position: 'absolute', left: 0, top: 0, opacity: draw }}>
          {(() => {
            const vLen = (bottom - top) * draw;
            const hLen = (right - left) * draw;
            const vm = (top + bottom) / 2;
            const hm = (left + right) / 2;
            return (
              <g>
                {tick(vx, vm - vLen / 2, vx, vm + vLen / 2)}
                {tick(vx - 14, vm - vLen / 2, vx + 14, vm - vLen / 2)}
                {tick(vx - 14, vm + vLen / 2, vx + 14, vm + vLen / 2)}
                {tick(hm - hLen / 2, hy, hm + hLen / 2, hy)}
                {tick(hm - hLen / 2, hy - 14, hm - hLen / 2, hy + 14)}
                {tick(hm + hLen / 2, hy - 14, hm + hLen / 2, hy + 14)}
              </g>
            );
          })()}
        </svg>
        {/* Measurements, rolling */}
        <div style={{ ...tw('flex absolute items-center justify-center'), left: vx - 140, top: (top + bottom) / 2 - 30, width: 120, height: 60, opacity: draw }}>
          <span style={{ ...tw('font-bold text-foreground'), fontSize: 38, whiteSpace: 'nowrap' }}>{hNum}</span>
          <span style={{ ...tw('text-muted-foreground ml-1'), fontSize: 24, whiteSpace: 'nowrap' }}>{unit}</span>
        </div>
        <div style={{ ...tw('flex absolute items-center justify-center'), left: (left + right) / 2 - 80, top: hy + 18, width: 160, height: 60, opacity: draw }}>
          <span style={{ ...tw('font-bold text-foreground'), fontSize: 38, whiteSpace: 'nowrap' }}>{wNum}</span>
          <span style={{ ...tw('text-muted-foreground ml-1'), fontSize: 24, whiteSpace: 'nowrap' }}>{unit}</span>
        </div>

        {/* Size selector */}
        {(() => {
          const t = easeOut((ms - 900) / 600);
          const nameSize = Math.min(...list.map((z) => fit(z.name, { width: cell - 20, lines: 1, max: 56, min: 26, className: 'font-bold' }).fontSize));
          const noteSize = Math.min(...list.map((z) => fit(z.note, { width: cell - 20, lines: 1, max: 22, min: 14, className: '' }).fontSize));
          return (
            <div style={{ ...tw('flex flex-col absolute'), left: 70, top: 1080, width: SEL_W, opacity: t, transform: `translateY(${(1 - t) * 24}px)` }}>
              <div style={tw('flex w-full')}>
                {list.map((z, i) => (
                  <div key={i} style={{ ...tw('flex flex-col items-center'), width: cell }}>
                    <span style={{ ...tw(`font-bold ${i === idx ? 'text-foreground' : 'text-muted-foreground'}`), fontSize: nameSize, lineHeight: 1.1, opacity: i === idx ? 1 : 0.6 }}>{z.name}</span>
                    <span style={{ ...tw(`${i === idx ? 'text-foreground' : 'text-muted-foreground'} mt-1`), fontSize: noteSize, opacity: i === idx ? 1 : 0.6, whiteSpace: 'nowrap' }}>{z.note}</span>
                  </div>
                ))}
              </div>
              {/* track and sliding bar */}
              <div style={{ ...tw('flex relative w-full mt-4 rounded-full bg-muted-foreground/25'), height: 4 }}>
                <div style={{ ...tw(`flex absolute rounded-full bg-${hl}`), left: barX + cell * 0.2, top: -2, width: cell * 0.6, height: 8 }} />
              </div>
            </div>
          );
        })()}

        {/* Price and CTA */}
        {(() => {
          const t = easeOut((ms - FIRST - (n - 1) * STEP - 600) / 600);
          return (
            <div style={{ ...tw('flex items-center justify-between absolute'), left: 70, top: 1210, width: 940, opacity: t, transform: `translateY(${(1 - t) * 20}px)` }}>
              <div style={tw('flex items-baseline gap-4')}>
                <span style={fit(name, { width: 400, lines: 1, max: 34, min: 22, className: 'font-bold text-foreground' })}>{name}</span>
                <span style={fit(price, { width: 200, lines: 1, max: 30, min: 18, className: 'text-muted-foreground' })}>{price}</span>
              </div>
              <div style={tw(`flex items-center gap-3 px-8 py-4 rounded-full bg-${hl}`)}>
                <span style={fit(cta, { width: 260, lines: 1, max: 28, min: 18, className: `font-bold text-${hlFg}` })}>{cta}</span>
                <svg width="24" height="24" viewBox="0 0 24 24">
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
