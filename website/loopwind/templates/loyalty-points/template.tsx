export const meta = {
  name: 'loyalty-points',
  description: "A personal points update: the greeting rises in, the balance counts up from zero like an odometer as the bar fills toward the next tier, the rewards they can redeem slide in one by one and the CTA springs in, then it fades out to loop. Every line is a prop ({name}, {tier} and {n} are filled in).",
  type: 'video',
  size: { width: 1080, height: 1080 },
  // the balance rolls 0.7–2.5s, rewards arrive by ~3.4s, fade out from 6.4s
  video: { fps: 30, duration: 7 },
  props: {
    intro: 'string?',
    memberLabel: 'string?',
    unit: 'string?',
    toNext: 'string?',
    reached: 'string?',
    rewardsTitle: 'string?',
    costLabel: 'string?',
    moreLabel: 'string?',
    name: 'string?',
    brand: 'string?',
    points: 'number?',
    tier: 'string?',
    nextTier: 'string?',
    nextAt: 'number?',
    rewards: { type: 'list', label: 'Rewards', optional: true, min: 1, max: 3, item: { name: 'string', cost: { type: 'number' }, image: 'string' } },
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

const fmt = (n) => n.toLocaleString('en-US');

export default function LoyaltyPoints({
  tw,
  fit,
  image,
  config,
  split,
  count,
  frame,
  intro = "{name}, you've earned",
  memberLabel = '{tier} member',
  unit = 'points',
  toNext = '{n} points until {tier}',
  reached = 'Welcome to {tier}',
  rewardsTitle = 'Ready to redeem',
  costLabel = '{n} pts',
  moreLabel = '{n} more',
  name = 'Hannah',
  brand = 'Dewly Skin',
  points = 2380,
  tier = 'Pearl',
  nextTier = 'Opal',
  nextAt = 3000,
  rewards = [
    { name: 'Bright Night Serum', cost: 2000, image: 'serum.jpg' },
    { name: 'Calm Barrier Balm', cost: 1500, image: 'cream.jpg' },
    { name: 'Cotton Day Tote', cost: 2800, image: 'tote.jpg' },
  ],
  cta = 'Redeem your points',
}) {
  const c = config.colors;
  // Text from props is sized with fit(), so longer languages shrink instead of overflowing
  const fs = (text, width, max, min, className, lines = 1) => fit(text, { width, lines, max, min, className }).fontSize;
  const hl = Math.abs(brightness(c.primary) - brightness(c.background)) > 0.25 ? 'primary' : 'foreground';
  const shots = rewards.map((r) => image(r.image));
  const pct = Math.max(0, Math.min(1, points / nextAt));
  const BAR = 920;
  const ms = (frame / 30) * 1000;
  const easeOut = (t) => 1 - Math.pow(1 - Math.min(1, Math.max(0, t)), 3);
  // Sentences are props with {name}, {tier} and {n} placeholders, so a translator can reorder them
  const fill = (str, vars) => String(str).replace(/\{(\w+)\}/g, (m, k) => (vars[k] !== undefined ? vars[k] : m));
  // Lines drawn with split() are measured a little narrower than their box: split() puts a fixed
  // 0.25em gap between words, which runs a few px wider than the measured text
  const introText = fill(intro, { name });
  const memberText = fill(memberLabel, { tier });
  const progressText = points >= nextAt ? fill(reached, { tier: nextTier }) : fill(toNext, { n: fmt(nextAt - points), tier: nextTier });
  const unitSize = fs(unit, 230, 36, 20, 'font-bold');
  // Fixed width for the balance: the unit sits beside it in the remaining ~240px
  const bigSize = fs(fmt(points), 660, 190, 90, 'font-bold tracking-tighter');
  const ROLL = { start: 700, duration: 1800 };
  const fillT = easeOut((ms - ROLL.start) / ROLL.duration);

  return (
    <div style={tw('flex w-full h-full bg-background')}>
    <div style={tw('flex flex-col w-full h-full px-20 pt-16 pb-16 exit-fade-out/6400/500')}>
      <div style={tw('flex items-center justify-between ease-out enter-fade-in/0/600')}>
        <span style={{ ...tw('font-bold tracking-tight text-foreground'), fontSize: fs(brand, 500, 30, 18, 'font-bold tracking-tight') }}>{brand}</span>
        <span style={{ ...tw('text-muted-foreground'), fontSize: fs(memberText, 380, 24, 16, '') }}>{memberText}</span>
      </div>

      <div style={{ ...tw('flex mt-14 text-foreground leading-none'), width: 920, height: 60, alignItems: 'center', fontSize: fs(introText, 870, 52, 32, 'leading-none'), whiteSpace: 'nowrap' }}>
        {split(introText, { by: 'words', preset: 'rise', start: 200, stagger: 80 })}
      </div>
      <div style={tw('flex items-end gap-5')}>
        <span style={{ ...tw(`flex font-bold tracking-tighter text-${hl} ease-out enter-fade-in/600/300`), fontSize: bigSize, lineHeight: 0.95 }}>
          {count(points, { from: 0, start: ROLL.start, duration: ROLL.duration, ease: 'out-cubic' })}
        </span>
        <span style={{ ...tw('font-bold text-foreground mb-5 ease-out enter-fade-in-left/900/600'), fontSize: unitSize }}>{unit}</span>
      </div>

      <div style={{ ...tw('flex mt-8 rounded-full bg-border ease-out enter-fade-in/700/500'), width: BAR, height: 12 }}>
        <div style={{ ...tw(`flex rounded-full bg-${hl}`), width: BAR * pct * fillT, height: 12 }} />
      </div>
      <span style={{ ...tw('text-muted-foreground mt-4 ease-out enter-fade-in-up/2300/600'), fontSize: fs(progressText, 920, 24, 16, '') }}>{progressText}</span>

      <span style={{ ...tw('font-bold text-foreground mt-12 ease-out enter-fade-in-up/2500/600'), fontSize: fs(rewardsTitle, 920, 30, 20, 'font-bold') }}>{rewardsTitle}</span>
      <div style={tw('flex flex-col mt-3')}>
        {rewards.slice(0, 3).map((r, i) => {
          const ok = points >= r.cost;
          const costText = ok ? fill(costLabel, { n: fmt(r.cost) }) : fill(moreLabel, { n: fmt(r.cost - points) });
          return (
            <div key={i} style={{ ...tw(`flex items-center py-4 ease-out enter-fade-in-right/${2700 + i * 160}/700`), borderTop: i ? `2px solid ${c.border}` : 'none' }}>
              <div style={{ ...tw('flex rounded-xl overflow-hidden bg-card'), width: 72, height: 72 }}>
                <img src={shots[i]} style={{ width: 72, height: 72, objectFit: 'cover' }} />
              </div>
              <div style={{ ...tw('flex ml-6'), width: 520 }}>
                <span style={fit(r.name, { lines: 1, max: 32, min: 22, className: `font-bold ${ok ? 'text-foreground' : 'text-muted-foreground'}` })}>{r.name}</span>
              </div>
              <span style={{ ...tw(`ml-auto ${ok ? 'font-bold text-foreground' : 'text-muted-foreground'}`), fontSize: fs(costText, 230, 24, 16, ok ? 'font-bold' : '') }}>{costText}</span>
            </div>
          );
        })}
      </div>

      <div style={tw('flex flex-1')} />
      <div style={tw('flex items-center gap-3 px-10 py-5 rounded-full bg-primary self-start ease-spring enter-zoom-in/3400/600')}>
        <span style={{ ...tw('font-bold text-primary-foreground'), fontSize: fs(cta, 760, 30, 18, 'font-bold') }}>{cta}</span>
        <svg width="26" height="26" viewBox="0 0 24 24">
          <path d="M5 12 H18 M13 6 L19 12 L13 18" stroke={c['primary-foreground']} strokeWidth="2.8" fill="none" strokeLinecap="round" strokeLinejoin="round" />
        </svg>
      </div>
    </div>
    </div>
  );
}
