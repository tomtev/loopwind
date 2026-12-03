export const meta = {
  name: 'reels-split-flap-headline',
  description: 'A seamless 9:16 split-flap ad for Reels and TikTok: an airport-style departures board clatters through letters tile by tile, left to right and row by row, until it reads the offer, then the product rises in below with its name, price and CTA. At the end the tiles flip back to blank, so it loops. The board lines are a prop. Colours come from loopwind.json: background, foreground, primary, primary-foreground and muted-foreground',
  type: 'video',
  size: { width: 1080, height: 1920 },
  video: { fps: 30, duration: 6 },
  props: {
    brand: 'string?',
    lines: 'string[]?',
    name: 'string?',
    price: 'string?',
    cta: 'string?',
    photo: 'string?',
  },
};

const FRAMES = 180;
const X = 72;
const SAFE_W = 848;
const CHARS = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789%$&!?#';

function brightness(color) {
  const h = String(color || '').replace('#', '');
  if (!/^[0-9a-f]{6}/i.test(h)) return 1;
  const [r, g, b] = [0, 2, 4].map((i) => parseInt(h.slice(i, i + 2), 16) / 255);
  return 0.299 * r + 0.587 * g + 0.114 * b;
}
const clamp = (x) => Math.max(0, Math.min(1, x));
const easeOut = (t) => 1 - Math.pow(1 - clamp(t), 3);
const easeIn = (t) => Math.pow(clamp(t), 2.4);

export default function ReelsSplitFlapHeadline({
  tw,
  fit,
  image,
  config,
  frame,
  brand = 'Frost Gear',
  lines = ['FLASH', 'SALE', '40% OFF', 'TONIGHT'],
  name = 'Frosted Gaming Mouse',
  price = '$49',
  cta = 'Grab yours',
  photo = 'mouse.jpg',
}) {
  const c = config.colors;
  const f = frame % FRAMES;
  const rows = lines.slice(0, 4).map((l) => String(l).toUpperCase());
  const cols = Math.min(12, Math.max(...rows.map((r) => r.length)));
  const GAP = 10;
  const tileW = Math.min(104, Math.floor((SAFE_W - GAP * (cols - 1)) / cols));
  const tileH = Math.round(tileW * 1.38);
  const darkBg = brightness(c.background) < brightness(c.foreground);
  const ink = darkBg ? 'muted' : 'foreground'; // tiles: dark on light, a raised muted tile on dark
  const paper = darkBg ? 'foreground' : 'background';
  // The last line is the offer: brand colour when it shows on the tiles, else the letter colour
  const offer = Math.abs(brightness(c.primary) - brightness(c[ink])) > 0.25 ? 'primary' : paper;
  const hl = Math.abs(brightness(c.primary) - brightness(c.background)) > 0.25 ? 'primary' : 'foreground';
  const hlFg = hl === 'primary' ? 'primary-foreground' : 'background';
  const src = image(photo);

  // Each tile starts flipping at its own time and settles on its letter; at the end it flips back to blank
  const CLEAR = FRAMES - 30;
  const tile = (r, k, target) => {
    const start = 6 + k * 2 + r * 7;
    const settle = start + 12 + ((k * 7 + r * 3) % 6);
    const clearStart = CLEAR + k * 1 + r * 3;
    const clearEnd = clearStart + 8;
    let ch = ' ';
    let flipping = false;
    if (f >= start && f < settle) {
      ch = CHARS[(f * 7 + k * 13 + r * 5) % CHARS.length];
      flipping = true;
    } else if (f >= settle && f < clearStart) ch = target;
    else if (f >= clearStart && f < clearEnd) {
      ch = CHARS[(f * 5 + k * 11 + r * 7) % CHARS.length];
      flipping = true;
    }
    return { ch, flipping };
  };
  const settledAll = 6 + (cols - 1) * 2 + (rows.length - 1) * 7 + 18;
  const rise = (d) => easeOut((f - settledAll - d) / 14) * (1 - easeIn((f - CLEAR + 4) / 14));
  const boardIn = 1;
  // The product photo fills the space between the board and the price row
  const photoTop = 300 + rows.length * (tileH + GAP + 4) + 36;
  const photoH = Math.max(280, 1370 - photoTop);

  const Half = ({ ch, top, color, flap }) => (
    <div style={{ ...tw(`flex absolute overflow-hidden bg-${ink}`), left: 0, top: top ? 0 : tileH / 2 + 1, width: tileW, height: tileH / 2 - 1, borderRadius: top ? '10px 10px 3px 3px' : '3px 3px 10px 10px', transform: flap !== undefined ? `scaleY(${flap})` : 'none', transformOrigin: '50% 100%' }}>
      <div style={{ ...tw('flex items-center justify-center absolute'), left: 0, top: top ? 0 : -tileH / 2 - 1, width: tileW, height: tileH }}>
        <span style={{ fontSize: Math.round(tileH * 0.68), fontWeight: 700, color: c[color], lineHeight: 1 }}>{ch}</span>
      </div>
    </div>
  );

  return (
    <div style={tw('flex w-full h-full bg-background relative overflow-hidden')}>
      <span style={{ ...tw('absolute font-bold tracking-tight text-foreground'), left: X, top: 230, ...fit(brand, { width: 500, lines: 1, max: 36, min: 22, className: 'font-bold tracking-tight' }) }}>{brand}</span>

      {/* The board */}
      <div style={{ ...tw('flex flex-col absolute'), left: X, top: 300, gap: GAP + 4, opacity: boardIn }}>
        {rows.map((row, r) => {
          const padded = row.padEnd(cols, ' ').slice(0, cols);
          const color = r === rows.length - 1 ? offer : paper;
          return (
            <div key={r} style={{ ...tw('flex'), gap: GAP }}>
              {padded.split('').map((target, k) => {
                const { ch, flipping } = tile(r, k, target);
                const flap = flipping ? 0.25 + 0.75 * Math.abs(Math.cos(f * 1.7 + k)) : undefined;
                return (
                  <div key={k} style={{ ...tw('flex relative'), width: tileW, height: tileH, boxShadow: '0 8px 18px rgba(0,0,0,0.18)', borderRadius: 10 }}>
                    <Half ch={ch} top={false} color={color} />
                    <Half ch={ch} top={true} color={color} flap={flap} />
                  </div>
                );
              })}
            </div>
          );
        })}
      </div>

      {/* Product */}
      <div style={{ ...tw('flex absolute rounded-[48px] overflow-hidden'), left: X, top: photoTop, width: SAFE_W, height: photoH, opacity: rise(0), transform: `translateY(${(1 - rise(0)) * 80}px)`, boxShadow: '0 30px 70px rgba(0,0,0,0.16)' }}>
        <img src={src} style={{ width: SAFE_W, height: 1060, objectFit: 'cover', marginTop: -(1060 - photoH) / 2 }} />
      </div>
      <div style={{ ...tw('flex items-center justify-between absolute'), left: X, top: 1400, width: SAFE_W, opacity: rise(6), transform: `translateY(${(1 - rise(6)) * 40}px)` }}>
        <div style={tw('flex flex-col')}>
          <span style={fit(name, { width: 480, lines: 1, max: 44, min: 24, className: 'font-bold tracking-tight text-foreground' })}>{name}</span>
          <span style={fit(price, { width: 300, lines: 1, max: 64, min: 36, className: 'font-bold tracking-tighter text-foreground' })}>{price}</span>
        </div>
        <div style={tw(`flex items-center gap-3 px-10 py-6 rounded-full bg-${hl}`)}>
          <span style={fit(cta, { width: 300, lines: 1, max: 36, min: 22, className: `font-bold text-${hlFg}` })}>{cta}</span>
          <svg width="30" height="30" viewBox="0 0 24 24">
            <path d="M5 12 H18 M13 6 L19 12 L13 18" stroke={c[hlFg]} strokeWidth="2.6" fill="none" strokeLinecap="round" strokeLinejoin="round" />
          </svg>
        </div>
      </div>
    </div>
  );
}
