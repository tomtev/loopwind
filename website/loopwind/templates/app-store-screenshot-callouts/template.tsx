export const meta = {
  name: 'app-store-screenshot-callouts',
  description: 'Phone with three numbered callout cards pointing at parts of your screenshot. Colours come from loopwind.json: background, foreground and primary',
  type: 'image',
  size: { width: 1290, height: 2796 },
  props: {
    screenshot: 'string?',
    headline: 'string?',
    subhead: 'string?',
    callout1: 'string?',
    callout1Body: 'string?',
    callout2: 'string?',
    callout2Body: 'string?',
    callout3: 'string?',
    callout3Body: 'string?',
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

const PHONE = { left: 40, top: 860, width: 860 };

function Callout({ n, title, body, y, ink, paper, accent, accentFg, dotX }) {
  const cardLeft = 696;
  return (
    <div style={{ display: 'flex', position: 'absolute', left: 0, top: y - 30, width: 1290, height: 60 }}>
      {/* Connector */}
      <div style={{ display: 'flex', position: 'absolute', left: dotX, top: 28, width: cardLeft - dotX, height: 4, backgroundColor: ink }} />
      {/* Dot on the screen */}
      <div style={{ display: 'flex', position: 'absolute', left: dotX - 26, top: 4, width: 52, height: 52, borderRadius: 26, backgroundColor: paper, alignItems: 'center', justifyContent: 'center', boxShadow: '0 4px 10px rgba(0,0,0,0.18)' }}>
        <div style={{ display: 'flex', width: 28, height: 28, borderRadius: 14, backgroundColor: accent }} />
      </div>
      {/* Card */}
      <div
        style={{
          display: 'flex',
          position: 'absolute',
          left: cardLeft,
          top: -70,
          width: 560,
          padding: '38px 36px',
          gap: 24,
          borderRadius: 40,
          backgroundColor: ink,
          boxShadow: '0 20px 40px rgba(0,0,0,0.22)',
        }}
      >
        <div style={{ display: 'flex', width: 64, height: 64, borderRadius: 32, backgroundColor: accent, alignItems: 'center', justifyContent: 'center', flexShrink: 0 }}>
          <span style={{ fontSize: 34, fontWeight: 700, color: accentFg }}>{n}</span>
        </div>
        <div style={{ display: 'flex', flexDirection: 'column', flex: 1, gap: 10 }}>
          <span style={{ fontSize: 42, fontWeight: 700, color: paper, letterSpacing: -1, lineHeight: 1.1 }}>{title}</span>
          <span style={{ fontSize: 32, color: paper, opacity: 0.72, lineHeight: 1.3 }}>{body}</span>
        </div>
      </div>
    </div>
  );
}

export default function AppStoreScreenshotCallouts({
  image,
  config,
  screenshot,
  headline = 'Your money,\nexplained.',
  subhead = 'Ledgerly reads every transaction so you don’t have to.',
  callout1 = 'Live balance',
  callout1Body = 'Across every account, updated by the minute.',
  callout2 = 'Smart categories',
  callout2Body = 'Groceries, rent and fun, sorted automatically.',
  callout3 = 'Bill radar',
  callout3Body = 'A heads-up three days before anything is due.',
  background,
  ink,
  accent,
}) {
  // Colours from loopwind.json unless the props override them. Callout cards are ink with background-coloured type.
  const c = config.colors;
  const dev = deviceColors(c, background || c.background);
  background = background || c.background;
  ink = ink || c.foreground;
  const accentFg = accent ? '#ffffff' : c['primary-foreground'];
  accent = accent || c.primary;
  const src = image(screenshot ? 'screenshot' : './screen-1.png');
  const callouts = [
    { title: callout1, body: callout1Body, y: PHONE.top + 410, dotX: 600 },
    { title: callout2, body: callout2Body, y: PHONE.top + 1000, dotX: 500 },
    { title: callout3, body: callout3Body, y: PHONE.top + 1570, dotX: 640 },
  ].filter((c) => c.title);

  return (
    <div style={{ display: 'flex', position: 'relative', width: '100%', height: '100%', backgroundColor: background, overflow: 'hidden' }}>
      {/* Copy */}
      <div style={{ display: 'flex', flexDirection: 'column', position: 'absolute', left: 110, top: 200, width: 1080 }}>
        {headline.split('\n').map((line) => (
          <span key={line} style={{ fontSize: 150, fontWeight: 700, color: ink, letterSpacing: -7, lineHeight: 1.0 }}>
            {line}
          </span>
        ))}
        <span style={{ fontSize: 50, color: ink, opacity: 0.66, marginTop: 48, maxWidth: 900, lineHeight: 1.3, letterSpacing: -0.5 }}>{subhead}</span>
      </div>

      <div style={{ display: 'flex', position: 'absolute', left: PHONE.left, top: PHONE.top }}>
        <Phone src={src} width={PHONE.width} frame={dev.frame} edge={dev.edge} shadow="0 30px 60px rgba(0,0,0,0.25)" />
      </div>

      {callouts.map((c, i) => (
        <Callout key={c.title} n={i + 1} title={c.title} body={c.body} y={c.y} ink={ink} paper={background} accent={accent} accentFg={accentFg} dotX={c.dotX} />
      ))}
    </div>
  );
}
