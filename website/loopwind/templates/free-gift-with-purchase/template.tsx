export const meta = {
  name: 'free-gift-with-purchase',
  description: "A square gift-with-purchase ad: products fall one at a time into a brand-colour shopping bag, squashing it as they land, while a spend bar fills toward the target; once it is reached the free gift drifts down on a small parachute, sways, drops into the bag with a bounce and a burst, and the button pops in.",
  type: 'video',
  size: { width: 1080, height: 1080 },
  video: { fps: 30, duration: 7.5 },
  props: {
    brand: 'string?',
    headline: 'string?',
    threshold: 'number?',
    currency: 'string?',
    progressLabel: 'string?',
    unlockedLabel: 'string?',
    items: { type: 'list', label: 'Items', optional: true, min: 2, max: 3, item: { price: { type: 'number' }, image: 'string' } },
    gift: 'string?',
    cta: 'string?',
  },
};

const W = 1080;
const PAD = 72;
const DUR = 7500;
const BAG = { x: 200, y: 680, w: 440, h: 330 };
const BAG_CX = BAG.x + BAG.w / 2;
const ITEM = 176;
const GIFT = 200;

function brightness(color) {
  const h = String(color || '').replace('#', '');
  if (!/^[0-9a-f]{3}([0-9a-f]{3})?$/i.test(h)) return 1;
  const f = h.length === 3 ? h.split('').map((x) => x + x).join('') : h;
  const [r, g, b] = [0, 2, 4].map((i) => parseInt(f.slice(i, i + 2), 16) / 255);
  return 0.299 * r + 0.587 * g + 0.114 * b;
}
function mix(a, b, t) {
  const p = (hx) => {
    const x = String(hx).replace('#', '');
    const f = x.length === 3 ? x.split('').map((y) => y + y).join('') : x.slice(0, 6);
    return [0, 2, 4].map((i) => parseInt(f.slice(i, i + 2), 16));
  };
  if (!/^#?[0-9a-f]{3,8}$/i.test(String(a)) || !/^#?[0-9a-f]{3,8}$/i.test(String(b))) return a;
  const [A, B] = [p(a), p(b)];
  return '#' + A.map((v, i) => Math.round(v + (B[i] - v) * t).toString(16).padStart(2, '0')).join('');
}
const clamp = (x) => Math.max(0, Math.min(1, x));
const seg = (ms, start, dur) => clamp((ms - start) / dur);
const easeOut = (t) => 1 - Math.pow(1 - t, 3);
const easeInOut = (t) => (t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2);
const backOut = (t) => 1 + 2.4 * Math.pow(t - 1, 3) + 1.4 * Math.pow(t - 1, 2);
const squash = (t) => (t <= 0 || t >= 1 ? 0 : Math.sin(t * Math.PI * 2) * Math.exp(-t * 4));

export default function FreeGiftWithPurchase({
  tw,
  fit,
  image,
  config,
  frame,
  brand = 'Rosebay',
  headline = 'Spend $60 and the lip balm is on us.',
  threshold = 60,
  currency = '$',
  progressLabel = '{amount} / {threshold}',
  unlockedLabel = 'Your gift is in',
  items = [
    { price: 28, image: 'concealer.jpg' },
    { price: 24, image: 'mascara.jpg' },
    { price: 32, image: 'palette.jpg' },
  ],
  gift = 'lip-balm.jpg',
  cta = 'Start shopping',
}) {
  const c = config.colors;
  const ms = (frame / 30) * 1000;
  const list = items.slice(0, 3);
  const shots = list.map((it) => image(it.image));
  const giftSrc = image(gift);
  const hl = Math.abs(brightness(c.primary) - brightness(c.background)) > 0.25 ? 'primary' : 'foreground';
  const hlFg = hl === 'primary' ? 'primary-foreground' : 'background';
  const bagFront = c[hl];
  const bagBack = mix(c[hl], '#000000', 0.3);
  const money = (n) => currency + Math.round(n);
  const fill = (tpl, vars) => Object.entries(vars).reduce((s, [k, v]) => s.split(`{${k}}`).join(String(v)), tpl);

  const enter = easeOut(seg(ms, 0, 700));
  const bagIn = backOut(seg(ms, 300, 700));
  const out = 1 - easeInOut(seg(ms, DUR - 650, 550));

  // Items drop in turn and rest peeking over the rim
  const DROP = list.map((_, i) => 1000 + i * 620);
  const FALL = 430;
  const rest = list.map((_, i) => ({ x: BAG.x + 40 + i * ((BAG.w - 80 - ITEM) / Math.max(1, list.length - 1)), y: BAG.y - ITEM * 0.55, r: (i - 1) * 10 }));
  const total = list.reduce((s, it, i) => s + it.price * easeOut(seg(ms, DROP[i] + FALL, 300)), 0);
  const unlocked = total >= threshold - 0.01;
  const unlockAt = (() => {
    let sum = 0;
    for (let i = 0; i < list.length; i++) {
      sum += list[i].price;
      if (sum >= threshold) return DROP[i] + FALL + 300;
    }
    return DROP[list.length - 1] + FALL + 300;
  })();

  // The gift floats down on a parachute, swaying, and lands in the middle
  const G0 = unlockAt + 200;
  const GFALL = 1300;
  const g = seg(ms, G0, GFALL);
  const gLanded = ms >= G0 + GFALL;
  const gx = BAG_CX - GIFT / 2 + Math.sin(g * Math.PI * 2.2) * 70 * (1 - g);
  const gy = -GIFT - 160 + (BAG.y - GIFT * 0.62 + GIFT + 160) * easeInOut(g);
  const gRot = Math.cos(g * Math.PI * 2.2) * 10 * (1 - g);
  const chute = 1 - seg(ms, G0 + GFALL - 150, 350);
  const land = seg(ms, G0 + GFALL, 700);

  // Bag squashes on every landing
  const hits = [...DROP.map((d) => d + FALL), G0 + GFALL];
  const sq = hits.reduce((a, t0, i) => a + squash(seg(ms, t0, 600)) * (i === hits.length - 1 ? 1.4 : 1), 0);
  const ctaIn = backOut(seg(ms, G0 + GFALL + 300, 600));

  const meterW = W - PAD * 2;
  const pct = Math.min(1, total / threshold);

  return (
    <div style={tw('flex w-full h-full relative bg-background overflow-hidden')}>
      <div style={{ ...tw('flex w-full h-full relative'), opacity: out }}>
        <span style={{ ...fit(brand, { width: 600, lines: 1, max: 32, min: 20, className: 'absolute font-bold tracking-tight text-foreground' }), left: PAD, top: 56, opacity: enter }}>{brand}</span>
        <div style={{ ...tw('flex absolute'), left: PAD, top: 104, width: W - PAD * 2, height: 170, opacity: enter, transform: `translateY(${(1 - enter) * 24}px)` }}>
          <span style={fit(headline, { width: W - PAD * 2, height: 170, lines: 2, max: 78, min: 40, className: 'font-bold tracking-tighter leading-none text-foreground text-balance' })}>{headline}</span>
        </div>

        {/* Spend meter */}
        <div style={{ ...tw('flex flex-col absolute'), left: PAD, top: 300, width: meterW, opacity: easeOut(seg(ms, 500, 500)) }}>
          <div style={tw('flex items-center justify-between')}>
            <span style={fit(unlocked ? unlockedLabel : fill(progressLabel, { amount: money(total), threshold: money(threshold) }), { width: meterW - 80, lines: 1, max: 34, min: 20, className: `font-bold ${unlocked ? `text-${hl}` : 'text-foreground'}` })}>{unlocked ? unlockedLabel : fill(progressLabel, { amount: money(total), threshold: money(threshold) })}</span>
            <svg width="40" height="40" viewBox="0 0 24 24" style={{ transform: `scale(${1 + 0.3 * squash(seg(ms, unlockAt, 600))})` }}>
              <rect x="4" y="10" width="16" height="10" rx="2" fill={unlocked ? c[hl] : 'none'} stroke={unlocked ? c[hl] : c['muted-foreground']} strokeWidth="2" />
              <rect x="3" y="7" width="18" height="4" rx="1.5" fill={unlocked ? c[hl] : 'none'} stroke={unlocked ? c[hl] : c['muted-foreground']} strokeWidth="2" />
              <path d="M12 7 V20 M12 7 C10 3 6 4 8 7 M12 7 C14 3 18 4 16 7" stroke={unlocked ? c[hlFg] : c['muted-foreground']} strokeWidth="1.8" fill="none" strokeLinecap="round" />
            </svg>
          </div>
          <div style={{ ...tw('flex rounded-full bg-muted mt-4 overflow-hidden'), width: meterW, height: 14 }}>
            <div style={{ ...tw(`flex rounded-full bg-${hl}`), width: meterW * pct, height: 14 }} />
          </div>
        </div>

        {/* Bag back (inside) */}
        <svg width={W} height={W} style={{ position: 'absolute', left: 0, top: 0, opacity: clamp(bagIn * 2), transform: `translateY(${(1 - bagIn) * 120}px)` }}>
          <rect x={BAG.x + 10} y={BAG.y - 16} width={BAG.w - 20} height={40} rx="10" fill={bagBack} />
        </svg>

        {/* Items, resting over the rim */}
        {list.map((it, i) => {
          const t = seg(ms, DROP[i], FALL);
          if (t <= 0) return null;
          const p = rest[i];
          const y = -ITEM - 40 + (p.y + ITEM + 40) * t * t;
          const settle = squash(seg(ms, DROP[i] + FALL, 600));
          return (
            <div key={i} style={{ ...tw('flex absolute rounded-3xl overflow-hidden bg-muted'), left: p.x, top: y + sq * 6, width: ITEM, height: ITEM, transform: `rotate(${p.r * (0.6 + 0.4 * t) + settle * 6}deg)`, boxShadow: '0 12px 26px rgba(0,0,0,0.16)' }}>
              <img src={shots[i]} style={{ width: ITEM, height: ITEM, objectFit: 'cover' }} />
            </div>
          );
        })}

        {/* The gift on its parachute */}
        {g > 0 && (
          <div style={{ display: 'flex', position: 'absolute', left: gx, top: gy + (gLanded ? sq * 6 : 0), width: GIFT, height: GIFT, transform: `rotate(${gRot}deg)`, transformOrigin: '50% -140px' }}>
            {chute > 0 && (
              <svg width={GIFT + 120} height={180} style={{ position: 'absolute', left: -60, top: -190, opacity: chute }}>
                <path d={`M10 110 Q${(GIFT + 120) / 2} -40 ${GIFT + 110} 110 Q${(GIFT + 120) * 0.75} 86 ${(GIFT + 120) / 2} 110 Q${(GIFT + 120) * 0.25} 86 10 110 Z`} fill={c.muted} stroke={c['muted-foreground']} strokeWidth="3" />
                <path d={`M12 110 L70 182 M${(GIFT + 120) / 2} 110 L${(GIFT + 120) / 2} 182 M${GIFT + 108} 110 L${GIFT + 50} 182`} stroke={c['muted-foreground']} strokeWidth="2.5" />
              </svg>
            )}
            <div style={{ ...tw('flex rounded-3xl overflow-hidden bg-muted'), width: GIFT, height: GIFT, boxShadow: '0 16px 34px rgba(0,0,0,0.2)' }}>
              <img src={giftSrc} style={{ width: GIFT, height: GIFT, objectFit: 'cover' }} />
            </div>
            {/* Bow on top */}
            <svg width="120" height="70" viewBox="0 0 120 70" style={{ position: 'absolute', left: GIFT / 2 - 60, top: -40 }}>
              <path d="M60 50 C40 10 6 14 16 40 C22 54 46 54 60 50 Z M60 50 C80 10 114 14 104 40 C98 54 74 54 60 50 Z" fill={c[hl]} />
              <circle cx="60" cy="50" r="10" fill={mix(c[hl], '#000000', 0.2)} />
            </svg>
          </div>
        )}

        {/* Bag front, with handles; squashes on each landing */}
        <div style={{ display: 'flex', position: 'absolute', left: BAG.x, top: BAG.y, width: BAG.w, height: BAG.h, opacity: clamp(bagIn * 2), transform: `translateY(${(1 - bagIn) * 120}px) scale(${1 + sq * 0.05}, ${1 - sq * 0.05})`, transformOrigin: '50% 100%' }}>
          <svg width={BAG.w} height={BAG.h} style={{ position: 'absolute', left: 0, top: 0 }}>
            <path d={`M14 0 L${BAG.w - 14} 0 L${BAG.w} ${BAG.h - 24} Q${BAG.w} ${BAG.h} ${BAG.w - 24} ${BAG.h} L24 ${BAG.h} Q0 ${BAG.h} 0 ${BAG.h - 24} Z`} fill={bagFront} />
            <path d={`M${BAG.w * 0.3} 40 Q${BAG.w * 0.3} 100 ${BAG.w * 0.5} 100 Q${BAG.w * 0.7} 100 ${BAG.w * 0.7} 40`} fill="none" stroke={c[hlFg]} strokeOpacity="0.35" strokeWidth="6" strokeLinecap="round" />
          </svg>
          <div style={{ ...tw('flex absolute justify-center'), left: 0, top: 150, width: BAG.w }}>
            <span style={fit(brand, { width: BAG.w - 80, lines: 1, max: 40, min: 20, className: `font-bold tracking-tight text-${hlFg}` })}>{brand}</span>
          </div>
        </div>

        {/* Burst when the gift lands */}
        {land > 0 && land < 1 && (
          <svg width={W} height={W} style={{ position: 'absolute', left: 0, top: 0 }}>
            {Array.from({ length: 10 }).map((_, i) => {
              const a = (i / 10) * Math.PI * 2 - Math.PI / 2;
              const r0 = 150 + easeOut(land) * 80;
              const r1 = r0 + 40 * (1 - land);
              const cx = BAG_CX;
              const cy = BAG.y - 20;
              return <line key={i} x1={cx + Math.cos(a) * r0} y1={cy + Math.sin(a) * r0 * 0.8} x2={cx + Math.cos(a) * r1} y2={cy + Math.sin(a) * r1 * 0.8} stroke={c[hl]} strokeWidth="6" strokeLinecap="round" opacity={1 - land} />;
            })}
          </svg>
        )}

        {/* CTA */}
        <div style={{ ...tw(`flex absolute items-center justify-center gap-3 rounded-full bg-foreground`), right: PAD, top: BAG.y + BAG.h - 100, height: 100, paddingLeft: 40, paddingRight: 36, opacity: clamp(ctaIn * 2), transform: `scale(${0.7 + 0.3 * ctaIn})` }}>
          <span style={fit(cta, { width: 220, lines: 1, max: 32, min: 18, className: 'font-bold text-background' })}>{cta}</span>
          <svg width="28" height="28" viewBox="0 0 24 24">
            <path d="M5 12 H18 M13 6 L19 12 L13 18" stroke={c.background} strokeWidth="2.6" fill="none" strokeLinecap="round" strokeLinejoin="round" />
          </svg>
        </div>
      </div>
    </div>
  );
}
