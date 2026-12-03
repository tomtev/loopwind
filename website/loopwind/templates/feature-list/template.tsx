export const meta = {
  name: 'feature-list',
  description: 'Product features slide in one by one, each with an animated check mark',
  type: 'video',
  size: { width: 1200, height: 630 },
  video: { fps: 30, duration: 4 },
  props: {
    eyebrow: 'string?',
    title: 'string?',
    features: 'string[]?',
  },
};

const defaultFeatures = [
  'Real-time collaboration',
  'Unlimited projects',
  'End-to-end encryption',
  'One-click deploys',
  '24/7 priority support',
];

export default function FeatureList({
  tw,
  config,
  eyebrow = 'Acme Pro',
  title = 'Everything your team needs to ship faster',
  features = defaultFeatures,
}) {
  return (
    <div style={tw('flex w-full h-full bg-background items-center px-20 gap-16')}>
      <div style={tw('flex flex-col w-[42%]')}>
        <div style={tw('flex mb-6 ease-out enter-fade-in/0/500 enter-slide-up/0/500')}>
          <div style={tw('flex px-4 py-2 rounded-full border border-border bg-card')}>
            <span style={tw('text-base font-medium text-muted-foreground')}>{eyebrow}</span>
          </div>
        </div>
        <span style={tw('text-5xl font-bold text-foreground leading-tight tracking-tight ease-out enter-fade-in/150/700 enter-slide-up/150/600')}>
          {title}
        </span>
      </div>
      <div style={tw('flex flex-col flex-1 gap-3')}>
        {features.map((feature, i) => {
          const start = 500 + i * 300;
          return (
            <div
              key={i}
              style={tw(`flex items-center gap-4 bg-card border border-border rounded-2xl px-5 py-4 ease-out enter-fade-in/${start}/500 enter-slide-left/${start}/500`)}
            >
              <div style={tw(`flex items-center justify-center w-9 h-9 rounded-full bg-primary ease-spring enter-scale-in/${start + 150}/500`)}>
                <svg width="20" height="20" viewBox="0 0 24 24" fill="none">
                  <path
                    d="M5 12.5 L10 17.5 L19 7"
                    stroke={config.colors['primary-foreground']}
                    strokeWidth="3"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    fill="none"
                    style={tw(`ease-out enter-stroke-dash-[22]/${start + 250}/400`)}
                  />
                </svg>
              </div>
              <span style={tw('text-2xl font-semibold text-foreground')}>{feature}</span>
            </div>
          );
        })}
      </div>
    </div>
  );
}
