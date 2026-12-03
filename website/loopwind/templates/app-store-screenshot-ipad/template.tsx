export const meta = {
  name: 'app-store-screenshot-ipad',
  description: '13-inch iPad screenshot on a dark premium background with feature chips; the tablet shows your screenshot. Colours come from loopwind.json: the darker of background/foreground is the canvas, primary the accent',
  type: 'image',
  // 13" iPad App Store size (portrait)
  size: { width: 2048, height: 2732 },
  props: {
    screenshot: 'string?',
    appName: 'string?',
    headline: 'string?',
    subhead: 'string?',
    features: 'string?',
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

// Screen aspect of a 2048x2732 iPad screenshot
const SCREEN_RATIO = 2732 / 2048;

function Tablet({ src, width, frame, edge, shadow }) {
  const bezel = Math.round(width * 0.036);
  const screenW = width - bezel * 2;
  const screenH = Math.round(screenW * SCREEN_RATIO);
  const height = screenH + bezel * 2;
  const radius = Math.round(width * 0.062);
  const btn = Math.max(6, Math.round(width * 0.006));
  return (
    <div style={{ display: 'flex', position: 'relative', width: width + btn * 2, height, paddingLeft: btn, paddingRight: btn, paddingTop: btn }}>
      {/* Top button and volume buttons */}
      <div style={{ display: 'flex', position: 'absolute', left: width - Math.round(width * 0.2), top: 0, width: Math.round(width * 0.08), height: btn + 6, borderRadius: btn, backgroundColor: edge }} />
      <div style={{ display: 'flex', position: 'absolute', left: width + btn - 6, top: Math.round(height * 0.06), width: btn + 6, height: Math.round(height * 0.05), borderRadius: btn, backgroundColor: edge }} />
      <div style={{ display: 'flex', position: 'absolute', left: width + btn - 6, top: Math.round(height * 0.12), width: btn + 6, height: Math.round(height * 0.05), borderRadius: btn, backgroundColor: edge }} />
      <div
        style={{
          display: 'flex',
          position: 'relative',
          width,
          height,
          borderRadius: radius,
          padding: bezel,
          backgroundColor: frame,
          backgroundImage: `linear-gradient(135deg, ${edge} 0%, ${frame} 12%, ${frame} 88%, ${edge} 100%)`,
          boxShadow: shadow,
        }}
      >
        {/* Front camera */}
        <div style={{ display: 'flex', position: 'absolute', left: Math.round(width / 2 - 9), top: Math.round(bezel / 2 - 9), width: 18, height: 18, borderRadius: 9, backgroundColor: edge }} />
        <div style={{ display: 'flex', position: 'relative', width: screenW, height: screenH, borderRadius: radius - bezel, overflow: 'hidden', backgroundColor: '#000' }}>
          <img src={src} width={screenW} height={screenH} style={{ width: screenW, height: screenH, objectFit: 'cover' }} />
          <div style={{ display: 'flex', position: 'absolute', top: 0, left: 0, width: screenW, height: screenH, backgroundImage: 'linear-gradient(120deg, rgba(255,255,255,0.08) 0%, rgba(255,255,255,0.02) 28%, rgba(255,255,255,0) 29%)' }} />
        </div>
      </div>
    </div>
  );
}

export default function AppStoreScreenshotIpad({
  image,
  config,
  screenshot,
  appName = 'Quire',
  headline = 'Long-form writing,\nbeautifully calm.',
  subhead = 'Drafts, notes and sources side by side on the big screen.',
  features = 'Split View, Pencil markup, Works offline',
  background,
  ink,
  accent,
}) {
  // Colours from loopwind.json unless the props override them. This layout is dark: the darker of
  // background/foreground is the canvas, the lighter the ink, primary the accent.
  const c = config.colors;
    const darkBrand = brightness(c.background) < brightness(c.foreground);
  background = background || (darkBrand ? c.background : c.foreground);
  ink = ink || (darkBrand ? c.foreground : c.background);
  const dev = deviceColors(c, background);
  accent = accent || (Math.abs(brightness(c.primary) - brightness(background)) > 0.25 ? c.primary : ink);
  const src = image(screenshot ? 'screenshot' : './ipad-screen-1.png');
  const chips = features.split(',').map((f) => f.trim()).filter(Boolean);

  return (
    <div style={{ display: 'flex', position: 'relative', width: '100%', height: '100%', backgroundColor: background, overflow: 'hidden' }}>
      <div style={{ display: 'flex', flexDirection: 'column', position: 'absolute', left: 170, top: 190, width: 1720 }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: 24 }}>
          <div style={{ display: 'flex', width: 64, height: 64, borderRadius: 18, backgroundColor: accent }} />
          <span style={{ fontSize: 52, fontWeight: 700, color: ink, letterSpacing: -0.5 }}>{appName}</span>
        </div>
        <div style={{ display: 'flex', flexDirection: 'column', marginTop: 80 }}>
          {headline.split('\n').map((line) => (
            <span key={line} style={{ fontSize: 172, fontWeight: 700, color: ink, letterSpacing: -8, lineHeight: 1.0 }}>
              {line}
            </span>
          ))}
        </div>
        <span style={{ fontSize: 58, color: ink, opacity: 0.62, marginTop: 56, maxWidth: 1300, lineHeight: 1.3, letterSpacing: -0.6 }}>{subhead}</span>
        <div style={{ display: 'flex', gap: 20, marginTop: 60 }}>
          {chips.map((chip) => (
            <div key={chip} style={{ display: 'flex', alignItems: 'center', gap: 16, padding: '20px 34px', borderRadius: 999, backgroundColor: alpha(ink, 0.08) }}>
              <div style={{ display: 'flex', width: 14, height: 14, borderRadius: 7, backgroundColor: accent }} />
              <span style={{ fontSize: 40, color: ink }}>{chip}</span>
            </div>
          ))}
        </div>
      </div>

      {/* Tablet, cropped by the bottom edge */}
      <div style={{ display: 'flex', position: 'absolute', left: 200, top: 1290 }}>
        <Tablet src={src} width={1640} frame={dev.frame} edge={dev.edge} shadow="0 30px 60px rgba(0,0,0,0.45)" />
      </div>
    </div>
  );
}
