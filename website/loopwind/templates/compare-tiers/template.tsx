export const meta = {
  name: 'compare-tiers',
  description: "A square three-tier comparison: three columns grow up from the bottom like a bar chart, each product lands on its column with a bounce, the features tick in, then the recommended tier rises higher and fills with your brand colour while the other two step back.",
  type: 'video',
  size: { width: 1080, height: 1080 },
  video: { fps: 30, duration: 7.5 },
  props: {
    headline: 'string?',
    recommended: 'number?',
    pick: 'string?',
    tiers: {
      type: 'list',
      label: 'Tiers',
      optional: true,
      min: 3,
      max: 3,
      item: { tier: 'string', name: 'string', price: 'string', features: 'string[]', photo: 'string' },
    },
  },
};

const W = 1080;
const COL_W = 304;
const GAP = 24;
const X0 = (W - 3 * COL_W - 2 * GAP) / 2;
const TOPS = [650, 560, 610]; // bar tops: a small bar chart
const PHOTO = 210;
const LIFT_AT = 3700;
const OUT = 6700;

function brightness(color) {
  const h = String(color || '').replace('#', '');
  if (!/^[0-9a-f]{6}/i.test(h)) return 1;
  const [r, g, b] = [0, 2, 4].map((i) => parseInt(h.slice(i, i + 2), 16) / 255);
  return 0.299 * r + 0.587 * g + 0.114 * b;
}
const clamp = (x) => Math.max(0, Math.min(1, x));
const easeOut = (t) => 1 - Math.pow(1 - clamp(t), 3);
// A drop with two bounces, 0..1
const bounceIn = (t) => {
  const x = clamp(t);
  const n1 = 7.5625;
  const d1 = 2.75;
  if (x < 1 / d1) return n1 * x * x;
  if (x < 2 / d1) return n1 * (x - 1.5 / d1) * (x - 1.5 / d1) + 0.75;
  if (x < 2.5 / d1) return n1 * (x - 2.25 / d1) * (x - 2.25 / d1) + 0.9375;
  return n1 * (x - 2.625 / d1) * (x - 2.625 / d1) + 0.984375;
};

export default function CompareTiers({
  tw,
  fit,
  image,
  config,
  frame,
  headline = 'Find your mouse.',
  recommended = 1,
  pick = 'Top choice',
  tiers = [
    { tier: 'Basic', name: 'Puff Mouse', price: '$35', features: ['Quiet clicks', 'Half-year battery'], photo: 'mouse-cloud.jpg' },
    { tier: 'Plus', name: 'Comet Trackball', price: '$65', features: ['Quiet clicks', 'Thumb-driven ball', 'Charges over USB-C'], photo: 'mouse-trackball.jpg' },
    { tier: 'Pro', name: 'Glacier Pro', price: '$95', features: ['Quiet clicks', '8K tracking', 'Dimmable glow'], photo: 'mouse-gaming.jpg' },
  ],
}) {
  const c = config.colors;
  const ms = (frame / 30) * 1000;
  const list = tiers.slice(0, 3);
  const rec = Math.max(0, Math.min(list.length - 1, recommended));
  const hl = Math.abs(brightness(c.primary) - brightness(c.background)) > 0.25 ? 'primary' : 'foreground';
  const hlFg = hl === 'primary' ? 'primary-foreground' : 'background';

  const out = 1 - easeOut((ms - OUT) / 600);
  const lift = easeOut((ms - LIFT_AT) / 600);
  const head = easeOut((ms - 50) / 600);

  // One size per row across the three columns
  const inner = COL_W - 56;
  const tierSize = Math.min(...list.map((t) => fit(t.tier, { width: inner, lines: 1, max: 26, min: 16, className: 'font-bold' }).fontSize));
  const nameSize = Math.min(...list.map((t) => fit(t.name, { width: inner, lines: 1, max: 34, min: 20, className: 'font-bold tracking-tight' }).fontSize));
  const priceSize = Math.min(...list.map((t) => fit(t.price, { width: inner, lines: 1, max: 64, min: 34, className: 'font-bold tracking-tighter' }).fontSize));
  const featSize = Math.min(...list.flatMap((t) => (t.features || []).map((f) => fit(f, { width: inner - 36, lines: 1, max: 22, min: 14, className: '' }).fontSize)));

  return (
    <div style={tw('flex w-full h-full bg-background relative overflow-hidden')}>
      <div style={{ display: 'flex', position: 'absolute', left: 0, top: 0, width: W, height: W, opacity: out }}>
        <div style={{ ...tw('flex absolute'), left: X0, top: 70, width: W - 2 * X0, opacity: head, transform: `translateY(${(1 - head) * 20}px)` }}>
          <span style={fit(headline, { width: W - 2 * X0, lines: 1, max: 96, min: 48, className: 'font-bold tracking-tighter text-foreground' })}>{headline}</span>
        </div>

        {list.map((t, i) => {
          const isRec = i === rec;
          const rise = easeOut((ms - 300 - i * 160) / 800);
          const lifted = isRec ? lift : 0;
          const top = TOPS[i] + (1 - rise) * (W - TOPS[i] + 40) - lifted * 70;
          const x = X0 + i * (COL_W + GAP);
          // the product drops from above once its column is up
          const drop = bounceIn((ms - 1000 - i * 200) / 900);
          const photoTop = top - PHOTO + 60 - (1 - drop) * 520;
          const dim = isRec ? 1 : 1 - 0.45 * lift;
          const filled = isRec && lift > 0.02;
          const fg = filled ? hlFg : 'foreground';
          const sub = filled ? hlFg : 'muted-foreground';
          const surface = filled ? hl : 'card';
          return (
            <div key={i} style={{ display: 'flex', position: 'absolute', left: 0, top: 0, width: W, height: W, opacity: dim }}>
              {/* Column */}
              <div
                style={{
                  ...tw(`flex flex-col absolute bg-${surface}`),
                  borderTopLeftRadius: 36,
                  borderTopRightRadius: 36,
                  left: x,
                  top,
                  width: COL_W,
                  height: W - top + 60,
                  paddingTop: 84,
                  paddingLeft: 28,
                  paddingRight: 28,
                  boxShadow: isRec ? `0 -20px 60px rgba(0,0,0,${0.08 + 0.12 * lift})` : '0 -10px 30px rgba(0,0,0,0.06)',
                }}
              >
                <span style={{ ...tw(`font-bold text-${sub}`), fontSize: tierSize }}>{t.tier}</span>
                <span style={{ ...tw(`font-bold tracking-tight text-${fg} mt-1`), fontSize: nameSize, whiteSpace: 'nowrap' }}>{t.name}</span>
                <span style={{ ...tw(`font-bold tracking-tighter text-${fg} mt-2`), fontSize: priceSize, lineHeight: 1, whiteSpace: 'nowrap' }}>{t.price}</span>
                <div style={tw('flex flex-col mt-5 gap-3')}>
                  {(t.features || []).slice(0, 3).map((f, k) => {
                    const ft = clamp((ms - 1700 - i * 150 - k * 140) / 350);
                    const len = 24;
                    return (
                      <div key={k} style={{ ...tw('flex items-center gap-3'), opacity: ft > 0 ? 1 : 0 }}>
                        <svg width="24" height="24" viewBox="0 0 24 24" style={{ flexShrink: 0 }}>
                          <path d="M5 12.5 L10 17.5 L19 7" stroke={c[fg]} strokeWidth="2.8" fill="none" strokeLinecap="round" strokeLinejoin="round" strokeDasharray={`${len} ${len}`} strokeDashoffset={len * (1 - ft)} />
                        </svg>
                        <span style={{ ...tw(`text-${fg}`), fontSize: featSize, whiteSpace: 'nowrap', opacity: 0.3 + 0.7 * ft }}>{f}</span>
                      </div>
                    );
                  })}
                </div>
              </div>
              {/* Product, dropped onto the column */}
              <div
                style={{
                  ...tw('flex absolute rounded-[32px] overflow-hidden'),
                  left: x + (COL_W - PHOTO) / 2,
                  top: photoTop,
                  width: PHOTO,
                  height: PHOTO,
                  opacity: clamp((ms - 1000 - i * 200) / 120),
                  boxShadow: '0 18px 36px rgba(0,0,0,0.18)',
                  transform: `rotate(${(1 - drop) * (i - 1) * 8}deg)`,
                }}
              >
                <img src={image(t.photo)} style={{ width: PHOTO, height: PHOTO, objectFit: 'cover' }} />
              </div>
              {/* "Most picked", plain text above the recommended product */}
              {isRec && (
                <div style={{ ...tw('flex absolute justify-center'), left: x, top: photoTop - 52, width: COL_W, opacity: lift }}>
                  <span style={fit(pick, { width: COL_W, lines: 1, max: 28, min: 16, className: `font-bold text-${hl}` })}>{pick}</span>
                </div>
              )}
            </div>
          );
        })}
      </div>
    </div>
  );
}
