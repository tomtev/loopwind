export const meta = {
  name: 'app-store-screenshot-review',
  description: 'Award badge, star rating and a five-star review card overlapping the phone. Colours come from loopwind.json: the darker of background/foreground is the canvas, primary the accent',
  type: 'image',
  size: { width: 1290, height: 2796 },
  props: {
    screenshot: 'string?',
    award: 'string?',
    awardYear: 'string?',
    headline: 'string?',
    rating: 'string?',
    ratingCount: 'string?',
    review: 'string?',
    reviewer: 'string?',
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

function Star({ size, color }) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24">
      <path d="M12 1.8l3.1 6.6 7.2.9-5.3 5 1.4 7.1L12 17.9l-6.4 3.5 1.4-7.1-5.3-5 7.2-.9z" fill={color} />
    </svg>
  );
}

function Laurel({ color, flip }) {
  // A "(" shaped branch: leaves placed along the left half of a circle, leaning outward
  const cx = 86;
  const cy = 86;
  const R = 62;
  const leaves = [];
  for (let i = 0; i < 7; i++) {
    const deg = 245 - i * 22;
    const a = (deg * Math.PI) / 180;
    const x = cx + Math.cos(a) * R;
    const y = cy - Math.sin(a) * R;
    const rot = (180 - deg) * 0.55 - 22;
    const lx = x + Math.cos(a) * 6;
    const ly = y - Math.sin(a) * 6;
    leaves.push(<ellipse key={i} cx={lx} cy={ly} rx="6.5" ry="14" fill={color} transform={`rotate(${rot} ${lx} ${ly})`} />);
  }
  return (
    <svg width="100" height="176" viewBox="0 0 100 176" style={flip ? { transform: 'scaleX(-1)' } : {}}>
      <path d={`M ${cx - 18} ${cy + 66} Q ${cx - 92} ${cy} ${cx - 14} ${cy - 70}`} stroke={color} strokeWidth="4" fill="none" strokeLinecap="round" />
      {leaves}
    </svg>
  );
}

export default function AppStoreScreenshotReview({
  image,
  config,
  screenshot,
  award = 'Indie Pick',
  awardYear = 'Best of 2026',
  headline = 'The habit app\npeople keep.',
  rating = '4.9',
  ratingCount = '18K ratings',
  review = '“The first habit tracker I didn’t quit after a week. Calm, quick, and it never nags.”',
  reviewer = 'Sofie R.',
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
  // Stars on the ink-coloured review card
  const cardStar = Math.abs(brightness(accent) - brightness(ink)) > 0.25 ? accent : background;
  const src = image(screenshot ? 'screenshot' : './screen-5.png');

  return (
    <div style={{ display: 'flex', position: 'relative', width: '100%', height: '100%', backgroundColor: background, overflow: 'hidden' }}>
      {/* Award badge */}
      <div style={{ display: 'flex', position: 'absolute', left: 0, top: 170, width: 1290, justifyContent: 'center', alignItems: 'center', gap: 18 }}>
        <Laurel color={accent} flip={false} />
        <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 6 }}>
          <span style={{ fontSize: 30, fontWeight: 700, color: accent, letterSpacing: 6 }}>{awardYear.toUpperCase()}</span>
          <span style={{ fontSize: 60, fontWeight: 700, color: ink, letterSpacing: -1.5 }}>{award}</span>
        </div>
        <Laurel color={accent} flip />
      </div>

      {/* Headline */}
      <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', position: 'absolute', left: 0, top: 420, width: 1290 }}>
        {headline.split('\n').map((line) => (
          <span key={line} style={{ fontSize: 136, fontWeight: 700, color: ink, letterSpacing: -6, lineHeight: 1.02 }}>
            {line}
          </span>
        ))}
        <div style={{ display: 'flex', alignItems: 'center', gap: 20, marginTop: 50 }}>
          <div style={{ display: 'flex', gap: 6 }}>
            {[0, 1, 2, 3, 4].map((i) => (
              <Star key={i} size={46} color={accent} />
            ))}
          </div>
          <span style={{ fontSize: 46, fontWeight: 700, color: ink }}>{rating}</span>
          <span style={{ fontSize: 42, color: ink, opacity: 0.6 }}>{`· ${ratingCount}`}</span>
        </div>
      </div>

      {/* Device */}
      <div style={{ display: 'flex', position: 'absolute', left: 250, top: 1020 }}>
        <Phone src={src} width={830} frame={dev.frame} edge={dev.edge} shadow="0 40px 80px rgba(0,0,0,0.40)" />
      </div>

      {/* Review card overlapping the device */}
      <div
        style={{
          display: 'flex',
          flexDirection: 'column',
          position: 'absolute',
          left: 90,
          top: 2010,
          width: 760,
          padding: '52px 56px',
          borderRadius: 48,
          backgroundColor: ink,
          boxShadow: '0 30px 60px rgba(0,0,0,0.35)',
        }}
      >
        <div style={{ display: 'flex', gap: 6 }}>
          {[0, 1, 2, 3, 4].map((i) => (
            <Star key={i} size={44} color={cardStar} />
          ))}
        </div>
        <span style={{ fontSize: 44, color: background, marginTop: 30, lineHeight: 1.3, letterSpacing: -0.6 }}>{review}</span>
        <div style={{ display: 'flex', alignItems: 'center', gap: 20, marginTop: 36 }}>
          <div style={{ display: 'flex', width: 64, height: 64, borderRadius: 32, backgroundColor: background, alignItems: 'center', justifyContent: 'center' }}>
            <span style={{ fontSize: 30, fontWeight: 700, color: ink }}>{reviewer.slice(0, 1)}</span>
          </div>
          <span style={{ fontSize: 36, fontWeight: 700, color: background }}>{reviewer}</span>
        </div>
      </div>
    </div>
  );
}
