export const meta = {
  name: 'new-arrival-split',
  description: 'A square split-screen new-arrival loop in your brand colours: the product photo fills the left half and slowly zooms while its name, details, price and colours stagger in on the right, then the next product wipes up over it and the text hands over, looping seamlessly through every product. Colours come from loopwind.json: background, foreground, card, primary, primary-foreground and muted-foreground (swatches are per-product colours)',
  type: 'video',
  size: { width: 1080, height: 1080 },
  // 3600ms per product (2 products by default)
  video: { fps: 30, duration: 7.2 },
  props: {
    brand: 'string?',
    tag: 'string?',
    products: {
      type: 'list',
      label: 'Products',
      optional: true,
      min: 2,
      max: 2,
      item: { name: 'string', detail: 'string', price: { type: 'number' }, image: 'string', swatches: 'string[]?' },
    },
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

const FPS = 30;
const PER = 3600;
const WIPE = 750;
const HALF = 540;
const TX = 600; // text column
const TW = 1080 - TX - 64;

export default function NewArrivalSplit({
  tw,
  fit,
  image,
  config,
  frame,
  brand = 'Pastel Desk Co.',
  tag = 'Just in',
  products = [
    { name: 'Peach Vertical Mouse', detail: 'A handshake grip that is kind to your wrist all day', price: 59, image: 'vertical-mouse.jpg', swatches: ['#f4b993', '#c9bde8', '#a9cbb7'] },
    { name: 'Crystal Mini Tower', detail: 'A see-through mini-ITX case in sky and mint', price: 169, image: 'mini-tower.jpg', swatches: ['#b9d3e6', '#a9cbb7', '#f1e7d3'] },
  ],
  cta = 'Shop now',
}) {
  const c = config.colors;
  const items = products.slice(0, 2);
  const shots = items.map((p) => image(p.image));
  const n = items.length;
  const total = PER * n;
  // Seamless: the time wraps, and frame 0 is the first product wiping in over the last one
  const ms = ((frame / FPS) * 1000) % total;
  const cur = Math.floor(ms / PER);
  const local = ms - cur * PER;
  const prev = (cur - 1 + n) % n;
  const fs = (text, width, max, min, className, lines = 1) => fit(text, { width, lines, max, min, className }).fontSize;
  const hl = Math.abs(brightness(c.primary) - brightness(c.background)) > 0.25 ? 'primary' : 'foreground';

  const wipe = easeInOut(clamp(local / WIPE));
  // Each photo zooms slowly from the moment it starts to wipe in until it's covered by the next
  const zoom = (age) => 1.08 - 0.08 * clamp(age / (PER + WIPE));

  // Text: the previous product's text lifts out, the current one staggers in
  const outT = clamp(local / 280);
  const line = (delay) => easeOut(clamp((local - 300 - delay) / 600));
  const showPrev = outT < 1;

  // The whole 4:5 photo sits in the middle of the half; its own top and bottom edge rows are stretched to
  // fill the bands above and below, so the studio backdrop continues without a seam (no product is cropped)
  const PH = Math.round(HALF * 1.25);
  const BAND = Math.ceil((1080 - PH) / 2);
  const STRETCH = 14000;
  const Photo = ({ src, scale }) => (
    <div style={{ ...tw('flex absolute overflow-hidden'), left: 0, top: 0, width: HALF, height: 1080 }}>
      <div style={{ ...tw('flex absolute'), left: 0, top: 0, width: HALF, height: 1080, transform: `scale(${scale})` }}>
        <div style={{ ...tw('flex absolute overflow-hidden'), left: 0, top: 0, width: HALF, height: BAND + 2 }}>
          <img src={src} style={{ position: 'absolute', left: 0, top: 0, width: HALF, height: STRETCH, objectFit: 'fill' }} />
        </div>
        <div style={{ ...tw('flex absolute overflow-hidden'), left: 0, top: BAND + PH - 2, width: HALF, height: 1080 - BAND - PH + 2 }}>
          <img src={src} style={{ position: 'absolute', left: 0, top: 1080 - BAND - PH + 2 - STRETCH, width: HALF, height: STRETCH, objectFit: 'fill' }} />
        </div>
        <img src={src} style={{ position: 'absolute', left: 0, top: BAND, width: HALF, height: PH, objectFit: 'cover' }} />
      </div>
    </div>
  );

  const Swatches = ({ list = [] }) => (
    <div style={tw('flex items-center gap-3')}>
      {list.map((hex, i) => (
        <div
          key={i}
          style={{
            ...tw('flex rounded-full'),
            width: 34,
            height: 34,
            backgroundColor: hex,
            border: `3px solid ${c.background}`,
            boxShadow: i === 0 ? `0 0 0 2px ${c.foreground}` : `0 0 0 1px ${c.border || c.muted}`,
          }}
        />
      ))}
    </div>
  );

  const Copy = ({ p, i, reveal, out }) => {
    const style = (d) => {
      const t = out !== undefined ? 1 : reveal(d);
      const o = out !== undefined ? 1 - out : t;
      const y = out !== undefined ? -24 * out : (1 - t) * 28;
      return { opacity: o, transform: `translateY(${y}px)` };
    };
    return (
      <div style={{ ...tw('flex flex-col absolute'), left: TX, top: 0, width: TW, height: 1080, justifyContent: 'center' }}>
        <div style={{ ...tw('flex'), ...style(0) }}>
          <span style={{ ...tw(`font-bold text-${hl}`), fontSize: fs(`${tag} · ${String(i + 1).padStart(2, '0')}`, TW, 30, 18, 'font-bold') }}>
            {tag} · {String(i + 1).padStart(2, '0')}
          </span>
        </div>
        <div style={{ ...tw('flex mt-4'), width: TW, ...style(80) }}>
          <span style={fit(p.name, { width: TW, lines: 3, max: 76, min: 36, className: 'font-bold tracking-tight text-foreground leading-none' })}>{p.name}</span>
        </div>
        <div style={{ ...tw('flex mt-6'), width: TW, ...style(160) }}>
          <span style={fit(p.detail, { width: TW, lines: 3, max: 30, min: 18, className: 'text-muted-foreground leading-snug' })}>{p.detail}</span>
        </div>
        <div style={{ ...tw('flex mt-8'), ...style(240) }}>
          <Swatches list={p.swatches || []} />
        </div>
        <div style={{ ...tw('flex items-center justify-between mt-12'), width: TW, ...style(320) }}>
          <span style={tw('text-6xl font-bold text-foreground')}>{money(p.price)}</span>
          <div style={tw('flex items-center gap-3 px-8 py-4 rounded-full bg-primary')}>
            <span style={{ ...tw('font-bold text-primary-foreground'), fontSize: fs(cta, 200, 28, 18, 'font-bold') }}>{cta}</span>
            <svg width="26" height="26" viewBox="0 0 24 24">
              <path d="M5 12 H18 M13 6 L19 12 L13 18" stroke={c['primary-foreground']} strokeWidth="2.6" fill="none" strokeLinecap="round" strokeLinejoin="round" />
            </svg>
          </div>
        </div>
      </div>
    );
  };

  return (
    <div style={tw('flex w-full h-full bg-background relative overflow-hidden')}>
      {/* Photo half: the previous product underneath, the current one wiping up over it */}
      <div style={{ ...tw('flex absolute overflow-hidden bg-card'), left: 0, top: 0, width: HALF, height: 1080 }}>
        <Photo src={shots[prev]} scale={zoom(local + PER)} />
        <div style={{ ...tw('flex absolute overflow-hidden'), left: 0, top: 1080 * (1 - wipe), width: HALF, height: 1080 }}>
          <div style={{ ...tw('flex absolute'), left: 0, top: -1080 * (1 - wipe), width: HALF, height: 1080 }}>
            <Photo src={shots[cur]} scale={zoom(local)} />
          </div>
        </div>
      </div>

      {/* Brand, top of the text column */}
      <div style={{ ...tw('flex items-center gap-3 absolute'), left: TX, top: 64 }}>
        <div style={tw('flex w-9 h-9 rounded-full items-center justify-center bg-primary')}>
          <div style={tw('flex w-3 h-3 rounded-full bg-primary-foreground')} />
        </div>
        <span style={fit(brand, { width: TW - 60, lines: 1, max: 28, min: 16, className: 'font-bold tracking-tight text-foreground' })}>{brand}</span>
      </div>

      {showPrev && <Copy p={items[prev]} i={prev} out={outT} />}
      {!showPrev && <Copy p={items[cur]} i={cur} reveal={line} />}

      {/* Progress dots */}
      <div style={{ ...tw('flex gap-2 absolute'), left: TX, bottom: 64 }}>
        {items.map((_, i) => (
          <div key={i} style={{ ...tw(`flex rounded-full ${i === cur ? `bg-${hl}` : 'bg-muted-foreground/30'}`), width: i === cur ? 36 : 12, height: 12 }} />
        ))}
      </div>
    </div>
  );
}
