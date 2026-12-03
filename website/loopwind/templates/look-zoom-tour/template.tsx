export const meta = {
  name: 'look-zoom-tour',
  description: 'A square shoppable photo tour: the camera glides into each piece of the look in turn, a soft light sweeps across it and its numbered tag (name, price) slides in, then the camera pulls back and the photo settles into a panel beside a list of every piece with the total and a CTA; it holds and fades back to the start for a seamless loop. Works with outfit or room photos: each piece has an x/y focus point. Colours come from loopwind.json: background, foreground, card, card-foreground, muted-foreground, primary and primary-foreground',
  type: 'video',
  size: { width: 1080, height: 1080 },
  video: { fps: 30, duration: 10.4 },
  props: {
    brand: 'string?',
    headline: 'string?',
    look: 'string?',
    items: { type: 'list', label: 'Pieces', optional: true, min: 2, max: 3, item: { name: 'string', price: { type: 'number' }, image: 'string', x: { type: 'number' }, y: { type: 'number' } } },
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
const FPS = 30;
const DURATION = 10400;
const PHOTO_RATIO = 1.25; // the look photo is 4:5
const ZOOM = 1.9;
const clamp = (x) => Math.max(0, Math.min(1, x));
const easeOut = (t) => 1 - Math.pow(1 - clamp(t), 3);
const easeInOut = (t) => {
  const x = clamp(t);
  return x < 0.5 ? 4 * x * x * x : 1 - Math.pow(-2 * x + 2, 3) / 2;
};
const lerp = (a, b, t) => a + (b - a) * t;
const money = (n) => '$' + (Number.isInteger(n) ? n : n.toFixed(2));

const START = 1400;
const MOVE = 700;
const HOLD = 1000;
const OUT_MS = 9800;

export default function LookZoomTour({
  tw,
  fit,
  image,
  count,
  config,
  frame,
  brand = 'Maison Avery',
  headline = 'Shop the look',
  look = 'look.jpg',
  items = [
    { name: 'Lightweight Trench Coat', price: 169, image: 'coat.jpg', x: 0.36, y: 0.52 },
    { name: 'Lace Sleeve Turtleneck', price: 49, image: 'lace-top.jpg', x: 0.5, y: 0.25 },
    { name: 'Tailored Trousers', price: 79, image: 'trousers.jpg', x: 0.5, y: 0.9 },
  ],
  cta = 'Shop now',
}) {
  const c = config.colors;
  const fs = (text, width, max, min, className, lines = 1) => fit(text, { width, lines, max, min, className }).fontSize;
  const f = frame % Math.round((DURATION / 1000) * FPS);
  const ms = (f / FPS) * 1000;
  const list = items.slice(0, 3);
  const n = list.length;
  const total = list.reduce((s, it) => s + it.price, 0);
  const hl = Math.abs(brightness(c.primary) - brightness(c.background)) > 0.25 ? 'primary' : 'foreground';
  const hlFg = hl === 'primary' ? 'primary-foreground' : 'background';
  const out = 1 - easeOut((ms - OUT_MS) / 600);

  // Camera keyframes: full view, each piece in turn, full view again
  const stops = [{ s: 1, x: 0.5, y: 0.45 }, ...list.map((it) => ({ s: ZOOM, x: it.x, y: it.y })), { s: 1, x: 0.5, y: 0.45 }];
  const segStart = (i) => START + (i - 1) * (MOVE + HOLD); // when the move to stop i begins (i >= 1)
  let cam = stops[0];
  let active = -1;
  let holdT = 0;
  for (let i = 1; i < stops.length; i++) {
    const t0 = segStart(i);
    if (ms >= t0) {
      const t = easeInOut((ms - t0) / MOVE);
      cam = { s: lerp(stops[i - 1].s, stops[i].s, t), x: lerp(stops[i - 1].x, stops[i].x, t), y: lerp(stops[i - 1].y, stops[i].y, t) };
      if (i <= n && ms >= t0 + MOVE * 0.8 && ms < t0 + MOVE + HOLD) {
        active = i - 1;
        holdT = (ms - t0 - MOVE * 0.8) / (HOLD + MOVE * 0.2);
      }
    }
  }
  const backAt = segStart(n + 1);
  const panelAt = backAt + MOVE;
  // The photo frame: full square, then a panel on the left
  const p = easeInOut((ms - panelAt) / 700);
  const frameBox = { x: lerp(0, 48, p), y: lerp(0, 48, p), w: lerp(W, 470, p), h: lerp(W, W - 96, p), r: lerp(0, 32, p) };
  // Cover the frame with the photo, then zoom about the focus point without showing an edge
  const baseW = Math.max(frameBox.w, frameBox.h / PHOTO_RATIO);
  const iw = baseW * cam.s;
  const ih = iw * PHOTO_RATIO;
  const left = Math.min(0, Math.max(frameBox.w - iw, frameBox.w / 2 - cam.x * iw));
  const top = Math.min(0, Math.max(frameBox.h - ih, frameBox.h / 2 - cam.y * ih));

  const listAt = panelAt + 400;
  const LX = 560;
  const LW = W - LX - 48;

  return (
    <div style={tw('flex w-full h-full relative overflow-hidden bg-background')}>
      <div style={{ ...tw('flex absolute inset-0'), opacity: out }}>
        {/* The photo, with the camera move */}
        <div
          style={{
            ...tw('flex absolute overflow-hidden'),
            left: frameBox.x,
            top: frameBox.y,
            width: frameBox.w,
            height: frameBox.h,
            borderRadius: frameBox.r,
            opacity: easeOut(ms / 600),
            boxShadow: p > 0 ? `0 24px 56px rgba(0,0,0,${0.18 * p})` : 'none',
          }}
        >
          <img src={image(look)} style={{ position: 'absolute', left, top, width: iw, height: ih, objectFit: 'cover' }} />
          {/* light sweep over the piece in focus */}
          {active >= 0 && holdT < 0.55 && (
            <div
              style={{
                position: 'absolute',
                display: 'flex',
                top: -200,
                left: -500 + (W + 1000) * easeInOut(holdT / 0.55),
                width: 360,
                height: W + 400,
                transform: 'rotate(18deg)',
                backgroundImage: 'linear-gradient(90deg, rgba(255,255,255,0) 0%, rgba(255,255,255,0.32) 50%, rgba(255,255,255,0) 100%)',
              }}
            />
          )}
        </div>

        {/* Opening headline, bottom-left, on a solid card */}
        <div
          style={{
            ...tw('flex flex-col absolute rounded-3xl bg-background px-8 py-6'),
            left: 48,
            bottom: 48,
            opacity: easeOut((ms - 200) / 500) * (1 - easeOut((ms - START) / 300)),
          }}
        >
          <span style={{ ...tw('font-bold tracking-tight text-muted-foreground'), fontSize: fs(brand, 500, 26, 16, 'font-bold tracking-tight') }}>{brand}</span>
          <span style={fit(headline, { width: 600, lines: 1, max: 72, min: 36, className: 'font-bold tracking-tighter text-foreground leading-none mt-2' })}>{headline}</span>
        </div>

        {/* Tag for the piece in focus */}
        {list.map((it, i) => {
          if (i !== active) return null;
          const tIn = easeOut(holdT / 0.25);
          const tOut = 1 - easeOut((holdT - 0.85) / 0.15);
          return (
            <div
              key={i}
              style={{
                ...tw('flex items-center gap-5 absolute rounded-3xl bg-card p-4 pr-8'),
                left: 48,
                bottom: 48,
                opacity: tIn * tOut,
                transform: `translateY(${(1 - tIn) * 30}px)`,
                boxShadow: '0 18px 44px rgba(0,0,0,0.2)',
              }}
            >
              <div style={{ ...tw('flex items-center justify-center rounded-full bg-primary'), width: 56, height: 56, flexShrink: 0 }}>
                <span style={tw('text-2xl font-bold text-primary-foreground')}>{i + 1}</span>
              </div>
              <div style={tw('flex flex-col')}>
                <span style={{ ...tw('font-bold text-card-foreground'), fontSize: fs(it.name, 560, 40, 24, 'font-bold') }}>{it.name}</span>
                <span style={tw('text-3xl text-muted-foreground mt-1')}>{money(it.price)}</span>
              </div>
            </div>
          );
        })}

        {/* End: every piece beside the photo */}
        <div style={{ ...tw('flex flex-col absolute'), left: LX, top: 48, width: LW, height: W - 96 }}>
          <div style={{ display: 'flex', flexDirection: 'column', opacity: easeOut((ms - listAt) / 500) }}>
            <span style={{ ...tw('font-bold tracking-tight text-muted-foreground'), fontSize: fs(brand, LW, 26, 16, 'font-bold tracking-tight') }}>{brand}</span>
            <span style={fit(headline, { width: LW, lines: 2, max: 68, min: 34, className: 'font-bold tracking-tighter text-foreground leading-none mt-2' })}>{headline}</span>
          </div>
          <div style={tw('flex flex-col gap-4 mt-8')}>
            {list.map((it, i) => {
              const t = easeOut((ms - listAt - 200 - i * 160) / 550);
              return (
                <div key={i} style={{ ...tw('flex items-center gap-4 rounded-2xl bg-card p-3'), opacity: t, transform: `translateX(${(1 - t) * 50}px)` }}>
                  <div style={{ ...tw('flex rounded-xl overflow-hidden'), width: 100, height: 125, flexShrink: 0 }}>
                    <img src={image(it.image)} style={{ width: 100, height: 125, objectFit: 'cover' }} />
                  </div>
                  <div style={{ ...tw('flex flex-col'), width: LW - 146 }}>
                    <span style={{ ...tw('font-bold text-card-foreground leading-tight'), fontSize: fs(it.name, LW - 146, 30, 16, 'font-bold leading-tight', 2) }}>{it.name}</span>
                    <span style={tw('text-2xl text-muted-foreground mt-1')}>{money(it.price)}</span>
                  </div>
                </div>
              );
            })}
          </div>
          <div style={{ ...tw('flex items-center justify-between mt-auto'), opacity: easeOut((ms - listAt - 800) / 500) }}>
            <div style={tw('flex flex-col')}>
              <span style={tw('text-2xl text-muted-foreground')}>{n} pieces</span>
              <span style={tw('text-5xl font-bold tracking-tight text-foreground')}>{count(total, { from: 0, prefix: '$', start: listAt + 800, duration: 800, frame: f })}</span>
            </div>
            <div style={{ ...tw(`flex items-center gap-3 px-8 py-5 rounded-full bg-${hl}`), flexShrink: 0 }}>
              <span style={{ ...tw(`font-bold text-${hlFg}`), fontSize: fs(cta, 200, 30, 18, 'font-bold') }}>{cta}</span>
              <svg width="26" height="26" viewBox="0 0 24 24">
                <path d="M5 12 H18 M13 6 L19 12 L13 18" stroke={c[hlFg]} strokeWidth="2.6" fill="none" strokeLinecap="round" strokeLinejoin="round" />
              </svg>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
