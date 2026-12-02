export const meta = {
  name: 'app-store-screenshot-callouts',
  description: 'Phone with three numbered callout cards pointing at parts of your screenshot',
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

function Callout({ n, title, body, y, ink, accent, dotX }) {
  const cardLeft = 696;
  return (
    <div style={{ display: 'flex', position: 'absolute', left: 0, top: y - 30, width: 1290, height: 60 }}>
      {/* Connector */}
      <div style={{ display: 'flex', position: 'absolute', left: dotX, top: 28, width: cardLeft - dotX, height: 4, backgroundColor: ink }} />
      {/* Dot on the screen */}
      <div style={{ display: 'flex', position: 'absolute', left: dotX - 26, top: 4, width: 52, height: 52, borderRadius: 26, backgroundColor: '#ffffff', alignItems: 'center', justifyContent: 'center', boxShadow: '0 4px 10px rgba(0,0,0,0.18)' }}>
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
          boxShadow: '0 20px 40px rgba(16,36,58,0.22)',
        }}
      >
        <div style={{ display: 'flex', width: 64, height: 64, borderRadius: 32, backgroundColor: accent, alignItems: 'center', justifyContent: 'center', flexShrink: 0 }}>
          <span style={{ fontSize: 34, fontWeight: 700, color: '#ffffff' }}>{n}</span>
        </div>
        <div style={{ display: 'flex', flexDirection: 'column', flex: 1, gap: 10 }}>
          <span style={{ fontSize: 42, fontWeight: 700, color: '#ffffff', letterSpacing: -1, lineHeight: 1.1 }}>{title}</span>
          <span style={{ fontSize: 32, color: '#ffffff', opacity: 0.72, lineHeight: 1.3 }}>{body}</span>
        </div>
      </div>
    </div>
  );
}

export default function AppStoreScreenshotCallouts({
  image,
  screenshot,
  headline = 'Your money,\nexplained.',
  subhead = 'Ledgerly reads every transaction so you don’t have to.',
  callout1 = 'Live balance',
  callout1Body = 'Across every account, updated by the minute.',
  callout2 = 'Smart categories',
  callout2Body = 'Groceries, rent and fun, sorted automatically.',
  callout3 = 'Bill radar',
  callout3Body = 'A heads-up three days before anything is due.',
  background = '#dce6ee',
  ink = '#10243a',
  accent = '#ee6a2c',
}) {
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
        <Phone src={src} width={PHONE.width} frame="#141414" edge="#3b3b3d" shadow="0 30px 60px rgba(16,36,58,0.25)" />
      </div>

      {callouts.map((c, i) => (
        <Callout key={c.title} n={i + 1} title={c.title} body={c.body} y={c.y} ink={ink} accent={accent} dotX={c.dotX} />
      ))}
    </div>
  );
}
