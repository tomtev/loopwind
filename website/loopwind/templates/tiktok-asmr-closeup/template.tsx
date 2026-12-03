export const meta = {
  name: 'tiktok-asmr-closeup',
  description: 'A slow 9:16 ASMR loop: gentle macro shots glide over one product photo and cross-fade into each other while a soft waveform pulses and lowercase sound captions drift in, with the product name and price at the bottom. Loops seamlessly.',
  type: 'video',
  size: { width: 1080, height: 1920 },
  video: { fps: 30, duration: 9 },
  props: {
    photo: 'string?',
    sounds: 'string[]?',
    product: 'string?',
    price: 'string?',
    handle: 'string?',
  },
};

const W = 1080;
const H = 1920;
// TikTok and Reels UI covers the top ~220px, the right ~160px and the bottom ~380px
const X = 64;
const SAFE_W = W - X - 160;
const SHOT = 3000;
const LOOP = 3 * SHOT;
const FADE = 700;

function brightness(color) {
  const h = String(color || '').replace('#', '');
  if (!/^[0-9a-f]{3}([0-9a-f]{3})?$/i.test(h)) return 1;
  const f = h.length === 3 ? h.split('').map((x) => x + x).join('') : h;
  const [r, g, b] = [0, 2, 4].map((i) => parseInt(f.slice(i, i + 2), 16) / 255);
  return 0.299 * r + 0.587 * g + 0.114 * b;
}
const clamp = (x) => Math.max(0, Math.min(1, x));
const smooth = (t) => t * t * (3 - 2 * t);

// Where each close-up looks (as a share of the frame) and how far it drifts
const SHOTS = [
  { from: [0.35, 0.45], to: [0.5, 0.5], zoom: [1.9, 2.15] },
  { from: [0.62, 0.58], to: [0.55, 0.42], zoom: [2.4, 2.2] },
  { from: [0.5, 0.5], to: [0.5, 0.52], zoom: [1.15, 1.3] },
];

export default function TiktokAsmrCloseup({
  tw,
  fit,
  image,
  config,
  frame,
  photo = 'keycaps.jpg',
  sounds = ['*tock*', '*click clack*', 'that sound though…'],
  product = 'Cloud Puff Keycaps',
  price = '$45',
  handle = '@quietclicks',
}) {
  const c = config.colors;
  const ms = ((frame / 30) * 1000) % LOOP;
  const fs = (text, width, max, min, className, lines = 1) => fit(text, { width, lines, max, min, className }).fontSize;
  const src = image(photo);
  const hl = Math.abs(brightness(c.primary) - brightness(c.background)) > 0.25 ? 'primary' : 'foreground';
  const soundSize = Math.min(...sounds.slice(0, 3).map((s) => fs(s, SAFE_W - 56, 72, 36, 'font-bold tracking-tight')));
  const nameSize = fs(product, SAFE_W - 220, 44, 26, 'font-bold tracking-tight');

  // Time since shot i began, wrapped round the loop so the last shot dissolves back into the first
  const since = (i) => {
    let d = ms - i * SHOT;
    if (d < -LOOP / 2) d += LOOP;
    if (d >= LOOP / 2) d -= LOOP;
    return d;
  };

  // The photo fills the frame (cover), so any zoom of 1 or more keeps its edges out of view
  const COVER_W = H * 0.8;

  return (
    <div style={tw('flex w-full h-full relative overflow-hidden bg-background')}>
      {/* The outgoing close-up stays solid underneath while the next one dissolves in on top */}
      {SHOTS.map((s, i) => ({ s, i, d: since(i) }))
        .filter(({ d }) => d > -FADE / 2 && d < SHOT + FADE / 2)
        .sort((a, b) => b.d - a.d)
        .map(({ s, i, d }) => {
        const opacity = clamp((d + FADE / 2) / FADE);
        const t = clamp((d + FADE / 2) / (SHOT + FADE));
        const e = smooth(t);
        const fx = s.from[0] + (s.to[0] - s.from[0]) * e;
        const fy = s.from[1] + (s.to[1] - s.from[1]) * e;
        const z = s.zoom[0] + (s.zoom[1] - s.zoom[0]) * e;
        // keep the focus point centred, but never pan past the photo's edge
        const maxX = (COVER_W * z - W) / 2;
        const maxY = (H * z - H) / 2;
        const tx = Math.max(-maxX, Math.min(maxX, (0.5 - fx) * COVER_W * z));
        const ty = Math.max(-maxY, Math.min(maxY, (0.5 - fy) * H * z));
        return (
          <div key={i} style={{ display: 'flex', position: 'absolute', left: 0, top: 0, width: W, height: H, opacity }}>
            <img
              src={src}
              style={{
                position: 'absolute',
                left: (W - COVER_W) / 2,
                top: 0,
                width: COVER_W,
                height: H,
                objectFit: 'cover',
                transform: `translate(${tx}px, ${ty}px) scale(${z})`,
              }}
            />
          </div>
        );
      })}

      {/* Sound caption: fades in with each close-up */}
      {sounds.slice(0, 3).map((text, i) => {
        const d = since(i);
        const op = clamp((d - 250) / 400) * (1 - clamp((d - SHOT + 450) / 350));
        if (op <= 0) return null;
        return (
          <div key={i} style={{ ...tw('flex absolute justify-center'), left: X, top: 1060, width: W - 2 * X, opacity: op, transform: `translateY(${(1 - smooth(clamp((d - 250) / 500))) * 24}px)` }}>
            <div style={tw('flex px-7 py-3 rounded-2xl bg-background')}>
              <span style={{ ...tw('font-bold tracking-tight text-foreground'), fontSize: soundSize, lineHeight: 1.15 }}>{text}</span>
            </div>
          </div>
        );
      })}

      {/* A soft sound wave; every bar repeats a whole number of times per loop, so it loops cleanly */}
      <div style={{ ...tw('flex absolute items-center justify-center gap-2'), left: X, top: 1240, width: W - 2 * X, height: 120 }}>
        {Array.from({ length: 29 }).map((_, k) => {
          const p = (ms / LOOP) * Math.PI * 2;
          const a = 0.5 + 0.5 * Math.sin(p * 9 + k * 0.7) * Math.sin(p * 3 + k * 0.33);
          const env = Math.sin(((k + 0.5) / 29) * Math.PI);
          return <div key={k} style={{ ...tw(`flex rounded-full bg-${hl}`), width: 12, height: 14 + 100 * Math.abs(a) * env, opacity: 0.85 }} />;
        })}
      </div>

      {/* Product and price */}
      <div style={{ ...tw('flex items-center gap-5 absolute px-6 py-3 rounded-xl bg-background'), left: X, top: 1410 }}>
        <span style={{ ...tw('font-bold tracking-tight text-foreground'), fontSize: nameSize }}>{product}</span>
        <span style={{ ...tw('font-bold text-muted-foreground'), fontSize: fs(price, 180, 44, 26, 'font-bold') }}>{price}</span>
      </div>
      <div style={{ ...tw('flex absolute px-6 py-2 rounded-xl bg-background'), left: X, top: 1500 }}>
        <span style={{ ...tw('font-bold text-muted-foreground'), fontSize: fs(handle, 400, 30, 20, 'font-bold') }}>{handle}</span>
      </div>
    </div>
  );
}
