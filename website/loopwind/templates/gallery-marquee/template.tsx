export const meta = {
  name: 'gallery-marquee',
  description: 'A homepage card for one gallery category: its templates playing at once in rows that scroll in alternating directions, in a seamless loop. Clips come from props (rendered previews, paths relative to this template). Colours come from loopwind.json: the darker of background/foreground fills the gaps.',
  type: 'video',
  size: { width: 1200, height: 750 },
  video: { fps: 24, duration: 30 },
  props: {
    // Colour between the tiles, e.g. the page background the video sits on (default: the darker of background/foreground)
    gap: { type: 'color', optional: true },
    rows: {
      type: 'list',
      label: 'Rows of clips',
      optional: true,
      item: 'any',
    },
  },
};

const LOOP = 30; // seconds, the same as meta.video.duration
const ROWS = 3;
const GAP = 14;
const PAD = 14;
const RADIUS = 10;

// Perceived brightness 0-1 of a hex colour (non-hex colours count as light)
function brightness(color) {
  const h = String(color || '').replace('#', '');
  if (!/^[0-9a-f]{3}([0-9a-f]{3})?$/i.test(h)) return 1;
  const f = h.length === 3 ? h.split('').map((x) => x + x).join('') : h;
  const [r, g, b] = [0, 2, 4].map((i) => parseInt(f.slice(i, i + 2), 16) / 255);
  return 0.299 * r + 0.587 * g + 0.114 * b;
}

export default function GalleryMarquee({ tw, video, progress, config, gap, rows = [] }) {
  const c = config.colors;
  // Dark gaps between the tiles in any brand: the darker of background/foreground
  const canvas = brightness(c.background) < brightness(c.foreground) ? 'background' : 'foreground';
  // Three rows filling the height
  const rowH = Math.floor((750 - PAD * 2 - GAP * (ROWS - 1)) / ROWS);
  const tileW = (clip) => Math.round((rowH * clip.w) / clip.h);
  let n = 0;

  return (
    <div style={{ ...tw(`flex flex-col w-full h-full overflow-hidden bg-${canvas}`), ...(gap ? { backgroundColor: gap } : {}), padding: `${PAD}px 0`, gap: GAP }}>
      {rows.slice(0, ROWS).map((list, ri) => {
        // One copy's width; the row moves exactly that far per loop, so the last frame meets the first
        const rowW = list.reduce((sum, clip) => sum + tileW(clip) + GAP, 0);
        const x = ri % 2 === 0 ? -progress * rowW : -rowW + progress * rowW;
        return (
          <div key={ri} style={{ display: 'flex', gap: GAP, height: rowH, flexShrink: 0, transform: `translateX(${x}px)` }}>
            {[0, 1, 2].flatMap((k) =>
              list.map((clip, i) => {
                // Clips start at different points; each plays a whole number of times per loop
                const start = (n++ * 2333) % 7000;
                const plays = Math.max(1, Math.round(LOOP / clip.d));
                const speed = (plays * clip.d) / LOOP;
                const w = tileW(clip);
                return (
                  <div key={`${k}-${i}`} style={{ ...tw('flex overflow-hidden'), width: w, height: rowH, borderRadius: RADIUS, flexShrink: 0 }}>
                    <img src={video(clip.src, { width: Math.min(w * 2, 720), start, speed })} style={{ width: w, height: rowH, objectFit: 'cover' }} />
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
