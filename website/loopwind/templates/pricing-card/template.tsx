export const meta = {
  name: 'pricing-card',
  description: 'Pricing tiers slide in with a highlighted most-popular plan and staggered feature lists',
  type: 'video',
  size: { width: 1200, height: 630 },
  video: { fps: 30, duration: 4 },
  props: {
    title: 'string?',
    plans: '{name: string, price: string, period?: string, features: string[], highlighted?: boolean}[]?',
  },
};

const defaultPlans = [
  { name: 'Starter', price: '$0', period: '/mo', features: ['1 project', 'Community support', 'Basic analytics'] },
  { name: 'Pro', price: '$24', period: '/mo', features: ['Unlimited projects', 'Priority support', 'Advanced analytics'], highlighted: true },
  { name: 'Team', price: '$79', period: '/mo', features: ['Everything in Pro', 'SSO & audit logs', 'Dedicated manager'] },
];

function Check({ color }) {
  return (
    <svg width="18" height="18" viewBox="0 0 24 24" fill="none">
      <path d="M5 12.5 L10 17.5 L19 7" stroke={color} strokeWidth="3" strokeLinecap="round" strokeLinejoin="round" fill="none" />
    </svg>
  );
}

export default function PricingCard({
  tw,
  config,
  title = 'Simple, transparent pricing',
  plans = defaultPlans,
}) {
  return (
    <div style={tw('flex flex-col w-full h-full bg-background items-center justify-center px-16')}>
      <span style={tw('text-5xl font-bold text-foreground tracking-tight mb-12 ease-out enter-fade-in/0/600 enter-slide-up/0/500')}>
        {title}
      </span>
      <div style={tw('flex items-center gap-6 w-full')}>
        {plans.map((plan, i) => {
          const start = 300 + i * 200;
          const hl = plan.highlighted;
          const card = hl
            ? 'bg-primary border-primary py-12'
            : 'bg-card border-border py-9';
          const text = hl ? 'text-primary-foreground' : 'text-foreground';
          const muted = hl ? 'text-primary-foreground/60' : 'text-muted-foreground';
          return (
            <div
              key={i}
              style={tw(`flex flex-col flex-1 rounded-3xl border px-8 ${card} ease-out-cubic enter-fade-in/${start}/600 enter-slide-up/${start}/700`)}
            >
              <div style={tw('flex items-center justify-between')}>
                <span style={tw(`text-xl font-semibold ${text}`)}>{plan.name}</span>
                {hl ? (
                  <div style={tw('flex px-3 py-1 rounded-full bg-background ease-out enter-fade-in/1400/400 enter-scale-in/1400/500')}>
                    <span style={tw('text-sm font-semibold text-foreground')}>Popular</span>
                  </div>
                ) : null}
              </div>
              <div style={tw('flex items-end mt-4 mb-6')}>
                <span style={tw(`text-6xl font-black tracking-tight ${text}`)}>{plan.price}</span>
                <span style={tw(`text-xl mb-2 ml-1 ${muted}`)}>{plan.period || ''}</span>
              </div>
              <div style={tw('flex flex-col gap-4')}>
                {plan.features.map((f, j) => (
                  <div
                    key={j}
                    style={tw(`flex items-center gap-3 ease-out enter-fade-in/${start + 500 + j * 120}/400`)}
                  >
                    <Check color={hl ? config.colors['primary-foreground'] : config.colors['muted-foreground']} />
                    <span style={tw(`text-xl ${text}`)}>{f}</span>
                  </div>
                ))}
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}
