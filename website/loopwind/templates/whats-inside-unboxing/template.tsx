export const meta = {
  name: 'whats-inside-unboxing',
  description: 'A square unboxing ad: a gift box in your brand colour with your logo on it lifts its lid and the items rise out of it, fly into a labelled grid with each item\'s value, then line up above the struck total value, the bundle price and Shop the kit. Colours come from loopwind.json: background, foreground, muted-foreground, card, primary and primary-foreground',
  type: 'video',
  size: { width: 1080, height: 1080 },
  // 2700 + 3000 + 3000 - 2 x 500 (transition overlaps) = 7700ms
  video: { fps: 30, duration: 7.7 },
  props: {
    brand: 'string?',
    logo: 'string?',
    headline: 'string?',
    kit: 'string?',
    items: { type: 'list', label: 'Items', optional: true, min: 3, max: 4, item: { name: 'string', value: { type: 'number' }, image: 'string' } },
    price: 'number?',
    cta: 'string?',
  },
};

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
// Mix two hex colours (shades of the box come from the brand colour)
function mix(a, b, t) {
  const p = (h) => { const x = String(h).replace('#', ''); const f = x.length === 3 ? x.split('').map((y) => y + y).join('') : x.slice(0, 6); return [0, 2, 4].map((i) => parseInt(f.slice(i, i + 2), 16)); };
  if (!/^#?[0-9a-f]{3,8}$/i.test(String(a)) || !/^#?[0-9a-f]{3,8}$/i.test(String(b))) return a;
  const [A, B] = [p(a), p(b)];
  return '#' + A.map((v, i) => Math.round(v + (B[i] - v) * t).toString(16).padStart(2, '0')).join('');
}

export default function WhatsInsideUnboxing({
  scenes,
  image,
  fit,
  config,
  brand = 'Orbit',
  // Your logo for the box lid and front: a light (white) mark on a transparent PNG reads best on the brand colour
  logo = 'logo.png',
  headline = "What's inside?",
  kit = 'The Desk Starter Kit',
  items = [
    { name: 'Orbit Macro Pad', value: 69, image: 'macro-pad.jpg' },
    { name: 'Bubble Track Mouse', value: 49, image: 'mouse.jpg' },
    { name: 'Cloud Wrist Rest', value: 39, image: 'wrist-rest.jpg' },
    { name: 'Crystal Cable Coil', value: 29, image: 'cable.jpg' },
  ],
  price = 129,
  cta = 'Shop the kit',
}) {
  const list = items.slice(0, 4);
  const shots = list.map((it) => image(it.image));
  const total = list.reduce((s, it) => s + it.value, 0);
  const c = config.colors;
  // Text from props is sized with fit(), so longer languages shrink instead of overflowing
  const fs = (text, width, max, min, className, lines = 1) => fit(text, { width, lines, max, min, className }).fontSize;
  const hl = Math.abs(brightness(c.primary) - brightness(c.background)) > 0.25 ? 'primary' : 'foreground';
  const hlFg = hl === 'primary' ? 'primary-foreground' : 'background';
  const n = list.length;
  const logoSrc = logo ? image(logo) : null;

  const Brand = ({ tw }) => (
    <div style={tw('flex items-center gap-3')}>
      <div style={tw(`flex w-9 h-9 rounded-full bg-${hl} items-center justify-center`)}>
        <div style={tw(`flex w-3 h-3 rounded-full bg-${hlFg}`)} />
      </div>
      <span style={{ ...tw('font-bold tracking-tight text-foreground'), fontSize: fs(brand, 700, 30, 18, 'font-bold tracking-tight') }}>{brand}</span>
    </div>
  );

  const Shot = ({ tw, i, size, className = '', morph = true }) => (
    <div style={{ ...tw(`flex rounded-2xl overflow-hidden bg-card ${morph ? `morph-[item${i}]` : ''} ${className}`), width: size, height: size, boxShadow: '0 16px 36px rgba(0,0,0,0.14)' }}>
      <img src={shots[i]} style={{ width: size, height: size, objectFit: 'cover' }} />
    </div>
  );

  // The box, drawn in perspective: front face, right side and top, all shades of the brand colour
  const BOX = { x: 290, y: 660, w: 440, h: 270, dx: 90, dy: -58 };
  const LID_H = 64;
  const OVER = 12;
  const front = c[hl];
  const side = mix(front, '#000000', 0.22);
  const inside = mix(front, '#000000', 0.55);
  const lidTop = mix(front, '#ffffff', 0.14);
  const P = (pts) => pts.map((q) => q.join(',')).join(' ');
  const BoxLogo = ({ w, h }) =>
    logoSrc ? (
      <img src={logoSrc} style={{ width: w, height: h, objectFit: 'contain' }} />
    ) : (
      <span style={{ fontWeight: 700, color: c[hlFg], fontSize: Math.round(h * 0.7), letterSpacing: -1 }}>{brand}</span>
    );

  return scenes(
    [
      {
        // 1. The lid lifts and the items rise out of the box
        duration: 2700,
        render: ({ tw, frame, split }) => {
          const ms = (frame / 30) * 1000;
          const lid = easeInOut(clamp((ms - 750) / 800));
          const boxIn = easeOut(clamp(ms / 700));
          return (
            <div style={tw('flex w-full h-full relative')}>
              <div style={tw('flex absolute top-16 left-0 w-full justify-center ease-out enter-fade-in/0/600')}>
                <Brand tw={tw} />
              </div>
              <div style={{ ...tw('flex absolute left-0 top-[170px] w-full justify-center font-bold text-foreground tracking-tighter'), fontSize: fs(headline, 940, 96, 44, 'font-bold tracking-tighter'), lineHeight: 1 }}>
                {split(headline, { by: 'words', preset: 'rise', start: 100, stagger: 80, align: 'center' })}
              </div>
              {/* Soft floor shadow */}
              <div style={{ position: 'absolute', display: 'flex', left: BOX.x - 40, top: BOX.y + BOX.h - 30, width: BOX.w + BOX.dx + 90, height: 90, borderRadius: 999, backgroundImage: 'radial-gradient(closest-side, rgba(0,0,0,0.22), rgba(0,0,0,0))', opacity: boxIn }} />
              {/* The open top: the dark inside of the box (painted first, items rise out of it) */}
              <svg width="1080" height="1080" style={{ position: 'absolute', left: 0, top: 0, opacity: boxIn, transform: `translateY(${(1 - boxIn) * 50}px)` }}>
                <polygon points={P([[BOX.x, BOX.y], [BOX.x + BOX.w, BOX.y], [BOX.x + BOX.w + BOX.dx, BOX.y + BOX.dy], [BOX.x + BOX.dx, BOX.y + BOX.dy]])} fill={inside} />
              </svg>
              {/* Items: rise out of the box, then fan out above it */}
              {list.map((_, i) => {
                const t = easeOut(clamp((ms - 1250 - i * 130) / 750));
                const size = 160;
                const x0 = BOX.x + (BOX.w + BOX.dx) / 2 - size / 2;
                const x1 = 540 - (n * size + (n - 1) * 24) / 2 + i * (size + 24);
                const y0 = BOX.y + 20;
                const y1 = 400 - (i % 2) * 34;
                return (
                  <div key={i} style={{ display: 'flex', position: 'absolute', left: x0 + (x1 - x0) * t, top: y0 + (y1 - y0) * t, opacity: t > 0 ? 1 : 0, transform: `rotate(${(1 - t) * (i % 2 ? 8 : -8)}deg)` }}>
                    <Shot tw={tw} i={i} size={size} />
                  </div>
                );
              })}
              {/* Front and side faces cover the items until they clear the rim */}
              <svg width="1080" height="1080" style={{ position: 'absolute', left: 0, top: 0, opacity: boxIn, transform: `translateY(${(1 - boxIn) * 50}px)` }}>
                <defs>
                  <linearGradient id="sheen" x1="0" y1="0" x2="1" y2="1">
                    <stop offset="0" stopColor="#ffffff" stopOpacity="0.16" />
                    <stop offset="0.6" stopColor="#ffffff" stopOpacity="0" />
                  </linearGradient>
                </defs>
                <polygon points={P([[BOX.x + BOX.w, BOX.y], [BOX.x + BOX.w + BOX.dx, BOX.y + BOX.dy], [BOX.x + BOX.w + BOX.dx, BOX.y + BOX.dy + BOX.h], [BOX.x + BOX.w, BOX.y + BOX.h]])} fill={side} />
                <rect x={BOX.x} y={BOX.y} width={BOX.w} height={BOX.h} fill={front} />
                <rect x={BOX.x} y={BOX.y} width={BOX.w} height={BOX.h} fill="url(#sheen)" />
              </svg>
              {/* Logo printed on the front */}
              <div style={{ display: 'flex', position: 'absolute', left: BOX.x, top: BOX.y + LID_H - 10, width: BOX.w, height: BOX.h - LID_H + 10, alignItems: 'center', justifyContent: 'center', opacity: boxIn, transform: `translateY(${(1 - boxIn) * 50}px)` }}>
                <BoxLogo w={BOX.w * 0.5} h={64} />
              </div>
              {/* Lid: closed at first, then it lifts, tips back and slides away to the right */}
              <div
                style={{
                  display: 'flex',
                  position: 'absolute',
                  left: 0,
                  top: 0,
                  width: 1080,
                  height: 1080,
                  opacity: boxIn * (1 - clamp((lid - 0.75) / 0.25)),
                  transform: `translate(${lid * 330}px, ${(1 - boxIn) * 50 - lid * 260}px) rotate(${lid * 16}deg)`,
                  transformOrigin: `${BOX.x + BOX.w / 2}px ${BOX.y}px`,
                }}
              >
                <svg width="1080" height="1080" style={{ position: 'absolute', left: 0, top: 0 }}>
                  <polygon points={P([[BOX.x - OVER, BOX.y - 8], [BOX.x + BOX.w + OVER, BOX.y - 8], [BOX.x + BOX.w + OVER + BOX.dx, BOX.y - 8 + BOX.dy], [BOX.x - OVER + BOX.dx, BOX.y - 8 + BOX.dy]])} fill={lidTop} />
                  <polygon points={P([[BOX.x + BOX.w + OVER, BOX.y - 8], [BOX.x + BOX.w + OVER + BOX.dx, BOX.y - 8 + BOX.dy], [BOX.x + BOX.w + OVER + BOX.dx, BOX.y - 8 + BOX.dy + LID_H], [BOX.x + BOX.w + OVER, BOX.y - 8 + LID_H]])} fill={mix(side, '#000000', 0.08)} />
                  <rect x={BOX.x - OVER} y={BOX.y - 8} width={BOX.w + 2 * OVER} height={LID_H} fill={mix(front, '#000000', 0.06)} />
                  {/* the lid's shadow on the box front */}
                  <rect x={BOX.x} y={BOX.y - 8 + LID_H} width={BOX.w} height={10} fill="#000000" opacity="0.12" />
                </svg>
                {/* Logo on the lid top, skewed onto its plane */}
                <div style={{ display: 'flex', position: 'absolute', left: BOX.x + BOX.dx / 2 + BOX.w / 2 - 80, top: BOX.y - 8 + BOX.dy / 2 - 16, width: 160, height: 32, alignItems: 'center', justifyContent: 'center', transform: `skewX(${(-Math.atan2(BOX.dx, -BOX.dy) * 180) / Math.PI}deg) scaleY(0.7)`, opacity: 0.55 }}>
                  <BoxLogo w={150} h={30} />
                </div>
              </div>
            </div>
          );
        },
      },
      {
        // 2. The items land in a labelled grid
        duration: 3000,
        render: ({ tw }) => (
          <div style={tw('flex flex-col w-full h-full items-center relative')}>
            <div style={tw('flex absolute top-16')}>
              <Brand tw={tw} />
            </div>
            <div style={{ ...tw('flex justify-center absolute top-[180px] ease-out enter-fade-in-up/100/700'), width: 940 }}>
              <span style={fit(kit, { lines: 1, max: 72, min: 40, width: 940, className: 'font-bold tracking-tight text-foreground' })}>{kit}</span>
            </div>
            <div style={{ ...tw('flex flex-wrap absolute top-[320px]'), left: 90, width: 900, gap: 30 }}>
              {list.map((it, i) => (
                <div key={i} style={{ ...tw('flex items-center rounded-3xl bg-card p-5'), width: 435, height: 250, boxShadow: '0 16px 40px rgba(0,0,0,0.08)' }}>
                  <Shot tw={tw} i={i} size={170} />
                  <div style={tw(`flex flex-col ml-6 ease-out enter-fade-in-up/${450 + i * 100}/600`)}>
                    <span style={{ ...fit(it.name, { lines: 2, max: 30, min: 22, width: 200, className: 'font-bold leading-tight text-card-foreground' }) }}>{it.name}</span>
                    <span style={tw('text-2xl text-muted-foreground mt-2')}>{money(it.value)} value</span>
                  </div>
                </div>
              ))}
            </div>
          </div>
        ),
      },
      {
        // 3. Total value struck, bundle price, CTA
        duration: 3000,
        render: ({ tw }) => (
          <div style={tw('flex flex-col w-full h-full items-center relative')}>
            <div style={tw('flex absolute top-16')}>
              <Brand tw={tw} />
            </div>
            <div style={tw('flex absolute top-[180px] gap-6')}>
              {list.map((_, i) => (
                <Shot key={i} tw={tw} i={i} size={180} morph={false} className={`ease-out enter-fade-in-up/${i * 80}/700`} />
              ))}
            </div>
            <div style={tw('flex items-center gap-4 absolute top-[450px] ease-out enter-fade-in-up/200/700')}>
              <span style={tw('text-4xl text-muted-foreground')}>{n} items worth</span>
              <span style={{ ...tw('text-4xl font-bold text-muted-foreground'), textDecoration: 'line-through' }}>{money(total)}</span>
            </div>
            <div style={tw('flex items-end gap-5 absolute top-[530px] ease-out enter-fade-in-up/350/800')}>
              <span style={{ ...tw('font-bold text-foreground tracking-tighter'), fontSize: 150, lineHeight: 1 }}>{money(price)}</span>
            </div>
            <span style={tw(`flex absolute top-[710px] text-4xl font-bold text-${hl} ease-out enter-fade-in/600/600`)}>You save {money(total - price)}</span>
            <div style={tw(`flex items-center gap-3 px-12 py-6 rounded-full bg-${hl} absolute top-[820px] ease-out enter-fade-in-up/700/700`)}>
              <span style={{ ...tw(`font-bold text-${hlFg}`), fontSize: fs(cta, 760, 36, 22, 'font-bold') }}>{cta}</span>
              <svg width="34" height="34" viewBox="0 0 24 24">
                <path d="M5 12 H18 M13 6 L19 12 L13 18" stroke={c[hlFg]} strokeWidth="2.6" fill="none" strokeLinecap="round" strokeLinejoin="round" />
              </svg>
            </div>
          </div>
        ),
      },
    ],
    { background: 'bg-background', transition: 'fade', transitionDuration: 500, loop: true }
  );
}
