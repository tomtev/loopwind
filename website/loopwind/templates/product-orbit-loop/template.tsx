export const meta = {
  name: 'product-orbit-loop',
  description: 'A seamless square loop: smaller products orbit a hero product on a tilted ellipse, growing as they pass in front and shrinking behind it, under a fixed headline with the hero name, price and a Shop button. Colours come from loopwind.json: background, foreground, card, muted-foreground, primary and primary-foreground',
  type: 'video',
  size: { width: 1080, height: 1080 },
  video: { fps: 30, duration: 6 },
  props: {
    brand: 'string?',
    headline: 'string?',
    hero: '{name: string, price: string, photo: string}?',
    orbit: 'string[]?',
    cta: 'string?',
  },
};

const FRAMES = 30 * 6;
const CX = 540;
const CY = 620;
const RX = 410;
const RY = 120;
const HERO = 380;
const SMALL = 200;

function brightness(color) {
  const h = String(color || '').replace('#', '');
  if (!/^[0-9a-f]{6}/i.test(h)) return 1;
  const [r, g, b] = [0, 2, 4].map((i) => parseInt(h.slice(i, i + 2), 16) / 255);
  return 0.299 * r + 0.587 * g + 0.114 * b;
}

export default function ProductOrbitLoop({
  tw,
  fit,
  image,
  config,
  frame,
  brand = 'Candy Tech',
  headline = 'The whole desk, in candy colours.',
  hero = { name: 'Candy CRT Display', price: '$229', photo: 'crt.jpg' },
  orbit = ['mouse.jpg', 'macro-pad.jpg', 'cable-coil.jpg', 'headset-stand.jpg'],
  cta = 'Shop the set',
}) {
  const c = config.colors;
  const heroSrc = image(hero.photo);
  const shots = orbit.map((o) => image(o));
  const p = (frame % FRAMES) / FRAMES;
  const btn = Math.abs(brightness(c.primary) - brightness(c.background)) > 0.25 ? 'primary' : 'foreground';
  const btnFg = btn === 'primary' ? 'primary-foreground' : 'background';
  const bob = Math.sin(p * Math.PI * 4) * 8; // two gentle bobs per loop

  const items = shots.map((src, i) => {
    const a = (p + i / shots.length) * Math.PI * 2;
    const depth = Math.sin(a); // 1 = closest to the viewer
    const scale = 0.72 + 0.38 * ((depth + 1) / 2);
    const size = SMALL * scale;
    return {
      src,
      x: CX + RX * Math.cos(a) - size / 2,
      y: CY + RY * depth - size / 2,
      size,
      z: depth > 0 ? 10 : 1,
      shade: 0.25 * (1 - (depth + 1) / 2),
    };
  });

  const Small = ({ it }) => (
    <div
      style={{
        ...tw('flex absolute rounded-3xl overflow-hidden bg-card'),
        left: it.x,
        top: it.y,
        width: it.size,
        height: it.size,
        zIndex: it.z,
        boxShadow: `0 ${it.size * 0.1}px ${it.size * 0.25}px rgba(0,0,0,0.16)`,
      }}
    >
      <img src={it.src} style={{ width: it.size, height: it.size, objectFit: 'cover' }} />
      <div style={{ ...tw('flex absolute inset-0'), backgroundColor: `rgba(0,0,0,${it.shade})` }} />
    </div>
  );

  return (
    <div style={tw('flex flex-col w-full h-full bg-background relative overflow-hidden')}>
      <div style={tw('flex px-20 pt-16')}>
        <span style={{ ...fit(brand, { width: 520, lines: 1, max: 40, min: 24, className: 'font-bold tracking-tight text-foreground' }), whiteSpace: 'nowrap', flexShrink: 0 }}>{brand}</span>
      </div>
      <div style={{ ...tw('flex px-20 mt-5'), width: 1080, height: 180 }}>
        <span style={fit(headline, { width: 920, lines: 2, max: 76, min: 44, className: 'font-bold tracking-tight text-foreground leading-tight' })}>{headline}</span>
      </div>

      {items.map((it, k) => (it.z === 1 ? <Small key={k} it={it} /> : null))}

      <div
        style={{
          ...tw('flex absolute rounded-[48px] overflow-hidden'),
          left: CX - HERO / 2,
          top: CY - HERO / 2 + bob,
          width: HERO,
          height: HERO,
          zIndex: 5,
          boxShadow: '0 30px 70px rgba(0,0,0,0.20)',
        }}
      >
        <img src={heroSrc} style={{ width: HERO, height: HERO, objectFit: 'cover' }} />
      </div>

      {items.map((it, k) => (it.z === 10 ? <Small key={k} it={it} /> : null))}

      <div style={{ ...tw('flex absolute items-center justify-between px-20'), left: 0, right: 0, top: 900, zIndex: 20 }}>
        <div style={{ ...tw('flex flex-col'), width: 440 }}>
          <span style={{ ...fit(hero.name, { width: 440, lines: 1, max: 40, min: 24, className: 'font-bold text-foreground' }), whiteSpace: 'nowrap', flexShrink: 0 }}>{hero.name}</span>
          <span style={{ ...fit(`From ${hero.price}`, { width: 440, lines: 1, max: 30, min: 20, className: 'text-muted-foreground mt-1' }), whiteSpace: 'nowrap', flexShrink: 0 }}>From {hero.price}</span>
        </div>
        <div style={tw(`flex items-center gap-3 px-10 py-5 rounded-full bg-${btn}`)}>
          <span style={{ ...fit(cta, { width: 340, lines: 1, max: 30, min: 20, className: `font-bold text-${btnFg}` }), whiteSpace: 'nowrap', flexShrink: 0 }}>{cta}</span>
          <svg width="28" height="28" viewBox="0 0 24 24">
            <path d="M5 12 H18 M13 6 L19 12 L13 18" stroke={c[btnFg]} strokeWidth="2.6" fill="none" strokeLinecap="round" strokeLinejoin="round" />
          </svg>
        </div>
      </div>
    </div>
  );
}
