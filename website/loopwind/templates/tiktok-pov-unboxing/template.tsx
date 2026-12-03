export const meta = {
  name: 'tiktok-pov-unboxing',
  description: 'A 9:16 POV unboxing with TikTok-style captions: a brand-coloured box drops and wobbles, the tape gets sliced, the flaps open and the product rises out, then a hard cut to the product full screen with a verdict, name, price and a button.',
  type: 'video',
  size: { width: 1080, height: 1920 },
  // 1600 + 1300 + 2100 + 2800 = 7800ms, hard cuts
  video: { fps: 30, duration: 7.8 },
  props: {
    handle: 'string?',
    hook: 'string[]?',
    beat: 'string?',
    reveal: 'string?',
    verdict: 'string[]?',
    product: 'string?',
    price: 'string?',
    photo: 'string?',
    cta: 'string?',
  },
};

const W = 1080;
// TikTok and Reels UI covers the top ~220px, the right ~160px and the bottom ~380px
const X = 64;
const SAFE_W = W - X - 160;

function brightness(color) {
  const h = String(color || '').replace('#', '');
  if (!/^[0-9a-f]{3}([0-9a-f]{3})?$/i.test(h)) return 1;
  const f = h.length === 3 ? h.split('').map((x) => x + x).join('') : h;
  const [r, g, b] = [0, 2, 4].map((i) => parseInt(f.slice(i, i + 2), 16) / 255);
  return 0.299 * r + 0.587 * g + 0.114 * b;
}
// Mix two hex colours (the box's shades come from the brand colour)
function mix(a, b, t) {
  const p = (h) => { const x = String(h).replace('#', ''); const f = x.length === 3 ? x.split('').map((y) => y + y).join('') : x.slice(0, 6); return [0, 2, 4].map((i) => parseInt(f.slice(i, i + 2), 16)); };
  if (!/^#?[0-9a-f]{3,8}$/i.test(String(a)) || !/^#?[0-9a-f]{3,8}$/i.test(String(b))) return a;
  const [A, B] = [p(a), p(b)];
  return '#' + A.map((v, i) => Math.round(v + (B[i] - v) * t).toString(16).padStart(2, '0')).join('');
}
const clamp = (x) => Math.max(0, Math.min(1, x));
const easeOut = (t) => 1 - Math.pow(1 - t, 3);
const easeInOut = (t) => (t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2);
const backOut = (t) => 1 + 2.7 * Math.pow(t - 1, 3) + 1.7 * Math.pow(t - 1, 2);

export default function TiktokPovUnboxing({
  scenes,
  image,
  fit,
  config,
  handle = '@desk.diaries',
  hook = ['POV: the package', 'is here'],
  beat = 'this packaging though',
  reveal = 'hold on',
  verdict = ['instantly', 'obsessed'],
  product = 'Compact Podcast Mic',
  price = '$85',
  photo = 'mic.jpg',
  cta = 'Get it',
}) {
  const c = config.colors;
  const fs = (text, width, max, min, className, lines = 1) => fit(text, { width, lines, max, min, className }).fontSize;
  const src = image(photo);
  // Box and button: the brand colour when it stands out on the canvas, else the text colour
  const hl = Math.abs(brightness(c.primary) - brightness(c.secondary)) > 0.25 ? 'primary' : 'foreground';
  const hlFg = hl === 'primary' ? 'primary-foreground' : 'background';
  const btn = Math.abs(brightness(c.primary) - brightness(c.background)) > 0.25 ? 'primary' : 'foreground';
  const btnFg = btn === 'primary' ? 'primary-foreground' : 'background';

  // Caption lines, each in its own tight box, popping in one after another
  const Caption = ({ tw, lines, top, start = 0, align = 'center' }) => {
    const size = Math.min(...lines.map((l) => fs(l, SAFE_W - 48, 78, 40, 'font-bold tracking-tight')));
    return (
      <div style={{ ...tw(`flex flex-col absolute ${align === 'center' ? 'items-center' : 'items-start'}`), left: X, top, width: align === 'center' ? W - 2 * X : SAFE_W, gap: 6 }}>
        {lines.map((l, i) => (
          <div key={i} style={tw(`flex px-6 py-2 rounded-xl bg-background ease-spring enter-zoom-in/${start + i * 150}/450`)}>
            <span style={{ ...tw('font-bold tracking-tight text-foreground'), fontSize: size, lineHeight: 1.15 }}>{l}</span>
          </div>
        ))}
      </div>
    );
  };

  // The box from above: two flaps meeting under a strip of tape. open 0..1 swings the flaps out,
  // cut 0..1 slices the tape, then the product rises out of it.
  const BOX = 680;
  const Box = ({ ms, open = 0, cut = 0, rise = 0, drop = 1 }) => {
    const base = c[hl];
    const inside = mix(base, '#000000', 0.5);
    const flapA = mix(base, '#ffffff', 0.06);
    const flapB = mix(base, '#000000', 0.06);
    const tape = mix(base, '#ffffff', 0.38);
    // Each flap folds over its outer edge: scaleX 1 → 0 (edge-on) → -0.6 (lying open outside the box)
    const sx = 1 - 1.6 * easeInOut(clamp(open * 1.25 - 0.25));
    const wobble = drop >= 1 ? Math.sin(ms / 45) * 2.2 * Math.max(0, 1 - Math.abs(ms - 1150) / 220) : 0;
    const y = (1 - backOut(clamp(drop))) * -900;
    const riseT = easeOut(clamp(rise));
    const photoSize = 520;
    return (
      <div style={{ display: 'flex', position: 'absolute', left: (W - BOX) / 2, top: 760, width: BOX, height: BOX, transform: `translateY(${y}px) rotate(${wobble}deg)` }}>
        {/* shadow */}
        <div style={{ display: 'flex', position: 'absolute', left: -40, top: BOX - 40, width: BOX + 80, height: 120, borderRadius: 999, backgroundImage: 'radial-gradient(closest-side, rgba(0,0,0,0.22), rgba(0,0,0,0))' }} />
        {/* front wall, seen a little from above */}
        <div style={{ display: 'flex', position: 'absolute', left: 0, top: BOX - 30, width: BOX, height: 150, borderRadius: 18, backgroundColor: mix(base, '#000000', 0.2), boxShadow: '0 30px 60px rgba(0,0,0,0.18)' }} />
        <div style={{ display: 'flex', position: 'absolute', left: 0, top: 0, width: BOX, height: BOX, borderRadius: 18, backgroundColor: inside }} />
        {/* Short end flaps: hinged on the top and bottom edges, they open first */}
        <div style={{ display: 'flex', position: 'absolute', left: 16, top: 0, width: BOX - 32, height: BOX / 4, transformOrigin: '50% 0px', transform: `scaleY(${1 - 1.5 * easeInOut(clamp(open * 1.6))})`, backgroundColor: mix(base, '#000000', open > 0.4 ? 0.32 : 0.12), borderRadius: 12 }} />
        <div style={{ display: 'flex', position: 'absolute', left: 16, top: BOX * 0.75, width: BOX - 32, height: BOX / 4, transformOrigin: `50% ${BOX / 4}px`, transform: `scaleY(${1 - 1.5 * easeInOut(clamp(open * 1.6))})`, backgroundColor: mix(base, '#000000', open > 0.4 ? 0.36 : 0.12), borderRadius: 12 }} />
        {/* Long flaps: hinged on the left and right edges */}
        <div style={{ display: 'flex', position: 'absolute', left: 0, top: 0, width: BOX / 2, height: BOX, transformOrigin: '0px 50%', transform: `scaleX(${sx})`, backgroundColor: sx < 0 ? mix(base, '#000000', 0.25) : flapA, borderRadius: 14 }} />
        <div style={{ display: 'flex', position: 'absolute', left: BOX / 2, top: 0, width: BOX / 2, height: BOX, transformOrigin: `${BOX / 2}px 50%`, transform: `scaleX(${sx})`, backgroundColor: sx < 0 ? mix(base, '#000000', 0.3) : flapB, borderRadius: 14 }} />
        {/* The product rises out of the open box */}
        {rise > 0 && (
          <div
            style={{
              display: 'flex',
              position: 'absolute',
              left: (BOX - photoSize) / 2,
              top: (BOX - photoSize * 1.25) / 2,
              width: photoSize,
              height: photoSize * 1.25,
              borderRadius: 28,
              overflow: 'hidden',
              transform: `translateY(${(1 - riseT) * 120 - riseT * 210}px) scale(${0.55 + 0.45 * riseT}) rotate(${(1 - riseT) * -6}deg)`,
              boxShadow: '0 30px 60px rgba(0,0,0,0.25)',
            }}
          >
            <img src={src} style={{ width: photoSize, height: photoSize * 1.25, objectFit: 'cover' }} />
          </div>
        )}
        {/* Tape over the seam, sliced top to bottom */}
        {open === 0 && (
          <div style={{ display: 'flex', position: 'absolute', left: BOX / 2 - 60, top: -6, width: 120, height: BOX + 12, backgroundColor: tape, opacity: 0.9 }}>
            <div style={{ display: 'flex', position: 'absolute', left: 58, top: 0, width: 4, height: (BOX + 12) * cut, backgroundColor: inside }} />
          </div>
        )}
      </div>
    );
  };

  // Full-bleed photo: the 4:5 shot fills the middle of the frame and its edge rows stretch over the bands
  // above and below, so the studio backdrop continues; zoom scales the whole composite
  const BAND = 285;
  const STRETCH = 13500;
  const Photo = ({ tw, zoom = 1 }) => (
    <div style={tw('flex absolute inset-0 overflow-hidden')}>
      <div style={{ ...tw('flex absolute inset-0'), transform: `translateY(-170px) scale(${zoom})`, transformOrigin: '540px 960px' }}>
        <div style={{ ...tw('flex absolute overflow-hidden'), left: 0, top: 0, width: W, height: BAND }}>
          <img src={src} style={{ position: 'absolute', left: 0, top: 0, width: W, height: STRETCH, objectFit: 'fill' }} />
        </div>
        <div style={{ ...tw('flex absolute overflow-hidden'), left: 0, top: BAND + 1350 - 2, width: W, height: BAND + 2 + 220 }}>
          <img src={src} style={{ position: 'absolute', left: 0, top: BAND + 2 + 220 - STRETCH * (1 + 220 / (BAND + 2)), width: W, height: STRETCH * (1 + 220 / (BAND + 2)), objectFit: 'fill' }} />
        </div>
        <div style={{ ...tw('flex absolute'), left: 0, top: BAND, width: W, height: 1350 }}>
          <img src={src} style={{ width: W, height: 1350, objectFit: 'cover' }} />
        </div>
      </div>
    </div>
  );

  return scenes(
    [
      {
        // 1. The box drops in and wobbles
        duration: 1600,
        transition: 'none',
        render: ({ tw, frame }) => {
          const ms = (frame / 30) * 1000;
          return (
            <div style={tw('flex w-full h-full relative bg-secondary')}>
              <Box ms={ms} drop={clamp(ms / 650)} />
              <Caption tw={tw} lines={hook} top={300} start={250} />
            </div>
          );
        },
      },
      {
        // 2. Slicing the tape, the camera pushes in a little
        duration: 1300,
        transition: 'none',
        render: ({ tw, frame }) => {
          const ms = (frame / 30) * 1000;
          return (
            <div style={tw('flex w-full h-full relative bg-secondary')}>
              <div style={{ ...tw('flex absolute inset-0'), transform: `scale(${1.08 + 0.05 * easeOut(clamp(ms / 1300))})`, transformOrigin: '540px 1100px' }}>
                <Box ms={2000} cut={easeInOut(clamp((ms - 150) / 800))} />
              </div>
              <Caption tw={tw} lines={[beat]} top={300} />
            </div>
          );
        },
      },
      {
        // 3. The flaps swing open and the product rises out
        duration: 2100,
        transition: 'none',
        render: ({ tw, frame }) => {
          const ms = (frame / 30) * 1000;
          return (
            <div style={tw('flex w-full h-full relative bg-secondary')}>
              <div style={{ ...tw('flex absolute inset-0'), transform: 'scale(1.04)', transformOrigin: '540px 1100px' }}>
                <Box ms={2000} open={clamp(ms / 800)} rise={clamp((ms - 650) / 900)} />
              </div>
              <Caption tw={tw} lines={[reveal]} top={300} start={600} />
            </div>
          );
        },
      },
      {
        // 4. Hard cut: the product full screen, the verdict and where to get it
        duration: 2800,
        transition: 'none',
        render: ({ tw, frame }) => {
          const ms = (frame / 30) * 1000;
          return (
            <div style={tw('flex w-full h-full relative bg-background')}>
              <Photo tw={tw} zoom={1.14 - 0.1 * easeOut(clamp(ms / 2800))} />
              <Caption tw={tw} lines={verdict} top={300} start={100} />
              <div style={{ ...tw('flex flex-col absolute gap-5'), left: X, top: 1345, width: SAFE_W }}>
                <div style={tw('flex items-baseline gap-4 self-start px-6 py-3 rounded-xl bg-foreground ease-out enter-fade-in-up/500/500')}>
                  <span style={{ ...tw('font-bold text-background'), fontSize: fs(product, SAFE_W - 260, 44, 24, 'font-bold') }}>{product}</span>
                  <span style={{ ...tw('font-bold text-background/70'), fontSize: fs(price, 200, 44, 24, 'font-bold') }}>{price}</span>
                </div>
                <div style={tw('flex items-center gap-5 ease-out enter-fade-in-up/750/500')}>
                  <div style={tw(`flex items-center gap-3 px-10 py-5 rounded-full bg-${btn}`)}>
                    <span style={{ ...tw(`font-bold text-${btnFg}`), fontSize: fs(cta, 420, 42, 24, 'font-bold') }}>{cta}</span>
                    <svg width="36" height="36" viewBox="0 0 24 24">
                      <path d="M5 12 H18 M13 6 L19 12 L13 18" stroke={c[btnFg]} strokeWidth="2.6" fill="none" strokeLinecap="round" strokeLinejoin="round" />
                    </svg>
                  </div>
                  <span style={{ ...tw('font-bold text-foreground'), fontSize: fs(handle, 380, 34, 20, 'font-bold') }}>{handle}</span>
                </div>
              </div>
            </div>
          );
        },
      },
    ],
    { background: 'bg-secondary', transitionDuration: 0, loop: true }
  );
}
