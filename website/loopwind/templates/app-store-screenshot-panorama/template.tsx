export const meta = {
  name: 'app-store-screenshot-panorama',
  description: 'A three-panel panorama with phones straddling the panel seams and a route line running across. Slice into three 1290px screenshots. Colours come from loopwind.json: background, foreground and primary (the band)',
  type: 'image',
  // Three 1290x2796 App Store panels side by side. Slice at x=1290 and x=2580 to upload.
  size: { width: 3870, height: 2796 },
  props: {
    screenshot: 'string?',
    screenshot2: 'string?',
    appName: 'string?',
    headline: 'string?',
    subhead: 'string?',
    caption2: 'string?',
    caption2Body: 'string?',
    caption3: 'string?',
    caption3Body: 'string?',
    from: 'string?',
    to: 'string?',
    background: 'string?',
    band: 'string?',
    ink: 'string?',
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

const PANEL = 1290;

function Caption({ left, top, title, body, ink, width = 1000 }) {
  return (
    <div style={{ display: 'flex', flexDirection: 'column', position: 'absolute', left, top, width }}>
      {title.split('\n').map((line) => (
        <span key={line} style={{ fontSize: 132, fontWeight: 700, color: ink, letterSpacing: -6, lineHeight: 1.0 }}>
          {line}
        </span>
      ))}
      {body ? <span style={{ fontSize: 48, color: ink, opacity: 0.7, marginTop: 44, maxWidth: 860, lineHeight: 1.3, letterSpacing: -0.5 }}>{body}</span> : null}
    </div>
  );
}

export default function AppStoreScreenshotPanorama({
  image,
  config,
  screenshot,
  screenshot2,
  appName = 'Wayline',
  headline = 'The whole\ntrip, one line.',
  subhead = 'Stops, stays and trains on a single route.',
  caption2 = 'Works\noffline.',
  caption2Body = 'Maps and tickets saved for the moment the signal drops.',
  caption3 = 'Bring\nthe crew.',
  caption3Body = 'Share a live plan everyone can edit.',
  from = 'Lisbon',
  to = 'Porto',
  background,
  band,
  ink,
}) {
  // Colours from loopwind.json unless the props override them
  const c = config.colors;
  const dev = deviceColors(c, background || c.background);
  background = background || c.background;
  band = band || c.primary;
  ink = ink || c.foreground;
  const srcA = image(screenshot ? 'screenshot' : './screen-1.png');
  const srcB = image(screenshot2 ? 'screenshot2' : './screen-2.png');
  const phoneW = 900;

  return (
    <div style={{ display: 'flex', position: 'relative', width: '100%', height: '100%', backgroundColor: background, overflow: 'hidden' }}>
      {/* Continuous colour band and route line across all three panels */}
      <svg width="3870" height="2796" viewBox="0 0 3870 2796" style={{ position: 'absolute', left: 0, top: 0 }}>
        <polygon points="0,2180 3870,1500 3870,2796 0,2796" fill={band} />
        <path
          d="M 120 1380 C 700 1300, 900 1900, 1500 1820 S 2300 1050, 2900 1180 S 3500 1700, 3640 1560"
          fill="none"
          stroke={ink}
          strokeWidth="10"
          strokeDasharray="4 30"
          strokeLinecap="round"
        />
        <circle cx="120" cy="1380" r="26" fill={ink} />
        <circle cx="3640" cy="1560" r="40" fill={ink} />
        <circle cx="3640" cy="1560" r="16" fill={background} />
      </svg>

      {/* Panel 1 */}
      <div style={{ display: 'flex', position: 'absolute', left: 120, top: 160, alignItems: 'center', gap: 20 }}>
        <div style={{ display: 'flex', width: 56, height: 56, borderRadius: 16, backgroundColor: band }} />
        <span style={{ fontSize: 46, fontWeight: 700, color: ink, letterSpacing: -0.5 }}>{appName}</span>
      </div>
      <Caption left={120} top={330} title={headline} body={subhead} ink={ink} />

      {/* Panel 2 */}
      <Caption left={PANEL + 470} top={330} title={caption2} body={caption2Body} ink={ink} width={720} />

      {/* Panel 3 */}
      <Caption left={PANEL * 2 + 470} top={330} title={caption3} body={caption3Body} ink={ink} width={720} />

      {/* Route labels */}
      <div style={{ display: 'flex', position: 'absolute', left: 80, top: 1200, padding: '18px 30px', borderRadius: 999, backgroundColor: ink }}>
        <span style={{ fontSize: 36, fontWeight: 700, color: background }}>{from}</span>
      </div>
      <div style={{ display: 'flex', position: 'absolute', left: 3370, top: 1360, padding: '18px 30px', borderRadius: 999, backgroundColor: ink }}>
        <span style={{ fontSize: 36, fontWeight: 700, color: background }}>{to}</span>
      </div>

      {/* Phone A straddles the panel 1 / panel 2 seam */}
      <div style={{ display: 'flex', position: 'absolute', left: PANEL - phoneW / 2 - 10, top: 930 }}>
        <Phone src={srcA} width={phoneW} frame={dev.frame} edge={dev.edge} shadow="0 30px 60px rgba(0,0,0,0.28)" />
      </div>

      {/* Phone B straddles the panel 2 / panel 3 seam, set lower */}
      <div style={{ display: 'flex', position: 'absolute', left: PANEL * 2 - phoneW / 2 - 10, top: 1110 }}>
        <Phone src={srcB} width={phoneW} frame={dev.frame} edge={dev.edge} shadow="0 30px 60px rgba(0,0,0,0.28)" />
      </div>
    </div>
  );
}
