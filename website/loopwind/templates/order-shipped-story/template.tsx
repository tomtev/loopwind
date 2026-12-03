export const meta = {
  name: 'order-shipped-story',
  description: 'A personal shipping update for Stories: "{name}, your order is on its way" rises in, a package travels along a route line from the warehouse towards their home while the status steps fill and the arrival day lands, then the order card with a Track your package button. Colours come from loopwind.json: background, foreground, primary, primary-foreground, card, muted-foreground and border',
  type: 'video',
  size: { width: 1080, height: 1920 },
  // 2400 + 3400 + 2800 - 2 x 500 (transition overlaps) = 7600ms
  video: { fps: 30, duration: 7.6 },
  props: {
    name: 'string?',
    brand: 'string?',
    order: 'string?',
    from: 'string?',
    to: 'string?',
    eta: 'string?',
    product: 'string?',
    photo: 'string?',
    tracking: 'string?',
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

const clamp = (x) => Math.max(0, Math.min(1, x));
const easeInOut = (t) => (t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2);

// The route: one cubic bezier inside a 920x620 map box
const MAP = { w: 920, h: 620 };
const P = [[90, 520], [300, 40], [560, 660], [830, 110]];
const ROUTE = `M ${P[0].join(' ')} C ${P[1].join(' ')}, ${P[2].join(' ')}, ${P[3].join(' ')}`;
function bez(t) {
  const u = 1 - t;
  const k = [u * u * u, 3 * u * u * t, 3 * u * t * t, t * t * t];
  return [0, 1].map((d) => k.reduce((s, kk, i) => s + kk * P[i][d], 0));
}
// Arc-length table so the package moves at an even speed and matches the drawn progress
const SAMPLES = (() => {
  const pts = [];
  let len = 0;
  let prev = bez(0);
  for (let i = 0; i <= 200; i++) {
    const p = bez(i / 200);
    len += Math.hypot(p[0] - prev[0], p[1] - prev[1]);
    pts.push({ p, len });
    prev = p;
  }
  return pts;
})();
const LENGTH = SAMPLES[SAMPLES.length - 1].len;
function at(f) {
  const target = f * LENGTH;
  const s = SAMPLES.find((x) => x.len >= target) || SAMPLES[SAMPLES.length - 1];
  return s.p;
}

const STEPS = ['Ordered', 'Packed', 'Shipped', 'Delivered'];
const TRAVEL = 0.74;

export default function OrderShippedStory({
  scenes,
  image,
  fit,
  config,
  name = 'Sofia',
  brand = 'Northwind',
  order = 'Order #20931',
  from = 'Oslo warehouse',
  to = 'Your door',
  eta = 'Arrives Thursday',
  product = 'Cloud Wrist Rest Set',
  photo = 'wrist-rest.jpg',
  tracking = 'Tracking NW 4471 2093',
  cta = 'Track your package',
}) {
  const c = config.colors;
  // Text from props is sized with fit(), so longer languages shrink instead of overflowing
  const fs = (text, width, max, min, className, lines = 1) => fit(text, { width, lines, max, min, className }).fontSize;
  const hl = Math.abs(brightness(c.primary) - brightness(c.background)) > 0.25 ? 'primary' : 'foreground';
  const src = image(photo);

  const Brand = ({ tw }) => (
    <div style={tw('flex items-center justify-between absolute left-20 right-20 top-[260px]')}>
      <span style={{ ...tw('font-bold tracking-tight text-foreground'), fontSize: fs(brand, 500, 36, 20, 'font-bold tracking-tight') }}>{brand}</span>
      <span style={{ ...tw('text-muted-foreground'), fontSize: fs(order, 400, 30, 18, '') }}>{order}</span>
    </div>
  );

  const Package = ({ size }) => (
    <svg width={size} height={size} viewBox="0 0 48 48">
      <path d="M24 4 L42 13 V35 L24 44 L6 35 V13 Z" fill={c[hl]} />
      <path d="M6 13 L24 22 L42 13 M24 22 V44" stroke={c[hl === 'primary' ? 'primary-foreground' : 'background']} strokeWidth="2.6" fill="none" strokeLinejoin="round" />
    </svg>
  );

  return scenes(
    [
      {
        // 1. The personal headline
        duration: 2400,
        render: ({ tw, split }) => (
          <div style={tw('flex flex-col w-full h-full px-20 relative')}>
            <div style={tw('flex absolute inset-0 enter-fade-in/0/600')}>
              <Brand tw={tw} />
            </div>
            <div style={{ ...tw('flex flex-col absolute left-20'), top: 640, width: 920 }}>
              <div style={{ ...tw('flex'), width: 920, height: 190 }}>
                <div style={{ ...fit(`${name},`, { width: 920, lines: 1, max: 190, min: 80, className: `font-bold tracking-tighter text-${hl} leading-none` }), display: 'flex' }}>
                  {split(`${name},`, { by: 'chars', preset: 'rise', start: 150, stagger: 45 })}
                </div>
              </div>
              <span style={{ ...tw('font-bold tracking-tight text-foreground mt-4 enter-fade-in-up/550/800'), fontSize: 104, lineHeight: 1.02 }}>your order is on its way.</span>
            </div>
          </div>
        ),
      },
      {
        // 2. The package travels the route; status steps fill; arrival day lands
        duration: 3400,
        render: ({ tw, frame }) => {
          const ms = (frame / 30) * 1000;
          const f = TRAVEL * easeInOut(clamp((ms - 300) / 2300));
          const [px, py] = at(f);
          const done = (i) => (i < 2 ? 1 : i === 2 ? clamp((ms - 1800) / 400) : 0);
          return (
            <div style={tw('flex flex-col w-full h-full px-20 relative')}>
              <Brand tw={tw} />
              <div style={{ ...tw('flex absolute left-20 enter-fade-in-up/0/700'), top: 380, width: 920, height: 80 }}>
                <span style={fit(`${name},`, { lines: 1, max: 72, min: 40, className: `font-bold tracking-tight text-${hl} leading-none` })}>{name},</span>
              </div>
              <span style={{ ...tw('absolute left-20 font-bold tracking-tight text-foreground enter-fade-in-up/80/700'), top: 462, fontSize: 64, lineHeight: 1 }}>it's on its way.</span>

              {/* Route map */}
              <div style={{ ...tw('flex absolute left-20 enter-fade-in/0/600'), top: 600, width: MAP.w, height: MAP.h }}>
                <svg width={MAP.w} height={MAP.h} viewBox={`0 0 ${MAP.w} ${MAP.h}`} style={{ position: 'absolute', left: 0, top: 0 }}>
                  <path d={ROUTE} stroke={c.border} strokeWidth="6" fill="none" strokeDasharray="2 16" strokeLinecap="round" />
                  <path d={ROUTE} stroke={c[hl]} strokeWidth="8" fill="none" strokeLinecap="round" strokeDasharray={`${LENGTH}`} strokeDashoffset={LENGTH * (1 - f)} />
                  <circle cx={P[0][0]} cy={P[0][1]} r="14" fill={c[hl]} />
                  <circle cx={P[3][0]} cy={P[3][1]} r="16" fill={c.background} stroke={c.foreground} strokeWidth="5" />
                </svg>
                <div style={{ ...tw('flex absolute'), left: px - 40, top: py - 40, width: 80, height: 80 }}>
                  <Package size={80} />
                </div>
                <span style={{ ...tw('absolute text-muted-foreground'), left: P[0][0] - 20, top: P[0][1] + 34, fontSize: fs(from, 420, 30, 18, '') }}>{from}</span>
                <span style={{ ...tw('absolute font-bold text-foreground'), left: P[3][0] - 170, top: P[3][1] - 90, fontSize: fs(to, 300, 30, 18, 'font-bold') }}>{to}</span>
              </div>

              {/* Status steps */}
              <div style={{ ...tw('flex absolute left-20 items-start enter-fade-in-up/400/700'), top: 1270, width: 920 }}>
                {STEPS.map((s, i) => (
                  <div key={i} style={{ ...tw('flex flex-col'), width: 230 }}>
                    <div style={{ ...tw('flex rounded-full bg-border'), width: 214, height: 8 }}>
                      <div style={{ ...tw(`flex rounded-full bg-${hl}`), width: 214 * done(i), height: 8 }} />
                    </div>
                    <span style={tw(`text-3xl mt-4 ${done(i) > 0.5 ? 'font-bold text-foreground' : 'text-muted-foreground'}`)}>{s}</span>
                  </div>
                ))}
              </div>
              <span style={{ ...tw('absolute left-20 font-bold tracking-tight text-foreground ease-out enter-fade-in-up/2100/800'), top: 1410, fontSize: fs(eta, 920, 88, 40, 'font-bold tracking-tight'), lineHeight: 1 }}>{eta}</span>
            </div>
          );
        },
      },
      {
        // 3. The order card and the tracking CTA
        duration: 2800,
        render: ({ tw }) => (
          <div style={tw('flex flex-col w-full h-full px-20 relative')}>
            <Brand tw={tw} />
            <div style={{ ...tw('flex flex-col absolute left-20 rounded-[48px] bg-card overflow-hidden enter-fade-in-up/0/800'), top: 420, width: 920, boxShadow: '0 30px 70px rgba(0,0,0,0.12)' }}>
              <img src={src} style={{ width: 920, height: 620, objectFit: 'cover' }} />
              <div style={tw('flex flex-col px-14 py-12')}>
                <span style={fit(product, { width: 812, lines: 1, max: 60, min: 36, className: 'font-bold tracking-tight text-card-foreground' })}>{product}</span>
                <span style={{ ...tw('text-muted-foreground mt-3'), fontSize: fs(`${eta} · ${tracking}`, 812, 30, 18, '') }}>{eta} · {tracking}</span>
              </div>
            </div>
            <div style={{ ...tw(`flex absolute left-20 items-center justify-center gap-5 rounded-full bg-${hl} ease-spring enter-zoom-in/500/700`), top: 1330, width: 920, height: 130 }}>
              <span style={{ ...tw(`font-bold text-${hl === 'primary' ? 'primary-foreground' : 'background'}`), fontSize: fs(cta, 760, 48, 24, 'font-bold') }}>{cta}</span>
              <svg width="44" height="44" viewBox="0 0 24 24">
                <path d="M5 12 H18 M13 6 L19 12 L13 18" stroke={c[hl === 'primary' ? 'primary-foreground' : 'background']} strokeWidth="2.6" fill="none" strokeLinecap="round" strokeLinejoin="round" />
              </svg>
            </div>
            <span style={{ ...tw('absolute left-20 text-3xl text-muted-foreground enter-fade-in/800/600'), top: 1500 }}>Questions? Just reply to this message.</span>
          </div>
        ),
      },
    ],
    { background: 'bg-background', transition: 'fade', transitionDuration: 500, loop: true }
  );
}
