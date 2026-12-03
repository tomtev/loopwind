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
  [{ src: '../../../public/templates/og-repo-stars.mp4', w: 1200, h: 630, d: 8.0 }, { src: '../../../public/templates/changelog-patch-diff.mp4', w: 1200, h: 630, d: 9.0 }, { src: '../../../public/templates/delivery-live-activity.mp4', w: 1080, h: 1920, d: 10.0 }, { src: '../../../public/templates/smart-home-qr-download.mp4', w: 1920, h: 1080, d: 10.0 }, { src: '../../../public/templates/new-year-sale-countdown.mp4', w: 1080, h: 1080, d: 9.0 }, { src: '../../../public/templates/text-edges-in.mp4', w: 1200, h: 630, d: 3.6 }, { src: '../../../public/templates/shoppable-video-ad.mp4', w: 720, h: 1280, d: 7.8 }, { src: '../../../public/templates/size-guide.mp4', w: 1080, h: 1350, d: 8.4 }, { src: '../../../public/templates/travel-app-route-map.mp4', w: 1920, h: 886, d: 10.0 }],
  [{ src: '../../../public/templates/personal-recommendation.mp4', w: 1080, h: 1350, d: 7.2 }, { src: '../../../public/templates/chat-notification-stack.mp4', w: 1080, h: 1920, d: 9.0 }, { src: '../../../public/templates/cover-linkedin-contours.mp4', w: 1584, h: 396, d: 8.0 }, { src: '../../../public/templates/title-card.mp4', w: 1200, h: 630, d: 6.0 }, { src: '../../../public/templates/notes-ipad-split-view.mp4', w: 1920, h: 1080, d: 10.0 }, { src: '../../../public/templates/style-it-3-ways.mp4', w: 1080, h: 1920, d: 11.0 }, { src: '../../../public/templates/new-arrival-split.mp4', w: 1080, h: 1080, d: 7.2 }, { src: '../../../public/templates/og-newsletter-issue.mp4', w: 1200, h: 630, d: 8.0 }, { src: '../../../public/templates/changelog-hotfix-notice.mp4', w: 1200, h: 630, d: 8.0 }],
  [{ src: '../../../public/templates/showcase-video.mp4', w: 1200, h: 630, d: 16.5 }, { src: '../../../public/templates/og-docs-page.mp4', w: 1200, h: 630, d: 9.0 }, { src: '../../../public/templates/calendar-cross-device-sync.mp4', w: 1920, h: 1080, d: 10.0 }, { src: '../../../public/templates/tiktok-rating-meter.mp4', w: 1080, h: 1920, d: 6.5 }, { src: '../../../public/templates/feed-poll-results.mp4', w: 1080, h: 1080, d: 9.0 }, { src: '../../../public/templates/changelog-bug-squash.mp4', w: 1080, h: 1080, d: 9.0 }, { src: '../../../public/templates/we-miss-you.mp4', w: 1200, h: 628, d: 6.0 }, { src: '../../../public/templates/short-tts-caption-cards.mp4', w: 1080, h: 1920, d: 10.0 }, { src: '../../../public/templates/stat-counter.mp4', w: 1200, h: 630, d: 4.0 }],
  [{ src: '../../../public/templates/product-float-loop.mp4', w: 1080, h: 1350, d: 4.0 }, { src: '../../../public/templates/gradient-blobs.mp4', w: 1200, h: 630, d: 3.0 }, { src: '../../../public/templates/music-app-phone-spin.mp4', w: 1920, h: 1080, d: 9.9 }, { src: '../../../public/templates/launch-template-marketplace.mp4', w: 1080, h: 1350, d: 10.0 }, { src: '../../../public/templates/changelog-dark-mode-flip.mp4', w: 1080, h: 1080, d: 8.0 }, { src: '../../../public/templates/product-showcase.mp4', w: 1200, h: 630, d: 7.4 }, { src: '../../../public/templates/launch-spotlight-dashboard.mp4', w: 1920, h: 1080, d: 9.0 }, { src: '../../../public/templates/shorts-newsletter-three-links.mp4', w: 1080, h: 1920, d: 10.0 }, { src: '../../../public/templates/blog-post-video.mp4', w: 1200, h: 630, d: 10.9 }],
  [{ src: '../../../public/templates/new-arrival-collection.mp4', w: 1080, h: 1350, d: 8.0 }, { src: '../../../public/templates/feature-highlight.mp4', w: 1200, h: 630, d: 6.0 }, { src: '../../../public/templates/og-blog-title-typed.mp4', w: 1200, h: 630, d: 8.0 }, { src: '../../../public/templates/launch-countdown-live.mp4', w: 1920, h: 1080, d: 9.0 }, { src: '../../../public/templates/countdown.mp4', w: 1200, h: 630, d: 3.0 }, { src: '../../../public/templates/instagram-story.mp4', w: 720, h: 1280, d: 8.5 }, { src: '../../../public/templates/reading-app-dark-mode.mp4', w: 1080, h: 1080, d: 8.0 }, { src: '../../../public/templates/changelog-card-deal.mp4', w: 1080, h: 1350, d: 9.0 }, { src: '../../../public/templates/launch-waitlist-open.mp4', w: 1200, h: 630, d: 9.0 }],
  [{ src: '../../../public/templates/customer-story-video.mp4', w: 1200, h: 630, d: 13.0 }, { src: '../../../public/templates/changelog-release-columns.mp4', w: 1920, h: 1080, d: 9.0 }, { src: '../../../public/templates/kinetic-type.mp4', w: 1200, h: 630, d: 4.0 }, { src: '../../../public/templates/feed-hiring-roles.mp4', w: 1080, h: 1350, d: 9.0 }, { src: '../../../public/templates/changelog-deprecation-timeline.mp4', w: 1200, h: 630, d: 10.0 }, { src: '../../../public/templates/back-again-loop.mp4', w: 1080, h: 1350, d: 5.0 }, { src: '../../../public/templates/feed-stat-carousel.mp4', w: 1080, h: 1080, d: 10.0 }, { src: '../../../public/templates/testimonial-video.mp4', w: 1200, h: 630, d: 5.0 }, { src: '../../../public/templates/tiktok-this-or-that.mp4', w: 1080, h: 1920, d: 8.0 }],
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
