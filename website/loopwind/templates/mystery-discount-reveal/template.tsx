export const meta = {
  name: 'mystery-discount-reveal',
  description: 'A 9:16 scratch-card story: under the product and "A mystery discount, just for you." sits a scratch card in your brand colour that wiggles for attention, then a fingertip scribbles across it and the foil comes away exactly where it passes, uncovering the discount and the code, which pop as the last flakes fall. Colours come from loopwind.json: background, foreground, card, muted, muted-foreground, primary and primary-foreground',
  type: 'video',
  size: { width: 1080, height: 1920 },
  video: { fps: 30, duration: 8 },
  props: {
    brand: 'string?',
    headline: 'string?',
    hint: 'string?',
    label: 'string?',
    discount: 'string?',
    code: 'string?',
    cta: 'string?',
    photo: 'string?',
  },
};

const W = 1080;
const PAD = 72;
const DUR = 8000;
const CARD = { x: 120, y: 1000, w: 840, h: 460 };
const TILE = 40;
const SCRATCH = { start: 2300, dur: 2200 };
const RADIUS = 66;

function brightness(color) {
  const h = String(color || '').replace('#', '');
  if (!/^[0-9a-f]{3}([0-9a-f]{3})?$/i.test(h)) return 1;
  const f = h.length === 3 ? h.split('').map((x) => x + x).join('') : h;
  const [r, g, b] = [0, 2, 4].map((i) => parseInt(f.slice(i, i + 2), 16) / 255);
  return 0.299 * r + 0.587 * g + 0.114 * b;
}
const clamp = (x) => Math.max(0, Math.min(1, x));
const seg = (ms, start, dur) => clamp((ms - start) / dur);
const easeOut = (t) => 1 - Math.pow(1 - t, 3);
const easeInOut = (t) => (t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2);
const backOut = (t) => 1 + 2.4 * Math.pow(t - 1, 3) + 1.4 * Math.pow(t - 1, 2);

// The scribble: a zigzag over the card, with a little wobble, as a list of points
const PATH = (() => {
  const pts = [];
  const rows = 6;
  for (let r = 0; r < rows; r++) {
    const y = CARD.y + 60 + (r * (CARD.h - 120)) / (rows - 1);
    const left = CARD.x + 70 + (r % 3) * 14;
    const right = CARD.x + CARD.w - 70 - (r % 2) * 20;
    pts.push(r % 2 === 0 ? [left, y] : [right, y]);
    pts.push(r % 2 === 0 ? [right, y + 26] : [left, y + 26]);
  }
  return pts;
})();
const LENS = PATH.slice(1).map((p, i) => Math.hypot(p[0] - PATH[i][0], p[1] - PATH[i][1]));
const TOTAL = LENS.reduce((a, b) => a + b, 0);
// Point on the scribble at progress u (0-1), by distance along it
function along(u) {
  let d = u * TOTAL;
  for (let i = 0; i < LENS.length; i++) {
    if (d <= LENS[i] || i === LENS.length - 1) {
      const t = LENS[i] ? Math.min(1, d / LENS[i]) : 0;
      return [PATH[i][0] + (PATH[i + 1][0] - PATH[i][0]) * t, PATH[i][1] + (PATH[i + 1][1] - PATH[i][1]) * t];
    }
    d -= LENS[i];
  }
  return PATH[PATH.length - 1];
}
// When (0-1 along the scribble) each foil tile is first touched by the fingertip
const COLS = Math.ceil(CARD.w / TILE);
const ROWS = Math.ceil(CARD.h / TILE);
const CLEAR = (() => {
  const samples = Array.from({ length: 240 }, (_, i) => along(i / 239));
  const out = [];
  for (let r = 0; r < ROWS; r++) {
    for (let col = 0; col < COLS; col++) {
      const cx = CARD.x + col * TILE + TILE / 2;
      const cy = CARD.y + r * TILE + TILE / 2;
      let hit = 2;
      for (let i = 0; i < samples.length; i++) {
        if (Math.hypot(samples[i][0] - cx, samples[i][1] - cy) < RADIUS) {
          hit = i / 239;
          break;
        }
      }
      out.push({ r, col, hit, seed: (r * 31 + col * 17) % 7 });
    }
  }
  return out;
})();

export default function MysteryDiscountReveal({
  tw,
  fit,
  image,
  config,
  frame,
  brand = 'Lumen Beauty',
  headline = 'A mystery discount, just for you.',
  hint = 'Scratch to reveal',
  label = 'You got',
  discount = '30% off',
  code = 'MYSTERY30',
  cta = 'Use it now',
  photo = 'blush.jpg',
}) {
  const c = config.colors;
  const src = image(photo);
  const ms = (frame / 30) * 1000;
  const hl = Math.abs(brightness(c.primary) - brightness(c.background)) > 0.25 ? 'primary' : 'foreground';
  const hlFg = hl === 'primary' ? 'primary-foreground' : 'background';

  const enter = easeOut(seg(ms, 0, 800));
  const head = easeOut(seg(ms, 300, 700));
  const cardIn = backOut(seg(ms, 700, 700));
  const out = 1 - easeInOut(seg(ms, DUR - 650, 550));
  // Wiggle for attention before the scratch
  const wig = ms > 1500 && ms < SCRATCH.start ? Math.sin(((ms - 1500) / 800) * Math.PI * 6) * 2.2 * Math.sin(((ms - 1500) / 800) * Math.PI) : 0;
  const u = seg(ms, SCRATCH.start, SCRATCH.dur);
  const rest = seg(ms, SCRATCH.start + SCRATCH.dur, 350); // last flakes fall
  const reveal = backOut(seg(ms, SCRATCH.start + SCRATCH.dur + 150, 600));
  const finger = seg(ms, SCRATCH.start - 500, 400) * (1 - seg(ms, SCRATCH.start + SCRATCH.dur, 400));
  const [fx, fy] = ms < SCRATCH.start ? [PATH[0][0] + (1 - seg(ms, SCRATCH.start - 500, 500)) * 200, PATH[0][1] + (1 - seg(ms, SCRATCH.start - 500, 500)) * 300] : along(u);
  const ctaIn = backOut(seg(ms, SCRATCH.start + SCRATCH.dur + 600, 600));

  return (
    <div style={tw('flex w-full h-full relative bg-background overflow-hidden')}>
      <div style={{ ...tw('flex w-full h-full relative'), opacity: out }}>
        <span style={{ ...fit(brand, { width: 600, lines: 1, max: 34, min: 20, className: 'absolute font-bold tracking-tight text-foreground' }), left: PAD, top: 150, opacity: enter }}>{brand}</span>
        <div style={{ ...tw('flex absolute rounded-[48px] overflow-hidden bg-muted'), left: PAD, top: 230, width: W - PAD * 2, height: 480, opacity: enter, transform: `translateY(${(1 - enter) * 40}px)` }}>
          <img src={src} style={{ width: W - PAD * 2, height: 480, objectFit: 'cover', transform: `scale(${1.06 + ms / 100000})` }} />
        </div>
        <div style={{ ...tw('flex absolute'), left: PAD, top: 760, width: W - PAD * 2, height: 200, opacity: head, transform: `translateY(${(1 - head) * 30}px)` }}>
          <span style={fit(headline, { width: W - PAD * 2, height: 200, lines: 2, max: 96, min: 48, className: 'font-bold tracking-tighter leading-none text-foreground text-balance' })}>{headline}</span>
        </div>

        {/* The card: what's underneath */}
        <div style={{ ...tw('flex flex-col absolute items-center justify-center rounded-[40px] bg-card'), left: CARD.x, top: CARD.y, width: CARD.w, height: CARD.h, opacity: clamp(cardIn * 2), transform: `scale(${0.85 + 0.15 * cardIn}) rotate(${wig}deg)`, boxShadow: '0 30px 70px rgba(0,0,0,0.16)' }}>
          <span style={fit(label, { width: CARD.w - 120, lines: 1, max: 36, min: 20, className: 'text-muted-foreground' })}>{label}</span>
          <span style={{ ...fit(discount, { width: CARD.w - 120, lines: 1, max: 170, min: 70, className: `font-bold tracking-tighter text-${hl}` }), lineHeight: 1, transform: `scale(${1 + 0.12 * Math.sin(reveal * Math.PI)})` }}>{discount}</span>
          <span style={{ ...fit(code, { width: CARD.w - 160, lines: 1, max: 52, min: 26, className: 'font-bold tracking-widest text-foreground mt-3' }) }}>{code}</span>
        </div>

        {/* The foil: tiles come away where the fingertip passes, the rest fall at the end */}
        <div style={{ display: 'flex', position: 'absolute', left: CARD.x, top: CARD.y, width: CARD.w, height: CARD.h, borderRadius: 40, overflow: 'hidden', opacity: clamp(cardIn * 2), transform: `scale(${0.85 + 0.15 * cardIn}) rotate(${wig}deg)` }}>
          {CLEAR.map((tile) => {
            const gone = ms >= SCRATCH.start && u >= tile.hit;
            const late = tile.hit > 1;
            const fall = late ? easeInOut(clamp(rest * 1.6 - tile.seed * 0.08)) : 0;
            if (gone || fall >= 1) return null;
            const shade = 0.06 * ((tile.r + tile.col) % 3);
            return (
              <div
                key={`${tile.r}-${tile.col}`}
                style={{
                  ...tw(`flex absolute bg-${hl}`),
                  left: tile.col * TILE,
                  top: tile.r * TILE,
                  width: TILE + 1,
                  height: TILE + 1,
                  opacity: 1 - fall,
                  transform: fall > 0 ? `translateY(${fall * 60}px) rotate(${(tile.seed - 3) * 10 * fall}deg)` : 'none',
                }}
              >
                <div style={{ display: 'flex', width: '100%', height: '100%', backgroundColor: `rgba(255,255,255,${shade})` }} />
              </div>
            );
          })}
          {/* The hint printed on the foil */}
          {u < 0.15 && (
            <div style={{ ...tw('flex absolute items-center justify-center'), left: 0, top: 0, width: CARD.w, height: CARD.h, opacity: 1 - u / 0.15 }}>
              <span style={fit(hint, { width: CARD.w - 160, lines: 1, max: 64, min: 30, className: `font-bold tracking-tight text-${hlFg}` })}>{hint}</span>
            </div>
          )}
        </div>

        {/* Fingertip */}
        {finger > 0 && (
          <div style={{ display: 'flex', position: 'absolute', left: fx - 50, top: fy - 50, width: 100, height: 100, borderRadius: 999, backgroundColor: 'rgba(0,0,0,0.2)', border: '4px solid rgba(255,255,255,0.9)', opacity: finger, boxShadow: '0 10px 24px rgba(0,0,0,0.2)' }} />
        )}

        {/* CTA */}
        <div style={{ ...tw(`flex absolute items-center justify-center gap-3 rounded-full bg-${hl}`), left: (W - 560) / 2, top: 1510, width: 560, height: 112, opacity: clamp(ctaIn * 2), transform: `scale(${0.7 + 0.3 * ctaIn})` }}>
          <span style={fit(cta, { width: 420, lines: 1, max: 40, min: 22, className: `font-bold text-${hlFg}` })}>{cta}</span>
          <svg width="32" height="32" viewBox="0 0 24 24">
            <path d="M5 12 H18 M13 6 L19 12 L13 18" stroke={c[hlFg]} strokeWidth="2.6" fill="none" strokeLinecap="round" strokeLinejoin="round" />
          </svg>
        </div>
      </div>
    </div>
  );
}
