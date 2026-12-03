export const meta = {
  name: 'fit-banner',
  description: 'Sale banner whose headline and button text are sized with fit(), so every language fits the same layout',
  type: 'image',
  size: { width: 1200, height: 630 },
  props: {
    eyebrow: 'string?',
    headline: 'string?',
    cta: 'string?',
    lang: 'string?',
    fixed: 'boolean?',
  },
};

// Headline area: 1200 − 2 × 80 padding, and about half the height
const HEADLINE = { width: 1040, height: 300 };
// Button: 360px wide with 40px padding each side
const BUTTON = { width: 360, padding: 40 };
// fit() has no width or height below: it fits the element each text sits in

export default function FitBanner({
  fit,
  tw,
  eyebrow = 'Summer sale',
  headline = 'Everything you need for summer, now 30% off',
  cta = 'Shop now',
  lang = 'EN',
  fixed = false,
}) {
  // fixed: the same text at one hard-coded size, to show what happens without fit()
  const headlineStyle = fixed
    ? { ...tw('text-[110px] font-bold tracking-tight text-balance'), lineHeight: 1.05 }
    : fit(headline, { lines: 3, max: 110, min: 40, className: 'font-bold tracking-tight text-balance', lineHeight: 1.05 });
  const ctaStyle = fixed
    ? tw('text-[34px] font-semibold')
    : fit(cta, { max: 34, min: 18, className: 'font-semibold' });

  return (
    <div style={{ ...tw('flex flex-col w-full h-full p-20 justify-between'), background: 'linear-gradient(135deg, #f97316 0%, #db2777 100%)', color: '#ffffff' }}>
      <div style={tw('flex items-center justify-between')}>
        <span style={tw('text-2xl font-semibold opacity-90')}>{eyebrow}</span>
        <span style={tw('text-2xl font-bold opacity-70 tracking-widest')}>{lang}</span>
      </div>

      <div style={{ ...tw('flex items-center'), width: HEADLINE.width, height: HEADLINE.height, overflow: fixed ? 'visible' : 'hidden' }}>
        <span style={headlineStyle}>{headline}</span>
      </div>

      <div style={tw('flex items-center justify-between')}>
        <div style={{ ...tw('flex items-center justify-center h-20 rounded-full bg-white'), width: BUTTON.width, paddingLeft: BUTTON.padding, paddingRight: BUTTON.padding, color: '#be185d' }}>
          <span style={{ ...ctaStyle, whiteSpace: 'nowrap' }}>{cta}</span>
        </div>
        <span style={tw('text-2xl font-semibold opacity-80')}>northwind.shop</span>
      </div>
    </div>
  );
}
