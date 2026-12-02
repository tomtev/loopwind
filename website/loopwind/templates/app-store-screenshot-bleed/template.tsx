export const meta = {
  name: 'app-store-screenshot-bleed',
  description: 'Editorial layout with an oversized phone cropped by the frame edge under a huge headline',
  type: 'image',
  size: { width: 1290, height: 2796 },
  props: {
    screenshot: 'string?',
    appName: 'string?',
    issue: 'string?',
    headline: 'string?',
    subhead: 'string?',
    note: 'string?',
    background: 'string?',
    ink: 'string?',
    accent: 'string?',
  },
};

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

export default function AppStoreScreenshotBleed({
  image,
  screenshot,
  appName = 'Margin',
  issue = 'No. 04',
  headline = 'Read\nslower',
  subhead = 'A quiet reader for long articles, saved for later and kept offline.',
  note = 'No ads.\nNo feeds.\nJust words.',
  background = '#ece5d6',
  ink = '#161513',
  accent = '#c8402a',
}) {
  const src = image(screenshot ? 'screenshot' : './screen-4.png');

  return (
    <div style={{ display: 'flex', position: 'relative', width: '100%', height: '100%', backgroundColor: background, overflow: 'hidden' }}>
      {/* Masthead */}
      <div style={{ display: 'flex', position: 'absolute', left: 100, top: 150, width: 1090, alignItems: 'center', justifyContent: 'space-between' }}>
        <span style={{ fontSize: 42, fontWeight: 700, color: ink, letterSpacing: -0.5 }}>{appName}</span>
        <span style={{ fontSize: 38, color: ink, opacity: 0.6 }}>{issue}</span>
      </div>
      <div style={{ display: 'flex', position: 'absolute', left: 100, top: 230, width: 1090, height: 4, backgroundColor: ink }} />

      {/* Headline */}
      <div style={{ display: 'flex', flexDirection: 'column', position: 'absolute', left: 92, top: 300 }}>
        {headline.split('\n').map((line, i, all) => (
          <div key={line} style={{ display: 'flex', alignItems: 'flex-end' }}>
            <span style={{ fontSize: 300, fontWeight: 700, color: ink, letterSpacing: -18, lineHeight: 0.92 }}>{line}</span>
            {i === all.length - 1 ? <div style={{ display: 'flex', width: 62, height: 62, borderRadius: 31, backgroundColor: accent, marginLeft: 16, marginBottom: 46 }} /> : null}
          </div>
        ))}
      </div>

      <span style={{ display: 'flex', position: 'absolute', left: 100, top: 920, width: 760, fontSize: 50, color: ink, opacity: 0.72, lineHeight: 1.3, letterSpacing: -0.5 }}>
        {subhead}
      </span>

      {/* Side note, in the gutter left of the device */}
      <div style={{ display: 'flex', flexDirection: 'column', position: 'absolute', left: 100, top: 1560, width: 300 }}>
        <div style={{ display: 'flex', width: 80, height: 8, backgroundColor: accent, marginBottom: 36 }} />
        {note.split('\n').map((line) => (
          <span key={line} style={{ fontSize: 46, fontWeight: 700, color: ink, letterSpacing: -1, lineHeight: 1.2 }}>
            {line}
          </span>
        ))}
      </div>

      {/* Oversized device, cropped by the right and bottom edges */}
      <div style={{ display: 'flex', position: 'absolute', left: 430, top: 1280 }}>
        <Phone src={src} width={1300} frame="#161513" edge="#3d3a36" shadow="0 30px 70px rgba(40,30,10,0.28)" />
      </div>
    </div>
  );
}
