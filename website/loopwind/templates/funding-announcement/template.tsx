export const meta = {
  name: 'funding-announcement',
  description: 'A funding announcement: the amount counts up beside a staircase of past rounds, the newest round rises tallest, then the investors and what the money is for fade in',
  type: 'video',
  size: { width: 1920, height: 1080 },
  video: { fps: 30, duration: 9 },
  props: {
    product: 'string?',
    lead: 'string?',
    amount: 'number?',
    prefix: 'string?',
    suffix: 'string?',
    round: 'string?',
    investors: { type: 'text', optional: true },
    rounds: { type: 'list', optional: true, min: 2, max: 5, item: { name: 'string', amount: 'number', year: 'string' } },
    nextTitle: 'string?',
    next: 'string[]?',
  },
};

const clamp = (v: number) => Math.max(0, Math.min(1, v));
const inOut = (t: number) => (t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2);
const outCubic = (t: number) => 1 - Math.pow(1 - t, 3);
const outBack = (t: number) => 1 + 2.2 * Math.pow(t - 1, 3) + 1.2 * Math.pow(t - 1, 2);

const defaultRounds = [
  { name: 'Pre-seed', amount: 1.2, year: '2022' },
  { name: 'Seed', amount: 5, year: '2024' },
  { name: 'Series A', amount: 24, year: '2026' },
];

export default function FundingAnnouncement({
  tw,
  fit,
  count,
  frame,
  config,
  product = 'Lumen Labs',
  lead = 'We raised',
  amount = 24,
  prefix = '$',
  suffix = 'M',
  round = 'Series A',
  investors = 'Led by Harbor Point Capital, with Fieldstone and 30 founders who use the product every day.',
  rounds = defaultRounds,
  nextTitle = 'What it is for',
  next = ['Doubling the engineering team', 'A data region in Frankfurt', 'Free plan for students, forever'],
}) {
  const c = config?.colors || {};
  const ms = (frame / 30) * 1000;
  const k = (d: number, dur = 600) => outCubic(clamp((ms - d) / dur));
  const out = 1 - inOut(clamp((ms - 8450) / 500));
  const list = rounds.slice(0, 5);
  const max = Math.max(...list.map((r) => r.amount));
  const CH = 560; // chart height for the tallest bar

  return (
    <div style={tw('flex w-full h-full bg-background')}>
      <div style={{ ...tw('flex w-full h-full px-[120px] py-[96px]'), opacity: out }}>
        {/* Copy */}
        <div style={tw('flex flex-col w-[760px] h-full')}>
          <div style={{ ...tw('flex items-center gap-4'), opacity: k(0, 400) }}>
            <div style={tw('flex w-12 h-12 rounded-full bg-foreground items-center justify-center')}>
              <div style={tw('flex w-5 h-5 rounded-full bg-primary')} />
            </div>
            <span style={fit(product, { width: 560, max: 34, min: 20, className: 'font-semibold text-foreground tracking-tight' })}>{product}</span>
          </div>

          <div style={tw('flex flex-col flex-1 justify-center')}>
            <div style={{ ...tw('flex'), opacity: k(200), transform: `translateY(${(1 - k(200)) * 20}px)` }}>
              <span style={fit(lead, { width: 700, max: 64, min: 30, className: 'font-medium text-muted-foreground tracking-tight' })}>{lead}</span>
            </div>
            <div style={{ ...tw('flex text-[210px] font-bold text-foreground tracking-tighter leading-none mt-2'), opacity: k(300, 400) }}>
              {count(amount, { start: 350, duration: 2300, prefix, suffix, decimals: amount % 1 ? 1 : 0, ease: 'out-expo' })}
            </div>
            <div style={{ ...tw('flex mt-5'), opacity: k(1800) }}>
              <span style={fit(round, { width: 700, max: 52, min: 26, className: 'font-semibold text-primary tracking-tight' })}>{round}</span>
            </div>
            <div style={{ ...tw('flex mt-8'), opacity: k(2900, 700), transform: `translateY(${(1 - k(2900, 700)) * 16}px)` }}>
              <span style={fit(investors, { width: 720, lines: 3, max: 32, min: 18, className: 'text-muted-foreground leading-snug' })}>{investors}</span>
            </div>
          </div>

          <div style={{ ...tw('flex flex-col'), opacity: k(4200) }}>
            <span style={fit(nextTitle, { width: 700, max: 24, min: 14, className: 'font-medium text-muted-foreground' })}>{nextTitle}</span>
            <div style={tw('flex flex-col mt-4 gap-3')}>
              {next.slice(0, 3).map((n, i) => {
                const kk = k(4400 + i * 220);
                return (
                  <div key={i} style={{ ...tw('flex items-center gap-4'), opacity: kk, transform: `translateX(${(1 - kk) * 20}px)` }}>
                    <div style={tw('flex w-[10px] h-[10px] rounded-full bg-primary')} />
                    <span style={fit(n, { width: 680, max: 30, min: 16, className: 'font-medium text-foreground' })}>{n}</span>
                  </div>
                );
              })}
            </div>
          </div>
        </div>

        {/* Staircase of rounds */}
        <div style={tw('flex flex-1 items-end justify-end gap-6 pl-[80px]')}>
          {list.map((r, i) => {
            const last = i === list.length - 1;
            const t0 = 900 + i * 450;
            const g = last ? outBack(clamp((ms - t0) / 1100)) : inOut(clamp((ms - t0) / 800));
            const h = Math.max(0, Math.max(70, Math.sqrt(r.amount / max) * CH) * g);
            const lab = k(t0 + 500, 500);
            return (
              <div key={i} style={tw('flex flex-col flex-1 items-stretch justify-end h-full')}>
                <div style={{ ...tw('flex flex-col mb-5'), opacity: lab }}>
                  <span style={{ fontSize: 46, fontWeight: 700, color: last ? c.primary : c.foreground, letterSpacing: -1.5 }}>{`${prefix}${r.amount}${suffix}`}</span>
                  <span style={fit(r.name, { width: 220, max: 26, min: 14, className: 'text-muted-foreground font-medium mt-1' })}>{r.name}</span>
                </div>
                <div
                  style={{
                    display: 'flex',
                    height: h,
                    borderRadius: 20,
                    backgroundColor: last ? c.primary : c.card,
                    border: last ? 'none' : `2px solid ${c.border}`,
                    alignItems: 'flex-end',
                    padding: h > 60 ? 20 : 0,
                    opacity: clamp((ms - t0) / 200),
                  }}
                >
                  <span style={{ fontSize: 24, fontWeight: 600, color: last ? c['primary-foreground'] : c['muted-foreground'], opacity: lab }}>{r.year}</span>
                </div>
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
}
