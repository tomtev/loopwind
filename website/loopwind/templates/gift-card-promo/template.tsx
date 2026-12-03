export const meta = {
  name: 'gift-card-promo',
  description: "A square gift card ad: a brand-colour card slides out of an envelope, tilts toward you with a shine and flips to each amount ($25, $50, $100) as products fan out behind it, then slips back into the envelope, which carries the button on its front.",
  type: 'video',
  size: { width: 1080, height: 1080 },
  video: { fps: 30, duration: 7 },
  props: {
    brand: 'string?',
    headline: 'string?',
    label: 'string?',
    amounts: 'number[]?',
    currency: 'string?',
    note: 'string?',
    cta: 'string?',
    photos: 'string[]?',
  },
};

const W = 1080;
const DUR = 7000;
const CARD = { w: 540, h: 330 };
const ENV = { x: 220, y: 650, w: 640, h: 360 };

function brightness(color) {
  const h = String(color || '').replace('#', '');
  if (!/^[0-9a-f]{3}([0-9a-f]{3})?$/i.test(h)) return 1;
  const f = h.length === 3 ? h.split('').map((x) => x + x).join('') : h;
  const [r, g, b] = [0, 2, 4].map((i) => parseInt(f.slice(i, i + 2), 16) / 255);
  return 0.299 * r + 0.587 * g + 0.114 * b;
}
const clamp = (x) => Math.max(0, Math.min(1, x));
const seg = (ms, start, dur) => clamp((ms - start) / dur);
const easeOut = (t) => 1 - Math.pow(1 - t, 3);
const easeIn = (t) => t * t * t;
const easeInOut = (t) => (t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2);
const backOut = (t) => 1 + 2.4 * Math.pow(t - 1, 3) + 1.4 * Math.pow(t - 1, 2);

export default function GiftCardPromo({
  tw,
  fit,
  image,
  config,
  frame,
  brand = 'Velvet Row',
  headline = 'Let them choose their gift.',
  label = 'E-gift card',
  amounts = [25, 50, 100],
  currency = '$',
  note = 'Delivered by email in seconds',
  cta = 'Send a gift card',
  photos = ['lip-oil.jpg', 'blush.jpg', 'powder.jpg'],
}) {
  const c = config.colors;
  const shots = photos.slice(0, 3).map((p) => image(p));
  const ms = (frame / 30) * 1000;

  // The card is the brand colour when it stands out on the canvas, else the text colour
  const hl = Math.abs(brightness(c.primary) - brightness(c.background)) > 0.25 ? 'primary' : 'foreground';
  const hlFg = hl === 'primary' ? 'primary-foreground' : 'background';

  // Timeline
  const envIn = backOut(seg(ms, 0, 650));
  const rise = easeOut(seg(ms, 600, 900)); // out of the envelope
  const lift = easeInOut(seg(ms, 1300, 700)); // tilts toward you
  const tuck = easeIn(seg(ms, 5400, 700)); // back in
  const envOut = easeIn(seg(ms, 6250, 600));
  const fan = backOut(seg(ms, 1700, 700)) * (1 - easeIn(seg(ms, 5200, 400)));
  const headIn = easeOut(seg(ms, 150, 700)) * (1 - seg(ms, 6300, 400));

  // Amount changes: each one flips the card over (scaleX through 0); the value swaps at the edge-on moment
  const FLIPS = amounts.slice(1).map((_, i) => 2500 + i * 1100); // one flip per extra amount, ending on the last
  let idx = 0;
  let flipX = 1;
  let sheen = -1;
  FLIPS.forEach((t0, i) => {
    const t = seg(ms, t0, 480);
    if (ms >= t0 + 240) idx = i + 1;
    if (t > 0 && t < 1) flipX = Math.abs(Math.cos(t * Math.PI));
    const s = seg(ms, t0 + 300, 700);
    if (s > 0 && s < 1) sheen = s;
  });
  const amount = `${currency}${amounts[idx % amounts.length]}`;
  const amountSize = Math.min(...amounts.map((a) => fit(`${currency}${a}`, { width: CARD.w - 80, lines: 1, max: 150, min: 60, className: 'font-bold tracking-tighter' }).fontSize));

  // Card position: inside the envelope (hidden by its front), up and tilted, then back in
  const envDrop = envOut * 420;
  const inY = ENV.y + 16 + (1 - envIn) * 300;
  const upY = 270;
  const cardY = inY + (upY - inY) * rise + (inY - upY) * tuck + envDrop;
  const cardScale = 1 + 0.12 * lift * (1 - tuck);
  const cardRot = -5 * lift * (1 - tuck) + Math.sin(ms / 700) * 1.2 * lift * (1 - tuck);
  const front = rise < 0.72 || tuck > 0.25; // drawn under the envelope front while going in or out

  const Card = () => (
    <div
      style={{
        ...tw(`flex flex-col absolute justify-between rounded-[36px] overflow-hidden bg-${hl}`),
        left: (W - CARD.w) / 2,
        top: cardY,
        opacity: front ? clamp(envIn * 2) * (1 - envOut) : 1,
        width: CARD.w,
        height: CARD.h,
        padding: 40,
        transform: `rotate(${cardRot}deg) scale(${cardScale * flipX}, ${cardScale})`,
        boxShadow: `0 ${30 + 30 * lift}px ${60 + 40 * lift}px rgba(0,0,0,${0.18 + 0.12 * lift})`,
      }}
    >
      <div style={tw('flex items-center justify-between')}>
        <span style={fit(brand, { width: 300, lines: 1, max: 40, min: 22, className: `font-bold tracking-tight text-${hlFg}` })}>{brand}</span>
        <span style={fit(label, { width: 180, lines: 1, max: 26, min: 16, className: `text-${hlFg}/70` })}>{label}</span>
      </div>
      <div style={tw('flex justify-end')}>
        <span style={{ ...tw(`font-bold tracking-tighter text-${hlFg}`), fontSize: amountSize, lineHeight: 0.9 }}>{amount}</span>
      </div>
      {/* Holographic sheen that sweeps across after each flip */}
      {sheen >= 0 && (
        <div style={{ display: 'flex', position: 'absolute', top: -100, left: -300 + sheen * (CARD.w + 600), width: 160, height: CARD.h + 200, transform: 'rotate(18deg)', backgroundImage: 'linear-gradient(90deg, rgba(255,255,255,0), rgba(255,255,255,0.45), rgba(255,255,255,0))' }} />
      )}
      {/* A soft ring of light on the face */}
      <div style={{ display: 'flex', position: 'absolute', right: -120, top: -160, width: 360, height: 360, borderRadius: 999, backgroundImage: 'radial-gradient(closest-side, rgba(255,255,255,0.22), rgba(255,255,255,0))' }} />
    </div>
  );

  // Envelope (back and the V-cut front pocket), all from tokens
  const ey = ENV.y + (1 - envIn) * 300 + envDrop;
  const envOpacity = clamp(envIn * 2) * (1 - envOut);
  const fanSpots = [
    { x: 140, y: 300, r: -14 },
    { x: 740, y: 280, r: 12 },
    { x: 440, y: 196, r: 3 },
  ];

  return (
    <div style={tw('flex w-full h-full relative bg-background overflow-hidden')}>
      {/* Headline */}
      <div style={{ ...tw('flex absolute justify-center'), left: 80, top: 60, width: W - 160, opacity: headIn, transform: `translateY(${(1 - headIn) * 24}px)` }}>
        <span style={fit(headline, { width: W - 160, lines: 1, max: 88, min: 40, className: 'font-bold tracking-tighter text-foreground text-center' })}>{headline}</span>
      </div>

      {/* Products fan out behind the card: what the card can buy */}
      {shots.map((s, i) => {
        const p = fanSpots[i];
        const cx = W / 2 - 110;
        return (
          <div
            key={i}
            style={{
              ...tw('flex absolute rounded-3xl overflow-hidden bg-muted'),
              left: cx + (p.x - cx) * fan,
              top: 330 + (p.y - 330) * fan,
              width: 220,
              height: 220,
              opacity: clamp(fan * 1.5),
              transform: `rotate(${p.r * fan}deg) scale(${0.6 + 0.4 * fan})`,
              boxShadow: '0 20px 40px rgba(0,0,0,0.14)',
            }}
          >
            <img src={s} style={{ width: 220, height: 220, objectFit: 'cover' }} />
          </div>
        );
      })}

      {/* Envelope back */}
      <div style={{ ...tw('flex absolute rounded-[28px] bg-muted'), left: ENV.x, top: ey, width: ENV.w, height: ENV.h, opacity: envOpacity }} />

      {front && <Card />}

      {/* Envelope front pocket, with the CTA printed on it */}
      <div style={{ display: 'flex', position: 'absolute', left: ENV.x, top: ey + 70, width: ENV.w, height: ENV.h - 70, opacity: envOpacity }}>
        <svg width={ENV.w} height={ENV.h - 70} style={{ position: 'absolute', left: 0, top: 0 }}>
          <path d={`M0 0 L${ENV.w / 2} 110 L${ENV.w} 0 L${ENV.w} ${ENV.h - 98} Q${ENV.w} ${ENV.h - 70} ${ENV.w - 28} ${ENV.h - 70} L28 ${ENV.h - 70} Q0 ${ENV.h - 70} 0 ${ENV.h - 98} Z`} fill={c.card} />
          <path d={`M0 0 L${ENV.w / 2} 110 L${ENV.w} 0`} fill="none" stroke={c.border} strokeWidth="3" />
        </svg>
        <div style={{ ...tw('flex flex-col absolute items-center'), left: 0, top: 136, width: ENV.w }}>
          <div style={tw('flex items-center gap-3')}>
            <span style={fit(cta, { width: ENV.w - 160, lines: 1, max: 40, min: 22, className: `font-bold text-${hl}` })}>{cta}</span>
            <svg width="32" height="32" viewBox="0 0 24 24" style={{ transform: `translateX(${Math.max(0, Math.sin(ms / 300)) * 6}px)` }}>
              <path d="M5 12 H18 M13 6 L19 12 L13 18" stroke={c[hl]} strokeWidth="2.6" fill="none" strokeLinecap="round" strokeLinejoin="round" />
            </svg>
          </div>
          <span style={fit(note, { width: ENV.w - 120, lines: 1, max: 24, min: 16, className: 'text-muted-foreground mt-2' })}>{note}</span>
        </div>
      </div>

      {!front && <Card />}
    </div>
  );
}
