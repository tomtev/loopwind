export const meta = {
  name: 'look-of-the-week',
  description: 'A seamless 4:5 lookbook loop: each look slowly zooms in and crossfades into the next (and the last back into the first), while the panel below rolls to that look\'s number, caption, piece count and price beside a Shop the look button. Colours come from loopwind.json: background, foreground, muted-foreground, primary and primary-foreground',
  type: 'video',
  size: { width: 1080, height: 1350 },
  video: { fps: 30, duration: 8 },
  props: {
    brand: 'string?',
    headline: 'string?',
    looks: { type: 'list', label: 'Looks', optional: true, min: 2, max: 4, item: { title: 'string', pieces: { type: 'number' }, price: { type: 'number' }, image: 'string' } },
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

const W = 1080;
const H = 1350;
const FPS = 30;
const FADE = 500;
const PHOTO_H = 1030;
const clamp = (x) => Math.max(0, Math.min(1, x));
const easeOut = (t) => 1 - Math.pow(1 - clamp(t), 3);
const easeInOut = (t) => {
  const x = clamp(t);
  return x < 0.5 ? 4 * x * x * x : 1 - Math.pow(-2 * x + 2, 3) / 2;
};
const money = (n) => '$' + (Number.isInteger(n) ? n : n.toFixed(2));
const pad = (n) => String(n).padStart(2, '0');

export default function LookOfTheWeek({
  tw,
  fit,
  image,
  config,
  frame,
  brand = 'Maison Avery',
  headline = 'Looks of the week',
  looks = [
    { title: 'The city trench', pieces: 3, price: 297, image: 'look-trench.jpg' },
    { title: 'Camel and cream', pieces: 4, price: 432, image: 'look-camel.jpg' },
    { title: 'Soft knit, easy denim', pieces: 2, price: 118, image: 'look-boatneck.jpg' },
    { title: 'Black, lace and cognac', pieces: 3, price: 257, image: 'look-tote.jpg' },
  ],
  cta = 'Shop the look',
}) {
  const c = config.colors;
  const fs = (text, width, max, min, className, lines = 1) => fit(text, { width, lines, max, min, className }).fontSize;
  const list = looks.slice(0, 4);
  const n = list.length;
  // Each look is on screen for 2s; the video is exactly n looks long, so frame n·2s is frame 0 again
  const SEG = (meta.video.duration * 1000) / n;
  const TOTAL_FRAMES = Math.round(meta.video.duration * FPS);
  const ms = ((frame % TOTAL_FRAMES) / FPS) * 1000;
  const hl = Math.abs(brightness(c.primary) - brightness(c.background)) > 0.25 ? 'primary' : 'foreground';
  const hlFg = hl === 'primary' ? 'primary-foreground' : 'background';

  // The current look sits underneath; in the last FADE ms of its segment the next look fades in on top.
  const k = Math.floor(ms / SEG) % n;
  const next = (k + 1) % n;
  const intoSeg = ms - k * SEG;
  const fadeT = easeInOut((intoSeg - (SEG - FADE)) / FADE);
  // A look's zoom runs from the moment it starts fading in, for SEG + FADE ms
  const zoom = (since) => 1 + 0.09 * clamp(since / (SEG + FADE));
  const sinceCurrent = intoSeg + FADE;
  const sinceNext = intoSeg - (SEG - FADE);

  // The panel switches to the incoming look halfway through its crossfade
  const shown = intoSeg >= SEG - FADE / 2 ? next : k;
  const switchAt = intoSeg >= SEG - FADE / 2 ? SEG - FADE / 2 : -FADE / 2;
  const capT = easeOut((intoSeg - switchAt) / 450);
  const look = list[shown];
  const titleSize = Math.min(...list.map((l) => fs(l.title, 600, 56, 30, 'font-bold tracking-tight')));

  const Photo = ({ l, z, opacity }) => (
    <div style={{ ...tw('flex absolute overflow-hidden'), left: 0, top: 0, width: W, height: PHOTO_H, opacity }}>
      <img src={image(l.image)} style={{ width: W, height: PHOTO_H, objectFit: 'cover', objectPosition: '50% 30%', transform: `scale(${z})`, transformOrigin: '50% 40%' }} />
    </div>
  );

  return (
    <div style={tw('flex w-full h-full relative overflow-hidden bg-background')}>
      <Photo l={list[k]} z={zoom(sinceCurrent)} opacity={1} />
      {fadeT > 0 && <Photo l={list[next]} z={zoom(sinceNext)} opacity={fadeT} />}

      {/* Panel */}
      <div style={{ ...tw('flex items-center justify-between absolute bg-background px-16'), left: 0, top: PHOTO_H, width: W, height: H - PHOTO_H }}>
        <div style={tw('flex flex-col')}>
          <div style={tw('flex items-baseline gap-4')}>
            <span style={{ ...tw('font-bold tracking-tight text-muted-foreground'), fontSize: fs(headline, 420, 28, 18, 'font-bold tracking-tight') }}>{headline}</span>
            <span style={tw(`text-2xl font-bold text-${hl}`)}>
              {pad(shown + 1)} / {pad(n)}
            </span>
          </div>
          <div style={{ ...tw('flex flex-col overflow-hidden mt-2'), height: titleSize * 1.15 + 50 }}>
            <div style={{ display: 'flex', flexDirection: 'column', opacity: capT, transform: `translateY(${(1 - capT) * 34}px)` }}>
              <span style={{ ...tw('font-bold tracking-tight text-foreground leading-tight'), fontSize: titleSize }}>{look.title}</span>
              <span style={tw('text-2xl text-muted-foreground mt-1')}>
                {look.pieces} pieces · {money(look.price)}
              </span>
            </div>
          </div>
        </div>
        <div style={{ ...tw(`flex items-center gap-3 px-9 py-5 rounded-full bg-${hl}`), flexShrink: 0 }}>
          <span style={{ ...tw(`font-bold text-${hlFg}`), fontSize: fs(cta, 260, 30, 18, 'font-bold') }}>{cta}</span>
          <svg width="26" height="26" viewBox="0 0 24 24">
            <path d="M5 12 H18 M13 6 L19 12 L13 18" stroke={c[hlFg]} strokeWidth="2.6" fill="none" strokeLinecap="round" strokeLinejoin="round" />
          </svg>
        </div>
      </div>

      {/* Brand on the photo, on a solid label so it reads on any look */}
      <div style={{ ...tw('flex absolute rounded-2xl bg-background px-6 py-3'), left: 48, top: 48 }}>
        <span style={{ ...tw('font-bold tracking-tight text-foreground'), fontSize: fs(brand, 500, 30, 18, 'font-bold tracking-tight') }}>{brand}</span>
      </div>
    </div>
  );
}
