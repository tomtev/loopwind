export const meta = {
  name: 'hero-marquee',
  description: 'The loopwind.dev homepage background: the gallery templates playing at once in columns that scroll in alternating directions, in a seamless loop. Square, so the page can tilt it in 3D. Clips are the rendered gallery previews in website/public/templates. Colours come from loopwind.json: background and foreground.',
  type: 'video',
  size: { width: 1480, height: 1480 },
  video: { fps: 24, duration: 24 },
  props: {},
};

// Gallery previews, one list per column: file relative to this template, size for the tile's aspect ratio, length in seconds
const COLUMNS = [
  [{ src: '../../../public/templates/shop-the-look.mp4', w: 1000, h: 1500, d: 9.2 }, { src: '../../../public/templates/gradient-blobs.mp4', w: 1200, h: 630, d: 3.0 }, { src: '../../../public/templates/text-char-drop.mp4', w: 1200, h: 630, d: 3.6 }, { src: '../../../public/templates/app-store-preview.mp4', w: 886, h: 1920, d: 7.1 }, { src: '../../../public/templates/showcase-video.mp4', w: 1200, h: 630, d: 16.5 }, { src: '../../../public/templates/wave-bars.mp4', w: 1200, h: 630, d: 3.0 }, { src: '../../../public/templates/countdown.mp4', w: 1200, h: 630, d: 3.0 }, { src: '../../../public/templates/loader-set.mp4', w: 1200, h: 630, d: 3.0 }, { src: '../../../public/templates/text-scale-pop.mp4', w: 1200, h: 630, d: 3.6 }],
  [{ src: '../../../public/templates/stat-counter.mp4', w: 1200, h: 630, d: 4.0 }, { src: '../../../public/templates/youtube-short-ad.mp4', w: 720, h: 1280, d: 8.9 }, { src: '../../../public/templates/launch-announcement.mp4', w: 1200, h: 630, d: 4.0 }, { src: '../../../public/templates/text-edges-in.mp4', w: 1200, h: 630, d: 3.6 }, { src: '../../../public/templates/customer-story-video.mp4', w: 1200, h: 630, d: 13.0 }, { src: '../../../public/templates/snap-ad.mp4', w: 720, h: 1280, d: 7.6 }, { src: '../../../public/templates/shop-the-look-hotspots.mp4', w: 1080, h: 1350, d: 7.0 }, { src: '../../../public/templates/text-typewriter.mp4', w: 1200, h: 630, d: 3.6 }],
  [{ src: '../../../public/templates/before-after.mp4', w: 1200, h: 630, d: 6.8 }, { src: '../../../public/templates/word-rotator.mp4', w: 1200, h: 630, d: 4.0 }, { src: '../../../public/templates/pricing-card.mp4', w: 1200, h: 630, d: 4.0 }, { src: '../../../public/templates/kinetic-type.mp4', w: 1200, h: 630, d: 4.0 }, { src: '../../../public/templates/tiktok-ad.mp4', w: 720, h: 1280, d: 7.2 }, { src: '../../../public/templates/orbit-dots.mp4', w: 1200, h: 630, d: 3.0 }, { src: '../../../public/templates/christmas-snow-banner.mp4', w: 1200, h: 628, d: 6.0 }, { src: '../../../public/templates/birthday-offer.mp4', w: 1080, h: 1080, d: 6.0 }, { src: '../../../public/templates/tiktok-receipt-haul.mp4', w: 1080, h: 1920, d: 7.0 }],
  [{ src: '../../../public/templates/end-card.mp4', w: 1200, h: 630, d: 6.1 }, { src: '../../../public/templates/shoppable-video-ad.mp4', w: 720, h: 1280, d: 7.8 }, { src: '../../../public/templates/cart-reminder.mp4', w: 1200, h: 628, d: 9.0 }, { src: '../../../public/templates/typewriter.mp4', w: 1200, h: 630, d: 4.0 }, { src: '../../../public/templates/flash-sale-story.mp4', w: 720, h: 1280, d: 8.6 }, { src: '../../../public/templates/text-rotate-in.mp4', w: 1200, h: 630, d: 3.6 }, { src: '../../../public/templates/testimonial-video.mp4', w: 1200, h: 630, d: 5.0 }, { src: '../../../public/templates/whats-inside-unboxing.mp4', w: 1080, h: 1080, d: 7.7 }, { src: '../../../public/templates/logo-intro.mp4', w: 1200, h: 630, d: 9.6 }],
  [{ src: '../../../public/templates/app-feature-graphic-animated.mp4', w: 1024, h: 500, d: 6.0 }, { src: '../../../public/templates/grid-pulse.mp4', w: 1200, h: 630, d: 3.0 }, { src: '../../../public/templates/reels-split-flap-headline.mp4', w: 1080, h: 1920, d: 6.0 }, { src: '../../../public/templates/quote-scene.mp4', w: 1200, h: 630, d: 7.6 }, { src: '../../../public/templates/instagram-story.mp4', w: 720, h: 1280, d: 8.5 }, { src: '../../../public/templates/feature-highlight.mp4', w: 1200, h: 630, d: 6.0 }, { src: '../../../public/templates/logo-pulse.mp4', w: 1200, h: 630, d: 3.0 }, { src: '../../../public/templates/text-center-out.mp4', w: 1200, h: 630, d: 3.6 }, { src: '../../../public/templates/new-arrival-split.mp4', w: 1080, h: 1080, d: 7.2 }],
  [{ src: '../../../public/templates/reviews-video.mp4', w: 1200, h: 630, d: 16.3667 }, { src: '../../../public/templates/title-card.mp4', w: 1200, h: 630, d: 6.0 }, { src: '../../../public/templates/price-drop.mp4', w: 1280, h: 720, d: 8.8 }, { src: '../../../public/templates/black-friday.mp4', w: 1200, h: 630, d: 9.1 }, { src: '../../../public/templates/feature-list.mp4', w: 1200, h: 630, d: 4.0 }, { src: '../../../public/templates/top-5-countdown.mp4', w: 1080, h: 1920, d: 7.6 }, { src: '../../../public/templates/app-promo-banner.mp4', w: 1500, h: 500, d: 6.0 }, { src: '../../../public/templates/new-version.mp4', w: 1200, h: 630, d: 6.0 }, { src: '../../../public/templates/team-intro.mp4', w: 1200, h: 630, d: 7.8 }, { src: '../../../public/templates/mystery-discount-reveal.mp4', w: 1080, h: 1920, d: 8.0 }],
];

const LOOP = 24; // seconds, the same as meta.video.duration
const TILE_W = 232;
const GAP = 16;
const RADIUS = 12;

// Perceived brightness 0-1 of a hex colour (non-hex colours count as light)
function brightness(color) {
  const h = String(color || '').replace('#', '');
  if (!/^[0-9a-f]{3}([0-9a-f]{3})?$/i.test(h)) return 1;
  const f = h.length === 3 ? h.split('').map((x) => x + x).join('') : h;
  const [r, g, b] = [0, 2, 4].map((i) => parseInt(f.slice(i, i + 2), 16) / 255);
  return 0.299 * r + 0.587 * g + 0.114 * b;
}

export default function HeroMarquee({ tw, video, config, progress }) {
  const c = config.colors;
  // The wall reads best on the brand's darker colour, with hairlines in the lighter one
  const dark = brightness(c.background) < brightness(c.foreground);
  const bg = dark ? 'background' : 'foreground';
  const line = dark ? 'foreground' : 'background';

  const tileH = (clip) => Math.round((TILE_W * clip.h) / clip.w);
  let n = 0;

  return (
    <div style={tw(`flex w-full h-full justify-between overflow-hidden bg-${bg}`)}>
      {COLUMNS.map((list, ci) => {
        // One copy's height; the column moves exactly that far per loop, so the last frame meets the first
        const colH = list.reduce((sum, clip) => sum + tileH(clip) + GAP, 0);
        const y = ci % 2 === 0 ? -progress * colH : -colH + progress * colH;
        return (
          <div key={ci} style={{ display: 'flex', flexDirection: 'column', gap: GAP, width: TILE_W, flexShrink: 0, transform: `translateY(${y}px)` }}>
            {[0, 1, 2].flatMap((k) =>
              list.map((clip, i) => {
                // Each clip starts at its own point, so clips that fade out between loops don't all do it at once
                const start = (n++ * 2333) % 7000;
                // Each clip plays a whole number of times per loop, nudged faster or slower to fit, so it
                // is back on the frame it started on when the loop wraps
                const plays = Math.max(1, Math.round(LOOP / clip.d));
                const speed = (plays * clip.d) / LOOP;
                const h = tileH(clip);
                return (
                  <div key={`${k}-${i}`} style={{ ...tw(`flex overflow-hidden border border-${line}/15`), width: TILE_W, height: h, borderRadius: RADIUS, flexShrink: 0 }}>
                    <img src={video(clip.src, { width: TILE_W * 2, start, speed })} style={{ width: TILE_W, height: h, objectFit: 'cover' }} />
                  </div>
                );
              })
            )}
          </div>
        );
      })}
    </div>
  );
}
