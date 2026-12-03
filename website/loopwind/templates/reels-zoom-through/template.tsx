export const meta = {
  name: 'reels-zoom-through',
  description: "A seamless 9:16 zoom loop for Reels and TikTok: the camera drifts toward a product card and dives right through it with speed lines rushing past as the next product flies up into its place, name and price whipping in below; after the last it dives back into the first.",
  type: 'video',
  size: { width: 1080, height: 1920 },
  video: { fps: 30, duration: 6 },
  props: {
    brand: 'string?',
    hook: 'string?',
    products: { type: 'list', label: 'Products', optional: true, min: 2, max: 5, item: { name: 'string', price: 'string', image: 'string' } },
    cta: 'string?',
  },
};

const SEG = 60; // frames per product
const X = 72;
const SAFE_W = 848;
const CX = X + SAFE_W / 2;
const CY = 840;
const CARD = { w: 600, h: 750 };

function brightness(color) {
  const h = String(color || '').replace('#', '');
  if (!/^[0-9a-f]{6}/i.test(h)) return 1;
  const [r, g, b] = [0, 2, 4].map((i) => parseInt(h.slice(i, i + 2), 16) / 255);
  return 0.299 * r + 0.587 * g + 0.114 * b;
}
const clamp = (x) => Math.max(0, Math.min(1, x));
const easeOut = (t) => 1 - Math.pow(1 - clamp(t), 3);
const easeIn = (t) => Math.pow(clamp(t), 3);

export default function ReelsZoomThrough({
  tw,
  fit,
  image,
  config,
  frame,
  brand = 'Snuggle Nook',
  hook = 'The plush toys all the kids want',
  products = [
    { name: 'Pastel Whale', price: '$34', image: 'whale.jpg' },
    { name: 'Dino Buddy', price: '$29', image: 'dino.jpg' },
    { name: 'Snuggle Bear', price: '$32', image: 'bear.jpg' },
  ],
  cta = 'Shop plushies',
}) {
  const c = config.colors;
  const list = products.slice(0, 5);
  const n = list.length;
  const FRAMES = SEG * n;
  const f = frame % FRAMES;
  const i = Math.floor(f / SEG);
  const next = (i + 1) % n;
  const t = (f - i * SEG) / SEG; // 0 → 1 through this product
  const shots = list.map((p) => image(p.image));
  const hl = Math.abs(brightness(c.primary) - brightness(c.background)) > 0.25 ? 'primary' : 'foreground';
  const hlFg = hl === 'primary' ? 'primary-foreground' : 'background';

  const DIVE = 0.7; // the dive starts here
  const d = clamp((t - DIVE) / (1 - DIVE)); // 0 → 1 through the dive
  // Current card: a slow push, then it rushes past the camera
  const curScale = (1 + 0.1 * Math.min(t, DIVE) / DIVE) * Math.pow(9, easeIn(d));
  const curOpacity = 1 - clamp((d - 0.55) / 0.35);
  // Next card: flies up out of the distance and arrives at scale 1 exactly as the next product starts
  const nextScale = 0.12 + 0.88 * easeOut(d);
  const rush = Math.sin(Math.PI * d); // speed lines peak mid-dive

  // Caption: whips out at the dive, the next one whips in
  const capOut = easeIn(clamp((t - DIVE) / 0.18));
  const capIn = easeOut(clamp((t - 0.86) / 0.14));

  const Card = ({ k, scale, opacity, blur }) => (
    <div
      style={{
        ...tw('flex absolute rounded-[56px] overflow-hidden bg-card'),
        left: CX - CARD.w / 2,
        top: CY - CARD.h / 2,
        width: CARD.w,
        height: CARD.h,
        transform: `scale(${scale})`,
        opacity,
        boxShadow: '0 40px 90px rgba(0,0,0,0.2)',
        filter: blur > 0.3 ? `blur(${blur}px)` : 'none',
      }}
    >
      <img src={shots[k]} style={{ width: CARD.w, height: CARD.h, objectFit: 'cover' }} />
    </div>
  );

  const Caption = ({ k, y, opacity, skew }) => (
    <div style={{ ...tw('flex items-end justify-between absolute'), left: X, top: 1270, width: SAFE_W, opacity, transform: `translateY(${y}px) skewX(${skew}deg)` }}>
      <div style={tw('flex flex-col')}>
        <span style={tw('text-3xl font-bold text-muted-foreground')}>{`${k + 1} / ${n}`}</span>
        <span style={fit(list[k].name, { width: 560, lines: 1, max: 84, min: 44, className: 'font-bold tracking-tighter leading-none text-foreground mt-2' })}>{list[k].name}</span>
      </div>
      <span style={fit(list[k].price, { width: 240, lines: 1, max: 84, min: 44, className: `font-bold tracking-tighter leading-none text-${hl}` })}>{list[k].price}</span>
    </div>
  );

  // Speed lines: rays from the centre that stretch out while the camera dives
  const rays = Array.from({ length: 28 }, (_, r) => {
    const a = (r / 28) * Math.PI * 2 + (r % 3) * 0.07;
    const r0 = 260 + ((r * 97) % 160) + rush * 300;
    const r1 = r0 + 120 + rush * 520;
    return { x0: CX + Math.cos(a) * r0, y0: CY + Math.sin(a) * r0, x1: CX + Math.cos(a) * r1, y1: CY + Math.sin(a) * r1 };
  });

  return (
    <div style={tw('flex w-full h-full bg-background relative overflow-hidden')}>
      <svg width="1080" height="1920" style={{ position: 'absolute', left: 0, top: 0, opacity: rush * 0.9 }}>
        {rays.map((r, k) => (
          <line key={k} x1={r.x0} y1={r.y0} x2={r.x1} y2={r.y1} stroke={c[hl]} strokeOpacity={0.35} strokeWidth={k % 2 ? 6 : 3} strokeLinecap="round" />
        ))}
      </svg>

      {d > 0 && <Card k={next} scale={nextScale} opacity={clamp(d * 3)} blur={0} />}
      <Card k={i} scale={curScale} opacity={curOpacity} blur={easeIn(d) * 18} />

      <span style={{ ...tw('absolute font-bold tracking-tight text-foreground'), left: X, top: 230, ...fit(brand, { width: 500, lines: 1, max: 36, min: 22, className: 'font-bold tracking-tight' }) }}>{brand}</span>
      <div style={{ ...tw('flex absolute'), left: X, top: 280, width: SAFE_W }}>
        <span style={fit(hook, { width: SAFE_W, lines: 2, max: 56, min: 32, className: 'font-bold tracking-tight leading-tight text-foreground' })}>{hook}</span>
      </div>

      <Caption k={i} y={-capOut * 80} opacity={1 - capOut} skew={capOut * -12} />
      {t > 0.86 && <Caption k={next} y={(1 - capIn) * 80} opacity={capIn} skew={(1 - capIn) * 12} />}

      <div style={{ ...tw(`flex items-center gap-3 absolute px-12 py-6 rounded-full bg-${hl}`), left: X, top: 1420 }}>
        <span style={fit(cta, { width: 420, lines: 1, max: 38, min: 24, className: `font-bold text-${hlFg}` })}>{cta}</span>
        <svg width="30" height="30" viewBox="0 0 24 24">
          <path d="M5 12 H18 M13 6 L19 12 L13 18" stroke={c[hlFg]} strokeWidth="2.6" fill="none" strokeLinecap="round" strokeLinejoin="round" />
        </svg>
      </div>
    </div>
  );
}
