export const meta = {
  name: 'customer-milestone-confetti',
  description: 'A customer counter rolls up to the milestone, a burst of confetti dots falls around it, and a row of customer initials stacks in below',
  type: 'video',
  size: { width: 1080, height: 1080 },
  video: { fps: 30, duration: 8 },
  props: {
    product: 'string?',
    date: 'string?',
    lead: 'string?',
    value: 'number?',
    unit: 'string?',
    thanks: { type: 'text', optional: true },
    initials: 'string[]?',
    more: 'string?',
  },
};

// Pseudo-random, the same on every frame
const rand = (i: number, s: number) => {
  const x = Math.sin(i * 127.1 + s * 311.7) * 43758.5453;
  return x - Math.floor(x);
};
const clamp = (v: number) => Math.max(0, Math.min(1, v));

export default function CustomerMilestoneConfetti({
  tw,
  fit,
  count,
  frame,
  config,
  product = 'Ledgerly',
  date = 'March 2026',
  lead = 'We just passed',
  value = 10000,
  unit = 'customers',
  thanks = 'Thank you for building your books with us, one invoice at a time.',
  initials = ['AK', 'MR', 'JS', 'LW', 'TP', 'NB', 'EO', 'RH', 'DC'],
  more = '+ thousands more teams',
}) {
  const c = config?.colors || {};
  const t = (frame / 30) * 1000; // ms
  const COUNT_START = 500;
  const COUNT_DUR = 2300;
  const BURST = COUNT_START + COUNT_DUR - 150;
  const END = 8000;

  const label = value.toLocaleString('en-US');
  const numStyle = fit(label, { width: 900, max: 230, min: 90, className: 'font-bold tracking-tighter leading-none' });

  // Confetti: dots and short strips burst from behind the number, then fall
  const palette = [c.primary, c.foreground, c['muted-foreground'], c.primary];
  const bits = Array.from({ length: 120 }, (_, i) => {
    const ang = -Math.PI / 2 + (rand(i, 1) - 0.5) * Math.PI * 1.5;
    const speed = 520 + rand(i, 2) * 820; // px/s
    const life = (t - BURST - rand(i, 3) * 120) / 1000;
    if (life < 0) return null;
    const x = 540 + Math.cos(ang) * speed * life * Math.exp(-life * 0.9);
    const y = 470 + Math.sin(ang) * speed * life * Math.exp(-life * 0.9) + 0.5 * 900 * life * life * 0.55;
    const size = 9 + rand(i, 4) * 14;
    const strip = rand(i, 5) > 0.55;
    const op = clamp(1 - (life - 2.2) / 0.9) * clamp(life / 0.08);
    return (
      <div
        key={i}
        style={{
          display: 'flex',
          position: 'absolute',
          left: x - size / 2,
          top: y - size / 2,
          width: strip ? size * 0.45 : size,
          height: strip ? size * 1.4 : size,
          borderRadius: strip ? 2 : size,
          backgroundColor: palette[i % palette.length],
          opacity: op,
          transform: `rotate(${(rand(i, 6) * 360 + life * 400 * (rand(i, 7) - 0.5)).toFixed(1)}deg)`,
        }}
      />
    );
  });

  // Number lands with a small pop when the burst fires
  const pop = t > BURST ? 1 + 0.06 * Math.sin(clamp((t - BURST) / 380) * Math.PI) : 1;

  return (
    <div style={tw('flex flex-col w-full h-full bg-background relative')}>
      <div style={tw('flex w-full h-full flex-col absolute inset-0 ease-in exit-fade-out/7580/400')}>
        {/* Header */}
        <div style={tw('flex items-center justify-between px-[72px] pt-[64px] ease-out enter-fade-in/0/500')}>
          <div style={tw('flex items-center gap-3')}>
            <div style={tw('flex w-9 h-9 rounded-lg bg-foreground items-end justify-end p-[6px]')}>
              <div style={tw('flex w-3 h-3 rounded-full bg-primary')} />
            </div>
            <span style={fit(product, { width: 420, max: 30, min: 18, className: 'font-semibold text-foreground tracking-tight' })}>{product}</span>
          </div>
          <span style={fit(date, { width: 300, max: 24, min: 14, className: 'text-muted-foreground text-right' })}>{date}</span>
        </div>

        {/* Centre */}
        <div style={tw('flex flex-col flex-1 items-center justify-center px-[72px]')}>
          <div style={tw('flex w-full justify-center ease-out enter-fade-in-up/150/700')}>
            <span style={fit(lead, { width: 860, max: 44, min: 22, className: 'text-muted-foreground font-medium text-center' })}>{lead}</span>
          </div>
          <div style={tw('flex ease-out enter-fade-in-up/100/600')}>
          <div style={{ ...tw('flex text-foreground mt-4'), ...numStyle, transform: `scale(${pop})` }}>
            {count(value, { start: COUNT_START, duration: COUNT_DUR, ease: 'out-expo' })}
          </div>
          </div>
          <div style={tw('flex w-full justify-center mt-2 ease-out enter-bounce-in/2500/600')}>
            <span style={fit(unit, { width: 860, max: 84, min: 36, className: 'font-bold text-primary tracking-tight text-center' })}>{unit}</span>
          </div>
          <div style={tw('flex w-full justify-center mt-8 ease-out enter-fade-in-up/3200/800')}>
            <span style={fit(thanks, { width: 780, lines: 2, max: 34, min: 18, className: 'text-muted-foreground text-center leading-snug text-balance' })}>{thanks}</span>
          </div>
        </div>

        {/* Customer initials stack in */}
        <div style={tw('flex items-center justify-center pb-[84px] gap-5')}>
          <div style={tw('flex')}>
            {initials.slice(0, 9).map((s, i) => (
              <div
                key={i}
                style={{
                  ...tw(`flex w-[84px] h-[84px] rounded-full bg-card border-4 border-background items-center justify-center ease-spring enter-bounce-in-up/${3600 + i * 90}/600`),
                  marginLeft: i === 0 ? 0 : -20,
                }}
              >
                <span style={tw('text-2xl font-semibold text-card-foreground')}>{s}</span>
              </div>
            ))}
          </div>
          <div style={tw(`flex ease-out enter-fade-in-left/${3700 + initials.length * 90}/600`)}>
            <span style={fit(more, { width: 260, max: 30, min: 14, className: 'text-muted-foreground font-medium' })}>{more}</span>
          </div>
        </div>
      </div>

      {/* Confetti on top */}
      <div style={{ display: 'flex', position: 'absolute', left: 0, top: 0, width: 1080, height: 1080, opacity: t > END - 500 ? clamp((END - t) / 450) : 1 }}>{bits}</div>
    </div>
  );
}
