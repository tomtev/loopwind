export const meta = {
  name: 'reels-cutout-collage',
  description: "A 9:16 moodboard ad for Reels and TikTok: torn-paper product cut-outs slap onto a dotted board one after another, each bouncing in with a strip of tape and its price, then a hand-drawn arrow scribbles toward the total and the CTA.",
  type: 'video',
  size: { width: 1080, height: 1920 },
  video: { fps: 30, duration: 7 },
  props: {
    brand: 'string?',
    headline: 'string?',
    items: { type: 'list', label: 'Items', optional: true, min: 3, max: 5, item: { name: 'string', price: 'string', image: 'string' } },
    totalLabel: 'string?',
    total: 'string?',
    cta: 'string?',
  },
};

const FRAMES = 210;
const X = 72;
const SAFE_W = 848;
// Where each cut-out lands: centre x, centre y, rotation, width
const SPOTS = [
  { x: 280, y: 650, r: -7, w: 290 },
  { x: 705, y: 635, r: 6, w: 285 },
  { x: 275, y: 1085, r: 5, w: 285 },
  { x: 700, y: 1070, r: -5, w: 295 },
  { x: 495, y: 870, r: 3, w: 240 },
];

function brightness(color) {
  const h = String(color || '').replace('#', '');
  if (!/^[0-9a-f]{6}/i.test(h)) return 1;
  const [r, g, b] = [0, 2, 4].map((i) => parseInt(h.slice(i, i + 2), 16) / 255);
  return 0.299 * r + 0.587 * g + 0.114 * b;
}
const clamp = (x) => Math.max(0, Math.min(1, x));
const easeOut = (t) => 1 - Math.pow(1 - clamp(t), 3);
const easeIn = (t) => Math.pow(clamp(t), 2.4);
// Ragged edge: a zig-zag of uneven teeth, seeded so it is the same every frame
const torn = (w, seed) =>
  Array.from({ length: Math.round(w / 18) + 1 }, (_, k) => `${(k * w) / Math.round(w / 18)},${3 + (((k * 37 + seed * 11) % 7) + (k % 2) * 5)}`).join(' ');

export default function ReelsCutoutCollage({
  tw,
  fit,
  image,
  config,
  frame,
  brand = 'Atelier Rowe',
  headline = 'Autumn outfit check.',
  items = [
    { name: 'Wire round sunnies', price: '$64', image: 'sunglasses.jpg' },
    { name: 'Silk kerchief', price: '$34', image: 'bandana.jpg' },
    { name: 'Chunky rib scarf', price: '$42', image: 'scarf.jpg' },
    { name: 'Thin suede belt', price: '$39', image: 'belt.jpg' },
    { name: 'Woven watch band', price: '$25', image: 'watch-strap.jpg' },
  ],
  totalLabel = 'All five pieces',
  total = '$204',
  cta = 'Get the outfit',
}) {
  const c = config.colors;
  const f = frame % FRAMES;
  const list = items.slice(0, 5);
  const shots = list.map((it) => image(it.image));
  const hl = Math.abs(brightness(c.primary) - brightness(c.background)) > 0.25 ? 'primary' : 'foreground';
  const hlFg = hl === 'primary' ? 'primary-foreground' : 'background';
  const out = easeIn((f - (FRAMES - 14)) / 14);
  const head = easeOut(f / 14);
  const DROP0 = 14;
  const GAP = 12;
  const last = DROP0 + (list.length - 1) * GAP + 14;
  const arrow = easeOut((f - last - 8) / 18);
  const rise = (d) => easeOut((f - last - d) / 12);
  // The board shakes a little each time a cut-out lands
  const shake = list.reduce((s, _, k) => {
    const t = f - (DROP0 + k * GAP + 9);
    return t >= 0 && t < 8 ? s + Math.sin(t * 2.2) * (8 - t) * 0.8 : s;
  }, 0);

  return (
    <div style={tw('flex w-full h-full bg-background relative overflow-hidden')}>
      <div style={{ ...tw('flex absolute w-full h-full'), opacity: 1 - out, transform: `translate(${shake}px, ${shake * 0.6}px)` }}>
        {/* Dotted board */}
        <svg width="1080" height="1920" style={{ position: 'absolute', left: 0, top: 0 }}>
          {Array.from({ length: 19 }, (_, gx) =>
            Array.from({ length: 33 }, (_, gy) => <circle key={`${gx}-${gy}`} cx={36 + gx * 56} cy={40 + gy * 58} r="3" fill={c.foreground} fillOpacity="0.09" />)
          )}
        </svg>

        <span style={{ ...tw('absolute font-bold tracking-tight text-foreground'), left: X, top: 230, ...fit(brand, { width: 500, lines: 1, max: 36, min: 22, className: 'font-bold tracking-tight' }) }}>{brand}</span>
        <div style={{ ...tw('flex absolute'), left: X, top: 290, width: SAFE_W, opacity: head, transform: `translateY(${(1 - head) * 40}px) rotate(-2deg)` }}>
          <span style={fit(headline, { width: SAFE_W, lines: 1, max: 130, min: 60, className: 'font-bold tracking-tighter leading-none text-foreground' })}>{headline}</span>
        </div>

        {list.map((it, k) => {
          const s = SPOTS[k];
          const t = f - (DROP0 + k * GAP);
          if (t < 0) return null;
          // Falls in big and tilted, slaps down, bounces once
          const land = clamp(t / 9);
          const bounce = t > 9 ? Math.exp(-(t - 9) / 3) * Math.sin((t - 9) * 1.2) * 0.04 : 0;
          const scale = 1.55 - 0.55 * easeIn(land) + bounce;
          const rot = s.r + (1 - easeIn(land)) * (k % 2 ? 14 : -14);
          const h = Math.round(s.w * 1.25);
          const lift = 1 - easeIn(land);
          return (
            <div
              key={k}
              style={{
                ...tw('flex flex-col absolute bg-card'),
                left: s.x - s.w / 2,
                top: s.y - h / 2,
                width: s.w,
                padding: 14,
                transform: `scale(${scale}) rotate(${rot}deg)`,
                opacity: clamp(t / 3),
                boxShadow: `0 ${10 + lift * 60}px ${18 + lift * 60}px rgba(0,0,0,${0.18 - lift * 0.06})`,
              }}
            >
              <div style={{ ...tw('flex overflow-hidden'), width: s.w - 28, height: h - 28 }}>
                <img src={shots[k]} style={{ width: s.w - 28, height: h - 28, objectFit: 'cover' }} />
              </div>
              <div style={tw('flex items-center justify-between pt-3 pb-1')}>
                <span style={fit(it.name, { width: s.w - 120, lines: 1, max: 24, min: 15, className: 'font-bold text-card-foreground' })}>{it.name}</span>
                <span style={fit(it.price, { width: 80, lines: 1, max: 26, min: 16, className: `font-bold text-${hl}` })}>{it.price}</span>
              </div>
              {/* Torn top and bottom edges, cut in the board colour */}
              <svg width={s.w} height="16" style={{ position: 'absolute', left: 0, top: -2 }}>
                <polygon points={`0,0 ${torn(s.w, k)} ${s.w},0`} fill={c.background} />
              </svg>
              <svg width={s.w} height="16" style={{ position: 'absolute', left: 0, bottom: -2, transform: 'scaleY(-1)' }}>
                <polygon points={`0,0 ${torn(s.w, k + 3)} ${s.w},0`} fill={c.background} />
              </svg>
              {/* Tape */}
              <div style={{ ...tw(`flex absolute bg-${hl}/40`), left: s.w / 2 - 70, top: -22, width: 140, height: 42, transform: `rotate(${k % 2 ? 6 : -5}deg)` }} />
            </div>
          );
        })}

        {/* Hand-drawn arrow from the board to the total */}
        <svg width="1080" height="1920" style={{ position: 'absolute', left: 0, top: 0 }}>
          <path d="M 800 1320 C 830 1410, 700 1430, 470 1395" stroke={c[hl]} strokeWidth="9" fill="none" strokeLinecap="round" strokeDasharray="640" strokeDashoffset={640 * (1 - arrow)} />
          <path d="M 500 1372 L 470 1395 L 500 1420" stroke={c[hl]} strokeWidth="9" fill="none" strokeLinecap="round" strokeLinejoin="round" opacity={arrow > 0.95 ? 1 : 0} />
        </svg>

        <div style={{ ...tw('flex flex-col absolute'), left: X, top: 1330, opacity: rise(0), transform: `translateY(${(1 - rise(0)) * 30}px)` }}>
          <span style={fit(totalLabel, { width: 520, lines: 1, max: 34, min: 20, className: 'text-muted-foreground' })}>{totalLabel}</span>
          <span style={fit(total, { width: 520, lines: 1, max: 84, min: 44, className: 'font-bold tracking-tighter leading-none text-foreground' })}>{total}</span>
        </div>
        <div style={{ ...tw(`flex items-center gap-3 absolute px-10 py-6 rounded-full bg-${hl}`), left: X, top: 1450, opacity: rise(6), transform: `translateY(${(1 - rise(6)) * 30}px)` }}>
          <span style={fit(cta, { width: 380, lines: 1, max: 36, min: 22, className: `font-bold text-${hlFg}` })}>{cta}</span>
          <svg width="30" height="30" viewBox="0 0 24 24">
            <path d="M5 12 H18 M13 6 L19 12 L13 18" stroke={c[hlFg]} strokeWidth="2.6" fill="none" strokeLinecap="round" strokeLinejoin="round" />
          </svg>
        </div>
      </div>
    </div>
  );
}
