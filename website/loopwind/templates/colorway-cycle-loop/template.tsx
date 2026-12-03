export const meta = {
  name: 'colorway-cycle-loop',
  description: 'A seamless 4:5 colourway loop: one product crossfades through its colour variants while the background takes a light tint of each colour, the colour name changes and a bar slides under the active swatch, with the product name, price and a Pick yours button held still. Colours come from loopwind.json (background, foreground, muted-foreground, primary, primary-foreground); the swatches are the product colours from props',
  type: 'video',
  size: { width: 1080, height: 1350 },
  // 2 seconds per colourway: 1.4s hold + 0.6s crossfade
  video: { fps: 30, duration: 8 },
  props: {
    brand: 'string?',
    name: 'string?',
    price: 'string?',
    variants: { type: 'list', label: 'Colourways', optional: true, min: 2, max: 6, item: { label: 'string', swatch: { type: 'color' }, photo: 'string' } },
    cta: 'string?',
  },
};

const FRAMES = 30 * 8;
const PHOTO = 760;

function rgb(hex) {
  const h = String(hex || '').replace('#', '');
  const f = h.length === 3 ? h.split('').map((x) => x + x).join('') : h.slice(0, 6);
  if (!/^[0-9a-f]{6}$/i.test(f)) return [255, 255, 255];
  return [0, 2, 4].map((i) => parseInt(f.slice(i, i + 2), 16));
}
function mix(a, b, t) {
  const A = rgb(a);
  const B = rgb(b);
  return `rgb(${A.map((v, i) => Math.round(v + (B[i] - v) * t)).join(', ')})`;
}
function brightness(color) {
  const [r, g, b] = rgb(color).map((v) => v / 255);
  return 0.299 * r + 0.587 * g + 0.114 * b;
}
const smooth = (x) => {
  const t = Math.max(0, Math.min(1, x));
  return t * t * (3 - 2 * t);
};

export default function ColorwayCycleLoop({
  tw,
  fit,
  image,
  config,
  frame,
  brand = 'Candy Tech',
  name = 'Candy CRT Display',
  price = '$229',
  variants = [
    { label: 'Peach', swatch: '#f0b393', photo: 'peach.jpg' },
    { label: 'Mint', swatch: '#a9cfb4', photo: 'mint.jpg' },
    { label: 'Lilac', swatch: '#b3a2dd', photo: 'lilac.jpg' },
    { label: 'Sky', swatch: '#a9c7e8', photo: 'sky.jpg' },
  ],
  cta = 'Pick yours',
}) {
  const c = config.colors;
  const shots = variants.map((v) => image(v.photo));
  const n = variants.length;
  const p = (frame % FRAMES) / FRAMES;
  const seg = p * n;
  const cur = Math.floor(seg) % n;
  const next = (cur + 1) % n;
  const fade = smooth((seg - Math.floor(seg) - 0.7) / 0.3);

  // A light wash of the colourway over the brand background (lighter on dark brands)
  const dark = brightness(c.background) < 0.5;
  const amount = dark ? 0.14 : 0.32;
  const bgCur = mix(c.background, variants[cur].swatch, amount);
  const bgNext = mix(c.background, variants[next].swatch, amount);

  const btn = Math.abs(brightness(c.primary) - brightness(c.background)) > 0.25 ? 'primary' : 'foreground';
  const btnFg = btn === 'primary' ? 'primary-foreground' : 'background';

  const DOT = 64;
  const DOT_GAP = 28;
  const rowW = n * DOT + (n - 1) * DOT_GAP;
  const barX = (cur + fade) * (DOT + DOT_GAP);
  // Wrap-around: from the last swatch the bar slides back to the first
  const barLeft = cur === n - 1 ? (n - 1) * (DOT + DOT_GAP) * (1 - fade) : barX;

  return (
    <div style={tw('flex flex-col w-full h-full relative')}>
      <div style={{ ...tw('flex absolute inset-0'), backgroundColor: bgCur }} />
      <div style={{ ...tw('flex absolute inset-0'), backgroundColor: bgNext, opacity: fade }} />

      <div style={tw('flex items-center justify-between px-20 pt-16')}>
        <span style={{ ...fit(brand, { width: 520, lines: 1, max: 40, min: 24, className: 'font-bold tracking-tight text-foreground' }), whiteSpace: 'nowrap', flexShrink: 0 }}>{brand}</span>
        <span style={{ ...fit(price, { width: 300, lines: 1, max: 40, min: 24, className: 'font-bold text-foreground text-right' }), whiteSpace: 'nowrap', flexShrink: 0 }}>{price}</span>
      </div>

      {/* Product: the current colourway with the next one fading in over it */}
      <div
        style={{
          ...tw('flex absolute rounded-[56px] overflow-hidden'),
          left: 540 - PHOTO / 2,
          top: 190,
          width: PHOTO,
          height: PHOTO,
          boxShadow: '0 40px 90px rgba(0,0,0,0.16)',
        }}
      >
        <img src={shots[cur]} style={{ position: 'absolute', left: 0, top: 0, width: PHOTO, height: PHOTO, objectFit: 'cover' }} />
        <img src={shots[next]} style={{ position: 'absolute', left: 0, top: 0, width: PHOTO, height: PHOTO, objectFit: 'cover', opacity: fade }} />
      </div>

      <div style={{ ...tw('flex flex-col absolute px-20'), left: 0, right: 0, top: 1000 }}>
        <div style={tw('flex items-end justify-between')}>
          <div style={tw('flex flex-col')}>
            <div style={{ ...tw('flex'), width: 600 }}>
              <span style={{ ...fit(name, { width: 600, lines: 1, max: 64, min: 40, className: 'font-bold tracking-tight text-foreground leading-tight' }), whiteSpace: 'nowrap', flexShrink: 0 }}>{name}</span>
            </div>
            {/* Colour name: the outgoing one slides up and out as the next slides in */}
            <div style={{ ...tw('flex relative overflow-hidden mt-2'), height: 52, width: 600 }}>
              <span style={{ ...fit(`in ${variants[cur].label}`, { width: 600, lines: 1, max: 36, min: 22, className: 'text-muted-foreground' }), position: 'absolute', top: -fade * 52, opacity: 1 - fade }}>in {variants[cur].label}</span>
              <span style={{ ...fit(`in ${variants[next].label}`, { width: 600, lines: 1, max: 36, min: 22, className: 'text-muted-foreground' }), position: 'absolute', top: (1 - fade) * 52, opacity: fade }}>in {variants[next].label}</span>
            </div>
          </div>
        </div>

        <div style={tw('flex items-center justify-between mt-10')}>
          <div style={{ ...tw('flex flex-col relative'), width: rowW, height: DOT + 24 }}>
            <div style={{ ...tw('flex'), gap: DOT_GAP }}>
              {variants.map((v, i) => (
                <div key={i} style={{ ...tw('flex rounded-full'), width: DOT, height: DOT, backgroundColor: v.swatch, boxShadow: '0 6px 16px rgba(0,0,0,0.12)' }} />
              ))}
            </div>
            <div style={{ ...tw('flex absolute rounded-full bg-foreground'), left: barLeft + 12, top: DOT + 14, width: DOT - 24, height: 6 }} />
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
