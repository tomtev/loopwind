export const meta = {
  name: 'ugc-review-ad',
  description: 'A 4:5 customer review video: the quote mark springs in, five stars pop one by one, the review appears word by word, the reviewer slides up with a Verified buyer check that draws itself, then the product card rises and Shop now is pressed. Holds, then fades out so the loop restarts. Colours come from loopwind.json: secondary, secondary-foreground, card, primary, muted-foreground and border',
  type: 'video',
  size: { width: 1080, height: 1350 },
  // the review reads in by ~3s, the card lands ~3.6s, Shop now is pressed at 4.6s, fade out from 6.4s
  video: { fps: 30, duration: 7 },
  props: {
    verified: 'string?',
    brand: 'string?',
    quote: 'string?',
    reviewer: 'string?',
    location: 'string?',
    rating: 'number?',
    product: 'string?',
    price: 'number?',
    photo: 'string?',
    cta: 'string?',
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

const clamp = (t) => Math.min(1, Math.max(0, t));
// Overshoots a little past 1 and settles (back-out)
const backOut = (t) => {
  const x = clamp(t) - 1;
  return 1 + 2.4 * x * x * x + 1.4 * x * x;
};

const STAR = 'M12 2.5l2.9 6.1 6.6.8-4.9 4.6 1.3 6.6L12 17.3l-5.9 3.3 1.3-6.6-4.9-4.6 6.6-.8z';

export default function UgcReviewAd({
  tw,
  fit,
  image,
  config,
  split,
  frame,
  verified = 'Verified buyer',
  brand = 'Lumen Skin',
  quote = 'I was skeptical, but after two weeks my skin is noticeably smoother. It sinks in fast, smells like nothing and I finally stopped wearing foundation.',
  reviewer = 'Maya R.',
  location = 'Austin, TX',
  rating = 5,
  product = 'Barrier Repair Cream',
  price = 38,
  photo = 'cream.jpg',
  cta = 'Shop now',
}) {
  const c = config.colors;
  // Text from props is sized with fit(), so longer languages shrink instead of overflowing
  const fs = (text, width, max, min, className, lines = 1) => fit(text, { width, lines, max, min, className }).fontSize;
  const src = image(photo);
  // Highlight with primary when it stands out on the secondary surface, else with its foreground
  const hl = Math.abs(brightness(c.primary) - brightness(c.secondary)) > 0.25 ? 'primary' : 'secondary-foreground';
  const initials = reviewer.split(' ').map((w) => w[0]).join('').slice(0, 2).toUpperCase();
  const ms = (frame / 30) * 1000;
  const PRESS = 4600;
  const pressed = ms > PRESS - 80 && ms < PRESS + 160;
  const checkDraw = 14 * (1 - Math.pow(1 - clamp((ms - 2900) / 450), 3));
  const quoteStyle = fit(quote, { width: 948, height: 520, lines: 7, max: 80, min: 34, className: 'font-bold tracking-tight text-secondary-foreground leading-tight' });
  const meta2 = `${verified} · ${location}`;

  return (
    <div style={tw('flex w-full h-full bg-secondary')}>
    <div style={tw('flex flex-col w-full h-full px-16 pt-14 pb-14 relative exit-fade-out/6400/500')}>
      {/* Brand + label */}
      <div style={tw('flex items-center justify-between ease-out enter-fade-in/0/600')}>
        <span style={{ ...tw('font-bold tracking-tight text-secondary-foreground'), fontSize: fs(brand, 600, 30, 18, 'font-bold tracking-tight') }}>{brand}</span>
      </div>

      {/* Quote mark */}
      <div style={{ ...tw('flex self-start ease-spring enter-zoom-in/150/700'), marginTop: 56 }}>
        <svg width="120" height="96" viewBox="0 0 40 32">
          <path d="M0 32V19C0 8.5 5 2 15 0l2 4.5C11.5 6.5 9 10 9 15h7v17H0zm23 0V19C23 8.5 28 2 38 0l2 4.5C34.5 6.5 32 10 32 15h7v17H23z" fill={c[hl]} />
        </svg>
      </div>

      {/* Stars */}
      <div style={tw('flex gap-2 mt-10')}>
        {[0, 1, 2, 3, 4].map((i) => (
          <div key={i} style={{ display: 'flex', transform: `scale(${backOut((ms - 500 - i * 100) / 380)})` }}>
            <svg width="44" height="44" viewBox="0 0 24 24">
              <path d={STAR} fill={i < Math.round(rating) ? c[hl] : c.border} />
            </svg>
          </div>
        ))}
      </div>

      {/* Quote */}
      <div style={{ ...tw('flex mt-8'), width: 948, height: 520 }}>
        <div style={{ ...quoteStyle, display: 'flex', flexWrap: 'wrap', whiteSpace: 'normal', alignContent: 'flex-start' }}>
          {split(quote, { by: 'words', preset: 'blur', start: 1000, stagger: 45, duration: 600 })}
        </div>
      </div>

      {/* Reviewer */}
      <div style={tw('flex items-center gap-5 mt-8 ease-out enter-fade-in-up/2600/700')}>
        <div style={tw(`flex w-20 h-20 rounded-full bg-${hl} items-center justify-center`)}>
          <span style={tw(`text-3xl font-bold text-${hl === 'primary' ? 'primary-foreground' : 'secondary'}`)}>{initials}</span>
        </div>
        <div style={tw('flex flex-col gap-1')}>
          <span style={{ ...tw('font-bold text-secondary-foreground'), fontSize: fs(reviewer, 640, 30, 18, 'font-bold') }}>{reviewer}</span>
          <div style={tw('flex items-center gap-2')}>
            <svg width="26" height="26" viewBox="0 0 24 24">
              <path d="M12 1.5l2.6 1.9 3.2-.1 1 3 2.6 1.9-1 3 1 3-2.6 1.9-1 3-3.2-.1L12 22.5l-2.6-1.9-3.2.1-1-3-2.6-1.9 1-3-1-3 2.6-1.9 1-3 3.2.1z" fill={c[hl]} />
              <path d="M8 12.2l2.7 2.7L16.2 9.4" stroke={c[hl === 'primary' ? 'primary-foreground' : 'secondary']} strokeWidth="2.2" fill="none" strokeLinecap="round" strokeLinejoin="round" strokeDasharray="14" strokeDashoffset={14 - checkDraw} />
            </svg>
            <span style={{ ...tw('text-secondary-foreground/70'), fontSize: fs(meta2, 600, 24, 16, '') }}>{meta2}</span>
          </div>
        </div>
      </div>

      {/* Product card */}
      <div
        style={{
          ...tw('flex items-center gap-7 p-5 pr-7 rounded-3xl bg-card ease-out enter-fade-in-up/3100/800'),
          marginTop: 'auto',
          boxShadow: '0 18px 50px rgba(0,0,0,0.12)',
        }}
      >
        <div style={tw('flex w-36 h-36 rounded-2xl overflow-hidden bg-muted')}>
          <img src={src} style={{ width: 144, height: 144, objectFit: 'cover' }} />
        </div>
        <div style={{ ...tw('flex flex-col'), flexGrow: 1, flexShrink: 1 }}>
          <span style={fit(product, { width: 420, lines: 1, max: 38, min: 24, className: 'font-bold text-card-foreground' })}>{product}</span>
          <span style={tw('text-3xl text-muted-foreground mt-1')}>${price}</span>
        </div>
        <div style={{ ...tw('flex items-center gap-3 px-9 py-5 rounded-full bg-primary'), transform: pressed ? 'scale(0.94)' : 'none' }}>
          <span style={{ ...tw('font-bold text-primary-foreground'), fontSize: fs(cta, 380, 30, 18, 'font-bold') }}>{cta}</span>
          <svg width="28" height="28" viewBox="0 0 24 24">
            <path d="M5 12 H18 M13 6 L19 12 L13 18" stroke={c['primary-foreground']} strokeWidth="2.6" fill="none" strokeLinecap="round" strokeLinejoin="round" />
          </svg>
        </div>
      </div>
    </div>
    </div>
  );
}
