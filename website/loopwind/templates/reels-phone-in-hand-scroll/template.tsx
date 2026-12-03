export const meta = {
  name: 'reels-phone-in-hand-scroll',
  description: "A 9:16 scroll-stopper for Reels and TikTok: a phone tilts into frame and a thumb flicks through a feed of products, each flick overshooting a little, until it stops on the hero product, taps it, and the photo zooms to fill the screen as the name, price and CTA rise in.",
  type: 'video',
  size: { width: 1080, height: 1920 },
  video: { fps: 30, duration: 6 },
  props: {
    brand: 'string?',
    headline: 'string?',
    items: { type: 'list', label: 'Feed', optional: true, min: 2, max: 6, item: { name: 'string', price: 'string', image: 'string' } },
    cta: 'string?',
  },
};

const FRAMES = 180;
const X = 72;
const SAFE_W = 848;
const CX = X + SAFE_W / 2;
const PHONE = { w: 500, h: 980, top: 360, bezel: 16 };
const SW = PHONE.w - PHONE.bezel * 2;
const SH = PHONE.h - PHONE.bezel * 2;
const TILE = { w: SW - 40, h: 500, gap: 22 };
const FLICK = 24; // frames between flicks
const FLICK0 = 18;

function brightness(color) {
  const h = String(color || '').replace('#', '');
  if (!/^[0-9a-f]{6}/i.test(h)) return 1;
  const [r, g, b] = [0, 2, 4].map((i) => parseInt(h.slice(i, i + 2), 16) / 255);
  return 0.299 * r + 0.587 * g + 0.114 * b;
}
const clamp = (x) => Math.max(0, Math.min(1, x));
const easeOut = (t) => 1 - Math.pow(1 - clamp(t), 3);
const easeIn = (t) => Math.pow(clamp(t), 2.4);
const easeBack = (t) => {
  t = clamp(t);
  return 1 + 2.2 * Math.pow(t - 1, 3) + 1.2 * Math.pow(t - 1, 2);
};
const lerp = (a, b, t) => a + (b - a) * t;

export default function ReelsPhoneInHandScroll({
  tw,
  fit,
  image,
  config,
  frame,
  brand = 'Setup Lab',
  headline = 'Wait, this one.',
  items = [
    { name: 'Soft wireless mouse', price: '$39', image: 'cloud-mouse.jpg' },
    { name: 'Clear touch pad', price: '$89', image: 'trackpad.jpg' },
    { name: 'Oak screen riser', price: '$129', image: 'monitor-stand.jpg' },
    { name: 'Thumb roller ball', price: '$69', image: 'trackball.jpg' },
  ],
  cta = 'Get it now',
}) {
  const c = config.colors;
  const f = frame % FRAMES;
  const list = items.slice(0, 6);
  const n = list.length;
  const pick = n - 1; // the hero is the last item in the feed
  const shots = list.map((it) => image(it.image));
  const hl = Math.abs(brightness(c.primary) - brightness(c.background)) > 0.25 ? 'primary' : 'foreground';
  const hlFg = hl === 'primary' ? 'primary-foreground' : 'background';
  const darkBg = brightness(c.background) < brightness(c.foreground);
  const ink = darkBg ? 'muted-foreground' : 'foreground'; // phone body

  const enter = easeOut(f / 16);
  const out = easeIn((f - (FRAMES - 14)) / 14);
  // Scroll position in tiles: one flick per tile, each with a little overshoot
  const scroll = Array.from({ length: pick }, (_, k) => easeBack((f - FLICK0 - k * FLICK) / 16)).reduce((a, b) => a + b, 0);
  const TAP = FLICK0 + pick * FLICK + 6;
  const tap = clamp((f - TAP) / 12);
  const zoom = easeOut((f - TAP - 6) / 14);
  const rise = (d) => easeOut((f - TAP - 12 - d) / 12);
  const head = easeOut((f - 4) / 14) * (1 - easeIn((f - TAP - 6) / 8));

  // Thumb: drags up during each flick, then taps the hero
  const fk = Math.floor((f - FLICK0) / FLICK);
  const ft = (f - FLICK0 - fk * FLICK) / 14;
  const dragging = fk >= 0 && fk < pick && ft >= 0 && ft <= 1;
  const thumbY = dragging ? lerp(SH * 0.78, SH * 0.3, easeOut(ft)) : SH * 0.5;
  const thumbOp = dragging ? Math.sin(ft * Math.PI) * 0.9 : f >= TAP - 4 && f < TAP + 10 ? 0.9 * (1 - tap) : 0;
  const tileTop0 = (SH - TILE.h) / 2;

  return (
    <div style={tw('flex w-full h-full bg-background relative overflow-hidden')}>
      <div style={{ ...tw('flex absolute w-full h-full'), opacity: 1 - out }}>
        <span style={{ ...tw('absolute font-bold tracking-tight text-foreground'), left: X, top: 230, ...fit(brand, { width: 500, lines: 1, max: 36, min: 22, className: 'font-bold tracking-tight' }) }}>{brand}</span>
        <div style={{ ...tw('flex absolute'), left: X, top: 268, width: SAFE_W, opacity: head }}>
          <span style={fit(headline, { width: SAFE_W, lines: 1, max: 56, min: 32, className: 'font-bold tracking-tight text-muted-foreground' })}>{headline}</span>
        </div>

        {/* The phone */}
        <div
          style={{
            ...tw(`flex absolute bg-${ink}`),
            left: CX - PHONE.w / 2,
            top: PHONE.top,
            width: PHONE.w,
            height: PHONE.h,
            borderRadius: 76,
            padding: PHONE.bezel,
            transform: `translateY(${(1 - enter) * 1700}px) rotate(${(1 - enter) * 12 - 3 + zoom * 3}deg)`,
            boxShadow: '0 50px 100px rgba(0,0,0,0.25)',
          }}
        >
          <div style={{ ...tw('flex relative overflow-hidden bg-background'), width: SW, height: SH, borderRadius: 60 }}>
            {/* Feed */}
            {list.map((it, k) => {
              const top = tileTop0 + (k - scroll) * (TILE.h + TILE.gap);
              const hero = k === pick;
              const z = hero ? zoom : 0;
              const L = lerp(20, 0, z);
              const T = lerp(top, 0, z);
              const W = lerp(TILE.w, SW, z);
              const H = lerp(TILE.h, SH, z);
              const imgH = lerp(TILE.h - 110, SH, z);
              if (!hero && (top > SH || top + TILE.h < 0)) return null;
              return (
                <div key={k} style={{ ...tw('flex flex-col absolute overflow-hidden bg-card'), left: L, top: T, width: W, height: H, borderRadius: lerp(36, 0, z), opacity: hero ? 1 : 1 - zoom, boxShadow: '0 10px 30px rgba(0,0,0,0.08)' }}>
                  <img src={shots[k]} style={{ width: W, height: imgH, objectFit: 'cover' }} />
                  <div style={{ ...tw('flex items-center justify-between px-6 overflow-hidden'), height: 110 * (1 - z), opacity: 1 - z }}>
                    <span style={fit(it.name, { width: TILE.w - 160, lines: 1, max: 30, min: 18, className: 'font-bold text-card-foreground' })}>{it.name}</span>
                    <span style={fit(it.price, { width: 100, lines: 1, max: 30, min: 18, className: `font-bold text-${hl}` })}>{it.price}</span>
                  </div>
                </div>
              );
            })}
            {/* Tap ripple */}
            {tap > 0 && tap < 1 && (
              <div style={{ ...tw(`flex absolute rounded-full bg-${hl}`), left: SW / 2 - 40 - tap * 80, top: SH / 2 - 40 - tap * 80, width: 80 + tap * 160, height: 80 + tap * 160, opacity: 0.45 * (1 - tap) }} />
            )}
            {/* Thumb touch */}
            <div style={{ ...tw('flex absolute rounded-full bg-foreground'), left: SW / 2 + 40, top: thumbY - 45, width: 90, height: 90, opacity: thumbOp * 0.35 }} />
          </div>
        </div>

        {/* Hero details */}
        <div style={{ ...tw('flex flex-col absolute'), left: X, top: 1375, width: SAFE_W, opacity: rise(0), transform: `translateY(${(1 - rise(0)) * 40}px)` }}>
          <span style={fit(list[pick].name, { width: SAFE_W, lines: 1, max: 56, min: 30, className: 'font-bold tracking-tight text-foreground' })}>{list[pick].name}</span>
        </div>
        <div style={{ ...tw('flex items-center justify-between absolute'), left: X, top: 1460, width: SAFE_W, opacity: rise(5), transform: `translateY(${(1 - rise(5)) * 40}px)` }}>
          <span style={fit(list[pick].price, { width: 300, lines: 1, max: 72, min: 40, className: `font-bold tracking-tighter text-${hl}` })}>{list[pick].price}</span>
          <div style={tw(`flex items-center gap-3 px-10 py-5 rounded-full bg-${hl}`)}>
            <span style={fit(cta, { width: 340, lines: 1, max: 34, min: 22, className: `font-bold text-${hlFg}` })}>{cta}</span>
            <svg width="28" height="28" viewBox="0 0 24 24">
              <path d="M5 12 H18 M13 6 L19 12 L13 18" stroke={c[hlFg]} strokeWidth="2.6" fill="none" strokeLinecap="round" strokeLinejoin="round" />
            </svg>
          </div>
        </div>
      </div>
    </div>
  );
}
