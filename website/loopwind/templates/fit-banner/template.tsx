export const meta = {
  name: 'fit-banner',
  description: 'Sale banner whose headline and button text are sized with fit(), so every language fits the same layout. Colours come from loopwind.json: primary (a gradient into a deeper shade) and primary-foreground',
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

// Perceived brightness 0-1 of a hex colour (non-hex colours count as light)
function brightness(color) {
  const h = String(color || '').replace('#', '');
  if (!/^[0-9a-f]{3}([0-9a-f]{3})?$/i.test(h)) return 1;
  const f = h.length === 3 ? h.split('').map((x) => x + x).join('') : h;
  const [r, g, b] = [0, 2, 4].map((i) => parseInt(f.slice(i, i + 2), 16) / 255);
  return 0.299 * r + 0.587 * g + 0.114 * b;
}
// Mix two hex colours: t = 0 is a, t = 1 is b
function mix(a, b, t) {
  const rgb = (c) => { const h = c.replace('#', ''); const f = h.length === 3 ? h.split('').map((x) => x + x).join('') : h.slice(0, 6); return [0, 2, 4].map((i) => parseInt(f.slice(i, i + 2), 16)); };
  const [x, y] = [rgb(a), rgb(b)];
  return '#' + x.map((v, i) => Math.round(v + (y[i] - v) * t).toString(16).padStart(2, '0')).join('');
}

export default function FitBanner({
  config,
  fit,
  tw,
  eyebrow = 'Summer sale',
  headline = 'Everything you need for summer, now 30% off',
  cta = 'Shop now',
  lang = 'EN',
  fixed = false,
}) {
  const c = config.colors;
  // Gradient from primary into a deeper shade (darker under light text, lighter under dark text)
  const deep = mix(c.primary, brightness(c['primary-foreground']) > 0.5 ? '#000000' : '#ffffff', 0.3);
  // fixed: the same text at one hard-coded size, to show what happens without fit()
  const headlineStyle = fixed
    ? { ...tw('text-[110px] font-bold tracking-tight text-balance'), lineHeight: 1.05 }
    : fit(headline, { lines: 3, max: 110, min: 40, className: 'font-bold tracking-tight text-balance', lineHeight: 1.05 });
  const ctaStyle = fixed
    ? tw('text-[34px] font-semibold')
    : fit(cta, { max: 34, min: 18, className: 'font-semibold' });

  return (
    <div style={{ ...tw('flex flex-col w-full h-full p-20 justify-between'), background: `linear-gradient(135deg, ${c.primary} 0%, ${deep} 100%)`, color: c['primary-foreground'] }}>
      <div style={tw('flex items-center justify-between')}>
        <span style={tw('text-2xl font-semibold opacity-90')}>{eyebrow}</span>
        <span style={tw('text-2xl font-bold opacity-70 tracking-widest')}>{lang}</span>
      </div>

      <div style={{ ...tw('flex items-center'), width: HEADLINE.width, height: HEADLINE.height, overflow: fixed ? 'visible' : 'hidden' }}>
        <span style={headlineStyle}>{headline}</span>
      </div>

      <div style={tw('flex items-center justify-between')}>
        <div style={{ ...tw('flex items-center justify-center h-20 rounded-full bg-primary-foreground text-primary'), width: BUTTON.width, paddingLeft: BUTTON.padding, paddingRight: BUTTON.padding }}>
          <span style={{ ...ctaStyle, whiteSpace: 'nowrap' }}>{cta}</span>
        </div>
        <span style={tw('text-2xl font-semibold opacity-80')}>northwind.shop</span>
      </div>
    </div>
  );
}
