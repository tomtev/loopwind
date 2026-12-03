export const meta = {
  name: 'mothers-day-story',
  description: "A 9:16 Mother's Day story that blooms: a stem grows up from the bottom, a bud opens petal by petal around a round photo of the main gift, and two more gifts sprout as leaf-shaped photos with names and prices between the headline and the CTA, then it fades to the empty canvas to loop.",
  type: 'video',
  size: { width: 1080, height: 1920 },
  video: { fps: 30, duration: 8 },
  props: {
    brand: 'string?',
    headline: 'string?',
    hero: { type: 'object', optional: true, fields: { name: 'string', price: 'string', image: 'string' } },
    gifts: { type: 'list', label: 'Leaf gifts', optional: true, min: 2, max: 2, item: { name: 'string', price: 'string', image: 'string' } },
    cta: 'string?',
    note: 'string?',
  },
};

const W = 1080;
const FPS = 30;
const D = 8000;

function brightness(color) {
  const h = String(color || '').replace('#', '');
  if (!/^[0-9a-f]{3}([0-9a-f]{3})?$/i.test(h)) return 1;
  const f = h.length === 3 ? h.split('').map((x) => x + x).join('') : h;
  const [r, g, b] = [0, 2, 4].map((i) => parseInt(f.slice(i, i + 2), 16) / 255);
  return 0.299 * r + 0.587 * g + 0.114 * b;
}
const clamp = (x) => Math.max(0, Math.min(1, x));
const easeOut = (t) => 1 - Math.pow(1 - clamp(t), 3);
const easeInOut = (t) => {
  const x = clamp(t);
  return x < 0.5 ? 4 * x * x * x : 1 - Math.pow(-2 * x + 2, 3) / 2;
};
const easeBack = (t) => {
  const x = clamp(t);
  return 1 + 2.70158 * Math.pow(x - 1, 3) + 1.70158 * Math.pow(x - 1, 2);
};

// A petal from (0,0) pointing up, length l and width w
const petal = (l, w) => `M0 0 C${-w * 0.9} ${-l * 0.3} ${-w * 0.7} ${-l * 0.92} 0 ${-l} C${w * 0.7} ${-l * 0.92} ${w * 0.9} ${-l * 0.3} 0 0 Z`;
// An almond leaf filling a w × h box, pointing right
const leaf = (w, h, flip = false) => {
  const X = (v) => (flip ? w - v : v);
  return `M${X(0)} ${h / 2} C${X(w * 0.28)} ${-h * 0.12} ${X(w * 0.78)} ${-h * 0.02} ${X(w)} ${h / 2} C${X(w * 0.78)} ${h * 1.02} ${X(w * 0.28)} ${h * 1.12} ${X(0)} ${h / 2} Z`;
};

const CX = 540;
const CY = 800;
const STEM_TOP = CY + 120;
const STEM_BOT = 1540;
// The stem: a gentle S from the bottom up to the flower
const STEM = `M${CX + 30} ${STEM_BOT} C${CX - 70} ${STEM_BOT - 200} ${CX + 70} ${STEM_TOP + 230} ${CX} ${STEM_TOP}`;
const STEM_LEN = 660;

export default function MothersDayStory({
  tw,
  fit,
  image,
  config,
  frame,
  brand = 'Atelier Rowe',
  headline = 'For the one who taught you to grow.',
  hero = { name: 'Soft Linen Scarf', price: '$64', image: 'linen-scarf.jpg' },
  gifts = [
    { name: 'Supple Leather Tote', price: '$145', image: 'leather-tote.jpg' },
    { name: 'Weekend Shopper', price: '$128', image: 'leather-shopper.jpg' },
  ],
  cta = 'Shop gifts for Mum',
  note = 'Gift wrapping free until May 9',
}) {
  const c = config.colors;
  const fs = (text, width, max, min, className, lines = 1) => fit(text, { width, lines, max, min, className }).fontSize;
  const hl = Math.abs(brightness(c.primary) - brightness(c.background)) > 0.25 ? 'primary' : 'foreground';
  const hlFg = hl === 'primary' ? 'primary-foreground' : 'background';
  const ms = (frame / FPS) * 1000;
  const out = 1 - clamp((ms - (D - 600)) / 533);

  const grow = easeInOut((ms - 200) / 900); // stem
  const open = easeOut((ms - 1000) / 1300); // petals
  const bud = easeBack((ms - 850) / 450);
  const sway = Math.sin((ms / 1000) * 1.6) * 2 * open;
  const heroIn = easeBack((ms - 1500) / 700);

  const PETALS = 8;
  const outer = Array.from({ length: PETALS }, (_, i) => {
    const a = (i / PETALS) * 360;
    // Closed: every petal folded up into the bud; open: fanned all the way round
    const ang = a * open + (1 - open) * ((i % 2 ? 1 : -1) * 14);
    const l = 120 + 140 * open;
    return <path key={`o${i}`} d={petal(l, 92)} transform={`rotate(${ang})`} fill={c[hl]} opacity={i % 2 ? 0.78 : 1} />;
  });
  const inner = Array.from({ length: PETALS }, (_, i) => {
    const a = (i / PETALS) * 360 + 22.5;
    const ang = a * open + (1 - open) * ((i % 2 ? 1 : -1) * 8);
    const l = 100 + 105 * open;
    return <path key={`i${i}`} d={petal(l, 70)} transform={`rotate(${ang})`} fill={c[hlFg]} opacity={0.35} />;
  });

  const LEAVES = [
    { x: CX - 22, y: 1250, w: 290, h: 180, dir: -1, at: 2500 },
    { x: CX + 26, y: 1090, w: 290, h: 180, dir: 1, at: 2900 },
  ];
  const headSize = fs(headline, 900, 100, 48, 'font-bold tracking-tighter', 2);
  const words = headline.split(' ');
  const ctaIn = easeBack((ms - 3600) / 700);

  return (
    <div style={tw('flex w-full h-full relative overflow-hidden bg-background')}>
      <div style={{ display: 'flex', position: 'absolute', left: 0, top: 0, width: W, height: 1920, opacity: out }}>
        <span style={{ ...tw('absolute font-bold tracking-tight text-foreground'), left: 90, top: 220, fontSize: fs(brand, 600, 32, 18, 'font-bold tracking-tight'), opacity: easeOut((ms - 1800) / 500) }}>{brand}</span>
        <div style={{ ...tw('flex flex-wrap absolute'), left: 90, top: 290, width: 900, columnGap: headSize * 0.25 }}>
          {words.map((w, i) => {
            const t = easeOut((ms - 1900 - i * 90) / 650);
            return (
              <span key={i} style={{ ...tw('font-bold tracking-tighter text-foreground'), fontSize: headSize, lineHeight: 1.04, opacity: t, transform: `translateY(${(1 - t) * 34}px)` }}>{w}</span>
            );
          })}
        </div>

        {/* Stem and leaf veins */}
        <svg width={W} height={1920} viewBox={`0 0 ${W} 1920`} style={{ position: 'absolute', left: 0, top: 0 }}>
          <path d={STEM} stroke={c[hl]} strokeWidth="10" fill="none" strokeLinecap="round" strokeDasharray={`${STEM_LEN} ${STEM_LEN}`} strokeDashoffset={STEM_LEN * (1 - grow)} opacity={0.85} />
        </svg>

        {/* Leaves: the other gifts, growing out of the stem */}
        {gifts.slice(0, 2).map((g, i) => {
          const L = LEAVES[i];
          const t = easeBack((ms - L.at) / 800);
          const left = L.dir < 0 ? L.x - L.w : L.x;
          return (
            <div key={i} style={{ display: 'flex', position: 'absolute', left: 0, top: 0 }}>
              <div style={{ display: 'flex', position: 'absolute', left, top: L.y - L.h / 2, width: L.w, height: L.h, transformOrigin: L.dir < 0 ? `${L.w}px ${L.h / 2}px` : `0px ${L.h / 2}px`, transform: `scale(${Math.max(0, t)}) rotate(${L.dir * -16 + Math.sin(ms / 700 + i) * 2}deg)`, filter: 'drop-shadow(0 16px 22px rgba(0,0,0,0.18))' }}>
                <div style={{ display: 'flex', width: L.w, height: L.h, clipPath: `path('${leaf(L.w, L.h, L.dir < 0)}')` }}>
                  <img src={image(g.image)} style={{ width: L.w, height: L.h, objectFit: 'cover' }} />
                </div>
              </div>
              <div style={{ ...tw(`flex flex-col absolute ${L.dir < 0 ? 'items-end' : 'items-start'}`), left: L.dir < 0 ? L.x - 330 : L.x + 30, top: L.y + L.h / 2 + 4, width: 300, opacity: easeOut((ms - L.at - 400) / 500) }}>
                <span style={{ ...tw('font-bold text-foreground'), fontSize: fs(g.name, 300, 30, 18, 'font-bold') }}>{g.name}</span>
                <span style={{ ...tw(`font-bold text-${hl} mt-1`), fontSize: 30 }}>{g.price}</span>
              </div>
            </div>
          );
        })}

        {/* The flower */}
        <div style={{ display: 'flex', position: 'absolute', left: CX - 300, top: CY - 300, width: 600, height: 600, transform: `rotate(${sway}deg) scale(${Math.max(0, bud)})` }}>
          <svg width="600" height="600" viewBox="-300 -300 600 600" style={{ position: 'absolute', left: 0, top: 0 }}>
            <g opacity={clamp(open * 1.5)}>{outer}</g>
            <g opacity={clamp(open * 1.5)}>{inner}</g>
            {open < 0.5 && <path d={petal(150, 90)} fill={c[hl]} opacity={1 - open * 2} />}
          </svg>
          <div style={{ display: 'flex', position: 'absolute', left: 300 - 140, top: 300 - 140, width: 280, height: 280, borderRadius: 999, overflow: 'hidden', transform: `scale(${Math.max(0, heroIn)})`, boxShadow: '0 18px 36px rgba(0,0,0,0.22)' }}>
            <img src={image(hero.image)} style={{ width: 280, height: 350, marginTop: -30, objectFit: 'cover' }} />
          </div>
        </div>
        {/* Hero name under the flower, to the right of the stem */}
        <div style={{ ...tw('flex flex-col absolute items-start'), left: 90, top: CY + 200, width: 380, opacity: easeOut((ms - 2100) / 500) }}>
          <span style={{ ...tw('font-bold text-foreground'), fontSize: fs(hero.name, 380, 30, 18, 'font-bold') }}>{hero.name}</span>
          <span style={{ ...tw(`font-bold text-${hl} mt-1`), fontSize: 30 }}>{hero.price}</span>
        </div>

        {/* CTA */}
        <div style={{ ...tw('flex flex-col absolute items-center'), left: 90, top: 1580, width: 900 }}>
          <div style={{ ...tw(`flex items-center gap-3 px-12 py-6 rounded-full bg-${hl}`), opacity: clamp(ctaIn), transform: `scale(${0.8 + 0.2 * ctaIn})` }}>
            <span style={{ ...tw(`font-bold text-${hlFg}`), fontSize: fs(cta, 560, 38, 22, 'font-bold') }}>{cta}</span>
            <svg width="30" height="30" viewBox="0 0 24 24">
              <path d="M5 12 H18 M13 6 L19 12 L13 18" stroke={c[hlFg]} strokeWidth="2.8" fill="none" strokeLinecap="round" strokeLinejoin="round" />
            </svg>
          </div>
          <span style={{ ...tw('text-muted-foreground mt-5'), fontSize: fs(note, 800, 28, 18, ''), opacity: easeOut((ms - 3900) / 600) }}>{note}</span>
        </div>
      </div>
    </div>
  );
}
