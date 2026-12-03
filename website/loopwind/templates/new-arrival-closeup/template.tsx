export const meta = {
  name: 'new-arrival-closeup',
  description: 'A 4:5 new-arrival teaser in your brand colours: it opens full-frame on a tight close-up of one detail of the product, slowly pulls back to reveal the whole thing as the frame settles into a rounded card, then the name, details, price and Shop now rise in underneath. Set the close-up point with focusX and focusY (0–1 across the photo). Colours come from loopwind.json: background, foreground, card, primary, primary-foreground and muted-foreground',
  type: 'video',
  size: { width: 1080, height: 1350 },
  video: { fps: 30, duration: 7 },
  props: {
    brand: 'string?',
    tag: 'string?',
    name: 'string?',
    detail: 'string?',
    price: 'number?',
    photo: 'string?',
    focusX: 'number?',
    focusY: 'number?',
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

const money = (n) => '$' + (Number.isInteger(n) ? n : n.toFixed(2));
const clamp = (x) => Math.max(0, Math.min(1, x));
const easeOut = (t) => 1 - Math.pow(1 - t, 3);
const easeInOut = (t) => (t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2);
const lerp = (a, b, t) => a + (b - a) * t;

const FPS = 30;
const TOTAL = 7000;
const ZOOM = 3.2; // how tight the opening close-up is
const PULL = { from: 300, to: 3400 }; // the pull-back
const CARD = { x: 64, y: 150, w: 952, h: 880 }; // where the photo settles

export default function NewArrivalCloseup({
  tw,
  fit,
  image,
  config,
  frame,
  brand = 'Pastel Desk Co.',
  tag = 'New',
  name = 'Pastel Curve Display',
  detail = '27-inch curved panel with a soft-touch frame',
  price = 349,
  photo = 'display.jpg',
  focusX = 0.66,
  focusY = 0.3,
  cta = 'Shop now',
}) {
  const c = config.colors;
  const src = image(photo);
  const ms = ((frame / FPS) * 1000) % TOTAL;
  const fs = (text, width, max, min, className, lines = 1) => fit(text, { width, lines, max, min, className }).fontSize;
  const hl = Math.abs(brightness(c.primary) - brightness(c.background)) > 0.25 ? 'primary' : 'foreground';

  // The close-up fades in from the background, and everything fades back to it at the end: a seamless loop
  const fadeIn = easeOut(clamp(ms / 300));
  const fadeOut = 1 - clamp((ms - (TOTAL - 450)) / 400);
  // Pull back from the close-up; the frame settles into the card over the last part of it
  const z = easeInOut(clamp((ms - PULL.from) / (PULL.to - PULL.from)));
  const settle = easeInOut(clamp((ms - 2300) / 1100));
  const box = {
    x: lerp(0, CARD.x, settle),
    y: lerp(0, CARD.y, settle),
    w: lerp(1080, CARD.w, settle),
    h: lerp(1350, CARD.h, settle),
    r: lerp(0, 40, settle),
  };
  // The photo covers the frame; zoomed in, the focus point sits in the middle of it
  // ...and keeps drifting in a little while the text holds
  const scale = lerp(ZOOM, 1, z) * (1 + 0.04 * clamp((ms - PULL.to) / (TOTAL - PULL.to)));
  const imgW = Math.max(box.w, box.h * 0.8) * scale;
  const imgH = imgW * 1.25;
  const fx = lerp(focusX, 0.5, z);
  const fy = lerp(focusY, 0.5, z);
  const left = Math.min(0, Math.max(box.w - imgW, box.w / 2 - fx * imgW));
  const top = Math.min(0, Math.max(box.h - imgH, box.h / 2 - fy * imgH));

  const rise = (delay) => {
    const t = easeOut(clamp((ms - 3200 - delay) / 650));
    return { opacity: t, transform: `translateY(${(1 - t) * 30}px)` };
  };

  return (
    <div style={tw('flex w-full h-full bg-background')}>
      <div style={{ ...tw('flex w-full h-full relative'), opacity: fadeIn * fadeOut }}>
        <div style={{ ...tw('flex items-center gap-3 absolute'), left: 64, top: 60, ...rise(-400) }}>
          <div style={tw('flex w-9 h-9 rounded-full items-center justify-center bg-primary')}>
            <div style={tw('flex w-3 h-3 rounded-full bg-primary-foreground')} />
          </div>
          <span style={fit(brand, { width: 700, lines: 1, max: 30, min: 18, className: 'font-bold tracking-tight text-foreground' })}>{brand}</span>
        </div>

        <div style={{ ...tw('flex absolute overflow-hidden bg-card'), left: box.x, top: box.y, width: box.w, height: box.h, borderRadius: box.r }}>
          <img src={src} style={{ position: 'absolute', left, top, width: imgW, height: imgH, objectFit: 'cover' }} />
        </div>

        <div style={{ ...tw('flex flex-col absolute'), left: 64, top: CARD.y + CARD.h + 36, width: 952 }}>
          <div style={{ ...tw('flex items-end justify-between'), width: 952 }}>
            <div style={{ ...tw('flex flex-col'), width: 640 }}>
              <span style={{ ...tw(`font-bold text-${hl}`), fontSize: fs(tag, 600, 30, 18, 'font-bold'), ...rise(0) }}>{tag}</span>
              <div style={{ ...tw('flex mt-1'), ...rise(80) }}>
                <span style={fit(name, { width: 640, lines: 1, max: 64, min: 32, className: 'font-bold tracking-tight text-foreground' })}>{name}</span>
              </div>
            </div>
            <span style={{ ...tw('text-6xl font-bold text-foreground'), ...rise(120) }}>{money(price)}</span>
          </div>
          <div style={{ ...tw('flex items-center justify-between mt-6'), width: 952 }}>
            <div style={{ ...tw('flex'), width: 600, ...rise(180) }}>
              <span style={fit(detail, { width: 600, lines: 2, max: 30, min: 18, className: 'text-muted-foreground leading-snug' })}>{detail}</span>
            </div>
            <div style={{ ...tw('flex items-center gap-3 px-9 py-5 rounded-full bg-primary'), ...rise(260) }}>
              <span style={{ ...tw('font-bold text-primary-foreground'), fontSize: fs(cta, 260, 30, 18, 'font-bold') }}>{cta}</span>
              <svg width="28" height="28" viewBox="0 0 24 24">
                <path d="M5 12 H18 M13 6 L19 12 L13 18" stroke={c['primary-foreground']} strokeWidth="2.6" fill="none" strokeLinecap="round" strokeLinejoin="round" />
              </svg>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
