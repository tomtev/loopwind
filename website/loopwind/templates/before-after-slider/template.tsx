export const meta = {
  name: 'before-after-slider',
  description: "A seamless square before/after loop: a finger slides a divider left and right over the old and the new product, and the same divider cuts the headline, so \"Old setup.\" flips to \"New setup.\" as it passes. Product name, price and button sit underneath.",
  type: 'video',
  size: { width: 1080, height: 1080 },
  video: { fps: 30, duration: 6 },
  props: {
    brand: 'string?',
    before: 'string?',
    after: 'string?',
    beforeLabel: 'string?',
    afterLabel: 'string?',
    beforePhoto: 'string?',
    afterPhoto: 'string?',
    name: 'string?',
    price: 'string?',
    cta: 'string?',
  },
};

const FPS = 30;
const FRAMES = 6 * FPS;
const W = 1080;
const TOP = 250; // photos start here
const BOTTOM = 900; // and end here
const L = 44; // divider's leftmost and rightmost x: at rest it sits clear of the headline
const R = W - 44;
const IW = 680; // photo size inside the photo band (4:5), its edges stretched to fill the sides
const IH = 850;

function brightness(color) {
  const h = String(color || '').replace('#', '');
  if (!/^[0-9a-f]{6}/i.test(h)) return 1;
  const [r, g, b] = [0, 2, 4].map((i) => parseInt(h.slice(i, i + 2), 16) / 255);
  return 0.299 * r + 0.587 * g + 0.114 * b;
}
const clamp = (x) => Math.max(0, Math.min(1, x));
const easeInOut = (t) => (t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2);

// Divider position 0..1 over one loop: hold on the "after" side, drag across, hold on "before", drag back.
// The drags overshoot a little and settle, like a thumb letting go.
function slider(p) {
  const drag = (t) => {
    const e = easeInOut(clamp(t));
    return e + Math.sin(clamp(t) * Math.PI) * 0.04 * (t > 0.7 ? 1 : 0);
  };
  if (p < 0.12) return 0;
  if (p < 0.5) return drag((p - 0.12) / 0.32);
  if (p < 0.62) return 1;
  return 1 - drag((p - 0.62) / 0.32);
}

export default function BeforeAfterSlider({
  tw,
  fit,
  image,
  config,
  frame,
  brand = 'Soft Desk Studio',
  before = 'Old setup.',
  after = 'New setup.',
  beforeLabel = 'Then',
  afterLabel = 'Now',
  beforePhoto = 'crt-old.jpg',
  afterPhoto = 'monitor-new.jpg',
  name = 'Lumen Desk Display',
  price = '$319',
  cta = 'Upgrade now',
}) {
  const c = config.colors;
  const p = (frame % FRAMES) / FRAMES;
  const s = slider(p);
  // s = 0 shows "after" everywhere (divider at the left), s = 1 shows "before" everywhere
  const x = Math.round(L + (R - L) * s);
  const hl = Math.abs(brightness(c.primary) - brightness(c.background)) > 0.25 ? 'primary' : 'foreground';
  const hlFg = hl === 'primary' ? 'primary-foreground' : 'background';
  const srcBefore = image(beforePhoto);
  const srcAfter = image(afterPhoto);

  // One headline size for both words, so they line up exactly where the divider cuts them
  const head = (t) => fit(t, { width: 880, lines: 1, max: 150, min: 60, className: 'font-bold tracking-tighter' }).fontSize;
  const hs = Math.min(head(before), head(after));

  // The whole product in the middle; the photo's own left and right edge columns are stretched out to the
  // frame edges, so its studio backdrop continues without a seam
  const PH = BOTTOM - TOP;
  const band = (W - IW) / 2;
  const SX = 40; // the side bands show 1/40 of the photo's width, stretched
  const Photo = ({ src, filter }) => (
    <div style={{ display: 'flex', position: 'absolute', left: 0, top: TOP, width: W, height: PH, overflow: 'hidden', filter }}>
      <div style={{ display: 'flex', position: 'absolute', left: 0, top: 0, width: band + 2, height: PH, overflow: 'hidden' }}>
        <img src={src} style={{ position: 'absolute', left: 0, top: (PH - IH) / 2, width: IW * SX, height: IH, objectFit: 'fill' }} />
      </div>
      <div style={{ display: 'flex', position: 'absolute', left: W - band - 2, top: 0, width: band + 2, height: PH, overflow: 'hidden' }}>
        <img src={src} style={{ position: 'absolute', left: band + 2 - IW * SX, top: (PH - IH) / 2, width: IW * SX, height: IH, objectFit: 'fill' }} />
      </div>
      <img src={src} style={{ position: 'absolute', left: band, top: (PH - IH) / 2, width: IW, height: IH }} />
    </div>
  );

  // The same content drawn twice: the "before" copy clipped to the left of the divider, "after" to the right
  const Side = ({ which }) => {
    const isBefore = which === 'before';
    const word = isBefore ? before : after;
    return (
      <div style={{ display: 'flex', position: 'absolute', left: isBefore ? 0 : x, top: 0, width: isBefore ? x : W - x, height: BOTTOM, overflow: 'hidden' }}>
        <div style={{ display: 'flex', position: 'absolute', left: isBefore ? 0 : -x, top: 0, width: W, height: BOTTOM }}>
          {/* Headline */}
          <div style={{ ...tw('flex absolute items-center'), left: 100, top: 70, width: 880, height: 160 }}>
            <span style={{ ...tw(`font-bold tracking-tighter ${isBefore ? 'text-muted-foreground' : 'text-foreground'}`), fontSize: hs, lineHeight: 1, whiteSpace: 'nowrap' }}>{word}</span>
          </div>
          {/* Photo */}
          <Photo src={isBefore ? srcBefore : srcAfter} filter={isBefore ? 'grayscale(0.35) brightness(0.96)' : 'none'} />
        </div>
      </div>
    );
  };

  // Labels fade in on the side that has room
  const beforeShow = clamp((x - L - 60) / 120);
  const afterShow = clamp((R - x - 60) / 120);

  return (
    <div style={tw('flex w-full h-full bg-background relative overflow-hidden')}>
      <Side which="before" />
      <Side which="after" />

      {/* Before / After labels on the photo, on solid tiles so they read on any photo */}
      <div style={{ ...tw('flex absolute px-5 py-2 rounded-xl bg-background'), left: 40, top: TOP + 30, opacity: beforeShow }}>
        <span style={fit(beforeLabel, { width: 240, lines: 1, max: 28, min: 18, className: 'font-bold text-muted-foreground' })}>{beforeLabel}</span>
      </div>
      <div style={{ ...tw('flex absolute px-5 py-2 rounded-xl bg-background'), right: 40, top: TOP + 30, opacity: afterShow }}>
        <span style={fit(afterLabel, { width: 240, lines: 1, max: 28, min: 18, className: 'font-bold text-foreground' })}>{afterLabel}</span>
      </div>

      {/* The divider: runs through the headline and the photo */}
      <div style={{ ...tw(`flex absolute bg-${hl}`), left: x - 3, top: 60, width: 6, height: BOTTOM - 60 }} />
      {/* Handle, pressed while it moves */}
      {(() => {
        const moving = (p > 0.12 && p < 0.5) || (p > 0.62 && p < 0.94);
        const size = moving ? 92 : 100;
        return (
          <div
            style={{
              ...tw(`flex absolute items-center justify-center rounded-full bg-${hl}`),
              left: x - size / 2,
              top: (TOP + BOTTOM) / 2 - size / 2,
              width: size,
              height: size,
              boxShadow: `0 ${moving ? 8 : 16}px ${moving ? 18 : 32}px rgba(0,0,0,0.25)`,
            }}
          >
            <svg width="54" height="54" viewBox="0 0 24 24">
              <path d="M9 7 L4 12 L9 17 M15 7 L20 12 L15 17" stroke={c[hlFg]} strokeWidth="2.4" fill="none" strokeLinecap="round" strokeLinejoin="round" />
            </svg>
          </div>
        );
      })()}

      {/* Product bar */}
      <div style={{ ...tw('flex absolute items-center justify-between px-16'), left: 0, top: BOTTOM, width: W, height: W - BOTTOM }}>
        <div style={tw('flex flex-col')}>
          <span style={fit(brand, { width: 520, lines: 1, max: 24, min: 16, className: 'text-muted-foreground' })}>{brand}</span>
          <div style={tw('flex items-baseline gap-4 mt-1')}>
            <span style={fit(name, { width: 440, lines: 1, max: 44, min: 26, className: 'font-bold tracking-tight text-foreground' })}>{name}</span>
            <span style={fit(price, { width: 160, lines: 1, max: 40, min: 24, className: 'text-foreground' })}>{price}</span>
          </div>
        </div>
        <div style={tw(`flex items-center gap-3 px-9 py-5 rounded-full bg-${hl}`)}>
          <span style={fit(cta, { width: 260, lines: 1, max: 30, min: 20, className: `font-bold text-${hlFg}` })}>{cta}</span>
          <svg width="26" height="26" viewBox="0 0 24 24">
            <path d="M5 12 H18 M13 6 L19 12 L13 18" stroke={c[hlFg]} strokeWidth="2.6" fill="none" strokeLinecap="round" strokeLinejoin="round" />
          </svg>
        </div>
      </div>
    </div>
  );
}
