export const meta = {
  name: 'introducing-loopwind',
  description: 'Headline plus a grid of feature cards animating in',
  type: 'video',
  size: { width: 1200, height: 676 },
  video: { fps: 60, duration: 5 },
  props: {
    title: 'string[]?',
    features: { type: 'list', label: 'Features', optional: true, min: 1, max: 8, item: { icon: 'string', title: 'string', subtitle: 'string', color: { type: 'color', optional: true } } },
    brandName: 'string?',
    brandUrl: 'string?',
  },
};

// Icon tiles without a color use foreground, primary, accent and a lighter primary from loopwind.json
const defaultFeatures = [
  { icon: '{ }', title: 'React + Tailwind', subtitle: 'Write code, get visuals' },
  { icon: '60', title: 'WASM-Powered', subtitle: 'Blazing fast rendering' },
  { icon: 'AI', title: 'Agent Ready', subtitle: 'Built for automation' },
  { icon: '0', title: 'Zero Config', subtitle: 'Works out of the box' },
];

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

export default function IntroducingLoopwind({
  config,
  tw,
  title = ['Generate Images', '& Videos with Code'],
  features = defaultFeatures,
  brandName = 'loopwind',
  brandUrl = 'loopwind.dev',
}) {
  const c = config.colors;
  const tileColors = [c.foreground, c.primary, c.accent, mix(c.primary, c.foreground, 0.45)];
  const tile = (feature, i) => feature.color || tileColors[i % tileColors.length];
  // Icon text: background or foreground, whichever stands out more on the tile
  const onTile = (bg) => (Math.abs(brightness(bg) - brightness(c.background)) > Math.abs(brightness(bg) - brightness(c.foreground)) ? c.background : c.foreground);
  return (
    <div style={tw('flex w-full h-full bg-background')}>
      {/* Left side - Content */}
      <div style={tw('flex flex-col flex-1 justify-center p-12 pl-20')}>
        {/* Main title */}
        <div style={tw('flex flex-col mb-12 ease-out enter-fade-in/0/800 enter-slide-left/0/600')}>
          {title.map((line, i) => (
            <span key={i} style={tw('text-6xl text-foreground font-black leading-tight text-balance')}>{line}</span>
          ))}
        </div>

        {/* Features - 2x2 using nested flex */}
        <div style={tw('flex flex-col gap-4')}>
          {/* Row 1 */}
          <div style={tw('flex gap-4')}>
            {features.slice(0, 2).map((feature, i) => (
              <div
                key={i}
                style={tw(`flex items-center gap-4 bg-card rounded-2xl p-4 pr-8 ease-out enter-fade-in/${400 + i * 150}/600 enter-slide-up/${400 + i * 150}/500`)}
              >
                <div style={{ ...tw(`flex items-center justify-center w-14 h-14 rounded-xl ease-out enter-scale-in/${500 + i * 150}/400`), backgroundColor: tile(feature, i) }}>
                  <span style={{ ...tw('font-black text-lg'), color: onTile(tile(feature, i)) }}>{feature.icon}</span>
                </div>
                <div style={tw('flex flex-col')}>
                  <span style={tw('text-xl text-foreground font-bold')}>{feature.title}</span>
                  <span style={tw('text-sm text-muted-foreground')}>{feature.subtitle}</span>
                </div>
              </div>
            ))}
          </div>
          {/* Row 2 */}
          <div style={tw('flex gap-4')}>
            {features.slice(2, 4).map((feature, i) => (
              <div
                key={i + 2}
                style={tw(`flex items-center gap-4 bg-card rounded-2xl p-4 pr-8 ease-out enter-fade-in/${700 + i * 150}/600 enter-slide-up/${700 + i * 150}/500`)}
              >
                <div style={{ ...tw(`flex items-center justify-center w-14 h-14 rounded-xl ease-out enter-scale-in/${800 + i * 150}/400`), backgroundColor: tile(feature, i + 2) }}>
                  <span style={{ ...tw('font-black text-lg'), color: onTile(tile(feature, i + 2)) }}>{feature.icon}</span>
                </div>
                <div style={tw('flex flex-col')}>
                  <span style={tw('text-xl text-foreground font-bold')}>{feature.title}</span>
                  <span style={tw('text-sm text-muted-foreground')}>{feature.subtitle}</span>
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* Right side - Logo sidebar */}
      <div style={tw('flex flex-col items-center justify-center w-[40%] bg-card ease-out enter-fade-in/400/800')}>
        <div style={tw('flex flex-col items-center justify-center')}>
          <svg width="200" height="200" viewBox="0 0 100 100" fill="none">
            <path
              d="M50 15 C20 15, 10 45, 30 65 C45 80, 70 75, 75 55 C80 35, 60 25, 50 35 C40 45, 45 60, 55 60 C65 60, 70 50, 65 42"
              stroke={config.colors.foreground}
              strokeWidth="8"
              strokeLinecap="round"
              fill="none"
              style={tw('ease-out enter-stroke-dash-[250]/600/1500')}
            />
          </svg>
          <span style={tw('text-4xl font-black text-foreground tracking-tight mt-4 ease-out enter-fade-in/1800/600')}>{brandName}</span>
          <span style={tw('text-lg text-muted-foreground mt-2 ease-out enter-fade-in/2000/600')}>{brandUrl}</span>
        </div>
      </div>
    </div>
  );
}
