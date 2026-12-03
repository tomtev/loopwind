export const meta = {
  name: 'new-colour-loop',
  description: 'A seamless 4:5 colourway loop led by type: the product recolours with an upward wipe into each variant while the colour name rolls over and a marker slides along the swatches, under a big New colour. headline. Swatches are the variants\' own colours; everything else comes from loopwind.json: background, foreground, primary, primary-foreground, muted and muted-foreground',
  type: 'video',
  size: { width: 1080, height: 1350 },
  // 4 variants × 1500ms; each starts with a 520ms wipe (the first wipes in from the last, so the loop is seamless)
  video: { fps: 30, duration: 6 },
  props: {
    headline: 'string?',
    name: 'string?',
    price: 'string?',
    cta: 'string?',
    variants: { type: 'list', label: 'Colourways', optional: true, min: 2, max: 6, item: { name: 'string', color: { type: 'color' }, image: 'string' } },
  },
};

const W = 1080;
const PAD = 72;
const STEP = 1500;
const WIPE = 520;
const PHOTO = { x: PAD, y: 72, w: W - PAD * 2, h: 900 };

const clamp = (x) => Math.max(0, Math.min(1, x));
const inOut = (t) => (t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2);

export default function NewColourLoop({
  tw,
  fit,
  image,
  config,
  frame,
  headline = 'New colour.',
  name = 'Daisy Docking Station',
  price = '$89',
  cta = 'Pick yours',
  variants = [
    { name: 'Cream', color: '#ebdfcb', image: 'daisy-cream.jpg' },
    { name: 'Sage', color: '#b7d5c0', image: 'daisy-sage.jpg' },
    { name: 'Lilac', color: '#c3b3e3', image: 'daisy-lilac.jpg' },
    { name: 'Sky', color: '#b5cfe6', image: 'daisy-sky.jpg' },
  ],
}) {
  const c = config.colors;
  const shots = variants.map((v) => image(v.image));
  const n = variants.length;
  const ms = (frame / 30) * 1000;

  const k = Math.floor(ms / STEP) % n;
  const prev = (k - 1 + n) % n;
  const p = inOut(clamp((ms % STEP) / WIPE));

  // Marker position slides between swatches during the wipe
  const DOT = 52;
  const GAP = 22;
  // From the previous swatch to the current one (also back from the last to the first)
  const markerX = (prev + (k - prev) * p) * (DOT + GAP);

  // One size for every colour name (the longest decides), so the roll keeps a steady size
  const longest = variants.reduce((a, v) => (v.name.length > a.length ? v.name : a), '');
  const nameSize = fit(longest, { width: 300, height: 90, lines: 1, max: 72, min: 30, className: 'font-bold tracking-tight' }).fontSize;

  return (
    <div style={tw('flex w-full h-full relative bg-background')}>
      {/* Product: the previous colourway, with the new one wiping up over it */}
      <div style={{ ...tw('flex absolute overflow-hidden rounded-[48px] bg-muted'), left: PHOTO.x, top: PHOTO.y, width: PHOTO.w, height: PHOTO.h }}>
        <img src={shots[prev]} style={{ position: 'absolute', left: 0, top: 0, width: PHOTO.w, height: PHOTO.h, objectFit: 'cover' }} />
        <div style={{ ...tw('flex absolute overflow-hidden'), left: 0, bottom: 0, width: PHOTO.w, height: PHOTO.h * p }}>
          <img src={shots[k]} style={{ position: 'absolute', left: 0, bottom: 0, width: PHOTO.w, height: PHOTO.h, objectFit: 'cover' }} />
        </div>
      </div>

      {/* Headline + rolling colour name */}
      <div style={{ ...tw('flex absolute items-end justify-between'), left: PAD, top: 1010, width: W - PAD * 2, height: 130 }}>
        <span style={fit(headline, { width: 600, height: 130, lines: 1, max: 130, min: 60, className: 'font-bold tracking-tighter leading-none text-foreground' })}>{headline}</span>
        <div style={{ ...tw('flex relative overflow-hidden'), width: 300, height: 96 }}>
          {[prev, k].map((idx, j) => {
            const y = j === 0 ? -96 * p : 96 * (1 - p);
            return (
              <span key={j} style={{ ...tw('absolute right-0 font-bold tracking-tight text-muted-foreground'), top: 6, fontSize: nameSize, lineHeight: 1.15, transform: `translateY(${y}px)` }}>
                {variants[idx].name}
              </span>
            );
          })}
        </div>
      </div>

      {/* Swatches with a sliding marker */}
      <div style={{ ...tw('flex absolute items-center justify-between'), left: PAD, top: 1180, width: W - PAD * 2, height: 100 }}>
        <div style={tw('flex flex-col')}>
          <div style={{ ...tw('flex'), gap: GAP }}>
            {variants.map((v, i) => (
              <div key={i} style={{ ...tw('flex rounded-full'), width: DOT, height: DOT, backgroundColor: v.color, boxShadow: 'inset 0 0 0 1px rgba(0,0,0,0.08)' }} />
            ))}
          </div>
          <div style={{ ...tw('flex mt-3 h-1 rounded-full bg-foreground'), width: DOT, marginLeft: markerX }} />
          <span style={fit(`${name} · ${price}`, { width: 560, lines: 1, max: 26, min: 18, className: 'text-muted-foreground mt-3' })}>
            {name} · {price}
          </span>
        </div>
        <div style={tw('flex items-center gap-3 px-10 py-5 rounded-full bg-primary')}>
          <span style={fit(cta, { width: 260, lines: 1, max: 30, min: 20, className: 'font-bold text-primary-foreground' })}>{cta}</span>
          <svg width="28" height="28" viewBox="0 0 24 24">
            <path d="M5 12 H18 M13 6 L19 12 L13 18" stroke={c['primary-foreground']} strokeWidth="2.6" fill="none" strokeLinecap="round" strokeLinejoin="round" />
          </svg>
        </div>
      </div>
    </div>
  );
}
