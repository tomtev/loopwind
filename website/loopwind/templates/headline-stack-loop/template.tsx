export const meta = {
  name: 'headline-stack-loop',
  description: 'A seamless 4:5 loop of short announcement lines (Just dropped. Now on sale. Free shipping.): the lines scroll up one step at a time, the current one in your highlight colour with the next ones waiting below, while the full-width product photo above them changes with each line. Lines and photos are props. Colours come from loopwind.json: background, foreground, primary, primary-foreground and muted',
  type: 'video',
  size: { width: 1080, height: 1350 },
  // 3 lines × 2000ms, each step eases over the last 600ms; after 3 steps the stack is back where it started
  video: { fps: 30, duration: 6 },
  props: {
    brand: 'string?',
    lines: { type: 'list', label: 'Lines', optional: true, min: 2, max: 5, item: { text: 'string', image: 'string' } },
    cta: 'string?',
  },
};

const W = 1080;
const H = 1350;
const PAD = 72;
const PHOTO_H = 700;
const STEP = 2000;
const MOVE = 600;
const COL_X = PAD;
const COL_W = W - PAD * 2;

const clamp = (x) => Math.max(0, Math.min(1, x));
const inOut = (t) => (t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2);

function brightness(color) {
  const h = String(color || '').replace('#', '');
  if (!/^[0-9a-f]{3}([0-9a-f]{3})?$/i.test(h)) return 1;
  const f = h.length === 3 ? h.split('').map((x) => x + x).join('') : h;
  const [r, g, b] = [0, 2, 4].map((i) => parseInt(f.slice(i, i + 2), 16) / 255);
  return 0.299 * r + 0.587 * g + 0.114 * b;
}

export default function HeadlineStackLoop({
  tw,
  fit,
  image,
  config,
  frame,
  brand = 'Northwind',
  lines = [
    { text: 'Just dropped.', image: 'wrist-rest.jpg' },
    { text: 'Now on sale.', image: 'daisy-dock.jpg' },
    { text: 'Free shipping.', image: 'pen-tablet.jpg' },
  ],
  cta = 'Shop now',
}) {
  const c = config.colors;
  const shots = lines.map((l) => image(l.image));
  const n = lines.length;
  const ms = (frame / 30) * 1000;
  const hl = Math.abs(brightness(c.primary) - brightness(c.background)) > 0.25 ? 'primary' : 'foreground';

  // Continuous step counter: whole numbers between moves, eased during the last MOVE ms of each step
  const k = Math.floor(ms / STEP);
  const s = k + inOut(clamp(((ms % STEP) - (STEP - MOVE)) / MOVE));

  // One size for every line (the longest decides)
  const longest = lines.reduce((a, l) => (l.text.length > a.length ? l.text : a), '');
  const fontSize = fit(longest, { width: COL_W, height: 150, lines: 1, max: 150, min: 56, className: 'font-bold tracking-tighter leading-none' }).fontSize;
  const ROW = fontSize * 1.35;
  const top = PHOTO_H + 60;

  // Position of line i in the stack: 0 = current, 1 and 2 = next, below 0 = leaving at the top
  const pos = (i) => {
    let raw = (((i - s) % n) + n) % n;
    if (raw > n - 1) raw -= n;
    return raw;
  };

  return (
    <div style={tw('flex w-full h-full relative overflow-hidden bg-background')}>
      {/* Photos: the current line's product, crossfading on each step */}
      <div style={{ ...tw('flex absolute overflow-hidden bg-muted'), left: 0, top: 0, width: W, height: PHOTO_H }}>
        {lines.map((l, i) => {
          const d = Math.abs(pos(i));
          return <img key={i} src={shots[i]} style={{ position: 'absolute', left: 0, top: 0, width: W, height: PHOTO_H, objectFit: 'cover', opacity: clamp(1 - d) }} />;
        })}
      </div>

      <span style={{ ...fit(brand, { width: COL_W, lines: 1, max: 30, min: 20, className: 'absolute font-bold tracking-tight text-foreground' }), left: COL_X, bottom: PAD + 22 }}>{brand}</span>

      {/* The stack */}
      <div style={{ ...tw('flex absolute overflow-hidden'), left: COL_X, top: top - ROW, width: COL_W, height: ROW * 3 }}>
        {lines.map((l, i) => {
          const p = pos(i);
          // Current line full, the next one dimmed; lines further down fade in from 0 as they move up (no pop on wrap)
          const opacity = p < 0 ? clamp(1 + p) : p <= 1 ? 1 - 0.65 * p : n > 2 ? 0.35 * clamp((n - 1 - p) / (n - 2)) : 0;
          const active = clamp(1 - Math.abs(p));
          return (
            <div key={i} style={{ ...tw('flex absolute'), left: 0, top: ROW + p * ROW, width: COL_W, height: ROW, opacity }}>
              <span style={{ ...tw('absolute font-bold tracking-tighter text-foreground'), fontSize, lineHeight: 1, opacity: 1 - active }}>{l.text}</span>
              <span style={{ ...tw(`absolute font-bold tracking-tighter text-${hl}`), fontSize, lineHeight: 1, opacity: active }}>{l.text}</span>
            </div>
          );
        })}
      </div>

      <div style={{ ...tw('flex absolute items-center gap-3 px-10 py-5 rounded-full bg-primary'), right: PAD, bottom: PAD }}>
        <span style={fit(cta, { width: 300, lines: 1, max: 32, min: 20, className: 'font-bold text-primary-foreground' })}>{cta}</span>
        <svg width="28" height="28" viewBox="0 0 24 24">
          <path d="M5 12 H18 M13 6 L19 12 L13 18" stroke={c['primary-foreground']} strokeWidth="2.6" fill="none" strokeLinecap="round" strokeLinejoin="round" />
        </svg>
      </div>
    </div>
  );
}
