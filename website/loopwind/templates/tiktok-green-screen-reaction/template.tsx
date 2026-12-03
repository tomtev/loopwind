export const meta = {
  name: 'tiktok-green-screen-reaction',
  description: 'A 9:16 green-screen reaction: a product page fills the background behind a creator reacting in caption bubbles, a marker scribbles around the product, the page scrolls down to the price which gets circled, and a tap on Add to cart flips it to Added.',
  type: 'video',
  size: { width: 1080, height: 1920 },
  video: { fps: 30, duration: 8 },
  props: {
    store: 'string?',
    product: 'string?',
    rating: 'string?',
    price: 'string?',
    oldPrice: 'string?',
    photo: 'string?',
    creator: 'string?',
    reactions: 'string[]?',
    addLabel: 'string?',
    addedLabel: 'string?',
    details: 'string?',
  },
};

const W = 1080;
// TikTok and Reels UI covers the top ~220px, the right ~160px and the bottom ~380px
const X = 64;
const SAFE_W = W - X - 160;
const SCROLL = 560;

function brightness(color) {
  const h = String(color || '').replace('#', '');
  if (!/^[0-9a-f]{3}([0-9a-f]{3})?$/i.test(h)) return 1;
  const f = h.length === 3 ? h.split('').map((x) => x + x).join('') : h;
  const [r, g, b] = [0, 2, 4].map((i) => parseInt(f.slice(i, i + 2), 16) / 255);
  return 0.299 * r + 0.587 * g + 0.114 * b;
}
const clamp = (x) => Math.max(0, Math.min(1, x));
const easeOut = (t) => 1 - Math.pow(1 - t, 3);
const easeInOut = (t) => (t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2);

export default function TiktokGreenScreenReaction({
  tw,
  fit,
  image,
  pointer,
  config,
  frame,
  store = 'Prism Lab',
  product = 'Prism Glass Display',
  rating = '4.8 · 1,986 reviews',
  price = '$239',
  oldPrice = '$319',
  photo = 'monitor.jpg',
  creator = 'creator.jpg',
  reactions = ['hold on… this screen is see-through??', 'and it’s just $239', 'ok it’s in my cart'],
  addLabel = 'Add to cart',
  addedLabel = 'Added',
  details = 'Frosted glass bezel, 27" 4K screen and a single USB-C cable for power, video and audio.',
}) {
  const c = config.colors;
  const ms = (frame / 30) * 1000;
  const fs = (text, width, max, min, className, lines = 1) => fit(text, { width, lines, max, min, className }).fontSize;
  const src = image(photo);
  const face = image(creator);
  // The marker and the button: the brand colour when it stands out on the page, else the text colour
  const hl = Math.abs(brightness(c.primary) - brightness(c.background)) > 0.25 ? 'primary' : 'foreground';
  const hlFg = hl === 'primary' ? 'primary-foreground' : 'background';

  const scroll = SCROLL * easeInOut(clamp((ms - 1900) / 1100));
  const added = ms >= 5750;
  const fadeOut = clamp(ms / 250) * (1 - clamp((ms - 7500) / 450));
  const [r1, r2, r3] = [reactions[0] || '', reactions[1] || '', reactions[2] || ''];

  // A caption bubble that pops in at `at` and out at `until`
  const Bubble = ({ text, at, until, top }) => {
    const t = clamp((ms - at) / 260);
    const out = until ? clamp((ms - until) / 200) : 0;
    if (t <= 0 || out >= 1) return null;
    const k = 1 + 0.12 * Math.sin(Math.PI * t) * (1 - t);
    return (
      <div style={{ ...tw('flex absolute justify-center'), left: X, top, width: W - 2 * X, opacity: t * (1 - out), transform: `scale(${(0.7 + 0.3 * easeOut(t)) * k})` }}>
        <div style={{ ...tw('flex px-7 py-3 rounded-2xl bg-background'), maxWidth: SAFE_W, boxShadow: '0 10px 30px rgba(0,0,0,0.12)' }}>
          <span style={{ ...tw('font-bold tracking-tight text-foreground text-center'), fontSize: fs(text, SAFE_W - 56, 64, 34, 'font-bold tracking-tight', 2), lineHeight: 1.15 }}>{text}</span>
        </div>
      </div>
    );
  };

  // Marker strokes drawn on top of the page, in page coordinates so they scroll with it
  const draw = (at, dur) => clamp((ms - at) / dur);
  const ring1 = draw(700, 700);
  const ring2 = draw(3250, 600);

  return (
    <div style={tw('flex w-full h-full relative overflow-hidden bg-background')}>
      <div style={{ ...tw('flex absolute inset-0'), opacity: fadeOut }}>
        {/* The product page, as a full-screen "screenshot" behind the creator */}
        <div style={{ ...tw('flex flex-col absolute bg-background'), left: 0, top: -scroll, width: W, height: 1920 + SCROLL }}>
          <div style={{ ...tw('flex items-center justify-between absolute'), left: X, top: 150, width: W - 2 * X }}>
            <span style={{ ...tw('font-bold tracking-tight text-foreground'), fontSize: fs(store, 600, 40, 24, 'font-bold tracking-tight') }}>{store}</span>
            <svg width="44" height="44" viewBox="0 0 24 24">
              <path d="M5 7 H19 L18 20 H6 Z M9 7 V5.5 A3 3 0 0 1 15 5.5 V7" stroke={c.foreground} strokeWidth="1.8" fill="none" strokeLinejoin="round" />
            </svg>
          </div>
          <div style={{ ...tw('flex absolute rounded-[40px] overflow-hidden bg-muted'), left: 40, top: 240, width: W - 80, height: 1000 }}>
            <img src={src} style={{ width: W - 80, height: 1250, objectFit: 'cover', marginTop: -125 }} />
          </div>
          <div style={{ ...tw('flex flex-col absolute'), left: X, top: 1290, width: W - 2 * X }}>
            <span style={{ ...tw('font-bold tracking-tight text-foreground'), fontSize: fs(product, W - 2 * X, 72, 40, 'font-bold tracking-tight') }}>{product}</span>
            <div style={tw('flex items-center gap-3 mt-3')}>
              <div style={tw('flex gap-1')}>
                {[0, 1, 2, 3, 4].map((i) => (
                  <svg key={i} width="34" height="34" viewBox="0 0 24 24">
                    <path d="M12 3.5l2.6 5.4 5.9.8-4.3 4.1 1 5.8L12 16.8l-5.2 2.8 1-5.8-4.3-4.1 5.9-.8z" fill={c[hl]} />
                  </svg>
                ))}
              </div>
              <span style={{ ...tw('text-muted-foreground'), fontSize: fs(rating, 600, 32, 20, '') }}>{rating}</span>
            </div>
            <div style={tw('flex items-baseline gap-5 mt-6')}>
              <span style={{ ...tw('font-bold tracking-tighter text-foreground'), fontSize: fs(price, 420, 110, 56, 'font-bold tracking-tighter'), lineHeight: 1 }}>{price}</span>
              <span style={{ ...tw('text-muted-foreground line-through'), fontSize: fs(oldPrice, 260, 48, 24, '') }}>{oldPrice}</span>
            </div>
            <div style={{ ...tw(`flex items-center justify-center gap-4 mt-10 rounded-full bg-${added ? 'foreground' : hl}`), height: 130, transform: ms > 5650 && ms < 5850 ? 'scale(0.96)' : 'none' }}>
              {added && (
                <svg width="44" height="44" viewBox="0 0 24 24">
                  <path d="M5 12.5 L10 17.5 L19 7" stroke={c.background} strokeWidth="2.8" fill="none" strokeLinecap="round" strokeLinejoin="round" />
                </svg>
              )}
              <span style={{ ...tw(`font-bold ${added ? 'text-background' : `text-${hlFg}`}`), fontSize: Math.min(fs(addLabel, 700, 46, 26, 'font-bold'), fs(addedLabel, 700, 46, 26, 'font-bold')) }}>{added ? addedLabel : addLabel}</span>
            </div>
            <span style={{ ...tw('text-muted-foreground mt-10 leading-snug'), fontSize: fs(details, W - 2 * X, 36, 22, 'leading-snug', 3) }}>{details}</span>
          </div>
          {/* Marker: a loose scribble round the product, then a circle round the price */}
          <svg width={W} height={1920 + SCROLL} style={{ position: 'absolute', left: 0, top: 0 }}>
            <path
              d="M 300 470 C 420 330, 820 330, 860 560 C 900 800, 740 1000, 520 990 C 300 980, 170 820, 210 620 C 240 500, 330 440, 420 430"
              stroke={c[hl]}
              strokeWidth="12"
              fill="none"
              strokeLinecap="round"
              strokeDasharray="2400"
              strokeDashoffset={2400 * (1 - easeOut(ring1))}
              opacity={ring1 > 0 ? 0.9 : 0}
            />
            <path
              d="M 110 1488 C 170 1440, 470 1440, 500 1510 C 530 1590, 390 1620, 260 1615 C 120 1610, 30 1560, 70 1505 C 95 1475, 140 1462, 190 1458"
              stroke={c[hl]}
              strokeWidth="10"
              fill="none"
              strokeLinecap="round"
              strokeDasharray="1400"
              strokeDashoffset={1400 * (1 - easeOut(ring2))}
              opacity={ring2 > 0 ? 0.9 : 0}
            />
          </svg>
        </div>

        {/* The creator, cut out over the page, nodding along as they talk */}
        <div
          style={{
            ...tw('flex absolute rounded-[44px] overflow-hidden'),
            left: X - 20,
            top: 1240,
            width: 400,
            height: 500,
            boxShadow: '0 24px 60px rgba(0,0,0,0.28)',
            transform: `translateY(${Math.sin(ms / 110) * 4 + (1 - easeOut(clamp(ms / 450))) * 600}px) rotate(${Math.sin(ms / 260) * 1.2}deg)`,
          }}
        >
          <img src={face} style={{ width: 400, height: 500, objectFit: 'cover' }} />
        </div>

        <Bubble text={r1} at={300} until={1850} top={330} />
        <Bubble text={r2} at={3050} until={4950} top={330} />
        <Bubble text={r3} at={5050} top={330} />

        {pointer(
          [
            { x: 1000, y: 2000 },
            { x: 760, y: 1680 - SCROLL, at: 5600, click: true },
            { x: 1020, y: 2050, at: 6900 },
          ],
          { type: 'touch', size: 120 }
        )}
      </div>
    </div>
  );
}
