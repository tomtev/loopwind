export const meta = {
  name: 'behind-the-scenes-made-by',
  description: "A 9:16 handmade story: a photo of each step drops in like a polaroid, a stitched thread sews from one to the next with a needle leading, then the maker's signature writes itself in next to their name and a shop button.",
  type: 'video',
  size: { width: 1080, height: 1920 },
  video: { fps: 30, duration: 9 },
  props: {
    brand: 'string?',
    headline: 'string?',
    steps: { type: 'list', label: 'Steps', optional: true, min: 4, max: 4, item: { title: 'string', photo: 'string' } },
    maker: 'string?',
    cta: 'string?',
  },
};

const W = 1080;
const CARD_W = 380;
const PH = 340;
const CARD_H = PH + 20 + 76;
// where each polaroid lands, and its tilt
const SPOTS = [
  { x: 70, y: 560, r: -5 },
  { x: 510, y: 650, r: 4 },
  { x: 100, y: 990, r: 3 },
  { x: 530, y: 1070, r: -4 },
];
const DEAL = 800; // first card
const GAP_MS = 520; // between cards
const STITCH = [1500, 4300];
const SIGN = [4600, 6000];
const OUT = 8300;

function brightness(color) {
  const h = String(color || '').replace('#', '');
  if (!/^[0-9a-f]{6}/i.test(h)) return 1;
  const [r, g, b] = [0, 2, 4].map((i) => parseInt(h.slice(i, i + 2), 16) / 255);
  return 0.299 * r + 0.587 * g + 0.114 * b;
}
const clamp = (x) => Math.max(0, Math.min(1, x));
const easeOut = (t) => 1 - Math.pow(1 - clamp(t), 3);
const easeInOut = (t) => {
  const x = clamp(t);
  return x < 0.5 ? 4 * x * x * x : 1 - Math.pow(-2 * x + 2, 3) / 2;
};
const back = (t) => {
  const x = clamp(t);
  const c1 = 1.4;
  return 1 + (c1 + 1) * Math.pow(x - 1, 3) + c1 * Math.pow(x - 1, 2);
};

// The thread: a smooth curve through the card centres, sampled into points
function threadPoints() {
  const cs = SPOTS.map((s) => [s.x + CARD_W / 2, s.y + CARD_H / 2 - 20]);
  const pts = [];
  for (let i = 0; i < cs.length - 1; i++) {
    const [x0, y0] = cs[i];
    const [x1, y1] = cs[i + 1];
    // bow each segment out sideways a little, like a loose thread
    const mx = (x0 + x1) / 2 + (i % 2 ? -90 : 90);
    const my = (y0 + y1) / 2 + 60;
    for (let k = 0; k < 40; k++) {
      const t = k / 40;
      pts.push([(1 - t) * (1 - t) * x0 + 2 * (1 - t) * t * mx + t * t * x1, (1 - t) * (1 - t) * y0 + 2 * (1 - t) * t * my + t * t * y1]);
    }
  }
  pts.push(cs[cs.length - 1]);
  return pts;
}
const THREAD = threadPoints();

// A handwritten-looking signature line on a 420 × 120 box
const SIGNATURE =
  'M12 86 C30 30 52 18 58 46 C64 74 44 98 36 84 C30 72 62 54 84 62 C100 68 98 92 112 84 C126 76 128 52 140 58 C150 64 140 90 156 86 C170 82 176 50 190 56 C202 62 194 88 210 86 C228 84 232 40 252 30 C266 24 262 70 256 90 C252 104 270 96 284 74 C296 56 306 60 312 76 C318 92 330 90 344 72 C356 58 372 60 404 52';

export default function BehindTheScenesMadeBy({
  tw,
  fit,
  image,
  config,
  frame,
  brand = 'Atelier Rowan',
  headline = 'Handmade in Lisbon.',
  steps = [
    { title: 'Cut from a single hide', photo: 'card-holder.jpg' },
    { title: 'Stitched by hand', photo: 'key-fob.jpg' },
    { title: 'Edges polished', photo: 'coin-pouch.jpg' },
    { title: 'Built to age well', photo: 'woven-belt.jpg' },
  ],
  maker = 'Marta, leatherworker',
  cta = 'Visit the studio',
}) {
  const c = config.colors;
  const ms = (frame / 30) * 1000;
  const hl = Math.abs(brightness(c.primary) - brightness(c.background)) > 0.25 ? 'primary' : 'foreground';
  const hlFg = hl === 'primary' ? 'primary-foreground' : 'background';
  const list = steps.slice(0, 4);
  const out = 1 - easeOut((ms - OUT) / 600);
  const head = easeOut((ms - 100) / 700);
  const capSize = Math.min(...list.map((s) => fit(s.title, { width: CARD_W - 40, lines: 1, max: 30, min: 18, className: 'font-bold' }).fontSize));

  // Thread progress: how many sample points are drawn
  const stitchT = easeInOut((ms - STITCH[0]) / (STITCH[1] - STITCH[0]));
  const shown = Math.max(0, Math.floor(stitchT * (THREAD.length - 1)));
  const pts = THREAD.slice(0, shown + 1);
  const tip = pts[pts.length - 1];
  const signT = easeInOut((ms - SIGN[0]) / (SIGN[1] - SIGN[0]));

  return (
    <div style={tw('flex w-full h-full bg-background relative overflow-hidden')}>
      <div style={{ display: 'flex', position: 'absolute', left: 0, top: 0, width: W, height: 1920, opacity: out }}>
        {/* Headline */}
        <div style={{ ...tw('flex flex-col absolute'), left: 70, top: 190, width: 880, opacity: head, transform: `translateY(${(1 - head) * 24}px)` }}>
          <span style={fit(brand, { width: 600, lines: 1, max: 30, min: 18, className: 'font-bold tracking-tight text-muted-foreground' })}>{brand}</span>
          <span style={fit(headline, { width: 880, lines: 2, max: 100, min: 52, className: 'font-bold tracking-tighter text-foreground leading-none mt-3' })}>{headline}</span>
        </div>

        {/* Polaroids, dealt one by one from the bottom right */}
        {list.map((s, i) => {
          const spot = SPOTS[i];
          const t = easeOut((ms - DEAL - i * GAP_MS) / 650);
          const settle = back((ms - DEAL - i * GAP_MS) / 650);
          if (t <= 0) return null;
          const x = spot.x + (1 - t) * (W - spot.x + 200);
          const y = spot.y + (1 - t) * 700;
          const rot = spot.r + (1 - settle) * 28;
          return (
            <div
              key={i}
              style={{
                ...tw('flex flex-col absolute rounded-lg bg-card'),
                left: x,
                top: y,
                width: CARD_W,
                height: CARD_H,
                padding: 20,
                transform: `rotate(${rot}deg)`,
                boxShadow: '0 24px 50px rgba(0,0,0,0.20)',
              }}
            >
              <img src={image(s.photo)} style={{ width: PH, height: PH, objectFit: 'cover', borderRadius: 4 }} />
              <div style={tw('flex flex-1 items-center gap-3')}>
                <span style={{ ...tw(`font-bold text-${hl}`), fontSize: capSize }}>{i + 1}</span>
                <span style={{ ...tw('font-bold text-card-foreground'), fontSize: capSize, whiteSpace: 'nowrap' }}>{s.title}</span>
              </div>
            </div>
          );
        })}

        {/* The thread: a stitched line sewing itself from card to card, with the needle at its tip */}
        {pts.length > 1 && (
          <svg width={W} height={1920} style={{ position: 'absolute', left: 0, top: 0 }}>
            <polyline points={pts.map((p) => p.join(',')).join(' ')} stroke={c[hl]} strokeWidth="6" fill="none" strokeLinecap="round" strokeDasharray="18 14" />
            {ms < STITCH[1] + 200 && (
              <g transform={`translate(${tip[0]} ${tip[1]}) rotate(${(() => {
                const a = pts[Math.max(0, pts.length - 3)];
                return (Math.atan2(tip[1] - a[1], tip[0] - a[0]) * 180) / Math.PI;
              })()})`}>
                {/* needle */}
                <path d="M-46 0 L8 0" stroke={c.foreground} strokeWidth="5" strokeLinecap="round" />
                <circle cx="-38" cy="0" r="3.5" fill={c.background} />
              </g>
            )}
          </svg>
        )}

        {/* Signature and CTA */}
        {(() => {
          const t = easeOut((ms - SIGN[0] + 300) / 500);
          const btn = easeOut((ms - SIGN[1] + 200) / 600);
          return (
            <div style={{ ...tw('flex flex-col absolute'), left: 70, top: 1545, width: 880, opacity: t }}>
              <div style={tw('flex items-end justify-between')}>
                <div style={tw('flex flex-col')}>
                  <svg width="420" height="120" viewBox="0 0 420 120">
                    <path d={SIGNATURE} stroke={c.foreground} strokeWidth="5" fill="none" strokeLinecap="round" strokeLinejoin="round" strokeDasharray="1300 1300" strokeDashoffset={1300 * (1 - signT)} />
                  </svg>
                  <span style={fit(maker, { width: 440, lines: 1, max: 30, min: 18, className: 'text-muted-foreground mt-1' })}>{maker}</span>
                </div>
                <div style={{ ...tw(`flex items-center gap-3 px-9 py-5 rounded-full bg-${hl}`), opacity: btn, transform: `translateY(${(1 - btn) * 20}px)` }}>
                  <span style={fit(cta, { width: 320, lines: 1, max: 30, min: 18, className: `font-bold text-${hlFg}` })}>{cta}</span>
                  <svg width="26" height="26" viewBox="0 0 24 24">
                    <path d="M5 12 H18 M13 6 L19 12 L13 18" stroke={c[hlFg]} strokeWidth="2.6" fill="none" strokeLinecap="round" strokeLinejoin="round" />
                  </svg>
                </div>
              </div>
            </div>
          );
        })()}
      </div>
    </div>
  );
}
