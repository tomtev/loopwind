export const meta = {
  name: 'fathers-day-feed',
  description: "A square Father's Day ad built on a tape measure: the tape pulls out across the frame with your line printed on it, each gift drops onto it with a bounce as the hook goes by, the button arrives, then the tape snaps back into its case and the frame clears for the loop.",
  type: 'video',
  size: { width: 1080, height: 1080 },
  video: { fps: 30, duration: 7 },
  props: {
    brand: 'string?',
    headline: 'string?',
    tapeText: 'string?',
    products: { type: 'list', label: 'Gifts', optional: true, min: 3, max: 3, item: { name: 'string', price: 'string', image: 'string' } },
    cta: 'string?',
    note: 'string?',
  },
};

const W = 1080;
const FPS = 30;
const D = 7000;

function brightness(color) {
  const h = String(color || '').replace('#', '');
  if (!/^[0-9a-f]{3}([0-9a-f]{3})?$/i.test(h)) return 1;
  const f = h.length === 3 ? h.split('').map((x) => x + x).join('') : h;
  const [r, g, b] = [0, 2, 4].map((i) => parseInt(f.slice(i, i + 2), 16) / 255);
  return 0.299 * r + 0.587 * g + 0.114 * b;
}
const clamp = (x) => Math.max(0, Math.min(1, x));
const easeOut = (t) => 1 - Math.pow(1 - clamp(t), 3);
const easeIn = (t) => Math.pow(clamp(t), 3);
const easeBack = (t) => {
  const x = clamp(t);
  return 1 + 2.70158 * Math.pow(x - 1, 3) + 1.70158 * Math.pow(x - 1, 2);
};
function bounce(t) {
  let x = clamp(t);
  const n = 7.5625;
  const d = 2.75;
  if (x < 1 / d) return n * x * x;
  if (x < 2 / d) return n * (x -= 1.5 / d) * x + 0.75;
  if (x < 2.5 / d) return n * (x -= 2.25 / d) * x + 0.9375;
  return n * (x -= 2.625 / d) * x + 0.984375;
}

const CASE = { x: 40, y: 732, s: 200 };
const TAPE_Y = 802;
const TAPE_H = 96;
const START = CASE.x + CASE.s - 20; // where the tape leaves the case
const END = 1040;
const SLOTS = [340, 615, 890]; // product centres along the tape

export default function FathersDayFeed({
  tw,
  fit,
  image,
  config,
  frame,
  brand = 'Timber & Thread',
  headline = 'Gifts cut to measure.',
  tapeText = "Dad's day · June 15",
  products = [
    { name: 'Braided Leather Belt', price: '$56', image: 'woven-belt.jpg' },
    { name: 'Steel Mesh Strap', price: '$42', image: 'mesh-band.jpg' },
    { name: 'Oiled Canvas Cap', price: '$36', image: 'waxed-cap.jpg' },
  ],
  cta = 'Find his gift',
  note = 'Leather pieces engraved free',
}) {
  const c = config.colors;
  const fs = (text, width, max, min, className, lines = 1) => fit(text, { width, lines, max, min, className }).fontSize;
  const hl = Math.abs(brightness(c.primary) - brightness(c.background)) > 0.25 ? 'primary' : 'foreground';
  const hlFg = hl === 'primary' ? 'primary-foreground' : 'background';
  const ms = (frame / FPS) * 1000;

  // The tape: pulls out, holds, then snaps back with a little overshoot
  const pullOut = easeOut((ms - 500) / 1300);
  const snap = easeIn((ms - 6000) / 380);
  const ext = pullOut * (1 - snap);
  const end = START + (END - START) * ext;
  const caseIn = easeBack(ms / 500) * (1 - clamp((ms - 6550) / 400));
  const shake = ms > 6380 && ms < 6600 ? Math.sin((ms - 6380) / 18) * 6 * (1 - (ms - 6380) / 220) : 0;

  // Ticks printed on the tape, measured from the hook
  const ticks = [];
  for (let d = 0; d < END - START + 40; d += 20) {
    const x = end - d;
    if (x < START) break;
    const major = d % 100 === 0;
    ticks.push(<line key={`t${d}`} x1={x} y1={TAPE_Y} x2={x} y2={TAPE_Y + (major ? 34 : d % 50 === 0 ? 24 : 14)} stroke={c['accent-foreground']} strokeWidth={major ? 3 : 2} />);
    if (major && d > 0) ticks.push(<text key={`n${d}`} x={x + 6} y={TAPE_Y + 56} fontSize="20" fontWeight="700" fill={c['accent-foreground']}>{d / 100}</text>);
  }
  const textSize = fs(tapeText, 560, 34, 18, 'font-bold');

  const words = headline.split(' ');
  // One line when it fits at a good size; otherwise two balanced lines (no lone word on line two)
  const one = fs(headline, 960, 104, 64, 'font-bold tracking-tighter');
  const twoLines = one <= 64;
  const headSize = twoLines ? fs(headline, 720, 96, 44, 'font-bold tracking-tighter', 2) : one;
  const gone = 1 - clamp((ms - 5800) / 260);
  const ctaIn = easeBack((ms - 2800) / 650) * gone;

  return (
    <div style={tw('flex w-full h-full relative overflow-hidden bg-background')}>
      <span style={{ ...tw('absolute font-bold tracking-tight text-foreground'), left: 60, top: 70, fontSize: fs(brand, 500, 28, 18, 'font-bold tracking-tight'), opacity: easeOut((ms - 200) / 500) * gone }}>{brand}</span>
      <div style={{ ...tw('flex flex-wrap absolute'), left: 60, top: 140, width: twoLines ? 720 : 1000, columnGap: headSize * 0.25 }}>
        {words.map((w, i) => {
          const t = easeOut((ms - 300 - i * 90) / 600) * gone;
          return (
            <span key={i} style={{ ...tw('font-bold tracking-tighter text-foreground'), fontSize: headSize, lineHeight: 1.04, opacity: t, transform: `translateY(${(1 - t) * 30}px)` }}>{w}</span>
          );
        })}
      </div>

      {/* Gifts drop onto the tape as the hook passes them */}
      {products.slice(0, 3).map((p, i) => {
        const at = 500 + 1300 * Math.min(0.95, (SLOTS[i] + 120 - START) / (END - START)) + 80;
        const t = bounce((ms - at) / 750);
        const visible = ms > at ? 1 : 0;
        const lift = (1 - gone) * -40;
        const size = 255;
        return (
          <div key={i} style={{ ...tw('flex flex-col absolute items-center'), left: SLOTS[i] - 132, top: TAPE_Y - size * 1.24 - 100 + (1 - t) * -320 + lift, width: 265, opacity: visible * clamp((ms - at) / 120) * gone, transform: `rotate(${(1 - t) * (i % 2 ? 14 : -12)}deg)` }}>
            <div style={{ ...tw('flex rounded-3xl overflow-hidden bg-card'), width: size, height: size * 1.24, boxShadow: '0 18px 30px rgba(0,0,0,0.18)' }}>
              <img src={image(p.image)} style={{ width: size, height: size * 1.25, objectFit: 'cover' }} />
            </div>
            <span style={{ ...tw('font-bold text-foreground mt-3 text-center'), fontSize: fs(p.name, 260, 25, 15, 'font-bold') }}>{p.name}</span>
            <span style={{ ...tw(`font-bold text-${hl}`), fontSize: 24 }}>{p.price}</span>
          </div>
        );
      })}

      {/* Tape */}
      <svg width={W} height={1080} viewBox={`0 0 ${W} 1080`} style={{ position: 'absolute', left: 0, top: 0, opacity: clamp(caseIn * 3) }}>
        <defs>
          <clipPath id="tape">
            <rect x={START} y={TAPE_Y} width={Math.max(0, end - START)} height={TAPE_H} />
          </clipPath>
        </defs>
        <rect x={START} y={TAPE_Y} width={Math.max(0, end - START)} height={TAPE_H} fill={c.accent} />
        <g clipPath="url(#tape)">
          {ticks}
          <text x={end - 130} y={TAPE_Y + 84} fontSize={textSize} fontWeight="700" fill={c['accent-foreground']} textAnchor="end">{tapeText}</text>
        </g>
        {/* The hook at the end */}
        <rect x={end - 4} y={TAPE_Y - 14} width={16} height={TAPE_H + 28} rx="4" fill={c.foreground} />
        {/* Shadow under the tape */}
        <rect x={START} y={TAPE_Y + TAPE_H} width={Math.max(0, end - START)} height="8" fill="#000000" opacity="0.08" />
      </svg>

      {/* Case */}
      <div style={{ display: 'flex', position: 'absolute', left: CASE.x + shake, top: CASE.y, width: CASE.s, height: CASE.s, transform: `scale(${Math.max(0, caseIn)}) rotate(${-4 + shake * 0.6}deg)` }}>
        <svg width={CASE.s} height={CASE.s} viewBox="0 0 200 200">
          <rect x="0" y="0" width="200" height="200" rx="54" fill={c[hl]} />
          <circle cx="100" cy="100" r="54" fill={c[hlFg]} opacity="0.22" />
          <circle cx="100" cy="100" r="18" fill={c[hlFg]} />
          <rect x="150" y="66" width="50" height="22" rx="8" fill={c[hlFg]} opacity="0.85" />
        </svg>
      </div>

      {/* CTA under the tape */}
      <div style={{ ...tw('flex absolute items-center justify-between'), left: 260, top: 950, width: 760 }}>
        <div style={{ ...tw(`flex items-center gap-3 px-9 py-5 rounded-full bg-${hl}`), opacity: clamp(ctaIn), transform: `scale(${0.8 + 0.2 * ctaIn})` }}>
          <span style={{ ...tw(`font-bold text-${hlFg}`), fontSize: fs(cta, 360, 30, 18, 'font-bold') }}>{cta}</span>
          <svg width="24" height="24" viewBox="0 0 24 24">
            <path d="M5 12 H18 M13 6 L19 12 L13 18" stroke={c[hlFg]} strokeWidth="2.8" fill="none" strokeLinecap="round" strokeLinejoin="round" />
          </svg>
        </div>
        <span style={{ ...tw('text-muted-foreground text-right'), fontSize: fs(note, 320, 24, 15, ''), opacity: easeOut((ms - 3100) / 600) * gone }}>{note}</span>
      </div>
    </div>
  );
}
