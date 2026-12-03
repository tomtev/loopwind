export const meta = {
  name: 'bestseller-ad',
  description: 'A 4:5 feed video for a bestselling product: the product photo rises in and slowly zooms, the #1 Bestseller badge springs onto it, the rating card slides up as its stars pop in one by one and the score counts up, the name rises in word by word, the price lands and Shop now is pressed, while the perk checks draw themselves. Holds, then fades out so the loop restarts. Colours come from loopwind.json: background, foreground, card, primary, muted and border',
  type: 'video',
  size: { width: 1080, height: 1350 },
  // everything has arrived by ~2.8s, Shop now is pressed at 3.6s, fade out from 5.4s
  video: { fps: 30, duration: 6 },
  props: {
    label: 'string?',
    brand: 'string?',
    badge: 'string?',
    name: 'string?',
    pitch: 'string?',
    price: 'number?',
    rating: 'number?',
    reviews: 'string?',
    photo: 'string?',
    cta: 'string?',
    perks: 'string[]?',
  },
};

// Perceived brightness 0-1 of a hex colour (non-hex colours count as light)
function brightness(color) {
  const h = String(color || '').replace('#', '');
  if (!/^[0-9a-f]{3}([0-9a-f]{3})?$/i.test(h)) return 1;
  const f = h.length === 3 ? h.split('').map((x) => x + x).join('') : h;
  const [r, g, b] = [0, 2, 4].map((i) => parseInt(f.slice(i, i + 2), 16) / 255);
  return 0.299 * r + 0.587 * g + 0.114 * b;
}

const STAR = 'M12 2.5l2.9 6.1 6.6.8-4.9 4.6 1.3 6.6L12 17.3l-5.9 3.3 1.3-6.6-4.9-4.6 6.6-.8z';

// `pop(i)` 0–1 scales each star in (springy), one after another
function Stars({ value, size, fill, empty, pop = () => 1 }) {
  return (
    <div style={{ display: 'flex', gap: size * 0.12 }}>
      {[0, 1, 2, 3, 4].map((i) => (
        <div key={i} style={{ display: 'flex', transform: `scale(${pop(i)})` }}>
          <svg width={size} height={size} viewBox="0 0 24 24">
            <path d={STAR} fill={i < Math.round(value) ? fill : empty} />
          </svg>
        </div>
      ))}
    </div>
  );
}

const clamp = (t) => Math.min(1, Math.max(0, t));
// Overshoots a little past 1 and settles (back-out)
const backOut = (t) => {
  const x = clamp(t) - 1;
  return 1 + 2.4 * x * x * x + 1.4 * x * x;
};

export default function BestsellerAd({
  tw,
  fit,
  image,
  config,
  split,
  count,
  frame,
  label = 'Sponsored',
  brand = 'Lumen Skin',
  badge = '#1 Bestseller',
  name = 'Glow Renewal Serum',
  pitch = 'Vitamin C + niacinamide for brighter skin in 14 days.',
  price = 48,
  rating = 4.9,
  reviews = '12,400+ reviews',
  photo: photoSrc = 'serum.jpg',
  cta = 'Shop now',
  perks = ['Free shipping over $50', '60-day returns', 'Cruelty free'],
}) {
  const c = config.colors;
  // Text from props is sized with fit(), so longer languages shrink instead of overflowing
  const fs = (text, width, max, min, className, lines = 1) => fit(text, { width, lines, max, min, className }).fontSize;
  const photo = image(photoSrc);
  const starFill = Math.abs(brightness(c.primary) - brightness(c.card)) > 0.25 ? c.primary : c['card-foreground'];
  const ms = (frame / 30) * 1000;
  // Slow push-in on the photo across the whole loop
  const zoom = 1 + 0.06 * (ms / 6000);
  const PRESS = 3600;
  const pressed = ms > PRESS - 80 && ms < PRESS + 160;
  const draw = (at) => 22 * (1 - Math.pow(1 - clamp((ms - at) / 450), 3));
  const nameStyle = fit(name, { width: 600, lines: 2, max: 72, min: 40, className: 'font-bold tracking-tight text-foreground leading-tight' });

  return (
    <div style={tw('flex w-full h-full bg-background')}>
    <div style={tw('flex flex-col w-full h-full px-14 pt-12 pb-12 exit-fade-out/5400/500')}>
      {/* Brand bar */}
      <div style={tw('flex items-center justify-between ease-out enter-fade-in/0/600')}>
        <div style={tw('flex items-center gap-3')}>
          <div style={tw('flex w-10 h-10 rounded-full bg-primary items-center justify-center')}>
            <div style={tw('flex w-3 h-3 rounded-full bg-primary-foreground')} />
          </div>
          <span style={{ ...tw('font-bold tracking-tight text-foreground'), fontSize: fs(brand, 600, 30, 18, 'font-bold tracking-tight') }}>{brand}</span>
        </div>
        <span style={{ ...tw('text-muted-foreground'), fontSize: fs(label, 300, 24, 16, '') }}>{label}</span>
      </div>

      {/* Photo */}
      <div style={{ ...tw('flex relative mt-9 rounded-3xl overflow-hidden bg-muted ease-out enter-fade-in-up/100/900'), width: 968, height: 770 }}>
        <img src={photo} style={{ width: 968, height: 770, objectFit: 'cover', transform: `scale(${zoom})` }} />
        <div style={{ ...tw('flex absolute top-7 left-7 items-center gap-3 px-6 py-3 rounded-full bg-primary ease-spring enter-zoom-in/700/700'), boxShadow: '0 10px 30px rgba(0,0,0,0.18)' }}>
          <svg width="30" height="30" viewBox="0 0 24 24">
            <path d="M12 2l2.4 4.9 5.4.8-3.9 3.8.9 5.4L12 14.4 7.2 16.9l.9-5.4L4.2 7.7l5.4-.8z" fill={c['primary-foreground']} />
            <path d="M8 17.5L6.5 22 12 20l5.5 2-1.5-4.5" fill={c['primary-foreground']} />
          </svg>
          <span style={{ ...tw('font-bold text-primary-foreground tracking-tight'), fontSize: fs(badge, 560, 30, 18, 'font-bold tracking-tight') }}>{badge}</span>
        </div>
        <div style={{ ...tw('flex absolute bottom-7 left-7 items-center gap-4 px-6 py-4 rounded-2xl bg-card ease-out enter-fade-in-up/1000/700'), boxShadow: '0 10px 30px rgba(0,0,0,0.18)' }}>
          <Stars value={rating} size={30} fill={starFill} empty={c.border} pop={(i) => backOut((ms - 1200 - i * 90) / 380)} />
          <span style={tw('flex text-3xl font-bold text-card-foreground')}>{count(rating, { from: 3, decimals: 1, start: 1200, duration: 900, ease: 'out-cubic' })}</span>
          <span style={tw('text-2xl text-muted-foreground')}>{reviews}</span>
        </div>
      </div>

      {/* Copy + price */}
      <div style={tw('flex items-end justify-between mt-10 gap-10')}>
        <div style={{ ...tw('flex flex-col'), width: 600 }}>
          <div style={{ ...nameStyle, display: 'flex', flexWrap: 'wrap', whiteSpace: 'normal' }}>
            {split(name, { by: 'words', preset: 'rise', start: 1400, stagger: 80 })}
          </div>
          <span style={{ ...fit(pitch, { width: 600, lines: 2, max: 30, min: 22, className: 'text-muted-foreground leading-snug mt-3' }), ...tw('ease-out enter-fade-in-up/1800/700') }}>{pitch}</span>
        </div>
        <div style={tw('flex flex-col items-end gap-4')}>
          <span style={{ ...tw('flex font-bold text-foreground tracking-tight ease-out enter-fade-in-up/1700/600'), fontSize: fs(`$${price}`, 300, 76, 40, 'font-bold tracking-tight'), lineHeight: 1 }}>
            ${price}
          </span>
          <div style={tw('flex ease-spring enter-zoom-in/2200/600')}>
          <div style={{ ...tw('flex items-center gap-3 px-10 py-5 rounded-full bg-primary'), transform: pressed ? 'scale(0.94)' : 'none' }}>
            <span style={{ ...tw('font-bold text-primary-foreground'), fontSize: fs(cta, 200, 30, 18, 'font-bold'), whiteSpace: 'nowrap' }}>{cta}</span>
            <svg width="30" height="30" viewBox="0 0 24 24">
              <path d="M5 12 H18 M13 6 L19 12 L13 18" stroke={c['primary-foreground']} strokeWidth="2.6" fill="none" strokeLinecap="round" strokeLinejoin="round" />
            </svg>
          </div>
          </div>
        </div>
      </div>

      {/* Perks */}
      <div style={{ ...tw('flex items-center pt-8 gap-8 ease-out enter-fade-in/2300/500'), marginTop: 'auto', borderTop: `2px solid ${c.border}` }}>
        {perks.slice(0, 3).map((p, i) => (
          <div key={i} style={tw(`flex items-center gap-3 ease-out enter-fade-in-up/${2400 + i * 150}/500`)}>
            <svg width="26" height="26" viewBox="0 0 24 24">
              <path d="M5 12.5l4.5 4.5L19 7.5" stroke={c.foreground} strokeWidth="2.6" fill="none" strokeLinecap="round" strokeLinejoin="round" strokeDasharray="22" strokeDashoffset={22 - draw(2500 + i * 150)} />
            </svg>
            <span style={{ ...tw('text-foreground'), fontSize: fs(p, 260, 24, 14, '') }}>{p}</span>
          </div>
        ))}
      </div>
    </div>
    </div>
  );
}
