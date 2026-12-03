export const meta = {
  name: 'app-store-screenshot-duo',
  description: 'Two overlapping phones with depth from scale and shadow, each showing one of your screenshots. Colours come from loopwind.json: background, foreground and primary',
  type: 'image',
  size: { width: 1290, height: 2796 },
  props: {
    screenshot: 'string?',
    screenshot2: 'string?',
    eyebrow: 'string?',
    headline: 'string?',
    subhead: 'string?',
    background: 'string?',
    ink: 'string?',
    accent: 'string?',
  },
};

// Colour helpers. Every colour comes from loopwind.json (config.colors), so the template follows any brand.
// Parse a hex colour (#rgb or #rrggbb) to [r, g, b], or null for anything else
function rgb(color) {
  const h = String(color || '').replace('#', '');
  if (!/^[0-9a-f]{3}([0-9a-f]{3})?$/i.test(h)) return null;
  const f = h.length === 3 ? h.split('').map((x) => x + x).join('') : h;
  return [0, 2, 4].map((i) => parseInt(f.slice(i, i + 2), 16));
}
// Perceived brightness 0-1 of a hex colour (non-hex colours count as light)
function brightness(color) {
  const c = rgb(color);
  return c ? (0.299 * c[0] + 0.587 * c[1] + 0.114 * c[2]) / 255 : 1;
}
// Mix two hex colours: t=0 → a, t=1 → b (non-hex colours are returned as they are)
function mix(a, b, t) {
  const [x, y] = [rgb(a), rgb(b)];
  if (!x || !y) return a;
  return '#' + x.map((v, i) => Math.round(v + (y[i] - v) * t).toString(16).padStart(2, '0')).join('');
}
// A hex colour at the given opacity
function alpha(color, a) {
  const c = rgb(color);
  return c ? `rgba(${c[0]},${c[1]},${c[2]},${a})` : color;
}

// Device frame and edge colours, from the darker of the brand's background/foreground.
// On a dark canvas the frame is lifted a little so the device doesn't sink into it.
function deviceColors(c, canvas = c.background) {
  const dark = brightness(c.background) < brightness(c.foreground) ? c.background : c.foreground;
  const lift = brightness(canvas) < 0.3;
  return { frame: lift ? mix(dark, '#ffffff', 0.08) : mix(dark, '#000000', 0.2), edge: mix(dark, '#ffffff', lift ? 0.3 : 0.2) };
}

// Screen aspect of a 1179x2556 iPhone screenshot
const SCREEN_RATIO = 2556 / 1179;

function Phone({ src, width, frame, edge, shadow, dim = null }) {
  const bezel = Math.round(width * 0.03);
  const screenW = width - bezel * 2;
  const screenH = Math.round(screenW * SCREEN_RATIO);
  const height = screenH + bezel * 2;
  const radius = Math.round(width * 0.155);
  const island = { w: Math.round(screenW * 0.3), h: Math.round(screenW * 0.088) };
  const btn = Math.max(6, Math.round(width * 0.011));
  const side = (left, top, h) => (
    <div style={{ display: 'flex', position: 'absolute', left, top: Math.round(height * top), width: btn + 4, height: Math.round(height * h), borderRadius: btn, backgroundColor: edge }} />
  );
  return (
    <div style={{ display: 'flex', position: 'relative', width: width + btn * 2, height, paddingLeft: btn, paddingRight: btn }}>
      {side(0, 0.17, 0.045)}
      {side(0, 0.235, 0.075)}
      {side(0, 0.325, 0.075)}
      {side(width + btn - 4, 0.26, 0.11)}
      <div
        style={{
          display: 'flex',
          width,
          height,
          borderRadius: radius,
          padding: bezel,
          backgroundColor: frame,
          backgroundImage: `linear-gradient(135deg, ${edge} 0%, ${frame} 18%, ${frame} 82%, ${edge} 100%)`,
          boxShadow: shadow,
        }}
      >
        <div style={{ display: 'flex', position: 'relative', width: screenW, height: screenH, borderRadius: radius - bezel, overflow: 'hidden', backgroundColor: '#000' }}>
          <img src={src} width={screenW} height={screenH} style={{ width: screenW, height: screenH, objectFit: 'cover' }} />
          <div style={{ display: 'flex', position: 'absolute', top: Math.round(screenW * 0.032), left: Math.round((screenW - island.w) / 2), width: island.w, height: island.h, borderRadius: island.h, backgroundColor: '#000' }} />
          <div style={{ display: 'flex', position: 'absolute', top: 0, left: 0, width: screenW, height: screenH, backgroundImage: 'linear-gradient(115deg, rgba(255,255,255,0.10) 0%, rgba(255,255,255,0.03) 30%, rgba(255,255,255,0) 31%)' }} />
          {dim ? <div style={{ display: 'flex', position: 'absolute', top: 0, left: 0, width: screenW, height: screenH, backgroundColor: dim }} /> : null}
        </div>
      </div>
    </div>
  );
}

export default function AppStoreScreenshotDuo({
  image,
  config,
  screenshot,
  screenshot2,
  eyebrow = 'GREENHOUSE',
  headline = 'Every plant,\nperfectly timed.',
  subhead = 'Watering reminders that learn from the light in your home.',
  background,
  ink,
  accent,
}) {
  // Colours from loopwind.json unless the props override them
  const c = config.colors;
  const dev = deviceColors(c, background || c.background);
  background = background || c.background;
  ink = ink || c.foreground;
  accent = accent || (Math.abs(brightness(c.primary) - brightness(background)) > 0.25 ? c.primary : ink);
  const front = image(screenshot ? 'screenshot' : './screen-3.png');
  const back = image(screenshot2 ? 'screenshot2' : './screen-6.png');

  return (
    <div style={{ display: 'flex', position: 'relative', width: '100%', height: '100%', backgroundColor: background, overflow: 'hidden' }}>
      {/* Copy */}
      <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', position: 'absolute', left: 0, top: 210, width: 1290 }}>
        <span style={{ fontSize: 40, fontWeight: 700, color: accent, letterSpacing: 8 }}>{eyebrow}</span>
        <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', marginTop: 46 }}>
          {headline.split('\n').map((line) => (
            <span key={line} style={{ fontSize: 132, fontWeight: 700, color: ink, letterSpacing: -5.5, lineHeight: 1.02 }}>
              {line}
            </span>
          ))}
        </div>
        <span style={{ fontSize: 48, color: ink, opacity: 0.68, marginTop: 50, maxWidth: 900, textAlign: 'center', lineHeight: 1.32, letterSpacing: -0.4 }}>{subhead}</span>
      </div>

      {/* Back phone: smaller, set higher and to the left */}
      <div style={{ display: 'flex', position: 'absolute', left: 10, top: 930 }}>
        <Phone src={back} width={700} frame={mix(dev.frame, '#000000', 0.3)} edge={mix(dev.edge, '#000000', 0.15)} shadow="0 24px 48px rgba(0,0,0,0.30)" dim={alpha(mix(background, '#000000', 0.3), 0.25)} />
      </div>

      {/* Front phone */}
      <div style={{ display: 'flex', position: 'absolute', left: 430, top: 1110 }}>
        <Phone src={front} width={820} frame={dev.frame} edge={dev.edge} shadow="0 40px 80px rgba(0,0,0,0.40)" />
      </div>
    </div>
  );
}
