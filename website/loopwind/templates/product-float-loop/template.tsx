export const meta = {
  name: 'product-float-loop',
  description: 'A seamless 4:5 product loop: the product photo floats up and down over a breathing shadow while a soft glow drifts behind it, with the name, a one-line pitch, the price and a Shop button held still. Colours come from loopwind.json: background, foreground, primary, primary-foreground and muted-foreground',
  type: 'video',
  size: { width: 1080, height: 1350 },
  video: { fps: 30, duration: 4 },
  props: {
    brand: 'string?',
    name: 'string?',
    pitch: 'string?',
    price: 'string?',
    cta: 'string?',
    photo: 'string?',
  },
};

const FPS = 30;
const FRAMES = FPS * 4;

function alpha(hex, a) {
  const h = String(hex || '').replace('#', '');
  if (!/^[0-9a-f]{6}/i.test(h)) return `rgba(0,0,0,${a})`;
  const n = parseInt(h.slice(0, 6), 16);
  return `rgba(${(n >> 16) & 255}, ${(n >> 8) & 255}, ${n & 255}, ${a})`;
}
function brightness(color) {
  const h = String(color || '').replace('#', '');
  if (!/^[0-9a-f]{6}/i.test(h)) return 1;
  const [r, g, b] = [0, 2, 4].map((i) => parseInt(h.slice(i, i + 2), 16) / 255);
  return 0.299 * r + 0.587 * g + 0.114 * b;
}

export default function ProductFloatLoop({
  tw,
  fit,
  image,
  config,
  frame,
  brand = 'Jelly Labs',
  name = 'Tiny Jelly Mini PC',
  pitch = 'A whole desktop in your palm. Silent, cool, ready in seconds.',
  price = '$349',
  cta = 'Shop now',
  photo = 'mini-pc.jpg',
}) {
  const c = config.colors;
  const src = image(photo);
  // Phase 0→1 over exactly one loop (frame FRAMES would equal frame 0)
  const p = (frame % FRAMES) / FRAMES;
  const wave = Math.sin(p * Math.PI * 2);
  const lift = wave * 22; // px, negative = up
  const tilt = Math.sin(p * Math.PI * 2 + 0.9) * 1.6;
  const shadowScale = 1 + wave * 0.1; // smaller when the product is high
  const glowX = 50 + Math.cos(p * Math.PI * 2) * 10;
  const glowY = 44 + Math.sin(p * Math.PI * 2) * 6;
  const btn = Math.abs(brightness(c.primary) - brightness(c.background)) > 0.25 ? 'primary' : 'foreground';
  const btnFg = btn === 'primary' ? 'primary-foreground' : 'background';

  return (
    <div
      style={{
        ...tw('flex flex-col w-full h-full bg-background relative'),
        backgroundImage: `radial-gradient(circle at ${glowX}% ${glowY}%, ${alpha(c.primary, 0.16)}, ${alpha(c.primary, 0)} 52%)`,
      }}
    >
      <div style={tw('flex items-center justify-between px-20 pt-16')}>
        <span style={{ ...fit(brand, { width: 520, lines: 1, max: 40, min: 24, className: 'font-bold tracking-tight text-foreground' }), whiteSpace: 'nowrap', flexShrink: 0 }}>{brand}</span>
        <span style={{ ...fit(price, { width: 300, lines: 1, max: 40, min: 24, className: 'font-bold text-foreground text-right' }), whiteSpace: 'nowrap', flexShrink: 0 }}>{price}</span>
      </div>

      {/* Shadow on the floor */}
      <div
        style={{
          ...tw('flex absolute rounded-full'),
          left: 540 - 250,
          top: 900,
          width: 500,
          height: 56,
          backgroundImage: `radial-gradient(ellipse at center, ${alpha('#000000', 0.22 - wave * 0.05)}, rgba(0,0,0,0) 70%)`,
          transform: `scale(${shadowScale}, ${shadowScale})`,
        }}
      />

      {/* Floating product */}
      <div
        style={{
          ...tw('flex absolute rounded-[56px] overflow-hidden'),
          left: 540 - 300,
          top: 250,
          width: 600,
          height: 600,
          transform: `translateY(${lift}px) rotate(${tilt}deg)`,
          boxShadow: `0 ${40 - wave * 10}px 80px rgba(0,0,0,${0.16 - wave * 0.03})`,
        }}
      >
        <img src={src} style={{ width: 600, height: 600, objectFit: 'cover' }} />
      </div>

      <div style={{ ...tw('flex flex-col absolute px-20'), left: 0, right: 0, top: 1000 }}>
        <div style={{ ...tw('flex'), width: 920 }}>
          <span style={{ ...fit(name, { width: 920, lines: 1, max: 84, min: 48, className: 'font-bold tracking-tight text-foreground leading-tight' }), whiteSpace: 'nowrap', flexShrink: 0 }}>{name}</span>
        </div>
        <div style={tw('flex items-center justify-between mt-6')}>
          <div style={{ ...tw('flex'), width: 560 }}>
            <span style={fit(pitch, { width: 560, lines: 2, max: 36, min: 22, className: 'text-muted-foreground leading-snug' })}>{pitch}</span>
          </div>
          <div style={tw(`flex items-center gap-3 px-10 py-5 rounded-full bg-${btn}`)}>
            <span style={{ ...fit(cta, { width: 340, lines: 1, max: 30, min: 20, className: `font-bold text-${btnFg}` }), whiteSpace: 'nowrap', flexShrink: 0 }}>{cta}</span>
            <svg width="28" height="28" viewBox="0 0 24 24">
              <path d="M5 12 H18 M13 6 L19 12 L13 18" stroke={c[btnFg]} strokeWidth="2.6" fill="none" strokeLinecap="round" strokeLinejoin="round" />
            </svg>
          </div>
        </div>
      </div>
    </div>
  );
}
