export const meta = {
  name: 'product-grid-shuffle-loop',
  description: 'A seamless square loop: eight product tiles circle a 3x3 grid one slot at a time, easing from tile to tile around a solid brand-colour centre tile with the headline, a from-price and a Shop button; after eight steps every product is back where it started. Colours come from loopwind.json: background, primary and primary-foreground',
  type: 'video',
  size: { width: 1080, height: 1080 },
  // 8 steps of 0.75s (0.45s hold + 0.3s move)
  video: { fps: 30, duration: 6 },
  props: {
    headline: 'string?',
    from: 'string?',
    cta: 'string?',
    photos: 'string[]?',
  },
};

const FRAMES = 30 * 6;
const TILE = 304;
const GAP = 20;
const M = (1080 - 3 * TILE - 2 * GAP) / 2;
// Ring slots clockwise from the top-left corner
const RING = [
  [0, 0], [1, 0], [2, 0], [2, 1], [2, 2], [1, 2], [0, 2], [0, 1],
];
const pos = (col, row) => ({ x: M + col * (TILE + GAP), y: M + row * (TILE + GAP) });
const easeInOut = (t) => (t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2);

export default function ProductGridShuffleLoop({
  tw,
  fit,
  image,
  config,
  frame,
  headline = 'The desk drop is here.',
  from = 'From $24',
  cta = 'Shop now',
  photos = ['trackball.jpg', 'crt.jpg', 'cable-coil.jpg', 'pen-tablet.jpg', 'status-screen.jpg', 'macro-pad.jpg', 'headset-stand.jpg', 'mouse.jpg'],
}) {
  const c = config.colors;
  const shots = photos.slice(0, 8).map((ph) => image(ph));
  const steps = RING.length;
  const p = (frame % FRAMES) / FRAMES;
  const s = p * steps;
  const step = Math.floor(s);
  const t = easeInOut(Math.max(0, (s - step - 0.6) / 0.4)); // hold, then move
  const centre = pos(1, 1);

  return (
    <div style={tw('flex w-full h-full bg-background relative overflow-hidden')}>
      {shots.map((src, i) => {
        const a = RING[(i + step) % steps];
        const b = RING[(i + step + 1) % steps];
        const A = pos(a[0], a[1]);
        const B = pos(b[0], b[1]);
        const lift = Math.sin(t * Math.PI); // 0 at rest, 1 mid-move
        const scale = 1 - lift * 0.06;
        return (
          <div
            key={i}
            style={{
              ...tw('flex absolute rounded-[36px] overflow-hidden'),
              left: A.x + (B.x - A.x) * t,
              top: A.y + (B.y - A.y) * t,
              width: TILE,
              height: TILE,
              transform: `scale(${scale})`,
              boxShadow: `0 ${10 + lift * 16}px ${30 + lift * 20}px rgba(0,0,0,${0.10 + lift * 0.06})`,
            }}
          >
            <img src={src} style={{ width: TILE, height: TILE, objectFit: 'cover' }} />
          </div>
        );
      })}

      <div
        style={{
          ...tw('flex flex-col justify-between absolute rounded-[36px] bg-primary p-8'),
          left: centre.x,
          top: centre.y,
          width: TILE,
          height: TILE,
        }}
      >
        <div style={{ ...tw('flex'), width: TILE - 64, height: 140 }}>
          <span style={fit(headline, { width: TILE - 64, height: 140, lines: 3, max: 50, min: 26, className: 'font-bold tracking-tight text-primary-foreground leading-tight' })}>{headline}</span>
        </div>
        <div style={tw('flex flex-col')}>
          <span style={{ ...fit(from, { width: TILE - 64, lines: 1, max: 24, min: 16, className: 'text-primary-foreground/80' }), whiteSpace: 'nowrap', flexShrink: 0 }}>{from}</span>
          <div style={tw('flex items-center gap-2 mt-1')}>
            <span style={{ ...fit(cta, { width: TILE - 100, lines: 1, max: 30, min: 18, className: 'font-bold text-primary-foreground' }), whiteSpace: 'nowrap', flexShrink: 0 }}>{cta}</span>
            <svg width="22" height="22" viewBox="0 0 24 24">
              <path d="M5 12 H18 M13 6 L19 12 L13 18" stroke={c['primary-foreground']} strokeWidth="2.8" fill="none" strokeLinecap="round" strokeLinejoin="round" />
            </svg>
          </div>
        </div>
      </div>
    </div>
  );
}
