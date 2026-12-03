export const meta = {
  name: 'ecommerce-showcase',
  description: 'A showcase wall: every eCommerce ad template playing at once in a tilted grid of columns that scroll in alternating directions, seamlessly. Clips are the gallery eCommerce previews in website/public/templates (video() files). Colours come from loopwind.json: background and foreground',
  type: 'video',
  size: { width: 1920, height: 1080 },
  video: { fps: 30, duration: 20 },
  props: {},
};

// Every rendered ad: file (relative to this template), and its size for the tile's aspect ratio
const CLIPS = [
  { src: '../../../public/templates/black-friday-feed.mp4', w: 1080, h: 1080 },
  { src: '../../../public/templates/now-on-sale-loop.mp4', w: 1080, h: 1080 },
  { src: '../../../public/templates/new-arrival-split.mp4', w: 1080, h: 1080 },
  { src: '../../../public/templates/new-colour-loop.mp4', w: 1080, h: 1350 },
  { src: '../../../public/templates/product-grid-shuffle-loop.mp4', w: 1080, h: 1080 },
  { src: '../../../public/templates/complete-the-look.mp4', w: 1080, h: 1080 },
  { src: '../../../public/templates/review-video-story.mp4', w: 1080, h: 1920 },
  { src: '../../../public/templates/product-benefits.mp4', w: 1080, h: 1350 },
  { src: '../../../public/templates/birthday-offer.mp4', w: 1080, h: 1080 },
  { src: '../../../public/templates/welcome-message-story.mp4', w: 1080, h: 1920 },
  { src: '../../../public/templates/arc-headline-banner.mp4', w: 1200, h: 628 },
  { src: '../../../public/templates/cyber-monday-story.mp4', w: 1080, h: 1920 },
  { src: '../../../public/templates/last-chance-loop.mp4', w: 1080, h: 1920 },
  { src: '../../../public/templates/new-arrival-closeup.mp4', w: 1080, h: 1350 },
  { src: '../../../public/templates/limited-edition-loop.mp4', w: 1080, h: 1080 },
  { src: '../../../public/templates/spotlight-sweep-loop.mp4', w: 1080, h: 1920 },
  { src: '../../../public/templates/outfit-builder.mp4', w: 1080, h: 1350 },
  { src: '../../../public/templates/review-carousel-feed.mp4', w: 1080, h: 1080 },
  { src: '../../../public/templates/how-it-works-steps.mp4', w: 1080, h: 1350 },
  { src: '../../../public/templates/thank-you-card.mp4', w: 1080, h: 1350 },
  { src: '../../../public/templates/last-order-christmas.mp4', w: 1080, h: 1350 },
  { src: '../../../public/templates/wave-sale-banner.mp4', w: 1200, h: 628 },
  { src: '../../../public/templates/discount-code-story.mp4', w: 1080, h: 1920 },
  { src: '../../../public/templates/price-tag-swing-loop.mp4', w: 1080, h: 1080 },
  { src: '../../../public/templates/new-arrival-drop-date.mp4', w: 1080, h: 1920 },
  { src: '../../../public/templates/bestseller-ad.mp4', w: 1080, h: 1350 },
  { src: '../../../public/templates/stacked-cards-loop.mp4', w: 1080, h: 1350 },
  { src: '../../../public/templates/look-zoom-tour.mp4', w: 1080, h: 1080 },
  { src: '../../../public/templates/star-rating-feed.mp4', w: 1080, h: 1350 },
  { src: '../../../public/templates/whats-inside-unboxing.mp4', w: 1080, h: 1080 },
  { src: '../../../public/templates/thank-you-video.mp4', w: 1080, h: 1080 },
  { src: '../../../public/templates/christmas-shipping-countdown.mp4', w: 1080, h: 1920 },
  { src: '../../../public/templates/ring-text-product.mp4', w: 1080, h: 1080 },
  { src: '../../../public/templates/bogo-offer.mp4', w: 1080, h: 1080 },
  { src: '../../../public/templates/carousel-card.mp4', w: 1080, h: 1080 },
  { src: '../../../public/templates/new-arrival-lookbook.mp4', w: 1080, h: 1080 },
  { src: '../../../public/templates/product-float-loop.mp4', w: 1080, h: 1350 },
  { src: '../../../public/templates/text-marquee-product-loop.mp4', w: 1080, h: 1920 },
  { src: '../../../public/templates/look-of-the-week.mp4', w: 1080, h: 1350 },
  { src: '../../../public/templates/ugc-chat-review.mp4', w: 1080, h: 1920 },
  { src: '../../../public/templates/tiktok-product-carousel.mp4', w: 1080, h: 1920 },
  { src: '../../../public/templates/we-miss-you.mp4', w: 1200, h: 628 },
  { src: '../../../public/templates/christmas-delivery-guide.mp4', w: 1080, h: 1080 },
  { src: '../../../public/templates/ribbon-leaderboard.mp4', w: 1456, h: 180 },
  { src: '../../../public/templates/seasonal-sale-link.mp4', w: 2400, h: 1256 },
  { src: '../../../public/templates/new-arrival-feed.mp4', w: 1080, h: 1350 },
  { src: '../../../public/templates/just-dropped-loop.mp4', w: 1080, h: 1350 },
  { src: '../../../public/templates/product-orbit-loop.mp4', w: 1080, h: 1080 },
  { src: '../../../public/templates/headline-stack-loop.mp4', w: 1080, h: 1350 },
  { src: '../../../public/templates/style-it-3-ways.mp4', w: 1080, h: 1920 },
  { src: '../../../public/templates/press-quotes-feed.mp4', w: 1080, h: 1350 },
  { src: '../../../public/templates/colorway-carousel.mp4', w: 1080, h: 1920 },
  { src: '../../../public/templates/loyalty-points.mp4', w: 1080, h: 1080 },
  { src: '../../../public/templates/last-minute-gift-loop.mp4', w: 1080, h: 1350 },
  { src: '../../../public/templates/frame-ticker-story.mp4', w: 1080, h: 1920 },
  { src: '../../../public/templates/free-shipping-banner.mp4', w: 2400, h: 1256 },
  { src: '../../../public/templates/new-arrival-story.mp4', w: 1080, h: 1920 },
  { src: '../../../public/templates/back-again-loop.mp4', w: 1080, h: 1350 },
  { src: '../../../public/templates/product-marquee-loop.mp4', w: 1080, h: 1080 },
  { src: '../../../public/templates/shop-the-look-hotspots.mp4', w: 1080, h: 1350 },
  { src: '../../../public/templates/shop-the-look-carousel.mp4', w: 1080, h: 1080 },
  { src: '../../../public/templates/sold-counter-feed.mp4', w: 1080, h: 1080 },
  { src: '../../../public/templates/top-5-countdown.mp4', w: 1080, h: 1920 },
  { src: '../../../public/templates/order-shipped-story.mp4', w: 1080, h: 1920 },
  { src: '../../../public/templates/christmas-snow-banner.mp4', w: 1200, h: 628 },
  { src: '../../../public/templates/smile-curve-offer.mp4', w: 1080, h: 1080 },
  { src: '../../../public/templates/limited-stock-story.mp4', w: 1080, h: 1920 },
  { src: '../../../public/templates/new-arrival-collection.mp4', w: 1080, h: 1350 },
  { src: '../../../public/templates/back-in-stock.mp4', w: 1080, h: 1080 },
  { src: '../../../public/templates/colorway-cycle-loop.mp4', w: 1080, h: 1350 },
  { src: '../../../public/templates/shop-the-look-story.mp4', w: 1080, h: 1920 },
  { src: '../../../public/templates/ugc-review-ad.mp4', w: 1080, h: 1350 },
  { src: '../../../public/templates/us-vs-them.mp4', w: 1080, h: 1080 },
  { src: '../../../public/templates/tiktok-hook-product.mp4', w: 1080, h: 1920 },
  { src: '../../../public/templates/personal-recommendation.mp4', w: 1080, h: 1350 },
  { src: '../../../public/templates/gift-guide-story.mp4', w: 1080, h: 1920 },
];

const FPS = 30;
const FRAMES = 20 * FPS;
const COLS = 10;
const TILE_W = 280;
const GAP = 22;
const RADIUS = 18;

// Perceived brightness 0-1 of a hex colour (non-hex colours count as light)
function brightness(color) {
  const h = String(color || '').replace('#', '');
  if (!/^[0-9a-f]{3}([0-9a-f]{3})?$/i.test(h)) return 1;
  const f = h.length === 3 ? h.split('').map((x) => x + x).join('') : h;
  const [r, g, b] = [0, 2, 4].map((i) => parseInt(f.slice(i, i + 2), 16) / 255);
  return 0.299 * r + 0.587 * g + 0.114 * b;
}

export default function EcommerceShowcase({
  tw,
  video,
  image,
  config,
  frame,
}) {
  const c = config.colors;
  // The wall reads best on the brand's darker colour
  const darkBg = brightness(c.background) < brightness(c.foreground);
  const bg = darkBg ? 'background' : 'foreground';

  // Deal clips into columns, round robin, so every column mixes formats
  const cols = Array.from({ length: COLS }, () => []);
  CLIPS.forEach((clip, i) => cols[i % COLS].push(clip));

  // Seamless: each column moves exactly its own height per loop (frame % FRAMES, never repeating frame 0)
  const phase = (frame % FRAMES) / FRAMES;

  const Tile = ({ clip }) => {
    const h = Math.round((TILE_W * clip.h) / clip.w);
    const isVideo = /\.mp4$/.test(clip.src);
    // Each clip starts at its own point, so the ones that fade to an empty frame don't all do it at once
    const start = (CLIPS.indexOf(clip) * 2333) % 7000;
    const src = isVideo ? video(clip.src, { width: TILE_W * 2, start }) : image(clip.src);
    return (
      <div style={{ display: 'flex', width: TILE_W, height: h, borderRadius: RADIUS, overflow: 'hidden', flexShrink: 0, boxShadow: '0 18px 40px rgba(0,0,0,0.35)' }}>
        <img src={src} style={{ width: TILE_W, height: h, objectFit: 'cover' }} />
      </div>
    );
  };

  return (
    <div style={tw(`flex w-full h-full relative overflow-hidden bg-${bg}`)}>
      {/* The wall: tilted and oversized so it fills the frame edge to edge */}
      <div
        style={{
          display: 'flex',
          position: 'absolute',
          left: -520,
          top: -760,
          gap: GAP,
          transform: 'rotate(-9deg)',
        }}
      >
        {cols.map((list, ci) => {
          const colH = list.reduce((sum, clip) => sum + Math.round((TILE_W * clip.h) / clip.w) + GAP, 0);
          const dir = ci % 2 === 0 ? -1 : 1;
          // Three copies so the column always covers the frame while it scrolls one copy's height
          const y = dir < 0 ? -phase * colH : -colH + phase * colH;
          return (
            <div key={ci} style={{ display: 'flex', flexDirection: 'column', gap: GAP, transform: `translateY(${y}px)` }}>
              {[0, 1, 2].flatMap((k) => list.map((clip, i) => <Tile key={`${k}-${i}`} clip={clip} />))}
            </div>
          );
        })}
      </div>

    </div>
  );
}
