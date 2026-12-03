export const meta = {
  name: 'reels-kinetic-type-ad',
  description: "A 9:16 kinetic-type ad for Reels and TikTok: one word per beat slams in, squashing and stretching as it lands with faint echoes stacked around it, then a brand-colour panel sweeps up on the drop and the product punches in with name, price and CTA before it all sweeps away to loop.",
  type: 'video',
  size: { width: 1080, height: 1920 },
  video: { fps: 30, duration: 5.4 },
  props: {
    brand: 'string?',
    words: 'string[]?',
    name: 'string?',
    price: 'string?',
    cta: 'string?',
    photo: 'string?',
  },
};

const FRAMES = 162;
const BEAT = 14; // frames per word
const X = 72; // safe zone: left edge
const SAFE_W = 848; // keeps clear of the right-hand buttons

function brightness(color) {
  const h = String(color || '').replace('#', '');
  if (!/^[0-9a-f]{6}/i.test(h)) return 1;
  const [r, g, b] = [0, 2, 4].map((i) => parseInt(h.slice(i, i + 2), 16) / 255);
  return 0.299 * r + 0.587 * g + 0.114 * b;
}
const clamp = (x) => Math.max(0, Math.min(1, x));
const easeOut = (t) => 1 - Math.pow(1 - clamp(t), 3);
const easeInOut = (t) => {
  t = clamp(t);
  return t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2;
};
// A landing: big and stretched tall, squashes wide on impact, then wobbles to rest
const slam = (k) => {
  if (k < 0) return { s: 0, sx: 1, sy: 1 };
  const d = Math.exp(-k / 3.2);
  return { s: 1 + 0.9 * Math.exp(-k / 1.6), sx: 1 + 0.22 * d * Math.sin(k * 1.1 + 1.2), sy: 1 - 0.22 * d * Math.sin(k * 1.1 + 1.2) };
};

export default function ReelsKineticTypeAd({
  tw,
  fit,
  image,
  config,
  frame,
  brand = 'Keyline',
  words = ['Tactile.', 'Tiny.', 'Fresh.', 'Yours.'],
  name = 'Mint Mini Keyboard',
  price = '$115',
  cta = 'Get it now',
  photo = 'keyboard.jpg',
}) {
  const c = config.colors;
  const f = frame % FRAMES;
  const list = words.slice(0, 6);
  const DROP = list.length * BEAT + 6;
  const hl = Math.abs(brightness(c.primary) - brightness(c.background)) > 0.25 ? 'primary' : 'foreground';
  const hlFg = hl === 'primary' ? 'primary-foreground' : 'background';

  // Which word is on, and how far into its beat
  const wi = Math.min(list.length - 1, Math.floor(f / BEAT));
  const k = f - wi * BEAT;
  const word = list[wi];
  const sl = slam(k);
  const wordsOut = easeInOut((f - DROP + 4) / 8);
  // Impact shake: a few px, gone in 5 frames
  const shake = f < DROP ? Math.exp(-k / 2) * 14 : 0;
  const sx = Math.sin(k * 7.3) * shake;
  const sy = Math.cos(k * 5.1) * shake;
  const flash = f < DROP ? Math.exp(-k / 3) * 0.12 : 0;

  // One size for every word, so the beat reads as a rhythm
  const wordSize = Math.min(...list.map((w) => fit(w, { width: SAFE_W, lines: 1, max: 260, min: 90, className: 'font-bold tracking-tighter' }).fontSize));

  // The drop: the brand panel sweeps up, the product punches in, details rise; at the end the panel sweeps off the top
  const panelIn = easeInOut((f - DROP) / 9);
  const panelOut = easeInOut((f - (FRAMES - 12)) / 11);
  const panelTop = 1920 * (1 - panelIn) - 1920 * panelOut;
  const pk = f - DROP - 5;
  const punch = pk < 0 ? 0 : 1 + 0.35 * Math.exp(-pk / 4) * Math.cos(pk * 0.7);
  const spin = pk < 0 ? -18 : -18 * Math.exp(-pk / 3.5);
  const rise = (d) => easeOut((f - DROP - d) / 10);
  const src = image(photo);

  return (
    <div style={tw('flex w-full h-full bg-background relative overflow-hidden')}>
      {/* Beat flash */}
      <div style={{ ...tw(`flex absolute inset-0 bg-${hl}`), opacity: flash }} />
      <span style={{ ...tw('absolute font-bold tracking-tight text-foreground'), left: X, top: 230, ...fit(brand, { width: 500, lines: 1, max: 40, min: 24, className: 'font-bold tracking-tight' }) }}>{brand}</span>

      {/* The word of this beat, with echoes */}
      {f < DROP + 8 && (
        <div style={{ ...tw('flex flex-col absolute items-start'), left: X, top: 960 - wordSize * 1.6, width: SAFE_W, opacity: 1 - wordsOut, transform: `translate(${sx}px, ${sy - wordsOut * 300}px)` }}>
          {[-1, 0, 1].map((o) => (
            <div key={o} style={{ ...tw('flex'), height: wordSize * 1.05, alignItems: 'center' }}>
              <span
                style={{
                  ...tw(`font-bold tracking-tighter leading-none ${o === 0 ? `text-${hl}` : 'text-foreground'}`),
                  fontSize: wordSize,
                  whiteSpace: 'nowrap',
                  opacity: o === 0 ? 1 : 0.08,
                  transform: o === 0 ? `scale(${sl.s * sl.sx}, ${sl.s * sl.sy})` : `translateY(${o * 18 * Math.exp(-k / 3)}px)`,
                  transformOrigin: 'left center',
                }}
              >
                {word}
              </span>
            </div>
          ))}
        </div>
      )}
      {/* Beat counter: one bar per word, the current one filled */}
      {f < DROP && (
        <div style={{ ...tw('flex absolute gap-3'), left: X, top: 1440 }}>
          {list.map((_, i) => (
            <div key={i} style={{ ...tw(`flex rounded-full ${i <= wi ? `bg-${hl}` : 'bg-foreground/15'}`), width: i === wi ? 72 : 36, height: 10 }} />
          ))}
        </div>
      )}

      {/* The drop */}
      <div style={{ ...tw(`flex flex-col absolute left-0 w-full bg-${hl}`), top: panelTop, height: 1920 }}>
        <div
          style={{
            ...tw('flex absolute overflow-hidden rounded-[56px]'),
            left: X + 40,
            top: 330,
            width: 760,
            height: 760,
            transform: `scale(${punch}) rotate(${spin}deg)`,
            boxShadow: '0 50px 100px rgba(0,0,0,0.3)',
          }}
        >
          <img src={src} style={{ width: 760, height: 950, objectFit: 'cover', marginTop: -95 }} />
        </div>
        <div style={{ ...tw('flex flex-col absolute'), left: X, top: 1150, width: SAFE_W }}>
          <span style={{ ...fit(name, { width: SAFE_W, lines: 2, max: 92, min: 48, className: `font-bold tracking-tighter leading-none text-${hlFg}` }), opacity: rise(4), transform: `translateY(${(1 - rise(4)) * 60}px)` }}>{name}</span>
          <div style={{ ...tw('flex items-center justify-between mt-10'), opacity: rise(9), transform: `translateY(${(1 - rise(9)) * 60}px)` }}>
            <span style={fit(price, { width: 360, lines: 1, max: 96, min: 48, className: `font-bold tracking-tight text-${hlFg}` })}>{price}</span>
            <div style={tw(`flex items-center gap-3 px-10 py-6 rounded-full bg-${hlFg}`)}>
              <span style={fit(cta, { width: 340, lines: 1, max: 40, min: 24, className: `font-bold text-${hl}` })}>{cta}</span>
              <svg width="32" height="32" viewBox="0 0 24 24">
                <path d="M5 12 H18 M13 6 L19 12 L13 18" stroke={c[hl]} strokeWidth="2.6" fill="none" strokeLinecap="round" strokeLinejoin="round" />
              </svg>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
