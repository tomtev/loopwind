export const meta = {
  name: 'tiktok-things-i-bought',
  description: 'A 9:16 haul list video: products fly in as a messy pile under the hook, then each gets a hard cut with a punch-in zoom, a huge number, its name, a one-line take and the price, with progress along the top, ending on a linked list with the total and a button.',
  type: 'video',
  size: { width: 1080, height: 1920 },
  // 1800 + 5 x 1100 + 2500 = 9800ms with five items, hard cuts
  video: { fps: 30, duration: 9.8 },
  props: {
    handle: 'string?',
    hook: 'string[]?',
    items: { type: 'list', label: 'Items', optional: true, min: 3, max: 5, item: { name: 'string', note: 'string', price: 'string', image: 'string' } },
    total: 'string?',
    endTitle: 'string?',
    cta: 'string?',
  },
};

const W = 1080;
// TikTok and Reels UI covers the top ~220px, the right ~160px and the bottom ~380px
const X = 64;
const SAFE_W = W - X - 160;
const ITEM = 1100;

function brightness(color) {
  const h = String(color || '').replace('#', '');
  if (!/^[0-9a-f]{3}([0-9a-f]{3})?$/i.test(h)) return 1;
  const f = h.length === 3 ? h.split('').map((x) => x + x).join('') : h;
  const [r, g, b] = [0, 2, 4].map((i) => parseInt(f.slice(i, i + 2), 16) / 255);
  return 0.299 * r + 0.587 * g + 0.114 * b;
}
const clamp = (x) => Math.max(0, Math.min(1, x));
const easeOut = (t) => 1 - Math.pow(1 - t, 3);
const backOut = (t) => 1 + 2.7 * Math.pow(t - 1, 3) + 1.7 * Math.pow(t - 1, 2);

export default function TiktokThingsIBought({
  scenes,
  image,
  fit,
  config,
  handle = '@setupwithsam',
  hook = ['5 buys that', 'saved my desk setup'],
  items = [
    { name: 'Cable tidy', note: 'goodbye cable mess', price: '$18', image: 'cable-organizer.jpg' },
    { name: 'Screen riser', note: 'my posture improved', price: '$46', image: 'monitor-stand.jpg' },
    { name: 'Pixel art mat', note: 'cutest thing on my desk', price: '$28', image: 'desk-mat.jpg' },
    { name: 'Warm desk lamp', note: 'cosy late-night light', price: '$55', image: 'lamp.jpg' },
    { name: 'Soft click mouse', note: 'genuinely quiet', price: '$33', image: 'mouse.jpg' },
  ],
  total = '$180',
  endTitle = 'Links are in my bio',
  cta = 'Get the haul',
}) {
  const c = config.colors;
  const fs = (text, width, max, min, className, lines = 1) => fit(text, { width, lines, max, min, className }).fontSize;
  const list = items.slice(0, 5);
  const n = list.length;
  const shots = list.map((it) => image(it.image));
  // The number and the button: the brand colour when it stands out, else the text colour
  const hl = Math.abs(brightness(c.primary) - brightness(c.secondary)) > 0.25 ? 'primary' : 'foreground';
  const btn = Math.abs(brightness(c.primary) - brightness(c.background)) > 0.25 ? 'primary' : 'foreground';
  const btnFg = btn === 'primary' ? 'primary-foreground' : 'background';

  const Caption = ({ tw, lines, top, start = 0, align = 'center', max = 78 }) => {
    const size = Math.min(...lines.map((l) => fs(l, SAFE_W - 48, max, 36, 'font-bold tracking-tight')));
    return (
      <div style={{ ...tw(`flex flex-col absolute ${align === 'center' ? 'items-center' : 'items-start'}`), left: X, top, width: align === 'center' ? W - 2 * X : SAFE_W, gap: 6 }}>
        {lines.map((l, i) => (
          <div key={i} style={tw(`flex px-6 py-2 rounded-xl bg-background ease-spring enter-zoom-in/${start + i * 140}/420`)}>
            <span style={{ ...tw('font-bold tracking-tight text-foreground'), fontSize: size, lineHeight: 1.15 }}>{l}</span>
          </div>
        ))}
      </div>
    );
  };

  // Full-bleed photo (see tiktok-hook-product): the 4:5 shot sits mid-frame, its edge rows stretch to fill the bands
  const BAND = 285;
  const STRETCH = 13500;
  const Photo = ({ tw, src, zoom = 1 }) => (
    <div style={tw('flex absolute inset-0 overflow-hidden')}>
      <div style={{ ...tw('flex absolute inset-0'), transform: `scale(${zoom})`, transformOrigin: '540px 900px' }}>
        <div style={{ ...tw('flex absolute overflow-hidden'), left: 0, top: 0, width: W, height: BAND }}>
          <img src={src} style={{ position: 'absolute', left: 0, top: 0, width: W, height: STRETCH, objectFit: 'fill' }} />
        </div>
        <div style={{ ...tw('flex absolute overflow-hidden'), left: 0, top: BAND + 1350 - 2, width: W, height: BAND + 2 }}>
          <img src={src} style={{ position: 'absolute', left: 0, top: BAND + 2 - STRETCH, width: W, height: STRETCH, objectFit: 'fill' }} />
        </div>
        <div style={{ ...tw('flex absolute'), left: 0, top: BAND, width: W, height: 1350 }}>
          <img src={src} style={{ width: W, height: 1350, objectFit: 'cover' }} />
        </div>
      </div>
    </div>
  );

  // Where each product lands in the hook's messy pile
  const PILE = [
    { x: 90, y: 760, r: -9 },
    { x: 560, y: 700, r: 7 },
    { x: 300, y: 1000, r: 3 },
    { x: 620, y: 1080, r: -6 },
    { x: 120, y: 1190, r: 10 },
  ];

  return scenes(
    [
      {
        // 1. Hook: the products land in a pile, the caption pops on top
        duration: 1800,
        transition: 'none',
        render: ({ tw, frame }) => {
          const ms = (frame / 30) * 1000;
          return (
            <div style={tw('flex w-full h-full relative bg-secondary')}>
              {list.map((_, i) => {
                const p = PILE[i % PILE.length];
                const t = clamp((ms - i * 110) / 420);
                const k = backOut(t);
                return (
                  <div
                    key={i}
                    style={{
                      display: 'flex',
                      position: 'absolute',
                      left: p.x,
                      top: p.y,
                      width: 360,
                      height: 450,
                      borderRadius: 24,
                      overflow: 'hidden',
                      opacity: t > 0 ? 1 : 0,
                      transform: `translateY(${(1 - k) * 900}px) rotate(${p.r + (1 - k) * (i % 2 ? 25 : -25)}deg)`,
                      boxShadow: '0 24px 50px rgba(0,0,0,0.2)',
                    }}
                  >
                    <img src={shots[i]} style={{ width: 360, height: 450, objectFit: 'cover' }} />
                  </div>
                );
              })}
              <Caption tw={tw} lines={hook} top={330} start={500} />
            </div>
          );
        },
      },
      // 2. One hard cut per product: punch-in zoom, number, name, verdict and price
      ...list.map((it, i) => ({
        duration: ITEM,
        transition: 'none',
        render: ({ tw, frame }) => {
          const ms = (frame / 30) * 1000;
          // Punch in: lands big in 220ms, then a slow drift
          const zoom = ms < 220 ? 1.24 - 0.2 * easeOut(ms / 220) : 1.04 - 0.03 * clamp((ms - 220) / (ITEM - 220));
          const label = String(i + 1);
          return (
            <div style={tw('flex w-full h-full relative bg-background')}>
              <Photo tw={tw} src={shots[i]} zoom={zoom} />
              {/* Progress along the top: one segment per product */}
              <div style={{ ...tw('flex absolute gap-2'), left: X, top: 240, width: SAFE_W }}>
                {list.map((_, j) => (
                  <div key={j} style={{ ...tw(`flex flex-1 rounded-full ${j <= i ? 'bg-foreground' : 'bg-foreground/20'}`), height: 8 }} />
                ))}
              </div>
              <div style={{ ...tw('flex absolute items-start gap-5'), left: X, top: 300 }}>
                <span style={{ ...tw(`font-bold tracking-tighter text-${hl}`), fontSize: 260, lineHeight: 0.85, transform: `scale(${ms < 260 ? 1.4 - 0.4 * backOut(ms / 260) : 1})`, transformOrigin: '0px 0px' }}>{label}</span>
              </div>
              <div style={{ ...tw('flex flex-col absolute items-start gap-2'), left: X, top: 1290, width: SAFE_W }}>
                <div style={tw('flex px-6 py-2 rounded-xl bg-background ease-spring enter-zoom-in/60/380')}>
                  <span style={{ ...tw('font-bold tracking-tight text-foreground'), fontSize: fs(it.name, SAFE_W - 48, 70, 36, 'font-bold tracking-tight'), lineHeight: 1.15 }}>{it.name}</span>
                </div>
                <div style={tw('flex px-6 py-2 rounded-xl bg-background ease-spring enter-zoom-in/220/380')}>
                  <span style={{ ...tw('font-bold tracking-tight text-muted-foreground'), fontSize: fs(it.note, SAFE_W - 48, 48, 26, 'font-bold tracking-tight'), lineHeight: 1.15 }}>{it.note}</span>
                </div>
                <div style={tw('flex px-6 py-2 rounded-xl bg-foreground ease-spring enter-zoom-in/380/380')}>
                  <span style={{ ...tw('font-bold text-background'), fontSize: fs(it.price, 300, 48, 26, 'font-bold'), lineHeight: 1.15 }}>{it.price}</span>
                </div>
              </div>
            </div>
          );
        },
      })),
      {
        // 3. Everything in one list, with the total
        duration: 2500,
        transition: 'none',
        render: ({ tw }) => (
          <div style={tw('flex w-full h-full relative bg-background')}>
            <div style={{ ...tw('flex flex-col absolute'), left: X, top: 270, width: SAFE_W }}>
              <span style={{ ...tw('font-bold tracking-tighter text-foreground ease-out enter-fade-in-up/0/500'), fontSize: fs(endTitle, SAFE_W, 96, 48, 'font-bold tracking-tighter'), lineHeight: 1 }}>{endTitle}</span>
              <div style={tw('flex flex-col mt-10 gap-4')}>
                {list.map((it, i) => (
                  <div key={i} style={tw(`flex items-center gap-6 ease-out enter-fade-in-left/${150 + i * 90}/450`)}>
                    <div style={{ ...tw('flex rounded-2xl overflow-hidden'), width: 128, height: 160, flexShrink: 0 }}>
                      <img src={shots[i]} style={{ width: 128, height: 160, objectFit: 'cover' }} />
                    </div>
                    <span style={{ ...tw('font-bold text-muted-foreground'), fontSize: 40, width: 56, flexShrink: 0 }}>{i + 1}</span>
                    <span style={{ ...tw('font-bold text-foreground flex-1'), fontSize: fs(it.name, 420, 44, 24, 'font-bold') }}>{it.name}</span>
                    <span style={{ ...tw('font-bold text-foreground'), fontSize: fs(it.price, 160, 44, 24, 'font-bold') }}>{it.price}</span>
                  </div>
                ))}
              </div>
              <div style={tw('flex items-center justify-between mt-8 pt-6 border-t border-border ease-out enter-fade-in/700/400')}>
                <span style={tw('text-4xl text-muted-foreground')}>{n} things</span>
                <span style={{ ...tw('font-bold text-foreground'), fontSize: fs(total, 300, 64, 32, 'font-bold') }}>{total}</span>
              </div>
              <div style={tw('flex items-center gap-6 mt-10 ease-spring enter-zoom-in/900/500')}>
                <div style={tw(`flex items-center gap-3 px-10 py-5 rounded-full bg-${btn}`)}>
                  <span style={{ ...tw(`font-bold text-${btnFg}`), fontSize: fs(cta, 440, 42, 24, 'font-bold') }}>{cta}</span>
                  <svg width="36" height="36" viewBox="0 0 24 24">
                    <path d="M5 12 H18 M13 6 L19 12 L13 18" stroke={c[btnFg]} strokeWidth="2.6" fill="none" strokeLinecap="round" strokeLinejoin="round" />
                  </svg>
                </div>
                <span style={{ ...tw('font-bold text-foreground'), fontSize: fs(handle, 360, 34, 20, 'font-bold') }}>{handle}</span>
              </div>
            </div>
          </div>
        ),
      },
    ],
    { background: 'bg-background', transitionDuration: 0, loop: true }
  );
}
