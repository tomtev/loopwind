export const meta = {
  name: 'pre-order-launch',
  description: "A 4:5 pre-order ad: the product starts as a blurred, grey ghost under a teaser line, then a scan line sweeps up and develops it sharp and in full colour, the headline changes, the ship date and price slide in, the reserved count climbs and the CTA gets pressed.",
  type: 'video',
  size: { width: 1080, height: 1350 },
  video: { fps: 30, duration: 7.5 },
  props: {
    brand: 'string?',
    teaser: 'string?',
    headline: 'string?',
    name: 'string?',
    price: 'string?',
    ships: 'string?',
    reserved: 'number?',
    reservedLabel: 'string?',
    cta: 'string?',
    photo: 'string?',
  },
};

const W = 1080;
const PAD = 72;
const DUR = 7500;
const PHOTO = { x: 72, y: 330, w: 936, h: 640 };
const SCAN = { start: 1200, dur: 2000 };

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
const easeInOut = (t) => (t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2);
const backOut = (t) => 1 + 2.4 * Math.pow(t - 1, 3) + 1.4 * Math.pow(t - 1, 2);

export default function PreOrderLaunch({
  tw,
  fit,
  image,
  config,
  frame,
  brand = 'Dewly Beauty',
  teaser = 'Almost here.',
  headline = 'Reserve today.',
  name = 'Shine Lip Oil',
  price = '$22',
  ships = 'Shipping March 14',
  reserved = 1284,
  reservedLabel = 'pre-ordered so far',
  cta = 'Pre-order yours',
  photo = 'lip-oil.jpg',
}) {
  const c = config.colors;
  const src = image(photo);
  const ms = (frame / 30) * 1000;
  const hl = Math.abs(brightness(c.primary) - brightness(c.background)) > 0.25 ? 'primary' : 'foreground';
  const hlFg = hl === 'primary' ? 'primary-foreground' : 'background';

  const enter = easeOut(seg(ms, 0, 800));
  const out = 1 - easeInOut(seg(ms, DUR - 650, 550));
  const scan = easeInOut(seg(ms, SCAN.start, SCAN.dur));
  const done = seg(ms, SCAN.start + SCAN.dur, 500); // the flash when it's fully developed
  const swap = easeInOut(seg(ms, SCAN.start + SCAN.dur - 100, 500));
  const info = easeOut(seg(ms, 3500, 700));
  const countT = easeOut(seg(ms, 3700, 1500));
  const ctaIn = backOut(seg(ms, 4300, 600));
  const press = ms > 5700 && ms < 5880 ? 0.95 : 1;
  const zoom = 1.02 + ms / 120000;

  // How much of the photo (from the bottom) is developed
  const devH = PHOTO.h * scan;
  const lineY = PHOTO.h - devH;
  const headSize = Math.min(
    fit(teaser, { width: W - PAD * 2, lines: 1, max: 132, min: 56, className: 'font-bold tracking-tighter' }).fontSize,
    fit(headline, { width: W - PAD * 2, lines: 1, max: 132, min: 56, className: 'font-bold tracking-tighter' }).fontSize
  );

  return (
    <div style={tw('flex w-full h-full relative bg-background overflow-hidden')}>
      <div style={{ ...tw('flex w-full h-full relative'), opacity: out }}>
        <span style={{ ...fit(brand, { width: 600, lines: 1, max: 32, min: 20, className: 'absolute font-bold tracking-tight text-foreground' }), left: PAD, top: 60, opacity: enter }}>{brand}</span>

        {/* Coming soon. → Pre-order now. */}
        <div style={{ ...tw('flex absolute overflow-hidden'), left: PAD, top: 120, width: W - PAD * 2, height: headSize * 1.15 }}>
          <span style={{ ...tw('absolute font-bold tracking-tighter text-muted-foreground'), fontSize: headSize, lineHeight: 1.1, whiteSpace: 'nowrap', opacity: enter * (1 - swap), transform: `translateY(${-swap * headSize}px)` }}>{teaser}</span>
          <span style={{ ...tw(`absolute font-bold tracking-tighter text-${hl}`), fontSize: headSize, lineHeight: 1.1, whiteSpace: 'nowrap', opacity: swap, transform: `translateY(${(1 - swap) * headSize}px)` }}>{headline}</span>
        </div>

        {/* The photo: a ghost on top, developed from the bottom up behind the scan line */}
        <div style={{ ...tw('flex absolute rounded-[44px] overflow-hidden bg-muted'), left: PHOTO.x, top: PHOTO.y, width: PHOTO.w, height: PHOTO.h, opacity: enter, transform: `scale(${0.96 + 0.04 * enter + 0.02 * Math.sin(done * Math.PI)})`, boxShadow: `0 30px 70px rgba(0,0,0,${0.08 + 0.1 * scan})` }}>
          <img src={src} style={{ position: 'absolute', left: 0, top: 0, width: PHOTO.w, height: PHOTO.h, objectFit: 'cover', objectPosition: '50% 72%', transform: `scale(${zoom})`, filter: 'grayscale(1) blur(26px)', opacity: 0.55 }} />
          <div style={{ display: 'flex', position: 'absolute', left: 0, top: lineY, width: PHOTO.w, height: devH, overflow: 'hidden' }}>
            <img src={src} style={{ position: 'absolute', left: 0, top: -lineY, width: PHOTO.w, height: PHOTO.h, objectFit: 'cover', objectPosition: '50% 72%', transform: `scale(${zoom})` }} />
          </div>
          {/* Scan line with a soft glow */}
          {scan > 0 && scan < 1 && (
            <div style={{ display: 'flex', position: 'absolute', left: 0, top: lineY - 60, width: PHOTO.w, height: 66, backgroundImage: `linear-gradient(180deg, ${c[hl]}00, ${c[hl]}55)` }}>
              <div style={{ ...tw(`flex absolute bg-${hl}`), left: 0, bottom: 0, width: PHOTO.w, height: 6 }} />
            </div>
          )}
          {/* Flash once it's developed */}
          <div style={{ display: 'flex', position: 'absolute', left: 0, top: 0, width: PHOTO.w, height: PHOTO.h, backgroundColor: c.background, opacity: done > 0 && done < 1 ? 0.5 * (1 - done) : 0 }} />
        </div>

        {/* Name, price, ship date */}
        <div style={{ ...tw('flex absolute items-end justify-between'), left: PAD, top: 1000, width: W - PAD * 2, opacity: info, transform: `translateY(${(1 - info) * 26}px)` }}>
          <div style={tw('flex flex-col')}>
            <span style={fit(name, { width: 560, lines: 1, max: 52, min: 28, className: 'font-bold tracking-tight text-foreground' })}>{name}</span>
            <div style={tw('flex items-center gap-3 mt-2')}>
              <svg width="30" height="30" viewBox="0 0 24 24">
                <rect x="3.5" y="5" width="17" height="15" rx="3" fill="none" stroke={c[hl]} strokeWidth="2" />
                <path d="M3.5 10 H20.5 M8 3 V7 M16 3 V7" stroke={c[hl]} strokeWidth="2" strokeLinecap="round" />
              </svg>
              <span style={fit(ships, { width: 500, lines: 1, max: 32, min: 18, className: 'font-bold text-muted-foreground' })}>{ships}</span>
            </div>
          </div>
          <span style={fit(price, { width: 300, lines: 1, max: 88, min: 44, className: 'font-bold tracking-tighter text-foreground' })}>{price}</span>
        </div>

        {/* Reserved count + CTA */}
        <div style={{ ...tw('flex absolute items-center justify-between'), left: PAD, top: 1170, width: W - PAD * 2, height: 112 }}>
          <div style={{ ...tw('flex flex-col'), opacity: seg(ms, 3700, 300) }}>
            <span style={{ ...tw('font-bold tracking-tighter text-foreground'), fontSize: 56, lineHeight: 1 }}>{Math.round(reserved * countT).toLocaleString('en-US')}</span>
            <span style={fit(reservedLabel, { width: 380, lines: 1, max: 26, min: 16, className: 'text-muted-foreground mt-1' })}>{reservedLabel}</span>
          </div>
          <div style={{ ...tw(`flex items-center justify-center gap-3 rounded-full bg-${hl}`), width: 470, height: 112, opacity: clamp(ctaIn * 2), transform: `scale(${(0.7 + 0.3 * ctaIn) * press})` }}>
            <span style={fit(cta, { width: 360, lines: 1, max: 38, min: 20, className: `font-bold text-${hlFg}` })}>{cta}</span>
            <svg width="30" height="30" viewBox="0 0 24 24">
              <path d="M5 12 H18 M13 6 L19 12 L13 18" stroke={c[hlFg]} strokeWidth="2.6" fill="none" strokeLinecap="round" strokeLinejoin="round" />
            </svg>
          </div>
        </div>
      </div>
    </div>
  );
}
