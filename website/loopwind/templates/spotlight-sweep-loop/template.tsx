export const meta = {
  name: 'spotlight-sweep-loop',
  description: 'A seamless 9:16 story loop on the darker of your brand colours: a soft spotlight breathes above the product, then a sheen sweeps across the product photo and through the product name, with the price and a Shop button below, all clear of the story UI. Colours come from loopwind.json: background, foreground, primary, primary-foreground',
  type: 'video',
  size: { width: 1080, height: 1920 },
  video: { fps: 30, duration: 4 },
  props: {
    brand: 'string?',
    name: 'string?',
    tagline: 'string?',
    price: 'string?',
    photo: 'string?',
    cta: 'string?',
  },
};

const FRAMES = 30 * 4;
const PHOTO = 760;
const TOP = 420;

function rgb(hex) {
  const h = String(hex || '').replace('#', '');
  const f = h.slice(0, 6);
  if (!/^[0-9a-f]{6}$/i.test(f)) return [255, 255, 255];
  return [0, 2, 4].map((i) => parseInt(f.slice(i, i + 2), 16));
}
const alpha = (hex, a) => `rgba(${rgb(hex).join(', ')}, ${a})`;
function brightness(color) {
  const [r, g, b] = rgb(color).map((v) => v / 255);
  return 0.299 * r + 0.587 * g + 0.114 * b;
}
const easeInOut = (t) => (t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2);

export default function SpotlightSweepLoop({
  tw,
  fit,
  image,
  config,
  frame,
  brand = 'Mint Works',
  name = 'Mint Mini Status Screen',
  tagline = 'Your stats, your music, your weather. Always on, never in the way.',
  price = '$69',
  photo = 'status-screen.jpg',
  cta = 'Shop now',
}) {
  const c = config.colors;
  const src = image(photo);
  // The canvas is the darker of the brand's two base colours
  const darkBg = brightness(c.background) < brightness(c.foreground);
  const bg = darkBg ? 'background' : 'foreground';
  const ink = darkBg ? 'foreground' : 'background';
  const hl = Math.abs(brightness(c.primary) - brightness(c[bg])) > 0.25 ? 'primary' : ink;
  const hlFg = hl === 'primary' ? 'primary-foreground' : bg;

  const p = (frame % FRAMES) / FRAMES;
  // Sheen crosses the photo between 10% and 55% of the loop, and the name right after; still otherwise
  const sweepPhoto = easeInOut(Math.max(0, Math.min(1, (p - 0.1) / 0.45)));
  const sweepText = easeInOut(Math.max(0, Math.min(1, (p - 0.3) / 0.45)));
  const sx = -60 + sweepPhoto * 220; // % across the photo
  const tx = -30 + sweepText * 160; // % across the name
  const breathe = 0.16 + 0.05 * Math.sin(p * Math.PI * 2);

  return (
    <div
      style={{
        ...tw(`flex flex-col w-full h-full bg-${bg} relative overflow-hidden`),
        backgroundImage: `radial-gradient(ellipse 60% 40% at 50% 22%, ${alpha(c[ink], breathe)}, ${alpha(c[ink], 0)} 100%)`,
      }}
    >
      <div style={{ ...tw('flex absolute justify-center'), left: 0, right: 0, top: 260 }}>
        <span style={{ ...fit(brand, { width: 600, lines: 1, max: 40, min: 24, className: `font-bold tracking-tight text-${ink} text-center` }), whiteSpace: 'nowrap', flexShrink: 0 }}>{brand}</span>
      </div>

      <div
        style={{
          ...tw('flex absolute rounded-[64px] overflow-hidden'),
          left: 540 - PHOTO / 2,
          top: TOP,
          width: PHOTO,
          height: PHOTO,
          boxShadow: '0 50px 120px rgba(0,0,0,0.45)',
        }}
      >
        <img src={src} style={{ width: PHOTO, height: PHOTO, objectFit: 'cover' }} />
        <div
          style={{
            ...tw('flex absolute inset-0'),
            // The photo sits slightly dimmed under the spotlight, so the sheen reads as light passing over it
            backgroundImage: `linear-gradient(115deg, rgba(0,0,0,0.12) ${sx - 20}%, rgba(255,255,255,0.7) ${sx}%, rgba(0,0,0,0.12) ${sx + 20}%)`,
          }}
        />
      </div>

      <div style={{ ...tw('flex flex-col items-center absolute px-20'), left: 0, right: 0, top: TOP + PHOTO + 70 }}>
        <div style={{ ...tw('flex justify-center'), width: 920 }}>
          <span
            style={{
              ...fit(name, { width: 920, lines: 2, max: 96, min: 56, className: 'font-bold tracking-tight leading-tight text-center' }),
              color: 'transparent',
              backgroundImage: `linear-gradient(100deg, ${c[ink]} ${tx - 14}%, ${c[hl]} ${tx}%, ${c[ink]} ${tx + 14}%)`,
              backgroundClip: 'text',
              WebkitBackgroundClip: 'text',
            }}
          >
            {name}
          </span>
        </div>
        <div style={{ ...tw('flex justify-center mt-6'), width: 840 }}>
          <span style={fit(tagline, { width: 840, lines: 2, max: 38, min: 26, className: `text-${ink}/70 text-center leading-snug` })}>{tagline}</span>
        </div>
        <div style={tw('flex items-center gap-8 mt-12')}>
          <span style={{ ...fit(price, { width: 260, lines: 1, max: 60, min: 32, className: `font-bold text-${ink}` }), whiteSpace: 'nowrap', flexShrink: 0 }}>{price}</span>
          <div style={tw(`flex items-center gap-3 px-12 py-6 rounded-full bg-${hl}`)}>
            <span style={{ ...fit(cta, { width: 460, lines: 1, max: 36, min: 22, className: `font-bold text-${hlFg}` }), whiteSpace: 'nowrap', flexShrink: 0 }}>{cta}</span>
            <svg width="32" height="32" viewBox="0 0 24 24">
              <path d="M5 12 H18 M13 6 L19 12 L13 18" stroke={c[hlFg]} strokeWidth="2.6" fill="none" strokeLinecap="round" strokeLinejoin="round" />
            </svg>
          </div>
        </div>
      </div>
    </div>
  );
}
